'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const {
    DEFAULT_LLM_CONFIG,
    validateLLMConfig,
    loadLLMConfig
} = require('../src/config/llm-config');

test('LLM config defaults to disabled with mock and optional adapters disabled', async () => {
    const config = await loadLLMConfig();

    assert.equal(config.enabled, false);
    assert.equal(config.defaultProvider, 'mock');
    assert.equal(config.providers.mock.enabled, true);
    assert.equal(config.providers.ollama.enabled, false);
    assert.equal(config.providers['openai-compatible'].enabled, false);
    assert.equal(config.timeoutMs, 30000);
    assert.equal(DEFAULT_LLM_CONFIG.enabled, false);
});

test('missing config uses safe disabled defaults', async () => {
    const config = await loadLLMConfig(path.join(os.tmpdir(), `missing-llm-${Date.now()}.json`));
    assert.equal(config.enabled, false);
    assert.equal(config.defaultProvider, 'mock');
});

test('valid provider configuration is normalized and frozen', () => {
    const config = validateLLMConfig({
        enabled: true,
        defaultProvider: 'mock',
        timeoutMs: 1000,
        maxInputChars: 2000,
        maxOutputChars: 3000,
        maxOutputTokens: 512,
        providers: {
            mock: { enabled: true },
            secondary: { enabled: false }
        }
    });

    assert.equal(config.enabled, true);
    assert.equal(config.providers.secondary.enabled, false);
    assert.equal(Object.isFrozen(config), true);
    assert.equal(Object.isFrozen(config.providers), true);
});

test('unknown top-level fields are rejected', () => {
    assert.throws(() => validateLLMConfig({
        ...DEFAULT_LLM_CONFIG,
        apiKey: 'must-not-be-here'
    }), /Неизвестное поле/);
});

test('unknown provider fields are rejected', () => {
    assert.throws(() => validateLLMConfig({
        ...DEFAULT_LLM_CONFIG,
        providers: {
            mock: { enabled: true, apiKey: 'secret' }
        }
    }), /Неизвестное поле/);
});

test('default provider must exist and be enabled when LLM is enabled', () => {
    assert.throws(() => validateLLMConfig({
        ...DEFAULT_LLM_CONFIG,
        enabled: true,
        defaultProvider: 'missing'
    }), /отсутствует/);

    assert.throws(() => validateLLMConfig({
        ...DEFAULT_LLM_CONFIG,
        enabled: true,
        providers: { mock: { enabled: false } }
    }), /должен быть включён/);
});

test('invalid limits and provider names are rejected', () => {
    assert.throws(() => validateLLMConfig({
        ...DEFAULT_LLM_CONFIG,
        timeoutMs: 0
    }), /timeoutMs/);

    assert.throws(() => validateLLMConfig({
        ...DEFAULT_LLM_CONFIG,
        providers: { 'bad name': { enabled: true } }
    }), /Некорректное имя провайдера/);
});

test('prototype-sensitive provider names are rejected', () => {
    const providers = JSON.parse('{"mock":{"enabled":true},"__proto__":{"enabled":true}}');

    assert.throws(() => validateLLMConfig({
        ...DEFAULT_LLM_CONFIG,
        providers
    }), /Некорректное имя провайдера/);

    for (const name of ['constructor', 'prototype']) {
        assert.throws(() => validateLLMConfig({
            ...DEFAULT_LLM_CONFIG,
            providers: { mock: { enabled: true }, [name]: { enabled: true } }
        }), /Некорректное имя провайдера/);
    }
});

test('malformed JSON is rejected instead of silently enabling defaults', async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'kapuna-llm-config-'));
    const filePath = path.join(directory, 'llm.json');

    try {
        await fs.writeFile(filePath, '{invalid', 'utf8');
        await assert.rejects(loadLLMConfig(filePath), /Некорректный JSON/);
    } finally {
        await fs.rm(directory, { recursive: true, force: true });
    }
});

