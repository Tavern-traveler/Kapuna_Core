'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { validateLLMConfig, DEFAULT_LLM_CONFIG } = require('../src/config/llm-config');
const LLMProviderRegistry = require('../src/llm/provider-registry');
const { LLMClient } = require('../src/llm/llm-client');
const MockLLMProvider = require('../src/llm/providers/mock-provider');
const OllamaProvider = require('../src/llm/providers/ollama-provider');
const { LLMProviderError } = require('../src/llm/provider-error');

function makeConfig(overrides = {}) {
    return validateLLMConfig({
        enabled: true,
        defaultProvider: 'mock',
        timeoutMs: 1000,
        maxInputChars: 10000,
        maxOutputChars: 10000,
        maxOutputTokens: 512,
        providers: { mock: { enabled: true } },
        ...overrides
    });
}

function makeClient(provider = new MockLLMProvider(), config = makeConfig(), name = 'mock') {
    const registry = new LLMProviderRegistry();
    registry.register(name, provider);
    return new LLMClient({ config, registry });
}

const validRequest = {
    messages: [
        { role: 'system', content: 'You are a test assistant.' },
        { role: 'user', content: 'Hello.' }
    ]
};

test('LLMClient status reports trusted provider/model configuration without network access', () => {
    let calls = 0;
    const registry = new LLMProviderRegistry();
    registry.register('ollama', new OllamaProvider({
        model: 'phi4-mini-local:latest',
        fetchImpl: async () => { calls += 1; throw new Error('status must not call Ollama'); }
    }));
    const config = makeConfig({
        defaultProvider: 'ollama',
        providers: {
            mock: { enabled: true },
            ollama: { enabled: true, model: 'phi4-mini-local:latest', baseUrl: 'http://127.0.0.1:11434' }
        }
    });
    const client = new LLMClient({ config, registry });
    const status = client.getStatus();
    assert.equal(status.enabled, true);
    assert.equal(status.state, 'configured');
    assert.equal(status.defaultProvider, 'ollama');
    assert.equal(status.providerEnabled, true);
    assert.equal(status.adapterRegistered, true);
    assert.equal(status.model, 'phi4-mini-local:latest');
    assert.equal(status.adapterCapabilities.toolCalling, true);
    assert.equal(status.modelToolCalling, 'not-verified');
    assert.equal(status.connection, 'not-checked');
    assert.equal(calls, 0);
});

test('disabled LLM never calls a registered provider', async () => {
    const provider = new MockLLMProvider();
    const client = makeClient(provider, validateLLMConfig(DEFAULT_LLM_CONFIG));

    const result = await client.complete(validRequest);

    assert.equal(result.success, false);
    assert.equal(result.code, 'LLM_DISABLED');
    assert.equal(provider.calls.length, 0);
});

test('mock completion returns a normalized provider-independent response', async () => {
    const provider = new MockLLMProvider({
        responses: [{
            content: 'Привет!',
            model: 'mock-model',
            finishReason: 'stop',
            usage: { inputTokens: 4, outputTokens: 2 }
        }]
    });
    const client = makeClient(provider);

    const result = await client.complete(validRequest);

    assert.equal(result.success, true);
    assert.equal(result.result.provider, 'mock');
    assert.equal(result.result.model, 'mock-model');
    assert.equal(result.result.content, 'Привет!');
    assert.deepEqual(result.result.toolCalls, []);
    assert.deepEqual(result.result.usage, { inputTokens: 4, outputTokens: 2 });
    assert.equal(provider.calls.length, 1);
});

test('provider can be selected explicitly only when configured and registered', async () => {
    const first = new MockLLMProvider({ defaultResponse: { content: 'first' } });
    const second = new MockLLMProvider({ defaultResponse: { content: 'second' } });
    const registry = new LLMProviderRegistry();
    registry.register('mock', first);
    registry.register('secondary', second);

    const config = makeConfig({
        providers: {
            mock: { enabled: true },
            secondary: { enabled: true }
        }
    });
    const client = new LLMClient({ config, registry });

    const result = await client.complete(validRequest, { provider: 'secondary' });

    assert.equal(result.success, true);
    assert.equal(result.result.provider, 'secondary');
    assert.equal(result.result.content, 'second');
    assert.equal(first.calls.length, 0);
    assert.equal(second.calls.length, 1);
});

