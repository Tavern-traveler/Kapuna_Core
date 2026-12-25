'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const OllamaProvider = require('../src/llm/providers/ollama-provider');
const { LLMProviderError } = require('../src/llm/provider-error');

function makeResponse(body, { status = 200, ok = status >= 200 && status < 300 } = {}) {
    return {
        ok,
        status,
        async text() {
            return typeof body === 'string' ? body : JSON.stringify(body);
        }
    };
}

function validResponse(overrides = {}) {
    return {
        model: 'karina-test-model',
        message: {
            role: 'assistant',
            content: 'Привет!'
        },
        done_reason: 'stop',
        done: true,
        prompt_eval_count: 21,
        eval_count: 8,
        ...overrides
    };
}

test('Ollama adapter declares chat and native tool-calling support without a startup request', () => {
    let calls = 0;
    const provider = new OllamaProvider({
        model: 'karina-test-model',
        fetchImpl: async () => {
            calls += 1;
            return makeResponse(validResponse());
        }
    });

    assert.deepEqual(provider.capabilities, { chat: true, toolCalling: true });
    assert.equal(calls, 0);
});

test('Ollama adapter sends a non-streaming chat request and normalizes its response', async () => {
    let captured;
    const provider = new OllamaProvider({
        model: 'karina-test-model',
        fetchImpl: async (url, options) => {
            captured = { url, options, body: JSON.parse(options.body) };
            return makeResponse(validResponse());
        }
    });

    const result = await provider.complete({
        messages: [
            { role: 'system', content: 'Будь честной.' },
            { role: 'user', content: 'Привет.' }
        ],
        tools: [],
        model: null,
        temperature: null,
        maxTokens: null
    });

    assert.equal(captured.url, 'http://127.0.0.1:11434/api/chat');
    assert.equal(captured.options.method, 'POST');
    assert.equal(captured.options.headers['content-type'], 'application/json');
    assert.equal(captured.body.model, 'karina-test-model');
    assert.equal(captured.body.stream, false);
    assert.deepEqual(captured.body.messages, [
        { role: 'system', content: 'Будь честной.' },
        { role: 'user', content: 'Привет.' }
    ]);
    assert.equal(result.content, 'Привет!');
    assert.deepEqual(result.toolCalls, []);
    assert.equal(result.finishReason, 'stop');
    assert.deepEqual(result.usage, { inputTokens: 21, outputTokens: 8 });
    assert.equal(result.model, 'karina-test-model');
});

test('Ollama adapter serializes assistant tool calls and tool results for a follow-up turn', async () => {
    let payload;
    const provider = new OllamaProvider({
        model: 'karina-test-model',
        fetchImpl: async (_url, options) => {
            payload = JSON.parse(options.body);
            return makeResponse(validResponse());
        }
    });
    await provider.complete({
        messages: [
            { role: 'assistant', content: '', toolCalls: [{ id: 'call-1', name: 'memory.list', arguments: { limit: 3 } }] },
            { role: 'tool', content: '{"ok":true}', name: 'memory.list', toolCallId: 'call-1' }
        ],
        tools: [], model: null, temperature: null, maxTokens: null
    });
    assert.deepEqual(payload.messages, [
        { role: 'assistant', content: '', tool_calls: [{
            id: 'call-1', type: 'function', function: { name: 'memory.list', arguments: { limit: 3 } }
        }] },
        { role: 'tool', content: '{"ok":true}', tool_name: 'memory.list' }
    ]);
});

test('Ollama adapter maps temperature and maxTokens to Ollama options', async () => {
    let payload;
    const provider = new OllamaProvider({
        model: 'karina-test-model',
        fetchImpl: async (_url, options) => {
            payload = JSON.parse(options.body);
            return makeResponse(validResponse());
        }
    });

    await provider.complete({
        messages: [{ role: 'user', content: 'Тест' }],
        tools: [],
        model: 'karina-test-model',
        temperature: 0.3,
        maxTokens: 256
    });

    assert.equal(payload.model, 'karina-test-model');
    assert.deepEqual(payload.options, { temperature: 0.3, num_predict: 256 });
});

