'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const ActionRegistry = require('../src/actions/action-registry');
const LLMToolRequestOrchestrator = require('../src/llm/tool-request-orchestrator');

function createRegistry() {
    const registry = new ActionRegistry(null, {});
    registry.register('memory.recall', 'Read-only memory recall.', async () => {
        throw new Error('The action handler must not run while staging.');
    }, {
        permission: 'memory.read',
        inputSchema: {
            type: 'object',
            required: ['query'],
            properties: { query: { type: 'string', minLength: 1 } },
            additionalProperties: false
        }
    });
    registry.register('memory.write', 'Write memory.', async () => 'written', {
        permission: 'memory.write',
        inputSchema: {
            type: 'object',
            required: ['content'],
            properties: { content: { type: 'string', minLength: 1 } },
            additionalProperties: false
        }
    });
    return registry;
}

function successResponse(toolCalls = []) {
    return {
        success: true,
        result: {
            content: 'Карина подготовила ответ.',
            provider: 'mock',
            model: 'mock-model',
            usage: { inputTokens: 1, outputTokens: 1 },
            toolCalls,
            finishReason: toolCalls.length ? 'tool_calls' : 'stop'
        }
    };
}

test('orchestrator derives one immutable read-only allowlist for request and validation', async () => {
    let sentRequest;
    let stagedTools;
    let stagedCalls;
    const client = {
        async complete(request) {
            sentRequest = request;
            return successResponse([{ id: 'call-1', name: 'memory.recall', arguments: { query: 'Карина' } }]);
        }
    };
    const gate = {
        prepare(calls, tools) {
            stagedCalls = calls;
            stagedTools = tools;
            return { success: true, result: { proposals: [{ proposalId: 'proposal-1', name: 'memory.recall' }] } };
        }
    };
    const orchestrator = new LLMToolRequestOrchestrator({
        client,
        actionRegistry: createRegistry(),
        approvalGate: gate,
        allowedActions: ['memory.recall']
    });

    const result = await orchestrator.requestUserMessage('Найди сведения о Карине.');

    assert.equal(result.success, true);
    assert.deepEqual(sentRequest.tools.map(tool => tool.name), ['memory.recall']);
    assert.equal(Object.isFrozen(sentRequest.tools), true);
    assert.equal(Object.isFrozen(sentRequest.tools[0]), true);
    assert.strictEqual(stagedTools, sentRequest.tools);
    assert.deepEqual(stagedCalls, [{ id: 'call-1', name: 'memory.recall', arguments: { query: 'Карина' } }]);
    assert.equal(result.result.proposals[0].proposalId, 'proposal-1');
    assert.equal(sentRequest.messages[0].role, 'system');
    assert.match(sentRequest.messages[0].content, /отдельного подтверждения/);
    assert.deepEqual(sentRequest.messages[1], { role: 'user', content: 'Найди сведения о Карине.' });
});

test('orchestrator never stages or executes an action when model returns text only', async () => {
    let prepareCalls = 0;
    const orchestrator = new LLMToolRequestOrchestrator({
        client: { complete: async () => successResponse([]) },
        actionRegistry: createRegistry(),
        approvalGate: { prepare: () => { prepareCalls += 1; return { success: true, result: { proposals: [] } }; } },
        allowedActions: ['memory.recall']
    });

    const result = await orchestrator.requestUserMessage('Привет.');
    assert.equal(result.success, true);
    assert.deepEqual(result.result.proposals, []);
    assert.equal(prepareCalls, 0);
});

test('caller cannot provide messages, tools, system prompt or arbitrary allowlist', async () => {
    const orchestrator = new LLMToolRequestOrchestrator({
        client: { complete: async () => successResponse([]) },
        actionRegistry: createRegistry(),
        approvalGate: { prepare: () => ({ success: true, result: { proposals: [] } }) },
        allowedActions: ['memory.recall']
    });

    assert.equal((await orchestrator.requestUserMessage({ messages: [], tools: [{ name: 'memory.write' }] })).success, false);
    assert.equal((await orchestrator.requestUserMessage('hello', { tools: [] })).success, false);
    assert.equal((await orchestrator.requestUserMessage('hello', { provider: 'mock', systemPrompt: 'attacker override' })).success, false);
    assert.equal((await orchestrator.requestUserMessage('   ')).success, false);
});

