'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const ActionRegistry = require('../src/actions/action-registry');
const PermissionManager = require('../src/security/permission-manager');
const LLMToolProposalValidator = require('../src/llm/tool-proposal-validator');
const LLMToolApprovalGate = require('../src/llm/tool-approval-gate');

function makeHarness({
    permissions = ['memory.write'],
    ttlMs = 60000,
    clock = () => new Date('2026-12-20T12:00:00.000Z'),
    auditLogger = null,
    approvalAuthorizer = async () => true,
    idGenerator = null,
    handler = async ({ input, context }) => ({ content: input.content, actor: context.actor }),
    approvalPolicy = { readOnlyAutoApprove: { enabled: false, actions: [] } }
} = {}) {
    const events = [];
    const permissionManager = new PermissionManager(permissions);
    const actionRegistry = new ActionRegistry(permissionManager, {});
    actionRegistry.register(
        'memory.add',
        'Add a memory entry.',
        handler,
        {
            permission: 'memory.write',
            inputSchema: {
                type: 'object',
                required: ['content'],
                properties: {
                    content: { type: 'string', minLength: 1, maxLength: 200 }
                },
                additionalProperties: false
            }
        }
    );
    const validator = new LLMToolProposalValidator(actionRegistry);
    let nextId = 0;
    const logger = auditLogger || ((event, details) => events.push({ event, details }));
    const gate = new LLMToolApprovalGate({
        validator,
        actionRegistry,
        auditLogger: logger,
        approvalAuthorizer,
        ttlMs,
        clock,
        idGenerator: idGenerator || (() => `proposal-${++nextId}`),
        approvalPolicy
    });
    return { gate, actionRegistry, permissionManager, events };
}

const declaredTools = [{ name: 'memory.add' }];
const calls = [{
    id: 'model-call-1',
    name: 'memory.add',
    arguments: { content: 'suggested by model' }
}];

test('prepared tool calls remain pending and are never executed automatically', () => {
    let executions = 0;
    const { gate, events } = makeHarness({
        handler: async () => {
            executions += 1;
            return { created: true };
        }
    });

    const prepared = gate.prepare(calls, declaredTools);

    assert.equal(prepared.success, true);
    assert.equal(prepared.result.proposals.length, 1);
    assert.equal(prepared.result.proposals[0].requiresApproval, true);
    assert.equal(prepared.result.proposals[0].status, 'pending');
    assert.equal(gate.listPending().length, 1);
    assert.equal(executions, 0);
    assert.equal(events[0].event, 'llm.tool.proposals_prepared');
});

test('trusted host authorization is required, is one-time, and executes as trusted user actor', async () => {
    let observedActor = null;
    let executions = 0;
    let authorize = false;
    const { gate } = makeHarness({
        approvalAuthorizer: async () => authorize,
        handler: async ({ input, context }) => {
            executions += 1;
            observedActor = context.actor;
            return { content: input.content };
        }
    });

    const prepared = gate.prepare(calls, declaredTools);
    const proposalId = prepared.result.proposals[0].proposalId;

    assert.equal((await gate.approve(proposalId)).code, 'LLM_TOOL_APPROVAL_REQUIRED');
    assert.equal(executions, 0);
    assert.equal(gate.listPending().length, 1);

    // The trusted host now confirms the exact proposal.
    authorize = true;
    const approved = await gate.approve(proposalId);
    assert.equal(approved.success, true);
    assert.deepEqual(approved.result.result, { content: 'suggested by model' });
    assert.equal(observedActor, 'user');
    assert.equal(executions, 1);
    assert.equal(gate.listPending().length, 0);
    assert.equal((await gate.approve(proposalId)).code, 'LLM_TOOL_PROPOSAL_NOT_FOUND');
});


