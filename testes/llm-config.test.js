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

test('LLM config defaults to disabled and mock-only', async () => {
    const config = await loadLLMConfig();

    assert.equal(config.enabled, false);
    assert.equal(config.defaultProvider, 'mock');
    assert.equal(config.providers.mock.enabled, true);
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
