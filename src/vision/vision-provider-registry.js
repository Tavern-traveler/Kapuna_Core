'use strict';

class VisionProviderRegistry {
    #providers = new Map();

    register(name, provider) {
        if (typeof name !== 'string' || !/^[a-z0-9][a-z0-9._-]{0,63}$/.test(name)) {
            throw new TypeError('Некорректное имя Vision-провайдера.');
        }
        if (this.#providers.has(name)) throw new Error(`Vision-провайдер "${name}" уже зарегистрирован.`);
        if (!provider || typeof provider.analyze !== 'function' || provider.capabilities?.imageAnalysis !== true) {
            throw new TypeError('Vision-провайдер должен предоставлять analyze() и imageAnalysis capability.');
        }
        this.#providers.set(name, Object.freeze({ name, analyze: provider.analyze.bind(provider), capabilities: Object.freeze({ imageAnalysis: true }) }));
        return this;
    }

    get(name) { return this.#providers.get(name) || null; }
    list() { return [...this.#providers.values()].map(({ name, capabilities }) => ({ name, capabilities: { ...capabilities } })); }
}

module.exports = VisionProviderRegistry;