test('unconfigured, disabled, and unregistered providers fail closed', async () => {
    const provider = new MockLLMProvider();
    const config = makeConfig({
        providers: {
            mock: { enabled: true },
            disabled: { enabled: false }
        }
    });
    const client = makeClient(provider, config);

    assert.equal((await client.complete(validRequest, { provider: 'missing' })).code,
        'LLM_PROVIDER_NOT_CONFIGURED');
    assert.equal((await client.complete(validRequest, { provider: 'disabled' })).code,
        'LLM_PROVIDER_DISABLED');
    assert.equal((await client.complete(validRequest, { provider: 'not-registered' })).code,
        'LLM_PROVIDER_NOT_CONFIGURED');
});

test('invalid requests and unknown fields are rejected', async () => {
    const client = makeClient();

    assert.equal((await client.complete({ messages: [] })).code, 'INVALID_INPUT');
    assert.equal((await client.complete({ ...validRequest, extra: true })).code, 'INVALID_INPUT');
    assert.equal((await client.complete({
        messages: [{ role: 'developer', content: 'bad role' }]
    })).code, 'INVALID_INPUT');
    assert.equal((await client.complete({
        messages: [{ role: 'user', content: 42 }]
    })).code, 'INVALID_INPUT');
});

test('input and output size limits are enforced', async () => {
    const inputClient = makeClient(new MockLLMProvider(), makeConfig({ maxInputChars: 5 }));
    assert.equal((await inputClient.complete(validRequest)).code, 'LLM_INPUT_TOO_LARGE');

    const outputClient = makeClient(
        new MockLLMProvider({ defaultResponse: { content: 'too long' } }),
        makeConfig({ maxOutputChars: 3 })
    );
    assert.equal((await outputClient.complete(validRequest)).code, 'LLM_OUTPUT_TOO_LARGE');
});

test('provider errors are mapped to stable result codes', async () => {
    const provider = new MockLLMProvider({
        error: new LLMProviderError('RATE_LIMITED', 'Rate limit')
    });
    const client = makeClient(provider);

    const result = await client.complete(validRequest);

    assert.equal(result.success, false);
    assert.equal(result.code, 'LLM_RATE_LIMITED');
    assert.equal(result.message, 'Rate limit');
});

test('provider tool-calling capability errors map to LLM_CAPABILITY_UNSUPPORTED', async () => {
    const provider = new MockLLMProvider({ error: new LLMProviderError('CAPABILITY_UNSUPPORTED', 'Модель не поддерживает tools.') });
    const client = makeClient(provider);
    const result = await client.complete({ ...validRequest, tools: [{
        name: 'memory.list', description: 'List memory.', inputSchema: { type: 'object', properties: {} }
    }] });
    assert.equal(result.success, false);
    assert.equal(result.code, 'LLM_CAPABILITY_UNSUPPORTED');
});

test('unknown provider errors are normalized', async () => {
    const provider = new MockLLMProvider({ error: new Error('network broke') });
    const client = makeClient(provider);

    const result = await client.complete(validRequest);

    assert.equal(result.success, false);
    assert.equal(result.code, 'LLM_REQUEST_FAILED');
});

test('timeout aborts a provider request that does not resolve', async () => {
    const provider = {
        capabilities: { chat: true },
        complete() {
            return new Promise(() => {});
        }
    };
    const client = makeClient(provider, makeConfig({ timeoutMs: 15 }));

    const result = await client.complete(validRequest);

    assert.equal(result.success, false);
    assert.equal(result.code, 'LLM_TIMEOUT');
});