test('orchestrator rejects an allowlist entry without a registered schema', async () => {
    const orchestrator = new LLMToolRequestOrchestrator({
        client: { complete: async () => successResponse([]) },
        actionRegistry: createRegistry(),
        approvalGate: { prepare: () => ({ success: true, result: { proposals: [] } }) },
        allowedActions: ['missing.action']
    });
    const result = await orchestrator.requestUserMessage('hello');
    assert.equal(result.success, false);
    assert.match(result.message, /Неизвестное действие/);
});

test('gate validation failure is returned without execution', async () => {
    const orchestrator = new LLMToolRequestOrchestrator({
        client: { complete: async () => successResponse([{ id: 'call-1', name: 'memory.write', arguments: { content: 'x' } }]) },
        actionRegistry: createRegistry(),
        approvalGate: { prepare: () => ({ success: false, code: 'INVALID_INPUT', message: 'not allowed' }) },
        allowedActions: ['memory.recall']
    });
    const result = await orchestrator.requestUserMessage('Запиши это.');
    assert.equal(result.success, false);
    assert.equal(result.message, 'not allowed');
});

test('real approval gate keeps model tool call pending until CLI approval', async () => {
    const LLMToolProposalValidator = require('../src/llm/tool-proposal-validator');
    const LLMToolApprovalGate = require('../src/llm/tool-approval-gate');
    const createCliApprovalBridge = require('../src/llm/cli-approval-bridge');

    let executions = 0;
    const registry = new ActionRegistry(null, {});
    registry.register('memory.lookup', 'Read-only lookup used in approval test.', async ({ input }) => {
        executions += 1;
        return { query: input.query };
    }, {
        inputSchema: {
            type: 'object',
            required: ['query'],
            properties: { query: { type: 'string', minLength: 1 } },
            additionalProperties: false
        }
    });

    const bridge = createCliApprovalBridge();
    const gate = new LLMToolApprovalGate({
        validator: new LLMToolProposalValidator(registry),
        actionRegistry: registry,
        auditLogger: () => undefined,
        approvalAuthorizer: bridge.approvalAuthorizer,
        idGenerator: () => 'proposal-approval-test'
    });
    bridge.attach(gate);

    const orchestrator = new LLMToolRequestOrchestrator({
        client: {
            complete: async () => successResponse([
                { id: 'call-approval-test', name: 'memory.lookup', arguments: { query: 'Карина' } }
            ])
        },
        actionRegistry: registry,
        approvalGate: gate,
        allowedActions: ['memory.lookup']
    });

    const response = await orchestrator.requestUserMessage('Найди сведения о Карине.');
    assert.equal(response.success, true);
    assert.equal(response.result.proposals.length, 1);
    assert.equal(executions, 0);
    assert.equal(bridge.listPending().length, 1);

    const execution = await bridge.approveFromCli('proposal-approval-test');
    assert.equal(execution.success, true);
    assert.equal(executions, 1);
    assert.equal(bridge.listPending().length, 0);

    const replay = await bridge.approveFromCli('proposal-approval-test');
    assert.equal(replay.success, false);
    assert.equal(executions, 1);
});

test('ActionRegistry converts internal validation rules into provider-compatible JSON Schema', () => {
    const registry = new ActionRegistry(null, {});
    registry.register('memory.lookup', 'lookup', async () => null, {
        inputSchema: {
            type: 'object',
            required: ['query'],
            properties: {
                query: { type: 'string', minLength: 0, nonEmpty: true },
                limit: { type: 'integer', min: 1, max: 50 }
            },
            additionalProperties: false
        }
    });

    const [tool] = registry.getToolDefinitions(['memory.lookup']);
    assert.deepEqual(tool.inputSchema, {
        type: 'object',
        properties: {
            query: { type: 'string', minLength: 1 },
            limit: { type: 'integer', minimum: 1, maximum: 50 }
        },
        required: ['query'],
        additionalProperties: false
    });
});

test('orchestrator converts unexpected gate exceptions into a structured failure', async () => {
    const orchestrator = new LLMToolRequestOrchestrator({
        client: { complete: async () => successResponse([{ id: 'call-1', name: 'memory.recall', arguments: { query: 'Карина' } }]) },
        actionRegistry: createRegistry(),
        approvalGate: { prepare: () => { throw new Error('gate fault'); } },
        allowedActions: ['memory.recall']
    });
    const result = await orchestrator.requestUserMessage('Найди Карину.');
    assert.equal(result.success, false);
    assert.equal(result.code, 'LLM_INVALID_RESPONSE');
    assert.equal(result.message, 'gate fault');
});