test('Ollama is present in the default configuration but remains disabled', async () => {
    const config = await loadLLMConfig();
    assert.equal(config.providers.ollama.enabled, false);
    assert.equal(config.providers.ollama.model, null);
    assert.equal(config.providers.ollama.baseUrl, 'http://127.0.0.1:11434');
});

test('enabled Ollama provider requires a model tag', () => {
    assert.throws(() => validateLLMConfig({
        enabled: true,
        defaultProvider: 'ollama',
        timeoutMs: 30000,
        maxInputChars: 100000,
        maxOutputChars: 20000,
        maxOutputTokens: 512,
        providers: {
            ollama: { enabled: true, model: null }
        }
    }), /необходимо указать model/);
});

test('Ollama configuration rejects non-loopback endpoints', () => {
    assert.throws(() => validateLLMConfig({
        enabled: false,
        defaultProvider: 'mock',
        timeoutMs: 30000,
        maxInputChars: 100000,
        maxOutputChars: 20000,
        maxOutputTokens: 512,
        providers: {
            mock: { enabled: true },
            ollama: {
                enabled: false,
                model: null,
                baseUrl: 'http://example.com:11434'
            }
        }
    }), /только на локальный loopback/);

    assert.throws(() => validateLLMConfig({
        enabled: false,
        defaultProvider: 'mock',
        timeoutMs: 30000,
        maxInputChars: 100000,
        maxOutputChars: 20000,
        maxOutputTokens: 512,
        providers: {
            mock: { enabled: true },
            ollama: { enabled: false, model: null, baseUrl: 'http://localhost:11434' }
        }
    }), /только на локальный loopback/);
});


test('maxOutputTokens is a required bounded generation budget', () => {
    assert.equal(DEFAULT_LLM_CONFIG.maxOutputTokens, 512);
    assert.throws(() => validateLLMConfig({
        ...DEFAULT_LLM_CONFIG,
        maxOutputTokens: 0
    }), /maxOutputTokens/);
    assert.throws(() => validateLLMConfig({
        ...DEFAULT_LLM_CONFIG,
        maxOutputTokens: 200001
    }), /maxOutputTokens/);
});

test('OpenAI-compatible provider is present but disabled in the safe defaults', async () => {
    const config = await loadLLMConfig();
    assert.equal(config.providers['openai-compatible'].enabled, false);
    assert.equal(config.providers['openai-compatible'].model, null);
    assert.equal(config.providers['openai-compatible'].apiKeyEnv, null);
    assert.equal(config.providers['openai-compatible'].maxTokensField, 'max_tokens');
});

test('OpenAI-compatible provider accepts local HTTP and secure HTTPS endpoints', () => {
    const base = {
        enabled: false,
        defaultProvider: 'mock',
        timeoutMs: 30000,
        maxInputChars: 100000,
        maxOutputChars: 20000,
        maxOutputTokens: 512
    };
    for (const baseUrl of ['http://127.0.0.1:1234/v1', 'https://api.example.test/v1']) {
        const config = validateLLMConfig({
            ...base,
            providers: {
                mock: { enabled: true },
                'openai-compatible': {
                    enabled: false,
                    model: null,
                    baseUrl,
                    apiKeyEnv: 'KARINA_API_KEY',
                    maxTokensField: 'max_completion_tokens'
                }
            }
        });
        assert.equal(config.providers['openai-compatible'].baseUrl, baseUrl);
        assert.equal(config.providers['openai-compatible'].apiKeyEnv, 'KARINA_API_KEY');
    }
});

test('OpenAI-compatible provider rejects insecure remote HTTP and secret values in config', () => {
    const base = {
        enabled: false,
        defaultProvider: 'mock',
        timeoutMs: 30000,
        maxInputChars: 100000,
        maxOutputChars: 20000,
        maxOutputTokens: 512
    };
    for (const provider of [
        { enabled: false, baseUrl: 'http://api.example.test/v1' },
        { enabled: false, baseUrl: 'https://api.example.test/v1', apiKeyEnv: 'sk-secret-value' },
        { enabled: false, baseUrl: 'https://api.example.test/v1', apiKey: 'secret' }
    ]) {
        assert.throws(() => validateLLMConfig({
            ...base,
            providers: { mock: { enabled: true }, 'openai-compatible': provider }
        }));
    }
});

