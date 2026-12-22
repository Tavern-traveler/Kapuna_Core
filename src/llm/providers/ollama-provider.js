'use strict';

const crypto = require('node:crypto');
const { LLMProviderError } = require('../provider-error');
const { readBoundedResponseText } = require('./http-utils');

const DEFAULT_BASE_URL = 'http://127.0.0.1:11434';
const LOOPBACK_HOSTS = new Set(['127.0.0.1', '[::1]']);

function validateBaseUrl(value) {
    if (typeof value !== 'string' || value.trim() === '') {
        throw new TypeError('Ollama baseUrl должен быть непустой строкой.');
    }

    let url;
    try {
        url = new URL(value);
    } catch (error) {
        throw new TypeError('Ollama baseUrl содержит некорректный URL.', { cause: error });
    }

    if (
        url.protocol !== 'http:' ||
        !LOOPBACK_HOSTS.has(url.hostname) ||
        url.username !== '' ||
        url.password !== '' ||
        (url.pathname !== '/' && url.pathname !== '') ||
        url.search !== '' ||
        url.hash !== ''
    ) {
        throw new TypeError(
            'Ollama baseUrl должен указывать только на локальный loopback HTTP endpoint без учётных данных и дополнительных путей.'
        );
    }

    return url.origin;
}

function validateModel(value, required = false) {
    if (value === null || value === undefined || value === '') {
        if (required) {
            throw new TypeError('Для Ollama необходимо указать имя установленной модели.');
        }
        return null;
    }

    if (
        typeof value !== 'string' ||
        value.trim() === '' ||
        value.length > 128 ||
        /\s/.test(value)
    ) {
        throw new TypeError('Имя модели Ollama должно быть непустой строкой без пробелов и не длиннее 128 символов.');
    }

    return value.trim();
}

function optionalTokenCount(value, label) {
    if (value === undefined || value === null) {
        return 0;
    }

    if (!Number.isSafeInteger(value) || value < 0) {
        throw new LLMProviderError('INVALID_RESPONSE', `Ollama вернула некорректное значение ${label}.`);
    }

    return value;
}

function mapFinishReason(value, hasToolCalls = false) {
    if (hasToolCalls) return 'tool_calls';
    if (value === 'stop') return 'stop';
    if (value === 'length') return 'length';
    return 'unknown';
}

function parseToolArguments(value, index) {
    let parsed = value;
    if (typeof value === 'string') {
        try {
            parsed = JSON.parse(value);
        } catch (error) {
            throw new LLMProviderError('INVALID_RESPONSE', `Ollama вернула некорректный JSON аргументов инструмента ${index}.`, { cause: error });
        }
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) ||
        (Object.getPrototypeOf(parsed) !== Object.prototype && Object.getPrototypeOf(parsed) !== null)) {
        throw new LLMProviderError('INVALID_RESPONSE', `Аргументы инструмента ${index} должны быть JSON-объектом.`);
    }
    return parsed;
}

function normalizeToolCalls(value) {
    if (value === undefined || value === null) return [];
    if (!Array.isArray(value) || value.length > 32) {
        throw new LLMProviderError('INVALID_RESPONSE', 'Ollama вернула некорректный список tool_calls.');
    }
    const ids = new Set();
    return value.map((call, index) => {
        const fn = call?.function;
        if (!fn || typeof fn !== 'object' || typeof fn.name !== 'string' ||
            !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(fn.name)) {
            throw new LLMProviderError('INVALID_RESPONSE', `Ollama вернула некорректный вызов инструмента ${index}.`);
        }
        const id = typeof call.id === 'string' && call.id.trim()
            ? call.id.trim()
            : `ollama-${crypto.randomUUID()}`;
        if (id.length > 128 || ids.has(id)) {
            throw new LLMProviderError('INVALID_RESPONSE', `Ollama вернула повторяющийся или некорректный ID вызова ${index}.`);
        }
        ids.add(id);
        return { id, name: fn.name, arguments: parseToolArguments(fn.arguments ?? {}, index) };
    });
}