test('caller cancellation aborts an in-flight provider request', async () => {
    const provider = {
        capabilities: { chat: true },
        complete(_request, { signal }) {
            return new Promise((resolve, reject) => {
                signal.addEventListener('abort', () => reject(signal.reason), { once: true });
            });
        }
    };
    const client = makeClient(provider);
    const controller = new AbortController();
    const pending = client.complete(validRequest, { signal: controller.signal });

    setTimeout(() => controller.abort(), 5);
    const result = await pending;

    assert.equal(result.success, false);
    assert.equal(result.code, 'LLM_ABORTED');
});

test('already-aborted signals prevent provider calls', async () => {
    const provider = new MockLLMProvider();
    const client = makeClient(provider);
    const controller = new AbortController();
    controller.abort();

    const result = await client.complete(validRequest, { signal: controller.signal });

    assert.equal(result.code, 'LLM_ABORTED');
    assert.equal(provider.calls.length, 0);
});

test('tool calls are returned as proposals and are not executed', async () => {
    const provider = new MockLLMProvider({
        responses: [{
            content: '',
            finishReason: 'tool_calls',
            toolCalls: [{
                id: 'call-1',
                name: 'memory.add',
                arguments: { content: 'untrusted proposal' }
            }]
        }]
    });
    const client = makeClient(provider);

    const result = await client.complete({
        ...validRequest,
        tools: [{
            name: 'memory.add',
            description: 'Propose a memory entry.',
            inputSchema: { type: 'object', properties: {} }
        }]
    });

    assert.equal(result.success, true);
    assert.equal(result.result.toolCalls.length, 1);
    assert.equal(result.result.toolCalls[0].name, 'memory.add');
    assert.equal(result.result.toolCalls[0].arguments.content, 'untrusted proposal');
    assert.equal(typeof client.executeToolCall, 'undefined');
});

test('LLMClient validates and forwards assistant tool-call and tool-result messages', async () => {
    const provider = new MockLLMProvider({ defaultResponse: { content: 'Продолжаю ответ.' } });
    const client = makeClient(provider);
    const result = await client.complete({
        tools: [{ name: 'memory.list', description: 'List memory.', inputSchema: { type: 'object', properties: {} } }],
        messages: [
            { role: 'assistant', content: '', toolCalls: [{ id: 'call-1', name: 'memory.list', arguments: { limit: 2 } }] },
            { role: 'tool', name: 'memory.list', toolCallId: 'call-1', content: '{"ok":true}' }
        ]
    });
    assert.equal(result.success, true);
    assert.deepEqual(provider.calls[0].messages[0].toolCalls, [{
        id: 'call-1', name: 'memory.list', arguments: { limit: 2 }
    }]);
    assert.equal(provider.calls[0].messages[1].toolCallId, 'call-1');
});

test('LLMClient allows a provider to reuse a completed tool-call ID in a later turn', async () => {
    const provider = new MockLLMProvider({ defaultResponse: { content: 'ok' } });
    const client = makeClient(provider);
    const result = await client.complete({
        tools: [{ name: 'memory.list', description: 'List memory.', inputSchema: { type: 'object', properties: {} } }],
        messages: [
            { role: 'assistant', content: '', toolCalls: [{ id: 'reused-id', name: 'memory.list', arguments: {} }] },
            { role: 'tool', name: 'memory.list', toolCallId: 'reused-id', content: '{"ok":true}' },
            { role: 'assistant', content: '', toolCalls: [{ id: 'reused-id', name: 'memory.list', arguments: {} }] },
            { role: 'tool', name: 'memory.list', toolCallId: 'reused-id', content: '{"ok":true}' }
        ]
    });
    assert.equal(result.success, true);
});

test('LLMClient rejects historical tool calls outside the current declared allowlist', async () => {
    const client = makeClient();
    const result = await client.complete({
        tools: [{ name: 'memory.recall', description: 'Recall memory.', inputSchema: { type: 'object', properties: {} } }],
        messages: [
            { role: 'assistant', content: '', toolCalls: [{ id: 'call-1', name: 'memory.delete', arguments: {} }] },
            { role: 'tool', name: 'memory.delete', toolCallId: 'call-1', content: '{"ok":true}' }
        ]
    });
    assert.equal(result.success, false);
    assert.equal(result.code, 'INVALID_INPUT');
});

