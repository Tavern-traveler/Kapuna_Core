'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const ActionRegistry = require('../src/actions/action-registry');
const CommandRegistry = require('../src/commands/command-registry');
const PermissionManager = require('../src/security/permission-manager');
const LLMToolProposalValidator = require('../src/llm/tool-proposal-validator');
const LLMToolApprovalGate = require('../src/llm/tool-approval-gate');
const LLMToolRequestOrchestrator = require('../src/llm/tool-request-orchestrator');

function registerAction(registry, name, handler, permission = null) {
    const options = {
        inputSchema: {
            type: 'object',
            required: ['content'],
            properties: {
                content: { type: 'string', minLength: 1, maxLength: 200 }
            },
            additionalProperties: false
        }
    };
    if (permission) options.permission = permission;
    registry.register(name, 'Trust-boundary test action.', handler, options);
}

function createGate(actionRegistry, {
    auditLogger = () => undefined,
    approvalAuthorizer = async () => true,
    idGenerator = () => 'proposal-trust-boundary'
} = {}) {
    return new LLMToolApprovalGate({
        validator: new LLMToolProposalValidator(actionRegistry),
        actionRegistry,
        auditLogger,
        approvalAuthorizer,
        idGenerator
    });
}

function modelToolResponse(toolCalls) {
    return {
        success: true,
        result: {
            content: 'Mock response.',
            provider: 'mock',
            model: 'mock-model',
            usage: { inputTokens: 1, outputTokens: 1 },
            toolCalls,
            finishReason: 'tool_calls'
        }
    };
}

test('ActionRegistry rejects caller-selected assistant and system actor labels before execution', async () => {
    let executions = 0;
    const registry = new ActionRegistry();
    registerAction(registry, 'probe.action', async () => {
        executions += 1;
        return { executed: true };
    });

    for (const actor of ['assistant', 'system']) {
        const result = await registry.execute('probe.action', { content: 'probe' }, { actor });
        assert.equal(result.success, false);
        assert.equal(result.code, 'INVALID_INPUT');
    }

    assert.equal(executions, 0);
});

test('ActionRegistry does not let a caller-selected user label bypass a missing permission', async () => {
    let executions = 0;
    const registry = new ActionRegistry(new PermissionManager());
    registerAction(registry, 'protected.action', async () => {
        executions += 1;
        return { executed: true };
    }, 'memory.write');

    const result = await registry.execute(
        'protected.action',
        { content: 'attempt' },
        { actor: 'user' }
    );

    assert.equal(result.success, false);
    assert.equal(result.code, 'PERMISSION_DENIED');
    assert.equal(executions, 0);
});

test('CommandRegistry does not run a permission-protected handler without its permission', async () => {
    let executions = 0;
    const registry = new CommandRegistry(new PermissionManager());
    registry.register(
        'protected.command',
        'Trust-boundary test command.',
        async () => {
            executions += 1;
            return { executed: true };
        },
        { permission: 'memory.write' }
    );

    const result = await registry.execute('protected.command', {});

    assert.equal(result.success, false);
    assert.equal(result.code, 'PERMISSION_DENIED');
    assert.equal(executions, 0);
});

test('ToolRequestOrchestrator rejects a model proposal outside the host-declared allowlist', async () => {
    let writeExecutions = 0;
    const registry = new ActionRegistry();
    registerAction(registry, 'memory.read', async () => ({ read: true }));
    registerAction(registry, 'memory.write', async () => {
        writeExecutions += 1;
        return { written: true };
    });

    const gate = createGate(registry);
    const orchestrator = new LLMToolRequestOrchestrator({
        client: {
            complete: async () => modelToolResponse([{
                id: 'model-call-undeclared',
                name: 'memory.write',
                arguments: { content: 'untrusted proposal' }
            }])
        },
        actionRegistry: registry,
        approvalGate: gate,
        allowedActions: ['memory.read']
    });

    const result = await orchestrator.requestUserMessage('Do a write operation.');

    assert.equal(result.success, false);
    assert.match(result.message, /не был объявлен/);
    assert.equal(writeExecutions, 0);
    assert.equal(gate.listPending().length, 0);
});

test('LLMToolApprovalGate cannot be constructed without a trusted approvalAuthorizer', () => {
    let executions = 0;
    const registry = new ActionRegistry();
    registerAction(registry, 'memory.write', async () => {
        executions += 1;
        return { written: true };
    });

    assert.throws(() => new LLMToolApprovalGate({
        validator: new LLMToolProposalValidator(registry),
        actionRegistry: registry,
        auditLogger: () => undefined
    }), /approvalAuthorizer/);

    assert.equal(executions, 0);
});

test('an already used proposal ID cannot be approved or reused', async () => {
    let executions = 0;
    const registry = new ActionRegistry();
    registerAction(registry, 'memory.write', async () => {
        executions += 1;
        return { written: true };
    });
    const gate = createGate(registry, {
        idGenerator: () => 'proposal-replay-check'
    });
    const calls = [{
        id: 'model-call-once',
        name: 'memory.write',
        arguments: { content: 'one-time proposal' }
    }];
    const declaredTools = [{ name: 'memory.write' }];

    const prepared = gate.prepare(calls, declaredTools);
    assert.equal(prepared.success, true);
    const proposalId = prepared.result.proposals[0].proposalId;

    const approved = await gate.approve(proposalId);
    assert.equal(approved.success, true);

    const replay = await gate.approve(proposalId);
    assert.equal(replay.success, false);
    assert.equal(replay.code, 'LLM_TOOL_PROPOSAL_NOT_FOUND');

    const reusedId = gate.prepare(calls, declaredTools);
    assert.equal(reusedId.success, false);
    assert.equal(reusedId.code, 'INVALID_INPUT');
    assert.equal(executions, 1);
});

test('unknown permission identifiers are rejected on grant and check', () => {
    const permissions = new PermissionManager();

    assert.throws(
        () => permissions.grant('system.admin'),
        /не входит в доверенный каталог/
    );
    assert.throws(
        () => permissions.isAllowed('system.admin'),
        /не входит в доверенный каталог/
    );
    assert.throws(
        () => permissions.require('system.admin'),
        /не входит в доверенный каталог/
    );
});

test('approval audit failure blocks the action before its handler executes', async () => {
    let failApprovalAudit = false;
    let executions = 0;
    const registry = new ActionRegistry();
    registerAction(registry, 'memory.write', async () => {
        executions += 1;
        return { written: true };
    });
    const gate = createGate(registry, {
        auditLogger(event) {
            if (failApprovalAudit && event === 'llm.tool.proposal_approved') {
                throw new Error('audit storage unavailable');
            }
        }
    });

    const prepared = gate.prepare([{
        id: 'model-call-audit',
        name: 'memory.write',
        arguments: { content: 'must not run without approval audit' }
    }], [{ name: 'memory.write' }]);
    assert.equal(prepared.success, true);
    failApprovalAudit = true;

    const result = await gate.approve(prepared.result.proposals[0].proposalId);

    assert.equal(result.success, false);
    assert.equal(result.code, 'LLM_TOOL_AUDIT_FAILED');
    assert.equal(executions, 0);
    assert.equal(gate.listPending().length, 1);
});
