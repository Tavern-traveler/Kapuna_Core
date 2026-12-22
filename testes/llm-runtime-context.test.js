'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const createRuntimeIdentityMessage = require('../src/llm/runtime-context');

test('runtime identity context includes only trusted provider/model metadata and no secrets or endpoints', () => {
    const message = createRuntimeIdentityMessage({
        getStatus: () => ({
            defaultProvider: 'openai-compatible',
            model: 'private-model-tag',
            adapterCapabilities: { chat: true, toolCalling: true },
            baseUrl: 'https://private.example/v1',
            apiKey: 'must-never-appear',
            apiKeyEnv: 'PRIVATE_API_KEY',
            localPath: 'E:\\private\\models'
        })
    });

    assert.equal(message.role, 'system');
    assert.match(message.content, /Provider adapter: openai-compatible/);
    assert.match(message.content, /Configured model identifier\/tag: private-model-tag/);
    assert.match(message.content, /Model developer: unknown/);
    assert.match(message.content, /model support is not verified/);
    assert.doesNotMatch(message.content, /private\.example|must-never-appear|PRIVATE_API_KEY|E:\\private/);
});

test('runtime identity context is omitted for clients without trusted status metadata', () => {
    assert.equal(createRuntimeIdentityMessage({ complete: async () => ({}) }), null);
});
