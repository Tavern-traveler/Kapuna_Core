'use strict';

function containsAudioBytes(value, seen = new WeakSet()) {
    if (
        Buffer.isBuffer(value) ||
        value instanceof ArrayBuffer ||
        ArrayBuffer.isView(value) ||
        (typeof Blob !== 'undefined' && value instanceof Blob) ||
        (typeof File !== 'undefined' && value instanceof File)
    ) {
        return true;
    }

    if (value === null || typeof value !== 'object') {
        return false;
    }

    if (seen.has(value)) {
        return false;
    }
    seen.add(value);

    for (const [key, nested] of Object.entries(value)) {
        if (
            ['audioBytes', 'bytes', 'data', 'rawAudio'].includes(key) &&
            nested !== null &&
            nested !== undefined
        ) {
            return true;
        }

        if (containsAudioBytes(nested, seen)) {
            return true;
        }
    }

    return false;
}

class STTService {
    constructor({ enabled = false } = {}) {
        if (typeof enabled !== 'boolean') {
            throw new TypeError('enabled должен быть логическим значением.');
        }

        this.enabled = enabled;
        this.capabilities = Object.freeze({
            stt: true,
            realAudio: false,
            placeholder: true
        });
        Object.freeze(this);
    }

    transcribe(descriptor) {
        if (containsAudioBytes(descriptor)) {
            const error = new Error(
                'STT skeleton only: real audio bytes are not supported.'
            );
            error.code = 'AUDIO_SKELETON_ONLY';
            throw error;
        }

        if (!this.enabled) {
            throw new Error('STT service is disabled.');
        }

        if (
            descriptor === null ||
            typeof descriptor !== 'object' ||
            Array.isArray(descriptor)
        ) {
            throw new TypeError('STT accepts a placeholder descriptor only.');
        }

        if (descriptor.kind === 'text-placeholder') {
            if (typeof descriptor.text !== 'string') {
                throw new TypeError('text-placeholder должен содержать строковое поле text.');
            }

            return Object.freeze({
                text: descriptor.text,
                placeholder: true,
                source: 'text-placeholder'
            });
        }

        if (descriptor.kind === 'audio-placeholder') {
            return Object.freeze({
                text: '[STT skeleton placeholder: audio was not processed]',
                placeholder: true,
                source: 'audio-placeholder'
            });
        }

        throw new TypeError('STT skeleton accepts text-placeholder or audio-placeholder only.');
    }
}

module.exports = STTService;
