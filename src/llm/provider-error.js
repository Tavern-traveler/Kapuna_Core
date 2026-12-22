'use strict';

const PROVIDER_ERROR_CODES = Object.freeze({
    PROVIDER_UNAVAILABLE: 'PROVIDER_UNAVAILABLE',
    AUTHENTICATION_FAILED: 'AUTHENTICATION_FAILED',
    RATE_LIMITED: 'RATE_LIMITED',
    TIMEOUT: 'TIMEOUT',
    ABORTED: 'ABORTED',
    CONTEXT_OVERFLOW: 'CONTEXT_OVERFLOW',
    CAPABILITY_UNSUPPORTED: 'CAPABILITY_UNSUPPORTED',
    INVALID_RESPONSE: 'INVALID_RESPONSE'
});

class LLMProviderError extends Error {
    constructor(code, message, options = {}) {
        if (!Object.values(PROVIDER_ERROR_CODES).includes(code)) {
            throw new TypeError('Некорректный код ошибки LLM-провайдера.');
        }

        if (typeof message !== 'string' || message.trim() === '') {
            throw new TypeError('Сообщение об ошибке LLM-провайдера должно быть непустым.');
        }

        super(message.trim(), options);
        this.name = 'LLMProviderError';
        this.code = code;
        this.retryable = options.retryable === true;
    }
}

module.exports = {
    LLMProviderError,
    PROVIDER_ERROR_CODES
};
