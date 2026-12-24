'use strict';

const crypto = require('node:crypto');
const { success, failure, ERROR_CODES } = require('../core/result');

const PLAN_VERSION = 1;
const MAX_PLAN_STEPS = 32;
const MAX_GOAL_CHARS = 4000;
const MAX_STEP_DESCRIPTION_CHARS = 2000;
const MAX_PLAN_SERIALIZED_CHARS = 50000;
const IDENTIFIER_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const ACTION_NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

const PLAN_STATUSES = Object.freeze([
    'draft', 'previewed', 'awaiting_approval', 'running',
    'completed', 'partially_completed', 'failed', 'cancelled'
]);
const STEP_STATUSES = Object.freeze([
    'pending', 'blocked', 'awaiting_approval', 'approved', 'running',
    'succeeded', 'failed', 'rejected', 'cancelled', 'skipped'
]);

function isPlainObject(value) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
}

function deepFreeze(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
        for (const nested of Object.values(value)) deepFreeze(nested);
        Object.freeze(value);
    }
    return value;
}

function cloneJson(value, label) {
    const seen = new Set();

    function validate(item, path) {
        if (item === null || typeof item === 'string' || typeof item === 'boolean') return;
        if (typeof item === 'number') {
            if (!Number.isFinite(item)) throw new TypeError(path + ' содержит нечисловое значение.');
            return;
        }
        if (Array.isArray(item)) {
            if (seen.has(item)) throw new TypeError(path + ' содержит циклическую ссылку.');
            seen.add(item);
            for (let index = 0; index < item.length; index += 1) {
                if (!Object.prototype.hasOwnProperty.call(item, index)) {
                    throw new TypeError(path + ' содержит разреженный массив.');
                }
                validate(item[index], path + '[' + index + ']');
            }
            seen.delete(item);
            return;
        }
        if (!isPlainObject(item)) {
            throw new TypeError(path + ' должен содержать только JSON-совместимые данные.');
        }
        if (seen.has(item)) throw new TypeError(path + ' содержит циклическую ссылку.');
        seen.add(item);
        for (const [key, nested] of Object.entries(item)) validate(nested, path + '.' + key);
        seen.delete(item);
    }

    validate(value, label);
    return JSON.parse(JSON.stringify(value));
}

function validateProposal(proposal, stepId) {
    if (!isPlainObject(proposal)) {
        throw new TypeError('proposal шага "' + stepId + '" должен быть объектом.');
    }
    if (Object.keys(proposal).some(key => !['action', 'arguments'].includes(key))) {
        throw new TypeError('proposal шага "' + stepId + '" содержит неизвестные поля.');
    }
    if (typeof proposal.action !== 'string' || !ACTION_NAME_PATTERN.test(proposal.action)) {
        throw new TypeError('proposal шага "' + stepId + '" имеет некорректное имя action.');
    }
    if (!isPlainObject(proposal.arguments)) {
        throw new TypeError('Аргументы proposal шага "' + stepId + '" должны быть обычным объектом.');
    }
    return {
        action: proposal.action,
        arguments: cloneJson(proposal.arguments, 'Аргументы proposal шага "' + stepId + '"')
    };
}

function buildDependencyOrder(steps) {
    const byId = new Map(steps.map(step => [step.stepId, step]));
    const originalIndex = new Map(steps.map((step, index) => [step.stepId, index]));
    const dependents = new Map(steps.map(step => [step.stepId, []]));
    const remainingDependencies = new Map();

    for (const step of steps) {
        for (const dependencyId of step.dependsOn) {
            if (!byId.has(dependencyId)) {
                throw new TypeError('Шаг "' + step.stepId + '" зависит от отсутствующего шага "' + dependencyId + '".');
            }
            if (dependencyId === step.stepId) {
                throw new TypeError('Шаг "' + step.stepId + '" не может зависеть от самого себя.');
            }
            dependents.get(dependencyId).push(step.stepId);
        }
        remainingDependencies.set(step.stepId, step.dependsOn.length);
    }

    const ready = steps
        .filter(step => remainingDependencies.get(step.stepId) === 0)
        .map(step => step.stepId);
    const order = [];

    while (ready.length > 0) {
        const stepId = ready.shift();
        order.push(stepId);
        for (const dependentId of dependents.get(stepId)) {
            const remaining = remainingDependencies.get(dependentId) - 1;
            remainingDependencies.set(dependentId, remaining);
            if (remaining === 0) {
                ready.push(dependentId);
                ready.sort((left, right) => originalIndex.get(left) - originalIndex.get(right));
            }
        }
    }

    if (order.length !== steps.length) throw new TypeError('Зависимости плана содержат цикл.');
    return order;
}

/**
 * Creates an immutable, data-only plan proposal.
 * No actions, approvals, persistence, scheduling, or status mutation occur here.
 */
