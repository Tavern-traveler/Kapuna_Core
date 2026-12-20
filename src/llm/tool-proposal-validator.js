'use strict';

const { success, failure, ERROR_CODES } = require('../core/result');

function isPlainObject(value) {
    if (value === null || typeof value !== 'object') return false;
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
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

function deepFreeze(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
        for (const nested of Object.values(value)) deepFreeze(nested);
        Object.freeze(value);
    }
    return value;
}

class LLMToolProposalValidator {
    #actionRegistry;

    constructor(actionRegistry) {
        if (!actionRegistry || typeof actionRegistry.validate !== 'function') {
            throw new TypeError('LLMToolProposalValidator требует ActionRegistry с методом validate().');
        }
        this.#actionRegistry = actionRegistry;
    }

    validate(toolCalls, declaredTools) {
        if (!Array.isArray(toolCalls) || toolCalls.length > 32) {
            return failure(ERROR_CODES.INVALID_INPUT, 'toolCalls должен быть массивом не более чем из 32 предложений.');
        }
        if (!Array.isArray(declaredTools) || declaredTools.length > 64) {
            return failure(ERROR_CODES.INVALID_INPUT, 'declaredTools должен быть массивом не более чем из 64 инструментов.');
        }

        const declaredNames = new Set();
        for (const tool of declaredTools) {
            if (!isPlainObject(tool) || typeof tool.name !== 'string' || !tool.name.trim()) {
                return failure(ERROR_CODES.INVALID_INPUT, 'Список объявленных инструментов содержит некорректное имя.');
            }
            const name = tool.name.trim();
            if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(name)) {
                return failure(ERROR_CODES.INVALID_INPUT, `Некорректное имя объявленного инструмента: ${name}.`);
            }
            const normalizedName = name.toLowerCase();
            if (declaredNames.has(normalizedName)) {
                return failure(ERROR_CODES.INVALID_INPUT, `Повторяющееся имя объявленного инструмента: ${name}.`);
            }
            declaredNames.add(normalizedName);
        }

        const callIds = new Set();
        const proposals = [];

        for (let index = 0; index < toolCalls.length; index += 1) {
            const call = toolCalls[index];
            if (!isPlainObject(call)) {
                return failure(ERROR_CODES.INVALID_INPUT, `Предложение ${index} должно быть объектом.`);
            }

            for (const key of Object.keys(call)) {
                if (!['id', 'name', 'arguments'].includes(key)) {
                    return failure(ERROR_CODES.INVALID_INPUT, `Неизвестное поле "${key}" в предложении ${index}.`);
                }
            }

            if (typeof call.id !== 'string' || !call.id.trim() || call.id.length > 128) {
                return failure(ERROR_CODES.INVALID_INPUT, `Предложение ${index} имеет некорректный ID.`);
            }
            if (callIds.has(call.id)) {
                return failure(ERROR_CODES.INVALID_INPUT, `Повторяющийся ID предложения: ${call.id}.`);
            }
            callIds.add(call.id);

            if (typeof call.name !== 'string' || !declaredNames.has(call.name.toLowerCase())) {
                return failure(ERROR_CODES.INVALID_INPUT, `Инструмент "${call.name}" не был объявлен для этого запроса.`);
            }
            if (!isPlainObject(call.arguments)) {
                return failure(ERROR_CODES.INVALID_INPUT, `Аргументы инструмента "${call.name}" должны быть объектом.`);
            }

            let normalizedArguments;
            try {
                normalizedArguments = cloneJson(call.arguments, `Аргументы ${call.name}`);
            } catch (error) {
                return failure(ERROR_CODES.INVALID_INPUT, error.message);
            }

            const validation = this.#actionRegistry.validate(call.name, normalizedArguments);
            if (!validation.success) {
                return failure(validation.code, `Предложение "${call.name}" отклонено: ${validation.message}`);
            }

            proposals.push(deepFreeze({
                id: call.id,
                name: validation.result.name,
                arguments: normalizedArguments,
                permission: validation.result.permission,
                requiresApproval: true
            }));
        }

        return success({ proposals: Object.freeze(proposals) });
    }
}

module.exports = LLMToolProposalValidator;
