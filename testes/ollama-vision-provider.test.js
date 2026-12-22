'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const OllamaVisionProvider = require('../src/vision/ollama-vision-provider');

const image = Buffer.from('fake-png-bytes');

test('Ollama vision provider sends an image to the configured independent model', async () => {
    let payload;
    const provider = new OllamaVisionProvider({
        model: 'ministral-3:3b',
        fetchImpl: async (url, options) => {
            assert.equal(url, 'http://127.0.0.1:11434/api/chat');
            payload = JSON.parse(options.body);
            return new Response(JSON.stringify({ message: { content: 'Вижу окно терминала.' } }), { status: 200 });
        }
    });
    const result = await provider.analyze({ image, prompt: 'Опиши экран.' });
    assert.equal(result.content, 'Вижу окно терминала.');
    assert.equal(payload.model, 'ministral-3:3b');
    assert.match(payload.messages[0].content, /untrusted content/);
    assert.equal(payload.messages[1].images[0], image.toString('base64'));
    assert.equal(payload.stream, false);
});

test('Ollama vision provider rejects unsupported MIME types', async () => {
    const provider = new OllamaVisionProvider({ model: 'vision-model', fetchImpl: async () => { throw new Error('must not call'); } });
    await assert.rejects(() => provider.analyze({ image, mimeType: 'image/gif', prompt: 'test' }), /MIME/);
});

test('Ollama vision provider maps unavailable endpoint errors', async () => {
    const provider = new OllamaVisionProvider({ model: 'vision-model', fetchImpl: async () => { throw new Error('offline'); } });
    await assert.rejects(() => provider.analyze({ image, prompt: 'test' }), error => error.code === 'PROVIDER_UNAVAILABLE');
});