test('Ollama adapter refuses to send a request without a configured model', async () => {
    let calls = 0;
    const provider = new OllamaProvider({
        fetchImpl: async () => {
            calls += 1;
            return makeResponse(validResponse());
        }
    });

    await assert.rejects(
        provider.complete({ messages: [{ role: 'user', content: 'Тест' }], tools: [] }),
        /необходимо указать имя установленной модели/
    );
    assert.equal(calls, 0);
});

test('Ollama adapter sends function tools using the native /api/chat schema', async () => {
    let payload;
    const provider = new OllamaProvider({
        model: 'karina-test-model',
        fetchImpl: async (_url, options) => {
            payload = JSON.parse(options.body);
            return makeResponse(validResponse());
        }
    });
    await provider.complete({
        messages: [{ role: 'user', content: 'Найди память.' }],
        tools: [{ name: 'memory.list', description: 'List memory.', inputSchema: { type: 'object', properties: {}, additionalProperties: false } }]
    });
    assert.deepEqual(payload.tools, [{
        type: 'function',
        function: { name: 'memory.list', description: 'List memory.', parameters: { type: 'object', properties: {}, additionalProperties: false } }
    }]);
});

test('Ollama adapter only accepts a local loopback HTTP endpoint', () => {
    for (const baseUrl of [
        'https://127.0.0.1:11434',
        'http://example.com:11434',
        'http://localhost:11434',
        'http://127.0.0.1:11434/proxy',
        'http://user:pass@127.0.0.1:11434'
    ]) {
        assert.throws(() => new OllamaProvider({ baseUrl }), /только на локальный loopback/);
    }
});

test('Ollama adapter maps a missing model or server endpoint to provider unavailable', async () => {
    const provider = new OllamaProvider({
        model: 'missing-model',
        fetchImpl: async () => makeResponse({ error: 'model not found' }, { status: 404 })
    });

    await assert.rejects(
        provider.complete({ messages: [{ role: 'user', content: 'Тест' }], tools: [] }),
        error => error instanceof LLMProviderError && error.code === 'PROVIDER_UNAVAILABLE'
    );
});

test('Ollama adapter maps HTTP rate limits', async () => {
    const provider = new OllamaProvider({
        model: 'karina-test-model',
        fetchImpl: async () => makeResponse({ error: 'busy' }, { status: 429 })
    });

    await assert.rejects(
        provider.complete({ messages: [{ role: 'user', content: 'Тест' }], tools: [] }),
        error => error instanceof LLMProviderError && error.code === 'RATE_LIMITED' && error.retryable
    );
});

test('Ollama adapter maps network connection failures without leaking low-level details', async () => {
    const provider = new OllamaProvider({
        model: 'karina-test-model',
        fetchImpl: async () => {
            throw new TypeError('fetch failed: ECONNREFUSED 127.0.0.1');
        }
    });

    await assert.rejects(
        provider.complete({ messages: [{ role: 'user', content: 'Тест' }], tools: [] }),
        error => error instanceof LLMProviderError &&
            error.code === 'PROVIDER_UNAVAILABLE' &&
            /Локальный Ollama endpoint недоступен/.test(error.message)
    );
});

test('Ollama adapter maps abort signals', async () => {
    const controller = new AbortController();
    controller.abort();
    const provider = new OllamaProvider({
        model: 'karina-test-model',
        fetchImpl: async () => makeResponse(validResponse())
    });

    await assert.rejects(
        provider.complete({ messages: [{ role: 'user', content: 'Тест' }], tools: [] }, {
            signal: controller.signal
        }),
        error => error instanceof LLMProviderError && error.code === 'ABORTED'
    );
});

