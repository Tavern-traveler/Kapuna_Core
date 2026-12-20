'use strict';

const CAPABILITY_KEYS = Object.freeze([
    'chat',
    'toolCalling'
]);

function isPlainObject(value) {
    if (value === null || typeof value !== 'object') {
        return false;
    }

    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
}

class LLMProviderRegistry {
    #providers = new Map();

    register(name, provider) {
        if (
            typeof name !== 'string' ||
            !/^[a-z0-9][a-z0-9._-]{0,63}$/i.test(name)
        ) {
            throw new TypeError('Некорректное имя LLM-провайдера.');
        }

        if (this.#providers.has(name)) {
            throw new Error(`LLM-провайдер "${name}" уже зарегистрирован.`);
        }

        if (
            provider === null ||
            typeof provider !== 'object' ||
            typeof provider.complete !== 'function'
        ) {
            throw new TypeError('Провайдер должен предоставлять метод complete().');
        }

        if (!isPlainObject(provider.capabilities)) {
            throw new TypeError('Провайдер должен объявлять объект capabilities.');
        }

        for (const key of Object.keys(provider.capabilities)) {
            if (!CAPABILITY_KEYS.includes(key)) {
                throw new TypeError(`Неизвестная capability провайдера: ${key}.`);
            }

            if (typeof provider.capabilities[key] !== 'boolean') {
                throw new TypeError(`Capability "${key}" должна быть логическим значением.`);
            }
        }

        if (provider.capabilities.chat !== true) {
            throw new TypeError('Провайдер должен поддерживать capability chat.');
        }

        const record = Object.freeze({
            name,
            complete: provider.complete.bind(provider),
            capabilities: Object.freeze({
                chat: true,
                toolCalling: provider.capabilities.toolCalling === true
            })
        });

        this.#providers.set(name, record);
        return this;
    }

    get(name) {
        return this.#providers.get(name) || null;
    }

    has(name) {
        return this.#providers.has(name);
    }

    list() {
        return [...this.#providers.values()].map(provider => ({
            name: provider.name,
            capabilities: { ...provider.capabilities }
        }));
    }

    get size() {
        return this.#providers.size;
    }
}

module.exports = LLMProviderRegistry;
