'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const ActionRegistry = require('../src/actions/action-registry');
const LLMToolRequestOrchestrator = require('../src/llm/tool-request-orchestrator');
const { ContextManager } = require('../src/llm/context-manager');
const PermissionManager = require('../src/security/permission-manager');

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

test('orchestrator derives one immutable allowlist for request and validation', async () => {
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
            return { success: true, result: { proposals: [{ proposalId: 'proposal-1', callId: 'call-1', name: 'memory.recall' }] } };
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
    assert.equal((await orchestrator.requestUserMessage('hello', { approvalPolicy: { readOnlyAutoApprove: { enabled: true, actions: ['memory.recall'] } } })).success, false);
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


test('orchestrator returns approved tool results to the model before producing the final answer', async () => {
    const requests = [];
    let responseIndex = 0;
    const responses = [
        successResponse([{ id: 'call-read', name: 'memory.recall', arguments: { query: 'Карина' } }]),
        successResponse([])
    ];
    const gate = {
        prepare(calls) {
            return { success: true, result: { proposals: calls.map(call => ({
                proposalId: `proposal-${call.id}`, callId: call.id, name: call.name
            })) } };
        }
    };
    const orchestrator = new LLMToolRequestOrchestrator({
        client: { async complete(request) { requests.push(request); return responses[responseIndex++]; } },
        actionRegistry: createRegistry(),
        approvalGate: gate,
        allowedActions: ['memory.recall']
    });

    const first = await orchestrator.requestUserMessage('Найди сведения о Карине.');
    assert.equal(first.success, true);
    assert.equal(first.result.proposals[0].proposalId, 'proposal-call-read');

    const continued = await orchestrator.resolveProposal('proposal-call-read', {
        approved: true, action: 'memory.recall', result: { entries: [{ content: 'Карина — помощник.' }] }
    });
    assert.equal(continued.success, true);
    assert.equal(continued.result.completed, true);
    assert.equal(continued.result.content, 'Карина подготовила ответ.');
    assert.equal(requests.length, 2);
    assert.deepEqual(requests[1].messages.at(-2), {
        role: 'assistant', content: 'Карина подготовила ответ.', toolCalls: [{ id: 'call-read', name: 'memory.recall', arguments: { query: 'Карина' } }]
    });
    assert.equal(requests[1].messages.at(-1).role, 'tool');
    assert.equal(requests[1].messages.at(-1).toolCallId, 'call-read');
    assert.match(requests[1].messages.at(-1).content, /Карина — помощник/);
});

test('orchestrator waits for every proposal in a multi-call batch before continuing', async () => {
    const requests = [];
    let responseIndex = 0;
    const responses = [
        successResponse([
            { id: 'call-a', name: 'memory.recall', arguments: { query: 'A' } },
            { id: 'call-b', name: 'memory.recall', arguments: { query: 'B' } }
        ]),
        successResponse([])
    ];
    const orchestrator = new LLMToolRequestOrchestrator({
        client: { async complete(request) { requests.push(request); return responses[responseIndex++]; } },
        actionRegistry: createRegistry(),
        approvalGate: { prepare: calls => ({ success: true, result: { proposals: calls.map(call => ({
            proposalId: `proposal-${call.id}`, callId: call.id, name: call.name
        })) } }) },
        allowedActions: ['memory.recall']
    });

    const first = await orchestrator.requestUserMessage('Найди два факта.');
    assert.equal(first.result.proposals.length, 2);
    const one = await orchestrator.resolveProposal('proposal-call-a', { approved: true, result: { value: 'A' } });
    assert.equal(one.success, true);
    assert.equal(one.result.completed, false);
    assert.equal(one.result.waitingForApprovals, 1);
    assert.equal(requests.length, 1);

    const two = await orchestrator.resolveProposal('proposal-call-b', { approved: false, rejected: true, message: 'Отказано' });
    assert.equal(two.success, true);
    assert.equal(two.result.completed, true);
    assert.equal(requests.length, 2);
    assert.equal(requests[1].messages.at(-3).toolCalls.length, 2);
    assert.match(requests[1].messages.at(-1).content, /Отказано/);
});


test('tool orchestrator includes trusted provider/model metadata in the model request', async () => {
    let sentRequest;
    const client = {
        getStatus: () => ({
            defaultProvider: 'ollama', model: 'phi4-mini-local:latest',
            adapterCapabilities: { chat: true, toolCalling: true }
        }),
        async complete(request) { sentRequest = request; return successResponse([]); }
    };
    const orchestrator = new LLMToolRequestOrchestrator({
        client,
        actionRegistry: createRegistry(),
        approvalGate: { prepare: () => { throw new Error('not expected'); } },
        allowedActions: ['memory.recall']
    });
    const result = await orchestrator.requestUserMessage('Кто ты?');
    assert.equal(result.success, true);
    assert.match(sentRequest.messages[1].content, /Provider adapter: ollama/);
    assert.match(sentRequest.messages[1].content, /Configured model identifier\/tag: phi4-mini-local:latest/);
    assert.match(sentRequest.messages[1].content, /Model developer: unknown/);
});

test('orchestrator replaces oversized tool results with a bounded safe notice', async () => {
    const requests = [];
    let index = 0;
    const responses = [successResponse([
        { id: 'large-result-call', name: 'memory.recall', arguments: { query: 'large' } }
    ]), successResponse([])];
    const orchestrator = new LLMToolRequestOrchestrator({
        client: { async complete(request) { requests.push(request); return responses[index++]; } },
        actionRegistry: createRegistry(),
        approvalGate: { prepare: calls => ({ success: true, result: { proposals: calls.map(call => ({
            proposalId: `proposal-${call.id}`, callId: call.id
        })) } }) },
        allowedActions: ['memory.recall']
    });
    const staged = await orchestrator.requestUserMessage('Прочитай большую запись.');
    assert.equal(staged.success, true);
    const continued = await orchestrator.resolveProposal('proposal-large-result-call', {
        approved: true,
        action: 'memory.recall',
        result: { content: 'X'.repeat(13000) }
    });
    assert.equal(continued.success, true);
    const toolResult = requests[1].messages.at(-1).content;
    assert.match(toolResult, /превышает лимит 12000 символов/);
    assert.doesNotMatch(toolResult, /X{100}/);
});


test('orchestrator rejects replay of a resolved proposal while its batch is still pending', async () => {
    const orchestrator = new LLMToolRequestOrchestrator({
        client: { complete: async () => successResponse([
            { id: 'call-a', name: 'memory.recall', arguments: { query: 'A' } },
            { id: 'call-b', name: 'memory.recall', arguments: { query: 'B' } }
        ]) },
        actionRegistry: createRegistry(),
        approvalGate: { prepare: calls => ({ success: true, result: { proposals: calls.map(call => ({
            proposalId: `proposal-${call.id}`, callId: call.id, name: call.name
        })) } }) },
        allowedActions: ['memory.recall']
    });

    const staged = await orchestrator.requestUserMessage('Найди два факта.');
    assert.equal(staged.success, true);
    const first = await orchestrator.resolveProposal('proposal-call-a', {
        approved: true, result: { value: 'A' }
    });
    assert.equal(first.success, true);
    assert.equal(first.result.completed, false);

    const replay = await orchestrator.resolveProposal('proposal-call-a', {
        approved: true, result: { value: 'A' }
    });
    assert.equal(replay.success, false);
    assert.equal(replay.code, 'LLM_TOOL_PROPOSAL_ALREADY_USED');
});

test('orchestrator retains a short replay tombstone after a batch completes', async () => {
    let index = 0;
    const orchestrator = new LLMToolRequestOrchestrator({
        client: { complete: async () => [
            successResponse([{ id: 'call-once', name: 'memory.recall', arguments: { query: 'once' } }]),
            successResponse([])
        ][index++] },
        actionRegistry: createRegistry(),
        approvalGate: { prepare: calls => ({ success: true, result: { proposals: calls.map(call => ({
            proposalId: `proposal-${call.id}`, callId: call.id, name: call.name
        })) } }) },
        allowedActions: ['memory.recall']
    });

    const staged = await orchestrator.requestUserMessage('Найди один факт.');
    assert.equal(staged.success, true);
    const completed = await orchestrator.resolveProposal('proposal-call-once', {
        approved: true, result: { value: 'once' }
    });
    assert.equal(completed.success, true);
    assert.equal(completed.result.completed, true);

    const replay = await orchestrator.resolveProposal('proposal-call-once', {
        approved: true, result: { value: 'once' }
    });
    assert.equal(replay.success, false);
    assert.equal(replay.code, 'LLM_TOOL_PROPOSAL_ALREADY_USED');
});


test('combined tool results stay within the batch size limit when early results are large', async () => {
    const requests = [];
    let index = 0;
    const responses = [successResponse([
        { id: 'call-large-a', name: 'memory.recall', arguments: { query: 'A' } },
        { id: 'call-large-b', name: 'memory.recall', arguments: { query: 'B' } }
    ]), successResponse([])];
    const orchestrator = new LLMToolRequestOrchestrator({
        client: { async complete(request) { requests.push(request); return responses[index++]; } },
        actionRegistry: createRegistry(),
        approvalGate: { prepare: calls => ({ success: true, result: { proposals: calls.map(call => ({
            proposalId: `proposal-${call.id}`, callId: call.id, name: call.name
        })) } }) },
        allowedActions: ['memory.recall']
    });

    const staged = await orchestrator.requestUserMessage('Прочитай две записи.');
    assert.equal(staged.success, true);
    const first = await orchestrator.resolveProposal('proposal-call-large-a', {
        approved: true, result: { content: 'A'.repeat(11900) }
    });
    assert.equal(first.success, true);
    assert.equal(first.result.completed, false);

    const second = await orchestrator.resolveProposal('proposal-call-large-b', {
        approved: true, result: { content: 'B'.repeat(1000) }
    });
    assert.equal(second.success, true);
    assert.equal(second.result.completed, true);

    const toolMessages = requests[1].messages.filter(message => message.role === 'tool');
    assert.equal(toolMessages.length, 2);
    assert.ok(toolMessages.reduce((total, message) => total + message.content.length, 0) <= 12000);
    assert.deepEqual(JSON.parse(toolMessages[1].content), { ok: false });
});


test('orchestrator applies ContextManager limits before sending tool-enabled requests', async () => {
    let clientCalls = 0;
    const orchestrator = new LLMToolRequestOrchestrator({
        client: { complete: async () => { clientCalls += 1; return successResponse([]); } },
        actionRegistry: createRegistry(),
        approvalGate: { prepare: () => ({ success: true, result: { proposals: [] } }) },
        allowedActions: ['memory.recall'],
        contextManager: new ContextManager({ limits: { maxMessages: 1 } })
    });

    const result = await orchestrator.requestUserMessage('Найди сведения о Карине.');
    assert.equal(result.success, false);
    assert.equal(result.code, 'LLM_INPUT_TOO_LARGE');
    assert.equal(clientCalls, 0);
});


test('orchestrator executes a host-policy-covered read-only proposal through the gate and continues the model turn', async () => {
    const LLMToolProposalValidator = require('../src/llm/tool-proposal-validator');
    const LLMToolApprovalGate = require('../src/llm/tool-approval-gate');
    let executions = 0;
    let clientCalls = 0;
    const events = [];
    const registry = new ActionRegistry(new PermissionManager(['memory.read']), {});
    registry.register('memory.recall', 'Read-only memory recall.', async ({ input, context }) => {
        executions += 1;
        return { query: input.query, actor: context.actor };
    }, {
        permission: 'memory.read',
        inputSchema: { type: 'object', required: ['query'], properties: { query: { type: 'string', minLength: 1 } }, additionalProperties: false }
    });
    const gate = new LLMToolApprovalGate({
        validator: new LLMToolProposalValidator(registry),
        actionRegistry: registry,
        auditLogger: (event, details) => events.push({ event, details }),
        approvalAuthorizer: async () => { throw new Error('policy path must not ask for human confirmation'); },
        approvalPolicy: { readOnlyAutoApprove: { enabled: true, actions: ['memory.recall'] } },
        idGenerator: () => 'policy-proposal-1'
    });
    const orchestrator = new LLMToolRequestOrchestrator({
        client: { complete: async () => {
            clientCalls += 1;
            return clientCalls === 1
                ? successResponse([{ id: 'policy-call-1', name: 'memory.recall', arguments: { query: 'exact query' } }])
                : successResponse([]);
        } },
        actionRegistry: registry,
        approvalGate: gate,
        allowedActions: ['memory.recall']
    });
    const result = await orchestrator.requestUserMessage('Найди сведения.');
    assert.equal(result.success, true);
    assert.equal(result.result.content, 'Карина подготовила ответ.');
    assert.equal(result.result.awaitingApproval, false);
    assert.equal(executions, 1);
    assert.equal(clientCalls, 2);
    assert.equal(events.filter(item => item.event === 'llm.tool.proposal_policy_approved').length, 1);
    assert.deepEqual(events.find(item => item.event === 'llm.tool.proposal_policy_approved').details.arguments, { query: 'exact query' });
});


test('orchestrator bounds consecutive automatic policy rounds and returns later proposals for explicit confirmation', async () => {
    const LLMToolProposalValidator = require('../src/llm/tool-proposal-validator');
    const LLMToolApprovalGate = require('../src/llm/tool-approval-gate');
    const registry = new ActionRegistry(new PermissionManager(['memory.read']), {});
    let executions = 0;
    let calls = 0;
    let proposalIds = 0;
    registry.register('memory.recall', 'Read-only memory recall.', async () => { executions += 1; return { read: true }; }, {
        permission: 'memory.read',
        inputSchema: { type: 'object', required: ['query'], properties: { query: { type: 'string' } }, additionalProperties: false }
    });
    const gate = new LLMToolApprovalGate({
        validator: new LLMToolProposalValidator(registry),
        actionRegistry: registry,
        auditLogger: () => undefined,
        approvalAuthorizer: async () => true,
        approvalPolicy: { readOnlyAutoApprove: { enabled: true, actions: ['memory.recall'] } },
        idGenerator: () => `policy-round-${++proposalIds}`
    });
    const orchestrator = new LLMToolRequestOrchestrator({
        client: { complete: async () => {
            calls += 1;
            return successResponse([{ id: `round-call-${calls}`, name: 'memory.recall', arguments: { query: 'again' } }]);
        } },
        actionRegistry: registry,
        approvalGate: gate,
        allowedActions: ['memory.recall']
    });
    const result = await orchestrator.requestUserMessage('Read repeatedly.');
    assert.equal(result.success, true);
    assert.equal(executions, 8);
    assert.equal(calls, 9);
    assert.equal(result.result.awaitingApproval, true);
    assert.equal(result.result.proposals.length, 1);
    assert.equal(gate.listPending().length, 1);
});
