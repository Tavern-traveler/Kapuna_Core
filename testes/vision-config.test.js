'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { DEFAULT_VISION_CONFIG, validateVisionConfig } = require('../src/config/vision-config');

function clone(value) { return JSON.parse(JSON.stringify(value)); }

test('Vision config validates the independent local visual model', () => {
    const config = validateVisionConfig(clone(DEFAULT_VISION_CONFIG));
    assert.equal(config.enabled, true);
    assert.equal(config.defaultProvider, 'ollama');
    assert.equal(config.providers.ollama.model, 'ministral-3:3b');
});

test('Vision config rejects remote plain HTTP endpoints', () => {
    const config = clone(DEFAULT_VISION_CONFIG);
    config.providers.ollama.baseUrl = 'http://example.com:11434';
    assert.throws(() => validateVisionConfig(config), /локальный loopback/);
});

test('Vision config rejects unknown fields', () => {
    const config = clone(DEFAULT_VISION_CONFIG);
    config.untrusted = true;
    assert.throws(() => validateVisionConfig(config), /Неизвестное поле/);
});