test('Ollama adapter rejects malformed JSON and incomplete response objects', async () => {
    const malformed = new OllamaProvider({
        model: 'karina-test-model',
        fetchImpl: async () => makeResponse('{not-json')
    });
    await assert.rejects(
        malformed.complete({ messages: [{ role: 'user', content: 'Тест' }], tools: [] }),
        error => error instanceof LLMProviderError && error.code === 'INVALID_RESPONSE'
    );

    const incomplete = new OllamaProvider({
        model: 'karina-test-model',
        fetchImpl: async () => makeResponse({ model: 'karina-test-model', message: { content: 'часть' }, done: false })
    });
    await assert.rejects(
        incomplete.complete({ messages: [{ role: 'user', content: 'Тест' }], tools: [] }),
        error => error instanceof LLMProviderError && error.code === 'INVALID_RESPONSE'
    );
});

test('Ollama adapter normalizes tool calls even when the API omits call IDs', async () => {
    const provider = new OllamaProvider({
        model: 'karina-test-model',
        fetchImpl: async () => makeResponse(validResponse({
            message: {
                role: 'assistant',
                content: '',
                tool_calls: [{ function: { name: 'memory.list', arguments: { limit: 5 } } }]
            }
        }))
    });
    const result = await provider.complete({ messages: [{ role: 'user', content: 'Тест' }], tools: [] });
    assert.equal(result.toolCalls.length, 1);
    assert.match(result.toolCalls[0].id, /^ollama-/);
    assert.equal(result.toolCalls[0].name, 'memory.list');
    assert.deepEqual(result.toolCalls[0].arguments, { limit: 5 });
    assert.equal(result.finishReason, 'tool_calls');
});

test('Ollama adapter maps model-level tool-calling rejection to capability unsupported', async () => {
    const provider = new OllamaProvider({
        model: 'text-only-model',
        fetchImpl: async () => makeResponse({ error: 'model does not support tools' }, { status: 400 })
    });
    await assert.rejects(
        provider.complete({ messages: [{ role: 'user', content: 'Тест' }], tools: [{ name: 'memory.list', description: 'list', inputSchema: { type: 'object' } }] }),
        error => error instanceof LLMProviderError && error.code === 'CAPABILITY_UNSUPPORTED'
    );
});

test('Ollama adapter rejects invalid token usage', async () => {
    const provider = new OllamaProvider({
        model: 'karina-test-model',
        fetchImpl: async () => makeResponse(validResponse({ prompt_eval_count: -1 }))
    });

    await assert.rejects(
        provider.complete({ messages: [{ role: 'user', content: 'Тест' }], tools: [] }),
        error => error instanceof LLMProviderError && error.code === 'INVALID_RESPONSE'
    );
});

test('LLMClient can use the registered Ollama adapter only when explicitly enabled', async () => {
    const LLMProviderRegistry = require('../src/llm/provider-registry');
    const { LLMClient } = require('../src/llm/llm-client');
    const { validateLLMConfig } = require('../src/config/llm-config');

    let calls = 0;
    const registry = new LLMProviderRegistry();
    registry.register('ollama', new OllamaProvider({
        model: 'karina-test-model',
        fetchImpl: async () => {
            calls += 1;
            return makeResponse(validResponse());
        }
    }));

    const disabledConfig = validateLLMConfig({
        enabled: false,
        defaultProvider: 'ollama',
        timeoutMs: 1000,
        maxInputChars: 2000,
        maxOutputChars: 2000,
        maxOutputTokens: 512,
        providers: {
            ollama: { enabled: false, model: null }
        }
    });
    const disabledClient = new LLMClient({ config: disabledConfig, registry });
    const disabledResult = await disabledClient.complete({
        messages: [{ role: 'user', content: 'Привет' }]
    });
    assert.equal(disabledResult.success, false);
    assert.equal(disabledResult.code, 'LLM_DISABLED');
    assert.equal(calls, 0);

    const enabledConfig = validateLLMConfig({
        enabled: true,
        defaultProvider: 'ollama',
        timeoutMs: 1000,
        maxInputChars: 2000,
        maxOutputChars: 2000,
        maxOutputTokens: 512,
        providers: {
            ollama: { enabled: true, model: 'karina-test-model' }
        }
    });
    const enabledClient = new LLMClient({ config: enabledConfig, registry });
    const enabledResult = await enabledClient.complete({
        messages: [{ role: 'user', content: 'Привет' }]
    });
    assert.equal(enabledResult.success, true);
    assert.equal(enabledResult.result.provider, 'ollama');
    assert.equal(enabledResult.result.content, 'Привет!');
    assert.equal(calls, 1);
});

