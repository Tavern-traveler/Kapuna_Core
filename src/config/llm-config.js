'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');

const DEFAULT_LLM_CONFIG = Object.freeze({
    enabled: false,
    defaultProvider: 'mock',
    timeoutMs: 30000,
    maxInputChars: 100000,
    maxOutputChars: 20000,
    providers: Object.freeze({
        mock: Object.freeze({ enabled: true })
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
            'providers'
        ]),
        'конфигурации LLM'
    );

    if (typeof config.enabled !== 'boolean') {
        throw new TypeError('Поле enabled должно быть логическим значением.');
    }

    if (
        typeof config.defaultProvider !== 'string' ||
        !/^[a-z0-9][a-z0-9._-]{0,63}$/i.test(config.defaultProvider)
    ) {
        throw new TypeError('defaultProvider содержит некорректное имя провайдера.');
    }

    const timeoutMs = requireInteger(config.timeoutMs, 'timeoutMs', 1, 300000);
    const maxInputChars = requireInteger(config.maxInputChars, 'maxInputChars', 1, 1000000);
    const maxOutputChars = requireInteger(config.maxOutputChars, 'maxOutputChars', 1, 1000000);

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
            !/^[a-z0-9][a-z0-9._-]{0,63}$/i.test(name) ||
            ['__proto__', 'prototype', 'constructor'].includes(name.toLowerCase())
        ) {
            throw new TypeError(`Некорректное имя провайдера: ${name}.`);
        }

        const providerConfig = config.providers[name];

        if (!isPlainObject(providerConfig)) {
            throw new TypeError(`Конфигурация провайдера "${name}" должна быть объектом.`);
        }

        rejectUnknownFields(
            providerConfig,
            new Set(['enabled']),
            `конфигурации провайдера "${name}"`
        );

        if (typeof providerConfig.enabled !== 'boolean') {
            throw new TypeError(`Поле enabled провайдера "${name}" должно быть логическим значением.`);
        }

        providers[name] = Object.freeze({
            enabled: providerConfig.enabled
        });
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
