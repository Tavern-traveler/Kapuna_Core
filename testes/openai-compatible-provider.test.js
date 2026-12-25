'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const OpenAICompatibleProvider = require('../src/llm/providers/openai-compatible-provider');
const { LLMProviderError } = require('../src/llm/provider-error');

function response(body, { status = 200 } = {}) {
    return {
        ok: status >= 200 && status < 300,
        status,
        async text() { return typeof body === 'string' ? body : JSON.stringify(body); }
    };
}

function success(overrides = {}) {
    return {
        id: 'chatcmpl-test',
        model: 'test-model',
        choices: [{
            index: 0,
            message: { role: 'assistant', content: 'Ответ модели' },
            finish_reason: 'stop'
        }],
        usage: { prompt_tokens: 17, completion_tokens: 9 },
        ...overrides
    };
}

function request(overrides = {}) {
    return {
        messages: [
            { role: 'system', content: 'Be honest.' },
            { role: 'user', content: 'Hello.' }
        ],
        tools: [],
        model: null,
        temperature: null,
        maxTokens: null,
        ...overrides
    };
}

test('OpenAI-compatible provider declares chat and tool-calling support without a startup request', () => {
    let calls = 0;
    const provider = new OpenAICompatibleProvider({
        model: 'local-model',
        fetchImpl: async () => { calls += 1; return response(success()); }
    });
    assert.deepEqual(provider.capabilities, { chat: true, toolCalling: true });
    assert.equal(calls, 0);
});

test('OpenAI-compatible provider sends normalized chat request and parses response', async () => {
    let captured;
    const provider = new OpenAICompatibleProvider({
        model: 'ministral-3.8b',
        baseUrl: 'http://127.0.0.1:1234/v1/',
        fetchImpl: async (url, options) => {
            captured = { url, options, body: JSON.parse(options.body) };
            return response(success({ model: 'ministral-3.8b' }));
        }
    });

    const result = await provider.complete(request({ temperature: 0.4, maxTokens: 256 }));
    assert.equal(captured.url, 'http://127.0.0.1:1234/v1/chat/completions');
    assert.equal(captured.options.method, 'POST');
    assert.equal(captured.options.redirect, 'error');
    assert.equal(captured.body.model, 'ministral-3.8b');
    assert.equal(captured.body.stream, false);
    assert.equal(captured.body.temperature, 0.4);
    assert.equal(captured.body.max_tokens, 256);
    assert.deepEqual(result, {
        content: 'Ответ модели',
        toolCalls: [],
        finishReason: 'stop',
        usage: { inputTokens: 17, outputTokens: 9 },
        model: 'ministral-3.8b'
    });
});

test('provider serializes assistant tool calls and tool results for a follow-up turn', async () => {
    let payload;
    const provider = new OpenAICompatibleProvider({
        model: 'model',
        fetchImpl: async (_url, options) => {
            payload = JSON.parse(options.body);
            return response(success());
        }
    });
    await provider.complete(request({ messages: [
        { role: 'assistant', content: '', toolCalls: [{ id: 'call-1', name: 'memory.list', arguments: { limit: 3 } }] },
        { role: 'tool', name: 'memory.list', toolCallId: 'call-1', content: '{"ok":true}' }
    ] }));
    assert.deepEqual(payload.messages, [
        { role: 'assistant', content: '', tool_calls: [{
            id: 'call-1', type: 'function', function: { name: 'memory.list', arguments: '{"limit":3}' }
        }] },
        { role: 'tool', content: '{"ok":true}', name: 'memory.list', tool_call_id: 'call-1' }
    ]);
});

test('provider uses only the configured model and refuses request-side model override', async () => {
    let calls = 0;
    const provider = new OpenAICompatibleProvider({ model: 'trusted-model', fetchImpl: async () => {
        calls += 1;
        return response(success());
    }});
    await assert.rejects(provider.complete(request({ model: 'other-model' })), /доверенной конфигурац/);
    assert.equal(calls, 0);
});

test('provider refuses to call endpoint without a configured model', async () => {
    let calls = 0;
    const provider = new OpenAICompatibleProvider({ fetchImpl: async () => {
        calls += 1;
        return response(success());
    }});
    await assert.rejects(provider.complete(request()), /необходимо указать имя модели/);
    assert.equal(calls, 0);
});

test('provider sends OpenAI function tools and normalizes returned tool calls', async () => {
    let payload;
    const provider = new OpenAICompatibleProvider({
        model: 'model',
        fetchImpl: async (_url, options) => {
            payload = JSON.parse(options.body);
            return response(success({ choices: [{
                message: { role: 'assistant', content: null, tool_calls: [{
                    id: 'call_1', type: 'function',
                    function: { name: 'memory.list', arguments: '{"limit":5}' }
                }] },
                finish_reason: 'tool_calls'
            }] }));
        }
    });
    const result = await provider.complete(request({ tools: [{
        name: 'memory.list', description: 'List memory.',
        inputSchema: { type: 'object', properties: {}, additionalProperties: false }
    }] }));
    assert.deepEqual(payload.tools, [{ type: 'function', function: {
        name: 'memory.list', description: 'List memory.',
        parameters: { type: 'object', properties: {}, additionalProperties: false }
    }}]);
    assert.deepEqual(result.toolCalls, [{ id: 'call_1', name: 'memory.list', arguments: { limit: 5 } }]);
    assert.equal(result.finishReason, 'tool_calls');
    assert.equal(result.content, '');
});

