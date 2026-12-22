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
    handler = async ({ input, context }) => ({ content: input.content, actor: context.actor })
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
        idGenerator: idGenerator || (() => `proposal-${++nextId}`)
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
