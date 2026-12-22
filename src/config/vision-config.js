'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');

const DEFAULT_VISION_CONFIG = Object.freeze({
    enabled: true,
    defaultProvider: 'ollama',
    timeoutMs: 120000,
    maxImageBytes: 10 * 1024 * 1024,
    maxPromptChars: 4000,
    providers: Object.freeze({
        ollama: Object.freeze({
            enabled: true,
            model: 'ministral-3:3b',
            baseUrl: 'http://127.0.0.1:11434'
        })
    })
});

function isPlainObject(value) {
    if (value === null || typeof value !== 'object') return false;
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
}

function rejectUnknownFields(value, allowed, label) {
    for (const key of Object.keys(value)) {
        if (!allowed.has(key)) throw new TypeError(`Неизвестное поле "${key}" в ${label}.`);
    }
}

function validateVisionConfig(config) {
    if (!isPlainObject(config)) throw new TypeError('Конфигурация Vision должна быть объектом.');
    rejectUnknownFields(config, new Set([
        'enabled', 'defaultProvider', 'timeoutMs', 'maxImageBytes', 'maxPromptChars', 'providers'
    ]), 'конфигурации Vision');
    if (typeof config.enabled !== 'boolean') throw new TypeError('Vision.enabled должен быть логическим значением.');
    if (typeof config.defaultProvider !== 'string' || !/^[a-z0-9][a-z0-9._-]{0,63}$/.test(config.defaultProvider)) {
        throw new TypeError('Vision.defaultProvider содержит некорректное имя провайдера.');
    }
    for (const [field, min, max] of [
        ['timeoutMs', 1, 300000], ['maxImageBytes', 1024, 25 * 1024 * 1024], ['maxPromptChars', 1, 10000]
    ]) {
        if (!Number.isSafeInteger(config[field]) || config[field] < min || config[field] > max) {
            throw new TypeError(`${field} должен быть целым числом от ${min} до ${max}.`);
        }
    }
    if (!isPlainObject(config.providers) || Object.keys(config.providers).length === 0) {
        throw new TypeError('Vision.providers должен быть непустым объектом.');
    }

    const providers = {};
    for (const [name, provider] of Object.entries(config.providers)) {
        if (!/^[a-z0-9][a-z0-9._-]{0,63}$/.test(name) || !isPlainObject(provider)) {
            throw new TypeError(`Некорректная конфигурация Vision-провайдера "${name}".`);
        }
        if (name !== 'ollama') throw new TypeError(`Пока не поддерживается Vision-провайдер "${name}".`);
        rejectUnknownFields(provider, new Set(['enabled', 'model', 'baseUrl']), `Vision-провайдера "${name}"`);
        if (typeof provider.enabled !== 'boolean') throw new TypeError(`Vision provider "${name}" должен иметь boolean enabled.`);
        if (typeof provider.model !== 'string' || !provider.model.trim() || provider.model.length > 128 || /\s/.test(provider.model)) {
            throw new TypeError(`Vision-модель "${name}" должна быть непустой строкой без пробелов.`);
        }
        let baseUrl;
        try { baseUrl = new URL(provider.baseUrl); } catch (error) {
            throw new TypeError('Vision Ollama baseUrl содержит некорректный URL.', { cause: error });
        }
        if (baseUrl.protocol !== 'http:' || !['127.0.0.1', '[::1]'].includes(baseUrl.hostname) ||
            baseUrl.username || baseUrl.password || !['', '/'].includes(baseUrl.pathname) || baseUrl.search || baseUrl.hash) {
            throw new TypeError('Vision Ollama baseUrl должен указывать на локальный loopback endpoint.');
        }
        providers[name] = Object.freeze({ enabled: provider.enabled, model: provider.model.trim(), baseUrl: baseUrl.origin });
    }
    if (!Object.hasOwn(providers, config.defaultProvider)) throw new TypeError('Vision.defaultProvider отсутствует в providers.');
    if (config.enabled && !providers[config.defaultProvider].enabled) throw new TypeError('Vision provider по умолчанию должен быть включён.');
    return Object.freeze({
        enabled: config.enabled,
        defaultProvider: config.defaultProvider,
        timeoutMs: config.timeoutMs,
        maxImageBytes: config.maxImageBytes,
        maxPromptChars: config.maxPromptChars,
        providers: Object.freeze(providers)
    });
}

async function loadVisionConfig(configPath = null) {
    const filePath = configPath ? path.resolve(configPath) : path.join(__dirname, '..', '..', 'config', 'vision.json');
    let raw;
    try { raw = await fs.readFile(filePath, 'utf8'); } catch (error) {
        if (error.code === 'ENOENT' && !configPath) return validateVisionConfig(JSON.parse(JSON.stringify(DEFAULT_VISION_CONFIG)));
        throw new Error(`Не удалось прочитать конфигурацию Vision: ${filePath}`, { cause: error });
    }
    let parsed;
    try { parsed = JSON.parse(raw); } catch (error) {
        throw new Error(`Некорректный JSON в конфигурации Vision: ${filePath}`, { cause: error });
    }
    return validateVisionConfig(parsed);
}

module.exports = { DEFAULT_VISION_CONFIG, validateVisionConfig, loadVisionConfig };
