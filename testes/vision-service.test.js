'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const VisionProviderRegistry = require('../src/vision/vision-provider-registry');
const VisionService = require('../src/vision/vision-service');
const { DEFAULT_VISION_CONFIG, validateVisionConfig } = require('../src/config/vision-config');

function createService({ enabled = true, analyze = async () => ({ content: 'Описание', model: 'vision-test', provider: 'test' }) } = {}) {
    const config = validateVisionConfig({ ...JSON.parse(JSON.stringify(DEFAULT_VISION_CONFIG)), enabled });
    const registry = new VisionProviderRegistry();
    registry.register('ollama', { capabilities: { imageAnalysis: true }, analyze });
    return new VisionService({ config, registry });
}

test('VisionService validates images and returns provider-independent descriptions', async () => {
    const service = createService();
    const result = await service.analyze({ image: Buffer.from('image'), prompt: 'Что на экране?' });
    assert.equal(result.success, true);
    assert.equal(result.result.content, 'Описание');
});

test('VisionService rejects an image larger than configured limit', async () => {
    const service = createService();
    const result = await service.analyze({ image: Buffer.alloc(10 * 1024 * 1024 + 1), prompt: 'test' });
    assert.equal(result.success, false);
    assert.equal(result.code, 'INVALID_INPUT');
});

test('VisionService does not call provider when disabled', async () => {
    let calls = 0;
    const service = createService({ enabled: false, analyze: async () => { calls += 1; return { content: 'no' }; } });
    const result = await service.analyze({ image: Buffer.from('image'), prompt: 'test' });
    assert.equal(result.success, false);
    assert.equal(calls, 0);
});

test('VisionService propagates caller cancellation', async () => {
    const service = createService({ analyze: async (_request, { signal }) => new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { code: 'ABORTED' })), { once: true });
    }) });
    const controller = new AbortController();
    const pending = service.analyze({ image: Buffer.from('image'), prompt: 'test' }, { signal: controller.signal });
    controller.abort();
    const result = await pending;
    assert.equal(result.code, 'LLM_ABORTED');
});

test('VisionService timeout settles even if a provider ignores AbortSignal', async () => {
    const base = JSON.parse(JSON.stringify(DEFAULT_VISION_CONFIG));
    base.timeoutMs = 20;
    const config = validateVisionConfig(base);
    const registry = new VisionProviderRegistry();
    registry.register('ollama', {
        capabilities: { imageAnalysis: true },
        analyze: async () => new Promise(() => {})
    });
    const service = new VisionService({ config, registry });
    const result = await service.analyze({ image: Buffer.from('image'), prompt: 'test' });
    assert.equal(result.success, false);
    assert.equal(result.code, 'LLM_TIMEOUT');
});