function normalizeToolDefinitions(tools) {
    if (!Array.isArray(tools) || tools.length > 64) {
        throw new LLMProviderError('INVALID_RESPONSE', 'Ollama adapter получил некорректный список tools.');
    }
    return tools.map((tool, index) => {
        if (!tool || typeof tool.name !== 'string' || !tool.inputSchema || typeof tool.inputSchema !== 'object') {
            throw new LLMProviderError('INVALID_RESPONSE', `Некорректное описание инструмента ${index}.`);
        }
        return {
            type: 'function',
            function: {
                name: tool.name,
                description: tool.description,
                parameters: tool.inputSchema
            }
        };
    });
}

class OllamaProvider {
    #baseUrl;
    #model;
    #fetch;

    constructor({ baseUrl = DEFAULT_BASE_URL, model = null, fetchImpl = globalThis.fetch } = {}) {
        if (typeof fetchImpl !== 'function') {
            throw new TypeError('OllamaProvider требует совместимую функцию fetch.');
        }

        this.#baseUrl = validateBaseUrl(baseUrl);
        this.#model = validateModel(model);
        this.#fetch = fetchImpl;
        this.capabilities = Object.freeze({
            chat: true,
            toolCalling: true
        });
    }

    async complete(request, { signal } = {}) {
        if (signal?.aborted) {
            throw new LLMProviderError('ABORTED', 'Запрос Ollama отменён до отправки.');
        }

        if (!request || typeof request !== 'object' || Array.isArray(request)) {
            throw new LLMProviderError('INVALID_RESPONSE', 'Ollama adapter получил некорректный запрос.');
        }

        const tools = request.tools === undefined ? [] : normalizeToolDefinitions(request.tools);

        const model = validateModel(this.#model, true);
        if (request.model !== null && request.model !== undefined && request.model !== model) {
            throw new LLMProviderError(
                'INVALID_RESPONSE',
                'Выбор модели Ollama определяется доверенной конфигурацией provider.'
            );
        }
        if (!Array.isArray(request.messages) || request.messages.length === 0) {
            throw new LLMProviderError('INVALID_RESPONSE', 'Ollama adapter получил пустую историю сообщений.');
        }

        const messages = request.messages.map((message, index) => {
            if (!message || typeof message !== 'object' ||
                !['system', 'user', 'assistant', 'tool'].includes(message.role) ||
                typeof message.content !== 'string') {
                throw new LLMProviderError('INVALID_RESPONSE', `Ollama adapter получил некорректное сообщение ${index}.`);
            }
            const normalized = { role: message.role, content: message.content };
            if (message.role === 'tool') {
                if (typeof message.name !== 'string' || !message.name.trim() ||
                    typeof message.toolCallId !== 'string' || !message.toolCallId.trim()) {
                    throw new LLMProviderError(
                        'INVALID_RESPONSE',
                        `Ollama adapter получил tool-сообщение ${index} без имени инструмента или toolCallId.`
                    );
                }
                // Ollama's native /api/chat schema uses tool_name for tool results.
                // toolCallId is validated at the shared boundary, but Ollama correlates
                // the result by tool name rather than an OpenAI-style tool_call_id.
                normalized.tool_name = message.name;
            }
            if (message.role === 'assistant' && Array.isArray(message.toolCalls)) {
                normalized.tool_calls = message.toolCalls.map(call => ({
                    id: call.id,
                    type: 'function',
                    function: { name: call.name, arguments: call.arguments }
                }));
            }
            return normalized;
        });

        const payload = { model, messages, stream: false };
        if (tools.length > 0) payload.tools = tools;

        const options = {};
        if (request.temperature !== null && request.temperature !== undefined) {
            options.temperature = request.temperature;
        }
        if (request.maxTokens !== null && request.maxTokens !== undefined) {
            options.num_predict = request.maxTokens;
        }
        if (Object.keys(options).length > 0) {
            payload.options = options;
        }

        let response;
        try {
            response = await this.#fetch(`${this.#baseUrl}/api/chat`, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify(payload),
                signal,
                redirect: 'error'
            });
        } catch (error) {
            if (signal?.aborted || error?.name === 'AbortError') {
                throw new LLMProviderError('ABORTED', 'Запрос Ollama был отменён.');
            }
            throw new LLMProviderError(
                'PROVIDER_UNAVAILABLE',
                'Локальный Ollama endpoint недоступен. Проверьте, запущен ли Ollama.',
                { retryable: true }
            );
        }

