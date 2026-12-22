'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const LLMProviderRegistry = require('../src/llm/provider-registry');
const MockLLMProvider = require('../src/llm/providers/mock-provider');

test('registers and lists provider capabilities', () => {
    const registry = new LLMProviderRegistry();
    registry.register('mock', new MockLLMProvider());

    assert.equal(registry.size, 1);
    assert.equal(registry.has('mock'), true);
    assert.equal(registry.get('mock').capabilities.chat, true);
    assert.equal(registry.get('mock').capabilities.toolCalling, true);
    assert.deepEqual(registry.list(), [{
        name: 'mock',
        capabilities: {
            chat: true,
            toolCalling: true
        }
    }]);
});

test('registry internals are not exposed as a mutable Map', () => {
    const registry = new LLMProviderRegistry();
    registry.register('mock', new MockLLMProvider());

    assert.equal(registry.providers, undefined);
    assert.equal(registry._providers, undefined);
});

test('duplicate provider names are rejected', () => {
    const registry = new LLMProviderRegistry();
    registry.register('mock', new MockLLMProvider());

    assert.throws(() => registry.register('mock', new MockLLMProvider()), /уже зарегистрирован/);
});

test('invalid names and provider contracts are rejected', () => {
    const registry = new LLMProviderRegistry();

    assert.throws(() => registry.register('bad name', new MockLLMProvider()), /имя/);
    assert.throws(() => registry.register('broken', {}), /complete/);
    assert.throws(() => registry.register('broken', {
        complete() {},
        capabilities: { chat: false }
    }), /поддерживать capability chat/);
});

test('unknown and non-boolean capabilities are rejected', () => {
    const registry = new LLMProviderRegistry();

    assert.throws(() => registry.register('unknown', {
        complete() {},
        capabilities: { chat: true, audio: true }
    }), /Неизвестная capability/);

    assert.throws(() => registry.register('invalid', {
        complete() {},
        capabilities: { chat: true, toolCalling: 'yes' }
    }), /логическим значением/);
});


test('provider identifiers must use canonical lower-case names', () => {
    const registry = new LLMProviderRegistry();
    assert.throws(() => registry.register('Ollama', new MockLLMProvider()), /имя/);
});
