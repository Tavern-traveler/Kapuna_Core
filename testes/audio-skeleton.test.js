'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');

const { STTService, TTSService } = require('../src/audio');

const root = path.join(__dirname, '..');

test('audio services are disabled by default', () => {
    const stt = new STTService();
    const tts = new TTSService();

    assert.equal(stt.enabled, false);
    assert.equal(tts.enabled, false);
    assert.throws(() => stt.transcribe({ kind: 'text-placeholder', text: 'hello' }), /disabled/);
    assert.throws(() => tts.synthesize('hello'), /disabled/);
});

test('STT returns a placeholder transcription for a text placeholder descriptor', () => {
    const stt = new STTService({ enabled: true });
    const result = stt.transcribe({ kind: 'text-placeholder', text: 'placeholder input' });

    assert.deepEqual(result, {
        text: 'placeholder input',
        placeholder: true,
        source: 'text-placeholder'
    });
});

test('STT returns a placeholder transcription for an audio placeholder descriptor', () => {
    const stt = new STTService({ enabled: true });
    const result = stt.transcribe({ kind: 'audio-placeholder', label: 'fixture only' });

    assert.equal(result.placeholder, true);
    assert.equal(result.source, 'audio-placeholder');
    assert.match(result.text, /skeleton placeholder/);
});

test('STT fails closed when real audio bytes are supplied', () => {
    const stt = new STTService({ enabled: true });

    for (const input of [
        Buffer.from([1, 2, 3]),
        new Uint8Array([1, 2, 3]),
        new ArrayBuffer(3),
        new Blob([new Uint8Array([1, 2, 3])], { type: 'audio/wav' }),
        { kind: 'audio-placeholder', audioBytes: 'base64-data' },
        { kind: 'audio-placeholder', nested: { data: Buffer.from([1]) } }
    ]) {
        assert.throws(
            () => stt.transcribe(input),
            error => error.code === 'AUDIO_SKELETON_ONLY' && /skeleton only/.test(error.message)
        );
    }
});

test('TTS returns a placeholder descriptor and never produces audio', () => {
    const tts = new TTSService({ enabled: true });
    const result = tts.synthesize('hello');

    assert.deepEqual(result, {
        audio: null,
        placeholder: true,
        text: 'hello'
    });
    assert.equal(result.audio, null);
});

test('both services explicitly declare that real audio is unsupported', () => {
    const stt = new STTService({ enabled: true });
    const tts = new TTSService({ enabled: true });

    assert.deepEqual(stt.capabilities, {
        stt: true,
        realAudio: false,
        placeholder: true
    });
    assert.deepEqual(tts.capabilities, {
        tts: true,
        realAudio: false,
        placeholder: true
    });
    assert.equal(Object.isFrozen(stt.capabilities), true);
    assert.equal(Object.isFrozen(tts.capabilities), true);
});

test('STT and TTS enable flags are independent', () => {
    const sttOff = new STTService({ enabled: false });
    const ttsOn = new TTSService({ enabled: true });
    assert.throws(() => sttOff.transcribe({ kind: 'text-placeholder', text: 'x' }), /disabled/);
    assert.equal(ttsOn.synthesize('x').placeholder, true);

    const sttOn = new STTService({ enabled: true });
    const ttsOff = new TTSService({ enabled: false });
    assert.equal(sttOn.transcribe({ kind: 'text-placeholder', text: 'x' }).text, 'x');
    assert.throws(() => ttsOff.synthesize('x'), /disabled/);
});

test('audio template keeps both services independently disabled and providers unset', async () => {
    const config = JSON.parse(await fs.readFile(path.join(root, 'config/audio.template.json'), 'utf8'));

    assert.equal(config.enabled, false);
    assert.equal(config.stt.enabled, false);
    assert.equal(config.stt.provider, null);
    assert.equal(config.tts.enabled, false);
    assert.equal(config.tts.provider, null);
});

test('audio modules contain no network imports or fetch calls', async () => {
    for (const relativePath of [
        'src/audio/stt-service.js',
        'src/audio/tts-service.js',
        'src/audio/index.js'
    ]) {
        const source = await fs.readFile(path.join(root, relativePath), 'utf8');
        assert.doesNotMatch(source, /(?:require\s*\(\s*['"](?:node:)?(?:http|https)|from\s+['"](?:node:)?(?:http|https))/i);
        assert.doesNotMatch(source, /\bfetch\s*\(/i);
        assert.doesNotMatch(source, /\b(?:https?|http):\/\//i);
    }
});

test('audio index exports both independent service classes', () => {
    assert.equal(typeof STTService, 'function');
    assert.equal(typeof TTSService, 'function');
});
