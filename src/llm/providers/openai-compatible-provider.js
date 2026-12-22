'use strict';

const crypto = require('node:crypto');
const { LLMProviderError } = require('../provider-error');
const { readBoundedResponseText } = require('./http-utils');

const DEFAULT_BASE_URL = 'http://127.0.0.1:1234/v1';
const MAX_RESPONSE_BYTES = 2_000_000;
const ENV_NAME = /^[A-Z_][A-Z0-9_]{0,127}$/;

function validateBaseUrl(value) {
    if (typeof value !== 'string' || value.trim() === '') {
        throw new TypeError('OpenAI-compatible baseUrl должен быть непустой строкой.');
    }

    let url;
    try {
        url = new URL(value);
    } catch (error) {
        throw new TypeError('OpenAI-compatible baseUrl содержит некорректный URL.', { cause: error });
    }

    const loopback = new Set(['127.0.0.1', '[::1]']);
    const localHttp = url.protocol === 'http:' && loopback.has(url.hostname);
    const secureRemote = url.protocol === 'https:';
    if (
        (!localHttp && !secureRemote) ||
        url.username !== '' ||
        url.password !== '' ||
        url.search !== '' ||
        url.hash !== '' ||
        url.pathname.split('/').some(segment => segment === '.' || segment === '..')
    ) {
        throw new TypeError('OpenAI-compatible baseUrl должен использовать HTTPS либо локальный loopback HTTP без учётных данных, query и fragment.');
    }

    return url.toString().replace(/\/+$/, '');
}

function validateModel(value, required = false) {
    if (value === null || value === undefined || value === '') {
        if (required) throw new TypeError('Для OpenAI-compatible provider необходимо указать имя модели.');
        return null;
    }
    if (typeof value !== 'string' || value.trim() === '' || value.length > 256 || /[\r\n]/.test(value)) {
        throw new TypeError('Имя модели должно быть непустой строкой не длиннее 256 символов без переводов строк.');
    }
    return value.trim();
}

function validateApiKeyEnv(value) {
    if (value === null || value === undefined || value === '') return null;
    if (typeof value !== 'string' || !ENV_NAME.test(value)) {
        throw new TypeError('apiKeyEnv должен содержать только имя переменной окружения в формате A-Z, 0-9 и _.');
    }
    return value;
}

function tokenCount(value, label) {
    if (value === undefined || value === null) return 0;
    if (!Number.isSafeInteger(value) || value < 0) {
        throw new LLMProviderError('INVALID_RESPONSE', `Провайдер вернул некорректное значение ${label}.`);
    }
    return value;
}

function finishReason(value, hasToolCalls = false) {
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
            throw new LLMProviderError('INVALID_RESPONSE', `Провайдер вернул некорректный JSON аргументов инструмента ${index}.`, { cause: error });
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
        throw new LLMProviderError('INVALID_RESPONSE', 'Провайдер вернул некорректный список tool_calls.');
    }
    const ids = new Set();
    return value.map((call, index) => {
        const fn = call?.function;
        if (!fn || typeof fn !== 'object' || typeof fn.name !== 'string' ||
            !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(fn.name)) {
            throw new LLMProviderError('INVALID_RESPONSE', `Провайдер вернул некорректный вызов инструмента ${index}.`);
        }
        const id = typeof call.id === 'string' && call.id.trim() ? call.id.trim() : `openai-${crypto.randomUUID()}`;
        if (id.length > 128 || ids.has(id)) {
            throw new LLMProviderError('INVALID_RESPONSE', `Провайдер вернул повторяющийся или некорректный ID вызова ${index}.`);
        }
        ids.add(id);
        return { id, name: fn.name, arguments: parseToolArguments(fn.arguments ?? {}, index) };
    });
}

function normalizeToolDefinitions(tools) {
    if (!Array.isArray(tools) || tools.length > 64) {
        throw new LLMProviderError('INVALID_RESPONSE', 'Получен некорректный список tools.');
    }
    return tools.map((tool, index) => {
        if (!tool || typeof tool.name !== 'string' || !tool.inputSchema || typeof tool.inputSchema !== 'object') {
            throw new LLMProviderError('INVALID_RESPONSE', `Некорректное описание инструмента ${index}.`);
        }
        return { type: 'function', function: {
            name: tool.name,
            description: tool.description,
            parameters: tool.inputSchema
        }};
    });
}