test('provider maps endpoint rejection of tool calling to capability unsupported', async () => {
    const provider = new OpenAICompatibleProvider({
        model: 'text-only-model',
        fetchImpl: async () => response({ error: { message: 'This model does not support tools' } }, { status: 400 })
    });
    await assert.rejects(provider.complete(request({ tools: [{
        name: 'memory.list', description: 'List', inputSchema: { type: 'object' }
    }] })), error => error instanceof LLMProviderError && error.code === 'CAPABILITY_UNSUPPORTED');
});

test('provider accepts secure remote HTTPS and loopback HTTP only', () => {
    assert.doesNotThrow(() => new OpenAICompatibleProvider({ baseUrl: 'https://api.example.test/v1' }));
    for (const baseUrl of [
        'http://example.test/v1',
        'http://localhost:1234/v1',
        'ftp://127.0.0.1/v1',
        'https://user:pass@example.test/v1',
        'https://example.test/v1?token=secret',
        'https://example.test/v1#fragment'
    ]) {
        assert.throws(() => new OpenAICompatibleProvider({ baseUrl }), /HTTPS либо локальный loopback/);
    }
});

test('API key is read from the named environment variable and never from config text', async () => {
    let headers;
    const provider = new OpenAICompatibleProvider({
        model: 'remote-model',
        baseUrl: 'https://api.example.test/v1',
        apiKeyEnv: 'KARINA_TEST_API_KEY',
        env: { KARINA_TEST_API_KEY: 'test-secret' },
        fetchImpl: async (_url, options) => {
            headers = options.headers;
            return response(success());
        }
    });
    await provider.complete(request());
    assert.equal(headers.authorization, 'Bearer test-secret');

    const missingKey = new OpenAICompatibleProvider({
        model: 'remote-model', apiKeyEnv: 'MISSING_KEY', env: {},
        fetchImpl: async () => { throw new Error('must not call'); }
    });
    await assert.rejects(missingKey.complete(request()), error =>
        error instanceof LLMProviderError && error.code === 'AUTHENTICATION_FAILED');
});

test('provider maps HTTP authentication, rate limit, context and unavailable errors', async () => {
    for (const [status, code] of [[401, 'AUTHENTICATION_FAILED'], [429, 'RATE_LIMITED'], [500, 'PROVIDER_UNAVAILABLE']]) {
        const provider = new OpenAICompatibleProvider({
            model: 'model', fetchImpl: async () => response({ error: { message: 'busy' } }, { status })
        });
        await assert.rejects(provider.complete(request()), error =>
            error instanceof LLMProviderError && error.code === code);
    }
    const contextProvider = new OpenAICompatibleProvider({
        model: 'model', fetchImpl: async () => response({ error: { message: 'prompt context length exceeded' } }, { status: 400 })
    });
    await assert.rejects(contextProvider.complete(request()), error =>
        error instanceof LLMProviderError && error.code === 'CONTEXT_OVERFLOW');
});

test('provider rejects malformed JSON, empty content and invalid token usage', async () => {
    const malformed = new OpenAICompatibleProvider({ model: 'model', fetchImpl: async () => response('{broken') });
    await assert.rejects(malformed.complete(request()), error => error.code === 'INVALID_RESPONSE');

    const empty = new OpenAICompatibleProvider({ model: 'model', fetchImpl: async () => response(success({
        choices: [{ message: { role: 'assistant', content: '  ' }, finish_reason: 'stop' }]
    })) });
    await assert.rejects(empty.complete(request()), error => error.code === 'INVALID_RESPONSE');

    const badUsage = new OpenAICompatibleProvider({ model: 'model', fetchImpl: async () => response(success({
        usage: { prompt_tokens: -1, completion_tokens: 1 }
    })) });
    await assert.rejects(badUsage.complete(request()), error => error.code === 'INVALID_RESPONSE');
});

test('provider forwards abort signal and maps pre-aborted requests', async () => {
    const controller = new AbortController();
    controller.abort();
    const provider = new OpenAICompatibleProvider({ model: 'model' });
    await assert.rejects(provider.complete(request(), { signal: controller.signal }), error =>
        error instanceof LLMProviderError && error.code === 'ABORTED');
});

test('provider stops reading an oversized streamed HTTP response', async () => {
    let cancelled = false;
    const reader = {
        async read() { return { done: false, value: new Uint8Array(2_000_001) }; },
        async cancel() { cancelled = true; },
        releaseLock() {}
    };
    const provider = new OpenAICompatibleProvider({
        model: 'model',
        fetchImpl: async () => ({ ok: true, status: 200, body: { getReader: () => reader } })
    });
    await assert.rejects(provider.complete(request()), error =>
        error instanceof LLMProviderError && error.code === 'INVALID_RESPONSE');
    assert.equal(cancelled, true);
});

test('provider forwards an active AbortSignal to fetch and maps in-flight cancellation', async () => {
    const controller = new AbortController();
    let capturedSignal;
    const provider = new OpenAICompatibleProvider({
        model: 'model',
        fetchImpl: async (_url, options) => {
            capturedSignal = options.signal;
            return new Promise((_resolve, reject) => {
                options.signal.addEventListener('abort', () => {
                    const error = new Error('aborted');
                    error.name = 'AbortError';
                    reject(error);
                }, { once: true });
            });
        }
    });

    const pending = provider.complete(request(), { signal: controller.signal });

    assert.strictEqual(capturedSignal, controller.signal);
    controller.abort();

    await assert.rejects(
        pending,
        error => error instanceof LLMProviderError && error.code === 'ABORTED'
    );
});