test('enabled OpenAI-compatible provider requires a model name', () => {
    assert.throws(() => validateLLMConfig({
        enabled: true,
        defaultProvider: 'openai-compatible',
        timeoutMs: 30000,
        maxInputChars: 100000,
        maxOutputChars: 20000,
        maxOutputTokens: 512,
        providers: {
            mock: { enabled: true },
            'openai-compatible': { enabled: true, model: null }
        }
    }), /необходимо указать model/);
});


test('provider identifiers and defaultProvider must use canonical lower-case names', () => {
    assert.throws(() => validateLLMConfig({
        ...DEFAULT_LLM_CONFIG,
        defaultProvider: 'Mock'
    }), /defaultProvider/);

    assert.throws(() => validateLLMConfig({
        ...DEFAULT_LLM_CONFIG,
        providers: { Mock: { enabled: true } }
    }), /Некорректное имя провайдера/);
});


test('Ollama contextWindowTokens is optional, bounded and never inferred from model metadata', () => {
    const base = {
        enabled: false,
        defaultProvider: 'mock',
        timeoutMs: 30000,
        maxInputChars: 100000,
        maxOutputChars: 20000,
        maxOutputTokens: 512,
        providers: {
            mock: { enabled: true },
            ollama: { enabled: false, model: 'ministral-3:3b', contextWindowTokens: 16384 }
        }
    };
    const config = validateLLMConfig(base);
    assert.equal(config.providers.ollama.contextWindowTokens, 16384);
    assert.throws(() => validateLLMConfig({
        ...base,
        providers: { ...base.providers, ollama: { ...base.providers.ollama, contextWindowTokens: 0 } }
    }), /contextWindowTokens/);
    assert.throws(() => validateLLMConfig({
        ...base,
        providers: { ...base.providers, ollama: { ...base.providers.ollama, contextWindowTokens: 262145 } }
    }), /contextWindowTokens/);
});


test('read-only auto-approval policy defaults to disabled and an empty action set', () => {
    const config = validateLLMConfig({ ...DEFAULT_LLM_CONFIG });
    assert.deepEqual(config.approvalPolicy.readOnlyAutoApprove, { enabled: false, actions: [] });
    assert.equal(Object.isFrozen(config.approvalPolicy), true);
    assert.equal(Object.isFrozen(config.approvalPolicy.readOnlyAutoApprove.actions), true);
});

test('read-only auto-approval policy accepts only unique actions from the closed read-only allowlist', () => {
    const config = validateLLMConfig({
        ...DEFAULT_LLM_CONFIG,
        approvalPolicy: { readOnlyAutoApprove: { enabled: true, actions: ['memory.recall', 'knowledge.context'] } }
    });
    assert.deepEqual(config.approvalPolicy.readOnlyAutoApprove.actions, ['memory.recall', 'knowledge.context']);
    for (const actions of [['memory.add'], ['memory.lookup'], ['memory.recall', 'memory.recall']]) {
        assert.throws(() => validateLLMConfig({
            ...DEFAULT_LLM_CONFIG,
            approvalPolicy: { readOnlyAutoApprove: { enabled: true, actions } }
        }), /закрытого read-only allowlist/);
    }
});

test('model-facing config cannot add unknown policy fields or policy mutation controls', () => {
    assert.throws(() => validateLLMConfig({
        ...DEFAULT_LLM_CONFIG,
        approvalPolicy: { readOnlyAutoApprove: { enabled: true, actions: ['memory.recall'], setByModel: true } }
    }), /Неизвестное поле/);
});
