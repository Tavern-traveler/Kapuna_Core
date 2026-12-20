'use strict';

const { success, failure, ERROR_CODES } = require('../core/result');

const DEFAULT_SYSTEM_PROMPT = 'Ты — Карина Хитори, помощник пользователя. Отвечай честно, ясно и доброжелательно. Не утверждай, что выполняла действия, если они не были выполнены. В этом режиме у тебя нет доступа к инструментам, памяти или внешним системам.';
const MAX_SYSTEM_PROMPT_CHARS = 10000;
const MAX_USER_MESSAGE_CHARS = 50000;
const MAX_HISTORY_MESSAGES = 40;
const MAX_HISTORY_CHARS = 80000;

class LLMConversationSession {
    #client;
    #systemPrompt;
    #history;
    #busy;
    #provider;

    constructor({ client, systemPrompt = DEFAULT_SYSTEM_PROMPT, provider = undefined } = {}) {
        if (!client || typeof client.complete !== 'function') {
            throw new TypeError('LLMConversationSession требует LLMClient с методом complete().');
        }
        if (typeof systemPrompt !== 'string' || systemPrompt.trim() === '' ||
            systemPrompt.length > MAX_SYSTEM_PROMPT_CHARS) {
            throw new TypeError(`systemPrompt должен быть непустой строкой не длиннее ${MAX_SYSTEM_PROMPT_CHARS} символов.`);
        }
        if (provider !== undefined && (typeof provider !== 'string' || provider.trim() === '')) {
            throw new TypeError('provider должен быть непустой строкой.');
        }

        this.#client = client;
        this.#systemPrompt = systemPrompt;
        this.#provider = provider?.trim();
        this.#history = [];
        this.#busy = false;
    }

    getHistory() {
        return this.#history.map(message => Object.freeze({ ...message }));
    }

    clear() {
        if (this.#busy) {
            return failure(ERROR_CODES.INVALID_INPUT, 'Нельзя очистить историю во время активного запроса.');
        }
        this.#history = [];
        return success({ cleared: true });
    }

    async send(content, options = {}) {
        if (typeof content !== 'string' || content.trim() === '' || content.length > MAX_USER_MESSAGE_CHARS) {
            return failure(ERROR_CODES.INVALID_INPUT, `Сообщение должно быть непустой строкой не длиннее ${MAX_USER_MESSAGE_CHARS} символов.`);
        }
        if (this.#busy) {
            return failure(ERROR_CODES.INVALID_INPUT, 'В этой сессии уже выполняется запрос. Дождитесь его завершения.');
        }
        if (options === null || typeof options !== 'object' || Array.isArray(options)) {
            return failure(ERROR_CODES.INVALID_INPUT, 'Параметры запроса должны быть объектом.');
        }
        for (const key of Object.keys(options)) {
            if (!['signal', 'timeoutMs'].includes(key)) {
                return failure(ERROR_CODES.INVALID_INPUT, `Параметр "${key}" не разрешён для диалоговой сессии.`);
            }
        }

        const userMessage = { role: 'user', content };
        if (this.#history.length + 2 > MAX_HISTORY_MESSAGES) {
            return failure(ERROR_CODES.LLM_INPUT_TOO_LARGE, 'История диалога достигла внутреннего лимита. Очистите сессию перед продолжением.');
        }

        const candidateHistory = [...this.#history, userMessage];
        const messages = [
            { role: 'system', content: this.#systemPrompt },
            ...candidateHistory
        ];
        const historyChars = messages.reduce((total, message) => total + message.content.length, 0);
        if (messages.length > MAX_HISTORY_MESSAGES + 1 || historyChars > MAX_HISTORY_CHARS) {
            return failure(ERROR_CODES.LLM_INPUT_TOO_LARGE, 'История диалога достигла внутреннего лимита. Очистите сессию перед продолжением.');
        }

        this.#busy = true;
        try {
            const requestOptions = {};
            if (this.#provider) requestOptions.provider = this.#provider;
            if (options.signal !== undefined) requestOptions.signal = options.signal;
            if (options.timeoutMs !== undefined) requestOptions.timeoutMs = options.timeoutMs;

            const result = await this.#client.complete({ messages }, requestOptions);
            if (!result || result.success !== true || !result.result) {
                return result || failure(ERROR_CODES.LLM_REQUEST_FAILED, 'LLM-клиент вернул пустой результат.');
            }

            if (result.result.toolCalls?.length > 0) {
                return failure(
                    ERROR_CODES.LLM_TOOL_APPROVAL_REQUIRED,
                    'Модель предложила инструменты, но эта диалоговая сессия работает без инструментов. Предложения не выполнялись.'
                );
            }
            if (typeof result.result.content !== 'string' || result.result.content.trim() === '') {
                return failure(ERROR_CODES.LLM_INVALID_RESPONSE, 'Модель вернула пустой текстовый ответ. История не изменена.');
            }

            this.#history = [...candidateHistory, { role: 'assistant', content: result.result.content }];
            return success({
                content: result.result.content,
                provider: result.result.provider,
                model: result.result.model,
                usage: result.result.usage,
                historyMessages: this.#history.length
            });
        } catch (error) {
            return failure(ERROR_CODES.LLM_REQUEST_FAILED, error instanceof Error ? error.message : 'Ошибка диалоговой сессии.');
        } finally {
            this.#busy = false;
        }
    }
}

module.exports = {
    LLMConversationSession,
    DEFAULT_SYSTEM_PROMPT
};
