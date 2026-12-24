'use strict';

const READ_ONLY_AUTO_APPROVE_ACTIONS = Object.freeze([
    'memory.recall', 'memory.search', 'memory.list', 'memory.get',
    'knowledge.context', 'working-memory.list'
]);

const DEFAULT_APPROVAL_POLICY = Object.freeze({
    readOnlyAutoApprove: Object.freeze({ enabled: false, actions: Object.freeze([]) })
});

const fs = require('node:fs/promises');
const path = require('node:path');

const DEFAULT_LLM_CONFIG = Object.freeze({
    enabled: false,
    defaultProvider: 'mock',
    timeoutMs: 30000,
    maxInputChars: 100000,
    maxOutputChars: 20000,
    maxOutputTokens: 512,
    approvalPolicy: DEFAULT_APPROVAL_POLICY,
    providers: Object.freeze({
        mock: Object.freeze({ enabled: true }),
        ollama: Object.freeze({
            enabled: false,
            model: null,
            baseUrl: 'http://127.0.0.1:11434',
            contextWindowTokens: null
        }),
        'openai-compatible': Object.freeze({
            enabled: false,
            model: null,
            baseUrl: 'http://127.0.0.1:1234/v1',
            apiKeyEnv: null,
            maxTokensField: 'max_tokens'
        })
    })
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

function requireInteger(value, label, min, max) {
    if (!Number.isSafeInteger(value) || value < min || value > max) {
        throw new TypeError(`${label} должен быть целым числом от ${min} до ${max}.`);
    }
    return value;
}

function validateLLMConfig(config) {
    if (!isPlainObject(config)) {
        throw new TypeError('Конфигурация LLM должна быть обычным объектом.');
    }

    rejectUnknownFields(
        config,
        new Set([
            'enabled',
            'defaultProvider',
            'timeoutMs',
            'maxInputChars',
            'maxOutputChars',
            'maxOutputTokens',
            'approvalPolicy',
            'providers'
        ]),
        'конфигурации LLM'
    );

    if (typeof config.enabled !== 'boolean') {
        throw new TypeError('Поле enabled должно быть логическим значением.');
    }

    if (
        typeof config.defaultProvider !== 'string' ||
        !/^[a-z0-9][a-z0-9._-]{0,63}$/.test(config.defaultProvider)
    ) {
        throw new TypeError('defaultProvider содержит некорректное имя провайдера.');
    }

    const timeoutMs = requireInteger(config.timeoutMs, 'timeoutMs', 1, 300000);
    const maxInputChars = requireInteger(config.maxInputChars, 'maxInputChars', 1, 1000000);
    const maxOutputChars = requireInteger(config.maxOutputChars, 'maxOutputChars', 1, 1000000);
    const maxOutputTokens = requireInteger(config.maxOutputTokens, 'maxOutputTokens', 1, 200000);

    const approvalPolicyInput = config.approvalPolicy ?? DEFAULT_APPROVAL_POLICY;
    if (!isPlainObject(approvalPolicyInput)) {
        throw new TypeError('approvalPolicy должен быть обычным объектом.');
    }
    rejectUnknownFields(approvalPolicyInput, new Set(['readOnlyAutoApprove']), 'approvalPolicy');
    const readOnlyPolicyInput = approvalPolicyInput.readOnlyAutoApprove ?? DEFAULT_APPROVAL_POLICY.readOnlyAutoApprove;
    if (!isPlainObject(readOnlyPolicyInput)) {
        throw new TypeError('approvalPolicy.readOnlyAutoApprove должен быть обычным объектом.');
    }
    rejectUnknownFields(readOnlyPolicyInput, new Set(['enabled', 'actions']), 'approvalPolicy.readOnlyAutoApprove');
    if (typeof readOnlyPolicyInput.enabled !== 'boolean') {
        throw new TypeError('approvalPolicy.readOnlyAutoApprove.enabled должен быть логическим значением.');
    }
    const policyActions = readOnlyPolicyInput.actions ?? [];
    if (!Array.isArray(policyActions) || policyActions.length > READ_ONLY_AUTO_APPROVE_ACTIONS.length ||
        !policyActions.every((name, index) => typeof name === 'string' &&
            READ_ONLY_AUTO_APPROVE_ACTIONS.includes(name) && policyActions.indexOf(name) === index)) {
        throw new TypeError('approvalPolicy.readOnlyAutoApprove.actions должен содержать уникальные имена из закрытого read-only allowlist.');
    }
    const approvalPolicy = Object.freeze({
        readOnlyAutoApprove: Object.freeze({
            enabled: readOnlyPolicyInput.enabled,
            actions: Object.freeze([...policyActions])
        })
    });

    if (!isPlainObject(config.providers)) {
        throw new TypeError('providers должен быть обычным объектом.');
    }

    const providerNames = Object.keys(config.providers);
    if (providerNames.length === 0) {
        throw new TypeError('В конфигурации должен быть указан хотя бы один провайдер.');
    }

    const providers = {};

    for (const name of providerNames) {
        if (
            !/^[a-z0-9][a-z0-9._-]{0,63}$/.test(name) ||
            ['__proto__', 'prototype', 'constructor'].includes(name.toLowerCase())
        ) {
            throw new TypeError(`Некорректное имя провайдера: ${name}.`);
        }

        const providerConfig = config.providers[name];

        if (!isPlainObject(providerConfig)) {
            throw new TypeError(`Конфигурация провайдера "${name}" должна быть объектом.`);
        }

        const allowedProviderFields = name === 'ollama'
            ? new Set(['enabled', 'model', 'baseUrl', 'contextWindowTokens'])
            : name === 'openai-compatible'
                ? new Set(['enabled', 'model', 'baseUrl', 'apiKeyEnv', 'maxTokensField'])
                : new Set(['enabled']);
        rejectUnknownFields(
            providerConfig,
            allowedProviderFields,
            `конфигурации провайдера "${name}"`
        );

        if (typeof providerConfig.enabled !== 'boolean') {
            throw new TypeError(`Поле enabled провайдера "${name}" должно быть логическим значением.`);
        }

        if (name === 'ollama') {
            const model = providerConfig.model ?? null;
            if (model !== null && (
                typeof model !== 'string' ||
                model.trim() === '' ||
                model.length > 128 ||
                /\s/.test(model)
            )) {
                throw new TypeError('Имя модели Ollama должно быть непустой строкой без пробелов и не длиннее 128 символов.');
            }

            const baseUrlValue = providerConfig.baseUrl ?? 'http://127.0.0.1:11434';
            let baseUrl;
            try {
                baseUrl = new URL(baseUrlValue);
            } catch (error) {
                throw new TypeError('baseUrl Ollama содержит некорректный URL.', { cause: error });
            }
            const loopbackHosts = new Set(['127.0.0.1', '[::1]']);
            if (
                typeof baseUrlValue !== 'string' ||
                baseUrl.protocol !== 'http:' ||
                !loopbackHosts.has(baseUrl.hostname) ||
                baseUrl.username !== '' ||
                baseUrl.password !== '' ||
                (baseUrl.pathname !== '/' && baseUrl.pathname !== '') ||
                baseUrl.search !== '' ||
                baseUrl.hash !== ''
            ) {
                throw new TypeError('baseUrl Ollama должен указывать только на локальный loopback HTTP endpoint.');
            }

            if (providerConfig.enabled && !model) {
                throw new TypeError('Для включённого Ollama provider необходимо указать model.');
            }
            const contextWindowTokens = providerConfig.contextWindowTokens ?? null;
            if (contextWindowTokens !== null) {
                requireInteger(contextWindowTokens, 'providers.ollama.contextWindowTokens', 1, 262144);
            }

            providers[name] = Object.freeze({
                enabled: providerConfig.enabled,
                model: model === null ? null : model.trim(),
                baseUrl: baseUrl.origin,
                contextWindowTokens
            });
        } else if (name === 'openai-compatible') {
            const model = providerConfig.model ?? null;
            if (model !== null && (
                typeof model !== 'string' || model.trim() === '' ||
                model.length > 256 || /[\r\n]/.test(model)
            )) {
                throw new TypeError('Имя модели OpenAI-compatible provider должно быть непустой строкой не длиннее 256 символов.');
            }

            const baseUrlValue = providerConfig.baseUrl ?? 'http://127.0.0.1:1234/v1';
            let baseUrl;
            try {
                baseUrl = new URL(baseUrlValue);
            } catch (error) {
                throw new TypeError('baseUrl OpenAI-compatible provider содержит некорректный URL.', { cause: error });
            }
            const loopbackHosts = new Set(['127.0.0.1', '[::1]']);
            const localHttp = baseUrl.protocol === 'http:' && loopbackHosts.has(baseUrl.hostname);
            const secureRemote = baseUrl.protocol === 'https:';
            if (
                typeof baseUrlValue !== 'string' || (!localHttp && !secureRemote) ||
                baseUrl.username !== '' || baseUrl.password !== '' ||
                baseUrl.search !== '' || baseUrl.hash !== '' ||
                baseUrl.pathname.split('/').some(segment => segment === '.' || segment === '..')
            ) {
                throw new TypeError('baseUrl OpenAI-compatible provider должен использовать HTTPS либо локальный loopback HTTP без учётных данных.');
            }

            const apiKeyEnv = providerConfig.apiKeyEnv ?? null;
            if (apiKeyEnv !== null && (
                typeof apiKeyEnv !== 'string' ||
                !/^[A-Z_][A-Z0-9_]{0,127}$/.test(apiKeyEnv)
            )) {
                throw new TypeError('apiKeyEnv должен содержать имя переменной окружения, а не секрет.');
            }
            const maxTokensField = providerConfig.maxTokensField ?? 'max_tokens';
            if (!['max_tokens', 'max_completion_tokens'].includes(maxTokensField)) {
                throw new TypeError('maxTokensField должен быть max_tokens или max_completion_tokens.');
            }
            if (providerConfig.enabled && !model) {
                throw new TypeError('Для включённого OpenAI-compatible provider необходимо указать model.');
            }

            providers[name] = Object.freeze({
                enabled: providerConfig.enabled,
                model: model === null ? null : model.trim(),
                baseUrl: baseUrl.toString().replace(/\/+$/, ''),
                apiKeyEnv,
                maxTokensField
            });
        } else {
            providers[name] = Object.freeze({
                enabled: providerConfig.enabled
            });
        }
    }

    if (!Object.hasOwn(providers, config.defaultProvider)) {
        throw new TypeError('defaultProvider отсутствует в списке providers.');
    }

    if (config.enabled && !providers[config.defaultProvider].enabled) {
        throw new TypeError('Провайдер по умолчанию должен быть включён, если LLM включена.');
    }

    return Object.freeze({
        enabled: config.enabled,
        defaultProvider: config.defaultProvider,
        timeoutMs,
        maxInputChars,
        maxOutputChars,
        maxOutputTokens,
        approvalPolicy,
        providers: Object.freeze(providers)
    });
}

async function loadLLMConfig(configPath = null) {
    const filePath = configPath
        ? path.resolve(configPath)
        : path.join(__dirname, '..', '..', 'config', 'llm.json');

    try {
        const raw = await fs.readFile(filePath, 'utf8');
        let parsed;

        try {
            parsed = JSON.parse(raw);
        } catch (error) {
            throw new Error(`Некорректный JSON в конфигурации LLM: ${filePath}`, {
                cause: error
            });
        }

        return validateLLMConfig(parsed);
    } catch (error) {
        if (error.code === 'ENOENT') {
            return validateLLMConfig(DEFAULT_LLM_CONFIG);
        }
        throw error;
    }
}

module.exports = {
    DEFAULT_LLM_CONFIG,
    validateLLMConfig,
    loadLLMConfig
};
