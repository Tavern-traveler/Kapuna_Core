'use strict';

const DEFAULT_LIMITS = Object.freeze({
    maxMessages: 44,
    maxHistoryMessages: 40,
    maxHistoryChars: 80000,
    maxContextChars: 12000,
    maxSupplementalContextChars: 24000,
    maxInputChars: 100000
});

function isPlainObject(value) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
}

class ContextManager {
    #limits;
    #tokenCounter;
    #contextWindowTokens;
    #reservedOutputTokens;

    constructor({ limits = {}, tokenCounter = null, contextWindowTokens = null, reservedOutputTokens = 0 } = {}) {
        if (!isPlainObject(limits)) throw new TypeError('ContextManager limits должны быть объектом.');
        const allowedLimitNames = new Set(Object.keys(DEFAULT_LIMITS));
        for (const name of Object.keys(limits)) {
            if (!allowedLimitNames.has(name)) throw new TypeError(`Неизвестный лимит ContextManager: ${name}.`);
        }
        const normalized = { ...DEFAULT_LIMITS, ...limits };
        for (const [name, value] of Object.entries(normalized)) {
            if (!Number.isSafeInteger(value) || value < 1) {
                throw new TypeError(`Лимит ${name} должен быть положительным целым числом.`);
            }
        }
        if (tokenCounter !== null && typeof tokenCounter !== 'function') {
            throw new TypeError('tokenCounter должен быть функцией или null.');
        }
        if (contextWindowTokens !== null && (!Number.isSafeInteger(contextWindowTokens) || contextWindowTokens < 1)) {
            throw new TypeError('contextWindowTokens должен быть положительным целым числом или null.');
        }
        if (!Number.isSafeInteger(reservedOutputTokens) || reservedOutputTokens < 0) {
            throw new TypeError('reservedOutputTokens должен быть неотрицательным целым числом.');
        }
        if (contextWindowTokens !== null && tokenCounter === null) {
            throw new TypeError('Для токенного бюджета требуется точный или явно выбранный tokenCounter.');
        }
        this.#limits = Object.freeze(normalized);
        this.#tokenCounter = tokenCounter;
        this.#contextWindowTokens = contextWindowTokens;
        this.#reservedOutputTokens = reservedOutputTokens;
    }

    getCapabilities() {
        return Object.freeze({
            mode: this.#tokenCounter ? 'token-aware' : 'character-guarded',
            tokenBudgetAvailable: this.#contextWindowTokens !== null,
            contextWindowTokens: this.#contextWindowTokens,
            reservedOutputTokens: this.#reservedOutputTokens,
            tokenizer: this.#tokenCounter?.metadata ?? null,
            limits: this.#limits
        });
    }

    prepare({ messages, tools = [], historyMessages = 0, historyChars = 0, contextChars = 0, supplementalContextChars = 0 } = {}) {
        if (!Array.isArray(messages) || messages.length === 0 ||
            messages.some(message => !isPlainObject(message) || typeof message.role !== 'string' || typeof message.content !== 'string') ||
            !Array.isArray(tools) || tools.some(tool => !isPlainObject(tool)) ||
            !Number.isSafeInteger(historyMessages) || historyMessages < 0 ||
            !Number.isSafeInteger(historyChars) || historyChars < 0 ||
            !Number.isSafeInteger(contextChars) || contextChars < 0 ||
            !Number.isSafeInteger(supplementalContextChars) || supplementalContextChars < 0) {
            return { success: false, code: 'INVALID_INPUT', message: 'ContextManager получил некорректные данные запроса.' };
        }
        if (historyMessages > this.#limits.maxHistoryMessages || historyChars > this.#limits.maxHistoryChars) {
            return { success: false, code: 'LLM_INPUT_TOO_LARGE', message: 'История диалога достигла внутреннего лимита. Очистите сессию перед продолжением.' };
        }
        if (contextChars > this.#limits.maxContextChars) {
            return { success: false, code: 'LLM_INPUT_TOO_LARGE', message: `Контекст памяти превышает внутренний лимит ${this.#limits.maxContextChars} символов.` };
        }
        if (supplementalContextChars > this.#limits.maxSupplementalContextChars) {
            return { success: false, code: 'LLM_INPUT_TOO_LARGE', message: `Дополнительный контекст превышает внутренний лимит ${this.#limits.maxSupplementalContextChars} символов.` };
        }
        const contentChars = messages.reduce((total, message) => total + message.content.length, 0);
        if (messages.length > this.#limits.maxMessages || contentChars >
            this.#limits.maxHistoryChars + this.#limits.maxContextChars + this.#limits.maxSupplementalContextChars) {
            return { success: false, code: 'LLM_INPUT_TOO_LARGE', message: 'История диалога или контекст достигли внутреннего лимита. Очистите сессию перед продолжением.' };
        }
        let serializedChars;
        let toolChars;
        try {
            toolChars = JSON.stringify(tools).length;
            serializedChars = JSON.stringify(messages).length + toolChars;
        } catch {
            return { success: false, code: 'INVALID_INPUT', message: 'Сообщения контекста не удалось сериализовать.' };
        }
        if (serializedChars > this.#limits.maxInputChars) {
            return { success: false, code: 'LLM_INPUT_TOO_LARGE', message: `Запрос превышает лимит ${this.#limits.maxInputChars} символов.` };
        }
        let estimatedTokens = null;
        if (this.#tokenCounter) {
            try {
                estimatedTokens = this.#tokenCounter(messages, tools);
            } catch {
                return { success: false, code: 'LLM_INPUT_TOO_LARGE', message: 'Не удалось безопасно оценить токенный размер контекста.' };
            }
            if (!Number.isSafeInteger(estimatedTokens) || estimatedTokens < 0) {
                return { success: false, code: 'LLM_INPUT_TOO_LARGE', message: 'Токенизатор вернул некорректную оценку размера контекста.' };
            }
            if (this.#contextWindowTokens !== null && estimatedTokens + this.#reservedOutputTokens > this.#contextWindowTokens) {
                return { success: false, code: 'LLM_INPUT_TOO_LARGE', message: `Контекст занимает ${estimatedTokens} токенов; вместе с резервом ${this.#reservedOutputTokens} токенов он превышает доступное окно.` };
            }
        }
        return {
            success: true,
            messages,
            budget: Object.freeze({
                mode: this.#tokenCounter ? 'token-aware' : 'character-guarded',
                serializedChars,
                contentChars,
                historyChars,
                toolChars,
                estimatedTokens,
                contextWindowTokens: this.#contextWindowTokens,
                reservedOutputTokens: this.#reservedOutputTokens
            })
        };
    }
}

module.exports = { ContextManager, DEFAULT_LIMITS };