test('LLMClient rejects tool-call metadata on non-assistant messages and tool IDs on non-tool messages', async () => {
    const client = makeClient();
    const invalidAssistant = await client.complete({ messages: [
        { role: 'user', content: 'bad', toolCalls: [{ id: 'call-1', name: 'memory.list', arguments: {} }] }
    ] });
    assert.equal(invalidAssistant.success, false);
    assert.equal(invalidAssistant.code, 'INVALID_INPUT');
    const invalidToolId = await client.complete({ messages: [
        { role: 'assistant', content: 'bad', toolCallId: 'call-1' }
    ] });
    assert.equal(invalidToolId.success, false);
    assert.equal(invalidToolId.code, 'INVALID_INPUT');
});

test('tool calls require provider capability and valid tool schemas', async () => {
    const provider = {
        capabilities: { chat: true, toolCalling: false },
        complete: async () => ({ content: 'ok' })
    };
    const client = makeClient(provider);

    const request = {
        ...validRequest,
        tools: [{
            name: 'memory.add',
            description: 'Propose a memory entry.',
            inputSchema: { type: 'object', properties: {} }
        }]
    };

    assert.equal((await client.complete(request)).code, 'LLM_CAPABILITY_UNSUPPORTED');
    assert.equal((await makeClient().complete({
        ...validRequest,
        tools: [{ name: 'bad', description: 'bad', inputSchema: [] }]
    })).code, 'INVALID_INPUT');
});

test('provider receives an immutable normalized request', async () => {
    let wasFrozen = false;
    const provider = {
        capabilities: { chat: true },
        complete: async request => {
            wasFrozen = Object.isFrozen(request) &&
                Object.isFrozen(request.messages) &&
                Object.isFrozen(request.messages[0]);
            assert.throws(() => {
                request.messages[0].content = 'changed';
            }, TypeError);
            return { content: 'ok' };
        }
    };
    const client = makeClient(provider);

    const result = await client.complete(validRequest);

    assert.equal(result.success, true);
    assert.equal(wasFrozen, true);
});

test('invalid provider responses are rejected', async () => {
    const provider = new MockLLMProvider({
        responses: [{ content: 'ok', unexpected: true }]
    });
    const result = await makeClient(provider).complete(validRequest);

    assert.equal(result.success, false);
    assert.equal(result.code, 'LLM_INVALID_RESPONSE');
});


test('tool calls for tools that were not declared in the request are rejected', async () => {
    const provider = new MockLLMProvider({
        responses: [{
            content: '',
            finishReason: 'tool_calls',
            toolCalls: [{
                id: 'call-unknown',
                name: 'system.shutdown',
                arguments: {}
            }]
        }]
    });
    const result = await makeClient(provider).complete(validRequest);

    assert.equal(result.success, false);
    assert.equal(result.code, 'LLM_INVALID_RESPONSE');
});


test('configured provider without a registered adapter is unavailable', async () => {
    const config = makeConfig({
        providers: {
            mock: { enabled: true },
            orphan: { enabled: true }
        }
    });
    const client = makeClient(new MockLLMProvider(), config);

    const result = await client.complete(validRequest, { provider: 'orphan' });

    assert.equal(result.success, false);
    assert.equal(result.code, 'LLM_PROVIDER_NOT_AVAILABLE');
});

test('duplicate tool call identifiers are rejected', async () => {
    const provider = new MockLLMProvider({
        responses: [{
            content: '',
            finishReason: 'tool_calls',
            toolCalls: [
                { id: 'same-id', name: 'memory.add', arguments: {} },
                { id: 'same-id', name: 'memory.add', arguments: {} }
            ]
        }]
    });
    const result = await makeClient(provider).complete({
        ...validRequest,
        tools: [{
            name: 'memory.add',
            description: 'Propose a memory entry.',
            inputSchema: { type: 'object', properties: {} }
        }]
    });

    assert.equal(result.success, false);
    assert.equal(result.code, 'LLM_INVALID_RESPONSE');
});