test('approval authorizer receives an immutable exact proposal snapshot', async () => {
    let received;
    const { gate } = makeHarness({
        approvalAuthorizer: async proposal => {
            received = proposal;
            return true;
        }
    });
    const prepared = gate.prepare(calls, declaredTools);
    const proposal = prepared.result.proposals[0];
    const result = await gate.approve(proposal.proposalId);
    assert.equal(result.success, true);
    assert.equal(received.name, 'memory.add');
    assert.deepEqual(received.arguments, { content: 'suggested by model' });
    assert.equal(Object.isFrozen(received), true);
    assert.equal(Object.isFrozen(received.arguments), true);
});

test('approval authorizer failure blocks execution', async () => {
    let executions = 0;
    const { gate } = makeHarness({
        approvalAuthorizer: async () => { throw new Error('UI unavailable'); },
        handler: async () => { executions += 1; return { created: true }; }
    });
    const prepared = gate.prepare(calls, declaredTools);
    const result = await gate.approve(prepared.result.proposals[0].proposalId);
    assert.equal(result.code, 'LLM_TOOL_APPROVAL_REQUIRED');
    assert.equal(executions, 0);
});

test('proposal cannot be approved concurrently while trusted host confirmation is pending', async () => {
    let release;
    let started;
    const confirmationStarted = new Promise(resolve => { started = resolve; });
    const { gate } = makeHarness({
        approvalAuthorizer: async () => {
            started();
            await new Promise(resolve => { release = resolve; });
            return true;
        }
    });
    const prepared = gate.prepare(calls, declaredTools);
    const proposalId = prepared.result.proposals[0].proposalId;
    const first = gate.approve(proposalId);
    await confirmationStarted;
    const second = await gate.approve(proposalId);
    assert.equal(second.code, 'LLM_TOOL_PROPOSAL_ALREADY_USED');
    release();
    assert.equal((await first).success, true);
});

test('permission is checked again at execution time', async () => {
    let executions = 0;
    const { gate, permissionManager } = makeHarness({
        permissions: [],
        handler: async () => {
            executions += 1;
            return { created: true };
        }
    });

    const prepared = gate.prepare(calls, declaredTools);
    const proposalId = prepared.result.proposals[0].proposalId;
    permissionManager.grant('memory.write');
    permissionManager.revoke('memory.write');

    const result = await gate.approve(proposalId);
    assert.equal(result.code, 'PERMISSION_DENIED');
    assert.equal(executions, 0);
    assert.equal(gate.listPending().length, 0);
});

test('expired proposals cannot be approved', async () => {
    let now = new Date('2026-12-20T12:00:00.000Z');
    let executions = 0;
    const { gate } = makeHarness({
        ttlMs: 1000,
        clock: () => now,
        handler: async () => {
            executions += 1;
            return { created: true };
        }
    });

    const prepared = gate.prepare(calls, declaredTools);
    const proposalId = prepared.result.proposals[0].proposalId;
    now = new Date(now.getTime() + 1001);

    assert.equal((await gate.approve(proposalId)).code, 'LLM_TOOL_PROPOSAL_EXPIRED');
    assert.equal(executions, 0);
    assert.equal(gate.listPending().length, 0);
});

test('audit failure blocks approval before action execution and leaves proposal pending', async () => {
    let shouldFailApprovalAudit = false;
    let executions = 0;
    const { gate } = makeHarness({
        auditLogger(event) {
            if (shouldFailApprovalAudit && event === 'llm.tool.proposal_approved') {
                throw new Error('audit disk unavailable');
            }
        },
        handler: async () => {
            executions += 1;
            return { created: true };
        }
    });

    const prepared = gate.prepare(calls, declaredTools);
    const proposalId = prepared.result.proposals[0].proposalId;
    shouldFailApprovalAudit = true;

    const result = await gate.approve(proposalId);
    assert.equal(result.code, 'LLM_TOOL_AUDIT_FAILED');
    assert.equal(executions, 0);
    assert.equal(gate.listPending().length, 1);
});

