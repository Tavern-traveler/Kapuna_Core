'use strict';

const { success, failure, ERROR_CODES } = require('../core/result');
const { LLMProviderError } = require('../llm/provider-error');

class VisionService {
    #config;
    #registry;

    constructor({ config, registry } = {}) {
        if (!config || typeof config !== 'object' || !registry || typeof registry.get !== 'function') {
            throw new TypeError('VisionService требует конфигурацию и реестр провайдеров.');
        }
        this.#config = config;
        this.#registry = registry;
    }

    getStatus() {
        const providerConfig = this.#config.providers?.[this.#config.defaultProvider] || null;
        const provider = this.#registry.get(this.#config.defaultProvider);
        return Object.freeze({
            enabled: this.#config.enabled === true,
            state: !this.#config.enabled ? 'disabled' : !providerConfig?.enabled ? 'provider-disabled' : !provider ? 'adapter-unavailable' : 'configured',
            defaultProvider: this.#config.defaultProvider,
            model: providerConfig?.model || null,
            adapterRegistered: Boolean(provider),
            capabilities: provider ? { ...provider.capabilities } : null
        });
    }

    async analyze({ image, mimeType = 'image/png', prompt = 'Опиши изображение.' } = {}, { signal, provider: providerName } = {}) {
        if (!this.#config.enabled) return failure(ERROR_CODES.LLM_DISABLED, 'Vision отключён в конфигурации.');
        if (!Buffer.isBuffer(image) || image.length === 0 || image.length > this.#config.maxImageBytes) {
            return failure(ERROR_CODES.INVALID_INPUT, `Изображение должно быть Buffer размером до ${this.#config.maxImageBytes} байт.`);
        }
        if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > this.#config.maxPromptChars) {
            return failure(ERROR_CODES.INVALID_INPUT, `Инструкция должна быть непустой строкой не длиннее ${this.#config.maxPromptChars} символов.`);
        }
        if (signal?.aborted) return failure(ERROR_CODES.LLM_ABORTED, 'Анализ изображения отменён до запуска.');
        const name = providerName ?? this.#config.defaultProvider;
        const providerConfig = this.#config.providers?.[name];
        if (!providerConfig) return failure(ERROR_CODES.LLM_PROVIDER_NOT_CONFIGURED, `Vision-провайдер "${name}" не настроен.`);
        if (!providerConfig.enabled) return failure(ERROR_CODES.LLM_PROVIDER_DISABLED, `Vision-провайдер "${name}" отключён.`);
        const provider = this.#registry.get(name);
        if (!provider) return failure(ERROR_CODES.LLM_PROVIDER_NOT_AVAILABLE, `Vision-адаптер "${name}" не зарегистрирован.`);

        const controller = new AbortController();
        let timedOut = false;
        const onAbort = () => controller.abort(signal.reason || new LLMProviderError('ABORTED', 'Запрос Vision отменён вызывающей стороной.'));
        signal?.addEventListener('abort', onAbort, { once: true });
        const timer = setTimeout(() => {
            timedOut = true;
            controller.abort(new LLMProviderError('TIMEOUT', `Превышено время ожидания Vision (${this.#config.timeoutMs} мс).`));
        }, this.#config.timeoutMs);
        let onControllerAbort;
        const abortPromise = new Promise((resolve, reject) => {
            onControllerAbort = () => reject(controller.signal.reason || new LLMProviderError('ABORTED', 'Запрос Vision отменён.'));
            controller.signal.addEventListener('abort', onControllerAbort, { once: true });
        });
        try {
            const result = await Promise.race([
                Promise.resolve().then(() => provider.analyze({ image, mimeType, prompt }, { signal: controller.signal })),
                abortPromise
            ]);
            if (timedOut) return failure(ERROR_CODES.LLM_TIMEOUT, `Превышено время ожидания Vision (${this.#config.timeoutMs} мс).`);
            if (signal?.aborted) return failure(ERROR_CODES.LLM_ABORTED, 'Анализ изображения отменён.');
            if (!result || typeof result.content !== 'string' || !result.content.trim()) {
                return failure(ERROR_CODES.LLM_INVALID_RESPONSE, 'Vision-провайдер вернул пустое описание.');
            }
            return success({ ...result, content: result.content.trim() });
        } catch (error) {
            if (timedOut) return failure(ERROR_CODES.LLM_TIMEOUT, `Превышено время ожидания Vision (${this.#config.timeoutMs} мс).`);
            if (signal?.aborted || error?.code === 'ABORTED') return failure(ERROR_CODES.LLM_ABORTED, 'Анализ изображения отменён.');
            if (error instanceof LLMProviderError) {
                const code = error.code === 'PROVIDER_UNAVAILABLE' ? ERROR_CODES.LLM_PROVIDER_UNAVAILABLE
                    : error.code === 'TIMEOUT' ? ERROR_CODES.LLM_TIMEOUT
                        : error.code === 'INVALID_RESPONSE' ? ERROR_CODES.LLM_INVALID_RESPONSE : ERROR_CODES.LLM_REQUEST_FAILED;
                return failure(code, error.message);
            }
            return failure(ERROR_CODES.LLM_REQUEST_FAILED, error instanceof Error ? error.message : 'Неизвестная ошибка Vision.');
        } finally {
            clearTimeout(timer);
            signal?.removeEventListener?.('abort', onAbort);
            if (onControllerAbort) controller.signal.removeEventListener('abort', onControllerAbort);
        }
    }
}

module.exports = VisionService;