class OpenAICompatibleProvider {
    #baseUrl;
    #model;
    #apiKeyEnv;
    #maxTokensField;
    #fetch;
    #env;

    constructor({
        baseUrl = DEFAULT_BASE_URL,
        model = null,
        apiKeyEnv = null,
        maxTokensField = 'max_tokens',
        fetchImpl = globalThis.fetch,
        env = process.env
    } = {}) {
        if (typeof fetchImpl !== 'function') {
            throw new TypeError('OpenAICompatibleProvider требует совместимую функцию fetch.');
        }
        if (!['max_tokens', 'max_completion_tokens'].includes(maxTokensField)) {
            throw new TypeError('maxTokensField должен быть max_tokens или max_completion_tokens.');
        }
        this.#baseUrl = validateBaseUrl(baseUrl);
        this.#model = validateModel(model);
        this.#apiKeyEnv = validateApiKeyEnv(apiKeyEnv);
        this.#maxTokensField = maxTokensField;
        this.#fetch = fetchImpl;
        this.#env = env;
        this.capabilities = Object.freeze({ chat: true, toolCalling: true });
    }

    async complete(request, { signal } = {}) {
        if (signal?.aborted) {
            throw new LLMProviderError('ABORTED', 'Запрос к OpenAI-compatible provider отменён до отправки.');
        }
        if (!request || typeof request !== 'object' || Array.isArray(request)) {
            throw new LLMProviderError('INVALID_RESPONSE', 'Получен некорректный запрос к OpenAI-compatible provider.');
        }
        const tools = request.tools === undefined ? [] : normalizeToolDefinitions(request.tools);

        const model = validateModel(this.#model, true);
        if (request.model !== null && request.model !== undefined && request.model !== model) {
            throw new LLMProviderError('INVALID_RESPONSE', 'Выбор модели определяется доверенной конфигурацией provider.');
        }
        if (!Array.isArray(request.messages) || request.messages.length === 0) {
            throw new LLMProviderError('INVALID_RESPONSE', 'Запрос должен содержать непустой массив messages.');
        }

        const messages = request.messages.map((message, index) => {
            if (!message || typeof message !== 'object' ||
                !['system', 'user', 'assistant', 'tool'].includes(message.role) ||
                typeof message.content !== 'string') {
                throw new LLMProviderError('INVALID_RESPONSE', `Некорректное сообщение ${index}.`);
            }
            const normalized = { role: message.role, content: message.content };
            if (message.name !== undefined) normalized.name = message.name;
            if (message.role === 'tool') {
                if (typeof message.toolCallId !== 'string' || message.toolCallId.trim() === '') {
                    throw new LLMProviderError('INVALID_RESPONSE', `Сообщение tool ${index} не содержит toolCallId.`);
                }
                normalized.tool_call_id = message.toolCallId;
            }
            if (message.role === 'assistant' && Array.isArray(message.toolCalls)) {
                normalized.tool_calls = message.toolCalls.map(call => ({
                    id: call.id,
                    type: 'function',
                    function: { name: call.name, arguments: JSON.stringify(call.arguments) }
                }));
            }
            return normalized;
        });

        const payload = { model, messages, stream: false };
        if (tools.length > 0) payload.tools = tools;
        if (request.temperature !== null && request.temperature !== undefined) payload.temperature = request.temperature;
        if (request.maxTokens !== null && request.maxTokens !== undefined) payload[this.#maxTokensField] = request.maxTokens;

        const headers = { 'content-type': 'application/json', accept: 'application/json' };
        if (this.#apiKeyEnv) {
            const apiKey = this.#env?.[this.#apiKeyEnv];
            if (typeof apiKey !== 'string' || apiKey.trim() === '' || /[\r\n]/.test(apiKey)) {
                throw new LLMProviderError('AUTHENTICATION_FAILED', `Не задана переменная окружения ${this.#apiKeyEnv}.`);
            }
            headers.authorization = `Bearer ${apiKey}`;
        }

        let response;
        try {
            response = await this.#fetch(`${this.#baseUrl}/chat/completions`, {
                method: 'POST', headers, body: JSON.stringify(payload), signal, redirect: 'error'
            });
        } catch (error) {
            if (signal?.aborted || error?.name === 'AbortError') {
                throw new LLMProviderError('ABORTED', 'Запрос к OpenAI-compatible provider был отменён.');
            }
            throw new LLMProviderError('PROVIDER_UNAVAILABLE', 'OpenAI-compatible endpoint недоступен.', { retryable: true });
        }

        let responseText;
        try {
            responseText = await readBoundedResponseText(response);
        } catch (error) {
            if (error instanceof LLMProviderError) throw error;
            if (signal?.aborted || error?.name === 'AbortError') {
                throw new LLMProviderError('ABORTED', 'Чтение ответа OpenAI-compatible provider было отменено.');
            }
            throw new LLMProviderError('INVALID_RESPONSE', 'Не удалось прочитать ответ OpenAI-compatible provider.');
        }

        let body;
        try {
            body = JSON.parse(responseText);
        } catch (error) {
            if (response.ok) throw new LLMProviderError('INVALID_RESPONSE', 'Провайдер вернул некорректный JSON.', { cause: error });
            body = { error: { message: responseText.slice(0, 500) } };
        }

        if (!response.ok) {
            const message = typeof body?.error?.message === 'string'
                ? body.error.message.trim().slice(0, 500)
                : typeof body?.error === 'string' ? body.error.trim().slice(0, 500) : `HTTP ${response.status}`;
            if (response.status === 401 || response.status === 403) {
                throw new LLMProviderError('AUTHENTICATION_FAILED', `Провайдер отклонил аутентификацию: ${message}`);
            }
            if (response.status === 429) {
                throw new LLMProviderError('RATE_LIMITED', `Провайдер ограничил частоту запросов: ${message}`, { retryable: true });
            }
            if (response.status === 400 && /(context|prompt|input).*(length|size|limit|exceed|too long)/i.test(message)) {
                throw new LLMProviderError('CONTEXT_OVERFLOW', `Запрос превышает контекстное окно модели: ${message}`);
            }
            if (response.status === 400 && /(?:does not support|doesn't support|unsupported|not supported).{0,80}(?:tool|function)|(?:tool|function).{0,80}(?:unsupported|not supported|not support)/i.test(message)) {
                throw new LLMProviderError('CAPABILITY_UNSUPPORTED', `Endpoint или модель не поддерживает tool calling: ${message}`);
            }
            if (response.status >= 500 || response.status === 404) {
                throw new LLMProviderError('PROVIDER_UNAVAILABLE', `Провайдер не смог обработать запрос: ${message}`, { retryable: true });
            }
            throw new LLMProviderError('INVALID_RESPONSE', `Провайдер отклонил запрос: ${message}`);
        }

        const choice = body?.choices?.[0];
        const message = choice?.message;
        if (!message || typeof message !== 'object') {
            throw new LLMProviderError('INVALID_RESPONSE', 'Провайдер вернул ответ неожиданной структуры.');
        }
        const toolCalls = normalizeToolCalls(message.tool_calls);
        const content = message.content === null || message.content === undefined ? '' : message.content;
        if (typeof content !== 'string' || (content.trim() === '' && toolCalls.length === 0)) {
            throw new LLMProviderError('INVALID_RESPONSE', 'Провайдер вернул пустой или неподдерживаемый ответ.');
        }

        return {
            content,
            toolCalls,
            finishReason: finishReason(choice.finish_reason, toolCalls.length > 0),
            usage: {
                inputTokens: tokenCount(body.usage?.prompt_tokens, 'prompt_tokens'),
                outputTokens: tokenCount(body.usage?.completion_tokens, 'completion_tokens')
            },
            model: typeof body.model === 'string' && body.model.trim() ? body.model.trim() : model
        };
    }
}

OpenAICompatibleProvider.DEFAULT_BASE_URL = DEFAULT_BASE_URL;
OpenAICompatibleProvider.validateBaseUrl = validateBaseUrl;
OpenAICompatibleProvider.validateModel = validateModel;
OpenAICompatibleProvider.validateApiKeyEnv = validateApiKeyEnv;

module.exports = OpenAICompatibleProvider;