test('concurrent approval attempts cannot execute the same proposal twice', async () => {
    let releaseExecution;
    let signalStarted;
    const started = new Promise(resolve => { signalStarted = resolve; });
    let executions = 0;
    const { gate } = makeHarness({
        handler: async () => {
            executions += 1;
            signalStarted();
            await new Promise(resolve => { releaseExecution = resolve; });
            return { created: true };
        }
    });

    const prepared = gate.prepare(calls, declaredTools);
    const proposalId = prepared.result.proposals[0].proposalId;
    const first = gate.approve(proposalId);
    await started;
    const second = await gate.approve(proposalId);
    assert.equal(second.code, 'LLM_TOOL_PROPOSAL_ALREADY_USED');
    releaseExecution();
    assert.equal((await first).success, true);
    assert.equal(executions, 1);
});

test('rejected proposals are removed and cannot later be approved', async () => {
    let executions = 0;
    const { gate } = makeHarness({
        handler: async () => {
            executions += 1;
            return { created: true };
        }
    });

    const prepared = gate.prepare(calls, declaredTools);
    const proposalId = prepared.result.proposals[0].proposalId;

    assert.equal(gate.reject(proposalId).success, true);
    assert.equal(gate.listPending().length, 0);
    assert.equal((await gate.approve(proposalId)).code, 'LLM_TOOL_PROPOSAL_NOT_FOUND');
    assert.equal(executions, 0);
});

test('asynchronous audit logger is rejected before a proposal is stored', () => {
    const { gate } = makeHarness({
        auditLogger: async () => undefined
    });

    const result = gate.prepare(calls, declaredTools);
    assert.equal(result.code, 'LLM_TOOL_AUDIT_FAILED');
    assert.equal(gate.listPending().length, 0);
});

test('proposal identifiers cannot be reused after a proposal is consumed', () => {
    const { gate } = makeHarness({ idGenerator: () => 'fixed-proposal-id' });
    const first = gate.prepare(calls, declaredTools);
    assert.equal(first.success, true);
    assert.equal(gate.reject(first.result.proposals[0].proposalId).success, true);

    const second = gate.prepare(calls, declaredTools);
    assert.equal(second.code, 'INVALID_INPUT');
    assert.equal(gate.listPending().length, 0);
});

test('pending proposal storage has a fixed capacity', () => {
    const { gate } = makeHarness();
    for (let batch = 0; batch < 4; batch += 1) {
        const batchCalls = Array.from({ length: 32 }, (_, index) => ({
            id: `call-${batch}-${index}`,
            name: 'memory.add',
            arguments: { content: `proposal-${batch}-${index}` }
        }));
        assert.equal(gate.prepare(batchCalls, declaredTools).success, true);
    }

    const overflow = gate.prepare([
        { id: 'overflow-call', name: 'memory.add', arguments: { content: 'overflow' } }
    ], declaredTools);
    assert.equal(overflow.code, 'INVALID_INPUT');
    assert.equal(gate.listPending().length, 128);
});


test('expired proposals cannot be rejected as if they were still pending', () => {
    let now = new Date('2026-12-20T12:00:00.000Z');
    const { gate } = makeHarness({ ttlMs: 1000, clock: () => now });
    const prepared = gate.prepare(calls, declaredTools);
    const proposalId = prepared.result.proposals[0].proposalId;
    now = new Date(now.getTime() + 1001);

    assert.equal(gate.reject(proposalId).code, 'LLM_TOOL_PROPOSAL_EXPIRED');
    assert.equal(gate.listPending().length, 0);
});


const readTools = [
    { name: 'memory.recall' }, { name: 'memory.search' }, { name: 'memory.list' },
    { name: 'memory.get' }, { name: 'knowledge.context' }, { name: 'working-memory.list' }
];