function createPlan(input, options = {}) {
    if (!isPlainObject(input)) {
        return failure(ERROR_CODES.INVALID_INPUT, 'План должен быть обычным объектом.');
    }
    if (Object.keys(input).some(key => !['goal', 'steps'].includes(key))) {
        return failure(ERROR_CODES.INVALID_INPUT, 'План содержит неизвестные поля.');
    }
    if (typeof input.goal !== 'string' || input.goal.trim().length === 0 ||
        input.goal.length > MAX_GOAL_CHARS) {
        return failure(ERROR_CODES.INVALID_INPUT,
            'Цель плана должна быть непустой строкой не длиннее ' + MAX_GOAL_CHARS + ' символов.');
    }
    if (!Array.isArray(input.steps) || input.steps.length === 0 || input.steps.length > MAX_PLAN_STEPS) {
        return failure(ERROR_CODES.INVALID_INPUT,
            'План должен содержать от 1 до ' + MAX_PLAN_STEPS + ' шагов.');
    }
    if (!isPlainObject(options) ||
        Object.keys(options).some(key => !['idGenerator', 'clock'].includes(key))) {
        return failure(ERROR_CODES.INVALID_INPUT, 'Параметры создания плана содержат неизвестные поля.');
    }

    const idGenerator = options.idGenerator ?? (() => crypto.randomUUID());
    const clock = options.clock ?? (() => new Date());
    if (typeof idGenerator !== 'function' || typeof clock !== 'function') {
        return failure(ERROR_CODES.INVALID_INPUT, 'idGenerator и clock должны быть функциями.');
    }

    try {
        const planId = idGenerator();
        if (typeof planId !== 'string' || !IDENTIFIER_PATTERN.test(planId)) {
            throw new TypeError('Генератор создал некорректный ID плана.');
        }

        const nowValue = clock();
        const createdAtDate = nowValue instanceof Date ? new Date(nowValue.getTime()) : new Date(nowValue);
        if (Number.isNaN(createdAtDate.getTime())) throw new TypeError('Часы вернули некорректное время.');

        const seenStepIds = new Set();
        const steps = input.steps.map((rawStep, index) => {
            if (!isPlainObject(rawStep)) {
                throw new TypeError('Шаг ' + (index + 1) + ' должен быть обычным объектом.');
            }
            if (Object.keys(rawStep).some(key =>
                !['stepId', 'description', 'dependsOn', 'proposal'].includes(key))) {
                throw new TypeError('Шаг ' + (index + 1) + ' содержит неизвестные поля.');
            }
            if (typeof rawStep.stepId !== 'string' || !IDENTIFIER_PATTERN.test(rawStep.stepId)) {
                throw new TypeError('Шаг ' + (index + 1) + ' имеет некорректный stepId.');
            }
            if (seenStepIds.has(rawStep.stepId)) {
                throw new TypeError('Повторяющийся stepId: "' + rawStep.stepId + '".');
            }
            seenStepIds.add(rawStep.stepId);

            if (typeof rawStep.description !== 'string' ||
                rawStep.description.trim().length === 0 ||
                rawStep.description.length > MAX_STEP_DESCRIPTION_CHARS) {
                throw new TypeError('Описание шага "' + rawStep.stepId +
                    '" должно быть непустой строкой не длиннее ' + MAX_STEP_DESCRIPTION_CHARS + ' символов.');
            }

            const dependsOn = rawStep.dependsOn === undefined ? [] : rawStep.dependsOn;
            if (!Array.isArray(dependsOn) || dependsOn.length > MAX_PLAN_STEPS ||
                !dependsOn.every(value => typeof value === 'string' && IDENTIFIER_PATTERN.test(value))) {
                throw new TypeError('dependsOn шага "' + rawStep.stepId + '" содержит недопустимые stepId.');
            }
            if (new Set(dependsOn).size !== dependsOn.length) {
                throw new TypeError('Шаг "' + rawStep.stepId + '" содержит повторяющиеся зависимости.');
            }

            const step = {
                stepId: rawStep.stepId,
                description: rawStep.description.trim(),
                dependsOn: [...dependsOn],
                status: 'pending'
            };
            if (rawStep.proposal !== undefined) step.proposal = validateProposal(rawStep.proposal, rawStep.stepId);
            return step;
        });

        const dependencyOrder = buildDependencyOrder(steps);
        const plan = {
            planId,
            version: PLAN_VERSION,
            goal: input.goal.trim(),
            status: 'draft',
            createdAt: createdAtDate.toISOString(),
            steps,
            dependencyOrder
        };

        if (JSON.stringify(plan).length > MAX_PLAN_SERIALIZED_CHARS) {
            throw new TypeError('План превышает общий лимит ' + MAX_PLAN_SERIALIZED_CHARS + ' символов.');
        }
        return success({ plan: deepFreeze(plan) });
    } catch (error) {
        return failure(ERROR_CODES.INVALID_INPUT,
            error instanceof Error ? error.message : 'Не удалось создать план.');
    }
}

module.exports = {
    createPlan,
    PLAN_VERSION,
    PLAN_STATUSES,
    STEP_STATUSES,
    MAX_PLAN_STEPS,
    MAX_PLAN_SERIALIZED_CHARS
};
