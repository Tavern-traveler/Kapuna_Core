'use strict';

const { success, failure, ERROR_CODES } = require('../core/result');
const { LLMProviderError } = require('./provider-error');
const { validateLLMConfig } = require('../config/llm-config');

const MESSAGE_ROLES = new Set(['system', 'user', 'assistant', 'tool']);
const FINISH_REASONS = new Set(['stop', 'tool_calls', 'length', 'unknown']);
const PROVIDER_ERROR_MAP = Object.freeze({
    PROVIDER_UNAVAILABLE: ERROR_CODES.LLM_PROVIDER_UNAVAILABLE,
    AUTHENTICATION_FAILED: ERROR_CODES.LLM_AUTHENTICATION_FAILED,
    RATE_LIMITED: ERROR_CODES.LLM_RATE_LIMITED,
    TIMEOUT: ERROR_CODES.LLM_TIMEOUT,
    ABORTED: ERROR_CODES.LLM_ABORTED,
    CONTEXT_OVERFLOW: ERROR_CODES.LLM_CONTEXT_OVERFLOW,
    INVALID_RESPONSE: ERROR_CODES.LLM_INVALID_RESPONSE
});

function isPlainObject(value) {
    if (value === null || typeof value !== 'object') {
        return false;
    }

    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
}

function rejectUnknownFields(value, allowedFields, label) {
    for (const field of Object.keys(value)) {
        if (!allowedFields.has(field)) {
            throw new TypeError(`Неизвестное поле "${field}" в ${label}.`);
        }
    }
}

function cloneJson(value, label) {
    try {
        return JSON.parse(JSON.stringify(value));
    } catch (error) {
        throw new TypeError(`${label} должен содержать только JSON-совместимые данные.`, {
            cause: error
        });
    }
}

function validateTool(tool, index) {
    if (!isPlainObject(tool)) {
        throw new TypeError(`Инструмент ${index} должен быть объектом.`);
    }

    rejectUnknownFields(tool, new Set(['name', 'description', 'inputSchema']), `инструменте ${index}`);

    if (
        typeof tool.name !== 'string' ||
        !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(tool.name)
    ) {
        throw new TypeError(`Инструмент ${index} имеет некорректное имя.`);
    }

    if (typeof tool.description !== 'string' || tool.description.length > 2000) {
        throw new TypeError(`Описание инструмента ${index} должно быть строкой не длиннее 2000 символов.`);
    }

    if (!isPlainObject(tool.inputSchema) || tool.inputSchema.type !== 'object') {
        throw new TypeError(`inputSchema инструмента ${index} должен быть объектной JSON-схемой.`);
    }

    return {
        name: tool.name,
        description: tool.description,
        inputSchema: cloneJson(tool.inputSchema, `inputSchema инструмента ${index}`)
    };
}

function validateRequest(request) {
    if (!isPlainObject(request)) {
        throw new TypeError('Запрос LLM должен быть обычным объектом.');
    }

    rejectUnknownFields(
        request,
        new Set(['messages', 'tools', 'model', 'temperature', 'maxTokens']),
        'запросе LLM'
    );

    if (!Array.isArray(request.messages) || request.messages.length === 0 || request.messages.length > 100) {
        throw new TypeError('messages должен быть непустым массивом не более чем из 100 сообщений.');
    }

    const messages = request.messages.map((message, index) => {
        if (!isPlainObject(message)) {
            throw new TypeError(`Сообщение ${index} должно быть объектом.`);
        }

        rejectUnknownFields(
            message,
            new Set(['role', 'content', 'name', 'toolCallId']),
            `сообщении ${index}`
        );

        if (!MESSAGE_ROLES.has(message.role)) {
            throw new TypeError(`Сообщение ${index} имеет неизвестную роль.`);
        }

        if (typeof message.content !== 'string' || message.content.length > 50000) {
            throw new TypeError(`Содержимое сообщения ${index} должно быть строкой не длиннее 50000 символов.`);
        }

        const normalized = {
            role: message.role,
            content: message.content
        };

        if (message.name !== undefined) {
            if (typeof message.name !== 'string' || message.name.length > 128) {
                throw new TypeError(`name сообщения ${index} должен быть строкой не длиннее 128 символов.`);
            }
            normalized.name = message.name;
        }

        if (message.toolCallId !== undefined) {
            if (typeof message.toolCallId !== 'string' || message.toolCallId.length > 128) {
                throw new TypeError(`toolCallId сообщения ${index} должен быть строкой не длиннее 128 символов.`);
            }
            normalized.toolCallId = message.toolCallId;
        }

        return normalized;
    });

    let tools = [];
    if (request.tools !== undefined) {
        if (!Array.isArray(request.tools) || request.tools.length > 64) {
            throw new TypeError('tools должен быть массивом не более чем из 64 инструментов.');
        }
        tools = request.tools.map(validateTool);
        const toolNames = new Set();
        for (const tool of tools) {
            if (toolNames.has(tool.name)) {
                throw new TypeError(`Повторяющееся имя инструмента: ${tool.name}.`);
            }
            toolNames.add(tool.name);
        }
    }

    let model = null;
    if (request.model !== undefined) {
        if (typeof request.model !== 'string' || request.model.trim() === '' || request.model.length > 128) {
            throw new TypeError('model должен быть непустой строкой не длиннее 128 символов.');
        }
        model = request.model.trim();
    }

    let temperature = null;
    if (request.temperature !== undefined) {
        if (typeof request.temperature !== 'number' || !Number.isFinite(request.temperature) ||
            request.temperature < 0 || request.temperature > 2) {
            throw new TypeError('temperature должен быть числом от 0 до 2.');
        }
        temperature = request.temperature;
    }

    let maxTokens = null;
    if (request.maxTokens !== undefined) {
        if (!Number.isSafeInteger(request.maxTokens) || request.maxTokens < 1 || request.maxTokens > 200000) {
            throw new TypeError('maxTokens должен быть целым числом от 1 до 200000.');
        }
        maxTokens = request.maxTokens;
    }

    return {
        messages,
        tools,
        model,
        temperature,
        maxTokens
    };
}