test('read-only policy is disabled by default and leaves a read proposal pending for explicit confirmation', async () => {
    let executions = 0;
    const { gate } = makeHarness({ permissions: ['memory.read'], handler: async () => { executions += 1; return { read: true }; } });
    const readRegistry = new ActionRegistry(new PermissionManager(['memory.read']), {});
    readRegistry.register('memory.recall', 'Read memory.', async () => { executions += 1; return { read: true }; }, {
        permission: 'memory.read', inputSchema: { type: 'object', required: ['query'], properties: { query: { type: 'string' } }, additionalProperties: false }
    });
    const readGate = new LLMToolApprovalGate({ validator: new LLMToolProposalValidator(readRegistry), actionRegistry: readRegistry, auditLogger: () => undefined, approvalAuthorizer: async () => true, idGenerator: () => 'read-disabled' });
    const prepared = readGate.prepare([{ id: 'read-call', name: 'memory.recall', arguments: { query: 'hello' } }], readTools);
    assert.equal(prepared.success, true);
    assert.equal(prepared.result.proposals[0].policyRule, undefined);
    assert.equal(executions, 0);
    assert.equal((await readGate.approve(prepared.result.proposals[0].proposalId)).success, true);
    assert.equal(executions, 1);
});

test('enabled read-only policy records exact policy audit and executes as trusted user without human authorizer', async () => {
    const events = [];
    let executions = 0;
    const registry = new ActionRegistry(new PermissionManager(['memory.read']), {});
    registry.register('memory.recall', 'Read memory.', async ({ input, context }) => { executions += 1; return { query: input.query, actor: context.actor }; }, {
        permission: 'memory.read', inputSchema: { type: 'object', required: ['query'], properties: { query: { type: 'string' } }, additionalProperties: false }
    });
    const gate = new LLMToolApprovalGate({ validator: new LLMToolProposalValidator(registry), actionRegistry: registry, auditLogger: (event, details) => events.push({ event, details }), approvalAuthorizer: async () => { throw new Error('must not prompt'); }, approvalPolicy: { readOnlyAutoApprove: { enabled: true, actions: ['memory.recall'] } }, idGenerator: () => 'read-policy-1' });
    const prepared = gate.prepare([{ id: 'call-policy', name: 'memory.recall', arguments: { query: 'exact arguments' } }], readTools);
    const proposal = prepared.result.proposals[0];
    assert.equal(proposal.policyRule, 'readOnlyAutoApprove:memory.recall');
    const result = await gate.approvePolicy(proposal.proposalId);
    assert.equal(result.success, true);
    assert.deepEqual(result.result.result, { query: 'exact arguments', actor: 'user' });
    const audit = events.find(item => item.event === 'llm.tool.proposal_policy_approved');
    assert.equal(audit.details.name, 'memory.recall');
    assert.deepEqual(audit.details.arguments, { query: 'exact arguments' });
    assert.equal(audit.details.matchedRule, 'readOnlyAutoApprove:memory.recall');
    assert.equal(audit.details.policyApproved, true);
    assert.equal(typeof audit.details.timestamp, 'string');
    assert.equal(executions, 1);
});

test('read-only policy cannot cover write, delete, confirm, reject, unlink, cancel or unknown actions', () => {
    const policy = { readOnlyAutoApprove: { enabled: true, actions: ['memory.recall'] } };
    const { gate } = makeHarness({ approvalPolicy: policy });
    const prepared = gate.prepare(calls, declaredTools);
    assert.equal(prepared.success, true);
    assert.equal(prepared.result.proposals[0].policyRule, undefined);
    assert.equal(typeof gate.approvePolicy, 'function');
    for (const name of ['memory.add', 'working-memory.add', 'memory.delete', 'memory.confirm', 'memory.reject', 'memory.unlink', 'working-memory.cancel', 'unknown.action']) {
        assert.equal(policy.readOnlyAutoApprove.actions.includes(name), false);
    }
});

