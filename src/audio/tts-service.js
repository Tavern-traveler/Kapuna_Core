'use strict';

class TTSService {
    constructor({ enabled = false } = {}) {
        if (typeof enabled !== 'boolean') {
            throw new TypeError('enabled должен быть логическим значением.');
        }

        this.enabled = enabled;
        this.capabilities = Object.freeze({
            tts: true,
            realAudio: false,
            placeholder: true
        });
        Object.freeze(this);
    }

    synthesize(text) {
        if (!this.enabled) {
            throw new Error('TTS service is disabled.');
        }

        if (typeof text !== 'string') {
            throw new TypeError('TTS placeholder accepts text as a string.');
        }

        return Object.freeze({
            audio: null,
            placeholder: true,
            text
        });
    }
}

module.exports = TTSService;