function validateResponse(response, maxOutputChars) {
    if (!isPlainObject(response)) {
        throw new TypeError('Ответ провайдера должен быть обычным объектом.');
    }

    rejectUnknownFields(
        response,
        new Set(['content', 'toolCalls', 'finishReason', 'usage', 'model']),
        'ответе провайдера'
    );

    if (response.content !== null && typeof response.content !== 'string') {
        throw new TypeError('content ответа должен быть строкой или null.');
    }

    const content = response.content ?? '';
    if (content.length > maxOutputChars) {
        throw new RangeError(`Ответ провайдера превышает лимит ${maxOutputChars} символов.`);
    }

    const toolCalls = response.toolCalls === undefined ? [] : response.toolCalls;
    if (!Array.isArray(toolCalls) || toolCalls.length > 32) {
        throw new TypeError('toolCalls должен быть массивом не более чем из 32 вызовов.');
    }

    const callIds = new Set();
    const normalizedCalls = toolCalls.map((call, index) => {
        if (!isPlainObject(call)) {
            throw new TypeError(`toolCall ${index} должен быть объектом.`);
        }

        rejectUnknownFields(call, new Set(['id', 'name', 'arguments']), `toolCall ${index}`);

        if (typeof call.id !== 'string' || call.id.trim() === '' || call.id.length > 128) {
            throw new TypeError(`toolCall ${index} имеет некорректный id.`);
        }
        if (callIds.has(call.id)) {
            throw new TypeError(`Повторяющийся id toolCall: ${call.id}.`);
        }
        callIds.add(call.id);

        if (
            typeof call.name !== 'string' ||
            !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(call.name)
        ) {
            throw new TypeError(`toolCall ${index} имеет некорректное имя.`);
        }

        if (!isPlainObject(call.arguments)) {
            throw new TypeError(`arguments toolCall ${index} должен быть обычным объектом.`);
        }

        return {
            id: call.id,
            name: call.name,
            arguments: cloneJson(call.arguments, `arguments toolCall ${index}`)
        };
    });

    const finishReason = response.finishReason ?? (normalizedCalls.length > 0 ? 'tool_calls' : 'stop');
    if (!FINISH_REASONS.has(finishReason)) {
        throw new TypeError('Неизвестный finishReason ответа провайдера.');
    }

    if (normalizedCalls.length > 0 && finishReason !== 'tool_calls') {
        throw new TypeError('Ответ с toolCalls должен иметь finishReason "tool_calls".');
    }
    if (normalizedCalls.length === 0 && finishReason === 'tool_calls') {
        throw new TypeError('finishReason "tool_calls" требует хотя бы один toolCall.');
    }

    if (content.trim() === '' && normalizedCalls.length === 0) {
        throw new TypeError('Пустой ответ без toolCalls недопустим.');
    }

    let usage = null;
    if (response.usage !== undefined && response.usage !== null) {
        if (!isPlainObject(response.usage)) {
            throw new TypeError('usage ответа должен быть объектом.');
        }

        rejectUnknownFields(response.usage, new Set(['inputTokens', 'outputTokens']), 'usage');

        const inputTokens = response.usage.inputTokens ?? 0;
        const outputTokens = response.usage.outputTokens ?? 0;

        if (!Number.isSafeInteger(inputTokens) || inputTokens < 0 ||
            !Number.isSafeInteger(outputTokens) || outputTokens < 0) {
            throw new TypeError('Количество токенов в usage должно быть неотрицательным целым числом.');
        }

        usage = { inputTokens, outputTokens };
    }

    let model = null;
    if (response.model !== undefined && response.model !== null) {
        if (typeof response.model !== 'string' || response.model.trim() === '' || response.model.length > 128) {
            throw new TypeError('model в ответе провайдера должен быть непустой строкой не длиннее 128 символов.');
        }
        model = response.model;
    }

    return {
        content,
        toolCalls: normalizedCalls,
        finishReason,
        usage,
        model
    };
}

