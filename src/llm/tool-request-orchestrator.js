'use strict';

const { success, failure, ERROR_CODES } = require('../core/result');

const ALLOWED_OPTIONS = new Set(['provider', 'timeoutMs', 'signal']);
const TOOL_SYSTEM_PROMPT = 'Ты — Карина Хитори, помощник пользователя. Отвечай честно и ясно. Доступные инструменты предназначены только для чтения. Если инструмент нужен, можешь предложить его вызов. Предложение не означает выполнение: все действия требуют отдельного подтверждения пользователя. Никогда не утверждай, что действие выполнено, если оно не было выполнено.';

function isPlainObject(value) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
}

class LLMToolRequestOrchestrator {
    #client;
    #actionRegistry;
    #approvalGate;
    #allowedActions;

    constructor({ client, actionRegistry, approvalGate, allowedActions } = {}) {
        if (!client || typeof client.complete !== 'function') {
            throw new TypeError('LLMToolRequestOrchestrator требует LLMClient.');
        }
        if (!actionRegistry || typeof actionRegistry.getToolDefinitions !== 'function') {
            throw new TypeError('LLMToolRequestOrchestrator требует ActionRegistry с getToolDefinitions().');
        }
        if (!approvalGate || typeof approvalGate.prepare !== 'function') {
            throw new TypeError('LLMToolRequestOrchestrator требует внутренний LLMToolApprovalGate.');
        }
        if (!Array.isArray(allowedActions) || allowedActions.length === 0 || allowedActions.length > 64 ||
            !allowedActions.every(name => typeof name === 'string' && name.trim())) {
            throw new TypeError('allowedActions должен быть непустым массивом разрешённых действий.');
        }

        this.#client = client;
        this.#actionRegistry = actionRegistry;
        this.#approvalGate = approvalGate;
        this.#allowedActions = Object.freeze([...allowedActions]);
    }

    async requestUserMessage(content, options = {}) {
        if (typeof content !== 'string' || content.trim() === '' || content.length > 50000) {
            return failure(ERROR_CODES.INVALID_INPUT, 'Сообщение должно быть непустой строкой не длиннее 50000 символов.');
        }
        if (!isPlainObject(options)) {
            return failure(ERROR_CODES.INVALID_INPUT, 'Параметры запроса должны быть обычным объектом.');
        }
        for (const key of Object.keys(options)) {
            if (!ALLOWED_OPTIONS.has(key)) {
                return failure(ERROR_CODES.INVALID_INPUT, `Параметр "${key}" не разрешён оркестратору.`);
            }
        }

        let declaredTools;
        try {
            // The same immutable trusted declarations are sent to the model and
            // passed to the validator. Callers cannot supply or alter this list.
            declaredTools = this.#actionRegistry.getToolDefinitions(this.#allowedActions);
        } catch (error) {
            return failure(ERROR_CODES.INVALID_INPUT, error.message);
        }

        let response;
        try {
            response = await this.#client.complete({
                messages: [
                    { role: 'system', content: TOOL_SYSTEM_PROMPT },
                    { role: 'user', content }
                ],
                tools: declaredTools
            }, options);
        } catch (error) {
            return failure(
                ERROR_CODES.LLM_REQUEST_FAILED,
                error instanceof Error ? error.message : 'Ошибка запроса LLM.'
            );
        }
        if (!response || response.success !== true || !response.result) {
            return response || failure(ERROR_CODES.LLM_REQUEST_FAILED, 'LLMClient вернул пустой результат.');
        }

        if (!Array.isArray(response.result.toolCalls)) {
            return failure(ERROR_CODES.LLM_INVALID_RESPONSE, 'LLMClient вернул некорректный список toolCalls.');
        }

        if (response.result.toolCalls.length === 0) {
            return success({
                content: response.result.content,
                provider: response.result.provider,
                model: response.result.model,
                usage: response.result.usage,
                proposals: Object.freeze([]),
                finishReason: response.result.finishReason
            });
        }

        let prepared;
        try {
            prepared = this.#approvalGate.prepare(response.result.toolCalls, declaredTools);
        } catch (error) {
            return failure(
                ERROR_CODES.LLM_INVALID_RESPONSE,
                error instanceof Error ? error.message : 'Не удалось подготовить предложения инструментов.'
            );
        }
        if (!prepared || prepared.success !== true || !prepared.result) {
            return failure(
                prepared?.code || ERROR_CODES.LLM_INVALID_RESPONSE,
                prepared?.message || 'Gate вернул некорректный результат подготовки предложений.'
            );
        }

        return success({
            content: response.result.content,
            provider: response.result.provider,
            model: response.result.model,
            usage: response.result.usage,
            proposals: prepared.result.proposals,
            finishReason: response.result.finishReason
        });
    }
}

module.exports = LLMToolRequestOrchestrator;
module.exports.TOOL_SYSTEM_PROMPT = TOOL_SYSTEM_PROMPT;
