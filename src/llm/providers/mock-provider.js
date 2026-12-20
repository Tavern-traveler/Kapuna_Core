'use strict';

const { LLMProviderError } = require('../provider-error');

function cloneJson(value, label) {
    try {
        return JSON.parse(JSON.stringify(value));
    } catch (error) {
        throw new TypeError(`${label} должен содержать только JSON-совместимые данные.`, {
            cause: error
        });
    }
}

class MockLLMProvider {
    constructor({
        responses = [],
        delayMs = 0,
        error = null,
        defaultResponse = {
            content: 'Mock LLM response.',
            finishReason: 'stop',
            usage: {
                inputTokens: 0,
                outputTokens: 0
            }
        }
    } = {}) {
        if (!Array.isArray(responses)) {
            throw new TypeError('responses должен быть массивом.');
        }

        if (!Number.isSafeInteger(delayMs) || delayMs < 0 || delayMs > 300000) {
            throw new TypeError('delayMs должен быть целым числом от 0 до 300000.');
        }

        if (error !== null && !(error instanceof Error)) {
            throw new TypeError('error должен быть экземпляром Error или null.');
        }

        this.capabilities = Object.freeze({
            chat: true,
            toolCalling: true
        });

        this.responses = responses.map(response => cloneJson(response, 'Ответ mock-провайдера'));
        this.delayMs = delayMs;
        this.error = error;
        this.defaultResponse = cloneJson(defaultResponse, 'defaultResponse');
        this.calls = [];
    }

    async complete(request, { signal } = {}) {
        if (signal?.aborted) {
            throw new LLMProviderError('ABORTED', 'Запрос mock-провайдера отменён.');
        }

        this.calls.push(cloneJson(request, 'Запрос'));

        if (this.delayMs > 0) {
            await this.#delay(signal);
        }

        if (this.error) {
            throw this.error;
        }

        const response = this.responses.length > 0
            ? this.responses.shift()
            : this.defaultResponse;

        return cloneJson(response, 'Ответ mock-провайдера');
    }

    #delay(signal) {
        if (signal?.aborted) {
            return Promise.reject(
                new LLMProviderError('ABORTED', 'Запрос mock-провайдера отменён.')
            );
        }

        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                cleanup();
                resolve();
            }, this.delayMs);

            const onAbort = () => {
                cleanup();
                reject(new LLMProviderError('ABORTED', 'Запрос mock-провайдера отменён.'));
            };

            const cleanup = () => {
                clearTimeout(timer);
                signal?.removeEventListener('abort', onAbort);
            };

            signal?.addEventListener('abort', onAbort, { once: true });
        });
    }
}

module.exports = MockLLMProvider;
