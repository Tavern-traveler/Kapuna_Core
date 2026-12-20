'use strict';

const { LLMProviderError } = require('../provider-error');

async function readBoundedResponseText(response, maxBytes = 2_000_000) {
    if (!response || !Number.isSafeInteger(maxBytes) || maxBytes < 1) {
        throw new TypeError('Некорректные параметры чтения HTTP-ответа.');
    }

    if (response.body && typeof response.body.getReader === 'function') {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let totalBytes = 0;
        let text = '';
        try {
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                totalBytes += value.byteLength;
                if (totalBytes > maxBytes) {
                    await reader.cancel();
                    throw new LLMProviderError('INVALID_RESPONSE', 'Ответ провайдера превышает транспортный лимит.');
                }
                text += decoder.decode(value, { stream: true });
            }
            return text + decoder.decode();
        } finally {
            reader.releaseLock?.();
        }
    }

    if (typeof response.text !== 'function') {
        throw new LLMProviderError('INVALID_RESPONSE', 'HTTP-ответ не содержит доступного текстового тела.');
    }
    const text = await response.text();
    if (Buffer.byteLength(text, 'utf8') > maxBytes) {
        throw new LLMProviderError('INVALID_RESPONSE', 'Ответ провайдера превышает транспортный лимит.');
    }
    return text;
}

module.exports = { readBoundedResponseText };