test('LLM client does not expose mutable configuration or registry fields', () => {
    const client = makeClient();

    assert.equal(client.config, undefined);
    assert.equal(client.registry, undefined);
});

test('provider adapters receive only a frozen normalized request and an internal abort signal', async () => {
    let capturedRequest;
    let capturedOptions;
    const provider = {
        capabilities: { chat: true, toolCalling: true },
        async complete(request, options) {
            capturedRequest = request;
            capturedOptions = options;
            assert.equal(Object.isFrozen(request), true);
            assert.equal(Object.isFrozen(request.messages), true);
            assert.equal(Object.isFrozen(request.messages[0]), true);
            assert.equal(Object.isFrozen(request.tools), true);
            assert.equal(Object.isFrozen(request.tools[0]), true);
            assert.equal(Object.isFrozen(request.tools[0].inputSchema), true);
            assert.deepEqual(Object.keys(options), ['signal']);
            assert.equal(typeof options.signal.addEventListener, 'function');
            assert.equal(Object.hasOwn(request, 'actionRegistry'), false);
            assert.equal(Object.hasOwn(request, 'permissionManager'), false);
            assert.equal(Object.hasOwn(request, 'memoryStore'), false);
            assert.equal(Object.hasOwn(options, 'approvalGate'), false);
            assert.throws(() => {
                request.messages[0].content = 'tampered';
            }, TypeError);
            return { content: 'isolated', finishReason: 'stop' };
        }
    };
    const client = makeClient(provider);
    const request = {
        messages: [{ role: 'user', content: 'hello' }],
        tools: [{
            name: 'memory.list',
            description: 'List memory',
            inputSchema: { type: 'object', properties: {} }
        }]
    };

    const result = await client.complete(request);

    assert.equal(result.success, true);
    assert.equal(result.result.content, 'isolated');
    assert.equal(capturedRequest.messages[0].content, 'hello');
    assert.equal(capturedOptions.signal.aborted, false);
});


test('configured output token budget is forwarded and cannot be exceeded', async () => {
    const captured = [];
    const provider = {
        capabilities: { chat: true, toolCalling: false },
        async complete(request) {
            captured.push(request.maxTokens);
            return {
                content: 'ok',
                toolCalls: [],
                finishReason: 'stop',
                usage: { inputTokens: 1, outputTokens: 1 },
                model: 'test-model'
            };
        }
    };
    const client = makeClient(provider, makeConfig({ maxOutputTokens: 256 }));

    const defaultResult = await client.complete(validRequest);
    assert.equal(defaultResult.success, true);
    assert.equal(captured[0], 256);

    const smallerResult = await client.complete({ ...validRequest, maxTokens: 64 });
    assert.equal(smallerResult.success, true);
    assert.equal(captured[1], 64);

    const oversizedResult = await client.complete({ ...validRequest, maxTokens: 257 });
    assert.equal(oversizedResult.success, false);
    assert.equal(oversizedResult.code, 'INVALID_INPUT');
    assert.equal(captured.length, 2);
});


test('LLMClient requires tool-result messages to name the matching originating tool', async () => {
    const provider = new MockLLMProvider({ defaultResponse: { content: 'ok' } });
    const client = makeClient(provider);

    const missingName = await client.complete({
        tools: [{ name: 'memory.list', description: 'List memory.', inputSchema: { type: 'object', properties: {} } }],
        messages: [
            { role: 'assistant', content: '', toolCalls: [{ id: 'call-name', name: 'memory.list', arguments: {} }] },
            { role: 'tool', toolCallId: 'call-name', content: '{"ok":true}' }
        ]
    });
    assert.equal(missingName.success, false);
    assert.equal(missingName.code, 'INVALID_INPUT');
    assert.match(missingName.message, /имя исходного инструмента/);
});


test('LLMClient rejects non-canonical provider identifier casing', async () => {
    const client = makeClient(new MockLLMProvider());
    const result = await client.complete(validRequest, { provider: 'Mock' });
    assert.equal(result.success, false);
    assert.equal(result.code, 'INVALID_INPUT');
});