function mapProviderError(error) {
    if (error instanceof LLMProviderError) {
        return failure(
            PROVIDER_ERROR_MAP[error.code] || ERROR_CODES.LLM_REQUEST_FAILED,
            error.message
        );
    }

    return failure(
        ERROR_CODES.LLM_REQUEST_FAILED,
        error instanceof Error ? error.message : 'Неизвестная ошибка LLM-провайдера.'
    );
}

class LLMClient {
    #config;
    #registry;

    constructor({ config, registry } = {}) {
        if (!isPlainObject(config)) {
            throw new TypeError('LLMClient требует проверенную конфигурацию.');
        }

        if (!registry || typeof registry.get !== 'function') {
            throw new TypeError('LLMClient требует реестр провайдеров.');
        }

        this.#config = validateLLMConfig(config);
        this.#registry = registry;
    }

    async complete(request, options = {}) {
        if (!this.#config.enabled) {
            return failure(ERROR_CODES.LLM_DISABLED, 'Интеграция LLM отключена в конфигурации.');
        }

        if (!isPlainObject(options)) {
            return failure(ERROR_CODES.INVALID_INPUT, 'Параметры вызова LLM должны быть объектом.');
        }

        try {
            rejectUnknownFields(options, new Set(['provider', 'signal', 'timeoutMs']), 'параметрах вызова LLM');
        } catch (error) {
            return failure(ERROR_CODES.INVALID_INPUT, error.message);
        }

        let normalizedRequest;
        try {
            normalizedRequest = validateRequest(request);
        } catch (error) {
            return failure(ERROR_CODES.INVALID_INPUT, error.message);
        }

        const inputChars = normalizedRequest.messages.reduce((total, message) => {
            return total + message.content.length;
        }, 0) + JSON.stringify(normalizedRequest.tools).length;

        if (inputChars > this.#config.maxInputChars) {
            return failure(
                ERROR_CODES.LLM_INPUT_TOO_LARGE,
                `Запрос превышает лимит ${this.#config.maxInputChars} символов.`
            );
        }

        const maxTokens = normalizedRequest.maxTokens ?? this.#config.maxOutputTokens;
        if (maxTokens > this.#config.maxOutputTokens) {
            return failure(
                ERROR_CODES.INVALID_INPUT,
                `maxTokens не может превышать настроенный лимит ${this.#config.maxOutputTokens}.`
            );
        }

        const providerName = options.provider ?? this.#config.defaultProvider;
        if (
            typeof providerName !== 'string' ||
            !/^[a-z0-9][a-z0-9._-]{0,63}$/i.test(providerName)
        ) {
            return failure(ERROR_CODES.INVALID_INPUT, 'Некорректное имя LLM-провайдера.');
        }

        const providerConfig = this.#config.providers?.[providerName];
        if (!providerConfig) {
            return failure(
                ERROR_CODES.LLM_PROVIDER_NOT_CONFIGURED,
                `Провайдер "${providerName}" отсутствует в конфигурации.`
            );
        }

        if (providerConfig.enabled !== true) {
            return failure(
                ERROR_CODES.LLM_PROVIDER_DISABLED,
                `Провайдер "${providerName}" отключён в конфигурации.`
            );
        }

        const provider = this.#registry.get(providerName);
        if (!provider) {
            return failure(
                ERROR_CODES.LLM_PROVIDER_NOT_AVAILABLE,
                `Адаптер провайдера "${providerName}" не зарегистрирован.`
            );
        }

        if (normalizedRequest.tools.length > 0 && !provider.capabilities.toolCalling) {
            return failure(
                ERROR_CODES.LLM_CAPABILITY_UNSUPPORTED,
                `Провайдер "${providerName}" не поддерживает вызов инструментов.`
            );
        }

        const timeoutMs = options.timeoutMs ?? this.#config.timeoutMs;
        if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 300000) {
            return failure(ERROR_CODES.INVALID_INPUT, 'timeoutMs должен быть целым числом от 1 до 300000.');
        }