test('Ollama adapter does not allow the request to override the configured model', async () => {
    let calls = 0;
    const provider = new OllamaProvider({
        model: 'karina-test-model',
        fetchImpl: async () => {
            calls += 1;
            return makeResponse(validResponse());
        }
    });

    await assert.rejects(
        provider.complete({
            model: 'another-model',
            messages: [{ role: 'user', content: 'Тест' }],
            tools: []
        }),
        error => error instanceof LLMProviderError && error.code === 'INVALID_RESPONSE'
    );
    assert.equal(calls, 0);
});


test('Ollama adapter maps cancellation while reading the response body', async () => {
    const controller = new AbortController();
    const provider = new OllamaProvider({
        model: 'karina-test-model',
        fetchImpl: async () => ({
            ok: true,
            status: 200,
            async text() {
                controller.abort();
                const error = new Error('aborted');
                error.name = 'AbortError';
                throw error;
            }
        })
    });

    await assert.rejects(
        provider.complete({ messages: [{ role: 'user', content: 'Тест' }], tools: [] }, { signal: controller.signal }),
        error => error instanceof LLMProviderError && error.code === 'ABORTED'
    );
});

test('Ollama adapter maps a non-JSON HTTP error body', async () => {
    const provider = new OllamaProvider({
        model: 'missing-model',
        fetchImpl: async () => makeResponse('model not found', { status: 404 })
    });

    await assert.rejects(
        provider.complete({ messages: [{ role: 'user', content: 'Тест' }], tools: [] }),
        error => error instanceof LLMProviderError && error.code === 'PROVIDER_UNAVAILABLE'
    );
});

test('Ollama adapter rejects image-bearing responses and oversized bodies', async () => {
    const images = new OllamaProvider({
        model: 'karina-test-model',
        fetchImpl: async () => makeResponse(validResponse({
            message: { role: 'assistant', content: 'text', images: ['base64'] }
        }))
    });
    await assert.rejects(
        images.complete({ messages: [{ role: 'user', content: 'Тест' }], tools: [] }),
        error => error instanceof LLMProviderError && error.code === 'INVALID_RESPONSE'
    );

    const oversized = new OllamaProvider({
        model: 'karina-test-model',
        fetchImpl: async () => ({ ok: true, status: 200, text: async () => 'x'.repeat(2_000_001) })
    });
    await assert.rejects(
        oversized.complete({ messages: [{ role: 'user', content: 'Тест' }], tools: [] }),
        error => error instanceof LLMProviderError && error.code === 'INVALID_RESPONSE'
    );
});


test('Ollama adapter maps context-window errors to a dedicated provider error', async () => {
    const provider = new OllamaProvider({
        model: 'karina-test-model',
        fetchImpl: async () => makeResponse({ error: 'input length exceeds the context length' }, { status: 400 })
    });

    await assert.rejects(
        provider.complete({ messages: [{ role: 'user', content: 'Тест' }], tools: [] }),
        error => error instanceof LLMProviderError && error.code === 'CONTEXT_OVERFLOW'
    );
});

test('Ollama adapter forwards an active AbortSignal to fetch and maps in-flight cancellation', async () => {
    const controller = new AbortController();
    let capturedSignal;
    const provider = new OllamaProvider({
        model: 'karina-test-model',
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

    const pending = provider.complete({
        messages: [{ role: 'user', content: 'Тест отмены активного запроса.' }],
        tools: []
    }, { signal: controller.signal });

    assert.strictEqual(capturedSignal, controller.signal);
    controller.abort();

    await assert.rejects(
        pending,
        error => error instanceof LLMProviderError && error.code === 'ABORTED'
    );
});