        let responseText;
        try {
            responseText = await readBoundedResponseText(response);
        } catch (error) {
            if (signal?.aborted || error?.name === 'AbortError') {
                throw new LLMProviderError('ABORTED', 'Чтение ответа Ollama было отменено.');
            }
            throw new LLMProviderError('INVALID_RESPONSE', 'Не удалось прочитать ответ Ollama.', { cause: error });
        }

        let body = null;
        try {
            body = JSON.parse(responseText);
        } catch (error) {
            if (response.ok) {
                throw new LLMProviderError('INVALID_RESPONSE', 'Ollama вернула некорректный JSON.', { cause: error });
            }
            body = { error: responseText.slice(0, 500) };
        }

        if (!response.ok) {
            const message = typeof body?.error === 'string' && body.error.trim()
                ? body.error.trim().slice(0, 500)
                : `HTTP ${response.status}`;

            if (response.status === 401 || response.status === 403) {
                throw new LLMProviderError('AUTHENTICATION_FAILED', `Ollama отклонила запрос: ${message}`);
            }
            if (response.status === 429) {
                throw new LLMProviderError('RATE_LIMITED', `Ollama ограничила частоту запросов: ${message}`, { retryable: true });
            }
            if (
                response.status === 400 &&
                /(context|prompt|input).*(length|size|limit|exceed|too long)/i.test(message)
            ) {
                throw new LLMProviderError('CONTEXT_OVERFLOW', `Запрос превышает контекстное окно модели Ollama: ${message}`);
            }
            if (response.status === 400 && /(?:does not support|doesn't support|unsupported|not supported).{0,80}(?:tool|function)|(?:tool|function).{0,80}(?:unsupported|not supported|not support)/i.test(message)) {
                throw new LLMProviderError('CAPABILITY_UNSUPPORTED', `Выбранная модель или Ollama endpoint не поддерживает tool calling: ${message}`);
            }
            if (response.status >= 500 || response.status === 404) {
                throw new LLMProviderError('PROVIDER_UNAVAILABLE', `Ollama не смогла обработать запрос: ${message}`, { retryable: true });
            }
            throw new LLMProviderError('INVALID_RESPONSE', `Ollama отклонила запрос: ${message}`);
        }

        if (!body || typeof body !== 'object' || body.done !== true ||
            !body.message || typeof body.message !== 'object') {
            throw new LLMProviderError('INVALID_RESPONSE', 'Ollama вернула ответ неожиданной структуры или незавершённый поток.');
        }

        const toolCalls = normalizeToolCalls(body.message.tool_calls);
        const content = body.message.content === null || body.message.content === undefined
            ? ''
            : body.message.content;
        if (typeof content !== 'string') {
            throw new LLMProviderError('INVALID_RESPONSE', 'Ollama вернула некорректное содержимое сообщения.');
        }

        if (body.message.images !== undefined && body.message.images !== null) {
            throw new LLMProviderError('INVALID_RESPONSE', 'Текущий Ollama adapter поддерживает только текстовые ответы.');
        }

        if (content.trim() === '' && toolCalls.length === 0) {
            throw new LLMProviderError('INVALID_RESPONSE', 'Ollama вернула пустой ответ без вызовов инструментов.');
        }

        return {
            content,
            toolCalls,
            finishReason: mapFinishReason(body.done_reason, toolCalls.length > 0),
            usage: {
                inputTokens: optionalTokenCount(body.prompt_eval_count, 'prompt_eval_count'),
                outputTokens: optionalTokenCount(body.eval_count, 'eval_count')
            },
            model: typeof body.model === 'string' && body.model.trim()
                ? body.model.trim()
                : model
        };
    }
}

OllamaProvider.DEFAULT_BASE_URL = DEFAULT_BASE_URL;

module.exports = OllamaProvider;