        const callerSignal = options.signal;
        if (
            callerSignal !== undefined &&
            (callerSignal === null || typeof callerSignal.addEventListener !== 'function' ||
                typeof callerSignal.aborted !== 'boolean')
        ) {
            return failure(ERROR_CODES.INVALID_INPUT, 'signal должен быть AbortSignal.');
        }

        if (callerSignal?.aborted) {
            return failure(ERROR_CODES.LLM_ABORTED, 'Запрос LLM отменён до отправки.');
        }

        const controller = new AbortController();
        let timedOut = false;
        let callerAborted = false;

        const onCallerAbort = () => {
            callerAborted = true;
            controller.abort(new LLMProviderError('ABORTED', 'Запрос LLM отменён вызывающей стороной.'));
        };

        callerSignal?.addEventListener('abort', onCallerAbort, { once: true });

        const timer = setTimeout(() => {
            timedOut = true;
            controller.abort(new LLMProviderError('TIMEOUT', `Превышено время ожидания LLM (${timeoutMs} мс).`));
        }, timeoutMs);

        let onControllerAbort;
        const abortPromise = new Promise((resolve, reject) => {
            onControllerAbort = () => {
                reject(controller.signal.reason || new LLMProviderError('ABORTED', 'Запрос LLM отменён.'));
            };
            controller.signal.addEventListener('abort', onControllerAbort, { once: true });
        });

        try {
            const deepFreeze = value => {
                if (value && typeof value === 'object' && !Object.isFrozen(value)) {
                    for (const nested of Object.values(value)) {
                        deepFreeze(nested);
                    }
                    Object.freeze(value);
                }
                return value;
            };

            const providerRequest = deepFreeze({
                messages: normalizedRequest.messages,
                tools: normalizedRequest.tools,
                model: normalizedRequest.model,
                temperature: normalizedRequest.temperature,
                maxTokens
            });

            const rawResponse = await Promise.race([
                Promise.resolve().then(() => provider.complete(providerRequest, {
                    signal: controller.signal
                })),
                abortPromise
            ]);

            let normalizedResponse;
            try {
                normalizedResponse = validateResponse(rawResponse, this.#config.maxOutputChars);
            } catch (error) {
                if (error instanceof RangeError) {
                    return failure(ERROR_CODES.LLM_OUTPUT_TOO_LARGE, error.message);
                }
                return failure(ERROR_CODES.LLM_INVALID_RESPONSE, error.message);
            }

            const outputChars = normalizedResponse.content.length +
                JSON.stringify(normalizedResponse.toolCalls).length;
            if (outputChars > this.#config.maxOutputChars) {
                return failure(
                    ERROR_CODES.LLM_OUTPUT_TOO_LARGE,
                    `Ответ превышает лимит ${this.#config.maxOutputChars} символов.`
                );
            }

            if (normalizedResponse.toolCalls.length > 0 && !provider.capabilities.toolCalling) {
                return failure(
                    ERROR_CODES.LLM_INVALID_RESPONSE,
                    `Провайдер "${providerName}" вернул toolCalls без соответствующей capability.`
                );
            }

            const allowedToolNames = new Set(normalizedRequest.tools.map(tool => tool.name));
            const unknownToolCall = normalizedResponse.toolCalls.find(
                toolCall => !allowedToolNames.has(toolCall.name)
            );
            if (unknownToolCall) {
                return failure(
                    ERROR_CODES.LLM_INVALID_RESPONSE,
                    `Провайдер вернул не объявленный инструмент "${unknownToolCall.name}".`
                );
            }

            return success({
                provider: providerName,
                model: normalizedResponse.model || normalizedRequest.model,
                content: normalizedResponse.content,
                toolCalls: normalizedResponse.toolCalls,
                finishReason: normalizedResponse.finishReason,
                usage: normalizedResponse.usage
            });
        } catch (error) {
            if (timedOut) {
                return failure(ERROR_CODES.LLM_TIMEOUT, `Превышено время ожидания LLM (${timeoutMs} мс).`);
            }

            if (callerAborted) {
                return failure(ERROR_CODES.LLM_ABORTED, 'Запрос LLM отменён вызывающей стороной.');
            }

            return mapProviderError(error);
        } finally {
            clearTimeout(timer);
            callerSignal?.removeEventListener('abort', onCallerAbort);
            if (onControllerAbort) {
                controller.signal.removeEventListener('abort', onControllerAbort);
            }
        }
    }
}

module.exports = {
    LLMClient,
    validateRequest,
    validateResponse
};