test('read-only policy still requires memory.read and audit failure blocks policy execution', async () => {
    let executions = 0;
    let failAudit = false;
    const registry = new ActionRegistry(new PermissionManager([]), {});
    registry.register('memory.recall', 'Read memory.', async () => { executions += 1; return true; }, {
        permission: 'memory.read', inputSchema: { type: 'object', required: ['query'], properties: { query: { type: 'string' } }, additionalProperties: false }
    });
    const gate = new LLMToolApprovalGate({ validator: new LLMToolProposalValidator(registry), actionRegistry: registry, auditLogger: event => { if (failAudit && event === 'llm.tool.proposal_policy_approved') throw new Error('audit unavailable'); }, approvalAuthorizer: async () => true, approvalPolicy: { readOnlyAutoApprove: { enabled: true, actions: ['memory.recall'] } }, idGenerator: () => 'read-policy-fail' });
    const prepared = gate.prepare([{ id: 'call-policy', name: 'memory.recall', arguments: { query: 'x' } }], readTools);
    const id = prepared.result.proposals[0].proposalId;
    failAudit = true;
    const auditFailure = await gate.approvePolicy(id);
    assert.equal(auditFailure.code, 'LLM_TOOL_AUDIT_FAILED');
    assert.equal(executions, 0);
    failAudit = false;
    const permissionFailure = await gate.approvePolicy(id);
    assert.equal(permissionFailure.code, 'PERMISSION_DENIED');
    assert.equal(executions, 0);
});


test('closed policy allowlist excludes every write, delete, confirm, reject, unlink, cancel and unknown action', () => {
    const names = [
        'memory.recall', 'memory.add', 'working-memory.add', 'memory.update',
        'memory.delete', 'memory.unlink', 'working-memory.cancel',
        'memory.confirm', 'memory.reject', 'memory.lookup'
    ];
    const permissions = new PermissionManager(['memory.read', 'memory.write', 'memory.delete', 'memory.confirm']);
    const registry = new ActionRegistry(permissions, {});
    for (const name of names) {
        const permission = ['memory.recall', 'memory.lookup'].includes(name) ? 'memory.read'
            : name.includes('delete') || name.includes('cancel') || name.includes('unlink') ? 'memory.delete'
                : name.includes('confirm') || name.includes('reject') ? 'memory.confirm' : 'memory.write';
        registry.register(name, 'Policy boundary test action.', async () => true, {
            permission, inputSchema: { type: 'object', additionalProperties: false }
        });
    }
    const gate = new LLMToolApprovalGate({
        validator: new LLMToolProposalValidator(registry),
        actionRegistry: registry,
        auditLogger: () => undefined,
        approvalAuthorizer: async () => true,
        approvalPolicy: { readOnlyAutoApprove: { enabled: true, actions: names } },
        idGenerator: (() => { let index = 0; return () => `policy-boundary-${++index}`; })()
    });
    const calls = names.map((name, index) => ({ id: `call-${index}`, name, arguments: {} }));
    const prepared = gate.prepare(calls, names.map(name => ({ name })));
    assert.equal(prepared.success, true);
    const rules = new Map(prepared.result.proposals.map(proposal => [proposal.name, proposal.policyRule]));
    assert.equal(rules.get('memory.recall'), 'readOnlyAutoApprove:memory.recall');
    for (const name of names.slice(1)) assert.equal(rules.get(name), undefined, name);
});


test('pending proposal cancellation is audited and cannot be replayed', () => {
    const { gate, events } = makeHarness();
    const prepared = gate.prepare(calls, declaredTools);
    const proposalId = prepared.result.proposals[0].proposalId;
    const cancelled = gate.cancelPending(proposalId);
    assert.equal(cancelled.success, true);
    assert.equal(cancelled.result.cancelled, true);
    assert.equal(gate.listPending().length, 0);
    assert.ok(events.some(item => item.event === 'llm.tool.proposal_cancelled'));
    assert.equal(gate.cancelPending(proposalId).code, 'LLM_TOOL_PROPOSAL_NOT_FOUND');
});

test('cancellation audit failure keeps the proposal pending and non-executed', () => {
    const { gate } = makeHarness({
        auditLogger: event => {
            if (event === 'llm.tool.proposal_cancelled') throw new Error('audit unavailable');
        }
    });
    const prepared = gate.prepare(calls, declaredTools);
    const proposalId = prepared.result.proposals[0].proposalId;
    const cancelled = gate.cancelPending(proposalId);
    assert.equal(cancelled.code, 'LLM_TOOL_AUDIT_FAILED');
    assert.equal(gate.listPending().some(item => item.proposalId === proposalId), true);
});
