'use strict';

const { success, failure, ERROR_CODES } = require('../core/result');
const { PLAN_STATUSES, STEP_STATUSES, MAX_PLAN_STEPS } = require('./plan-representation');

const PREVIEW_VERSION = 1;
const NOT_DECLARED = 'not_declared';

function isPlainObject(value) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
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
        if (!isPlainObject(item)) throw new TypeError(path + ' должен содержать JSON-совместимые данные.');
        if (seen.has(item)) throw new TypeError(path + ' содержит циклическую ссылку.');
        seen.add(item);
        for (const [key, nested] of Object.entries(item)) validate(nested, path + '.' + key);
        seen.delete(item);
    }

    validate(value, label);
    return JSON.parse(JSON.stringify(value));
}

function deepFreeze(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
        for (const nested of Object.values(value)) deepFreeze(nested);
        Object.freeze(value);
    }
    return value;
}

function validatePlanForPreview(plan) {
    if (!isPlainObject(plan)) throw new TypeError('План должен быть обычным объектом.');
    const allowedKeys = ['planId', 'version', 'goal', 'status', 'createdAt', 'steps', 'dependencyOrder'];
    if (Object.keys(plan).some(key => !allowedKeys.includes(key))) {
        throw new TypeError('План содержит неизвестные поля.');
    }
    if (typeof plan.planId !== 'string' || !plan.planId ||
        !Number.isInteger(plan.version) || plan.version < 1 ||
        typeof plan.goal !== 'string' || !plan.goal.trim() ||
        !PLAN_STATUSES.includes(plan.status) ||
        typeof plan.createdAt !== 'string' || Number.isNaN(Date.parse(plan.createdAt))) {
        throw new TypeError('Метаданные плана некорректны.');
    }
    if (!Array.isArray(plan.steps) || plan.steps.length === 0 || plan.steps.length > MAX_PLAN_STEPS ||
        !Array.isArray(plan.dependencyOrder) || plan.dependencyOrder.length !== plan.steps.length) {
        throw new TypeError('Состав плана или dependency order некорректен.');
    }

    const byId = new Map();
    for (const step of plan.steps) {
        if (!isPlainObject(step) ||
            Object.keys(step).some(key => !['stepId', 'description', 'dependsOn', 'status', 'proposal'].includes(key)) ||
            typeof step.stepId !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(step.stepId) ||
            typeof step.description !== 'string' || !step.description.trim() ||
            !STEP_STATUSES.includes(step.status) ||
            !Array.isArray(step.dependsOn) ||
            step.dependsOn.length > MAX_PLAN_STEPS ||
            !step.dependsOn.every(id => typeof id === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(id)) ||
            new Set(step.dependsOn).size !== step.dependsOn.length ||
            step.dependsOn.includes(step.stepId) ||
            byId.has(step.stepId)) {
            throw new TypeError('Один из шагов плана некорректен.');
        }
        byId.set(step.stepId, step);
    }

    const positions = new Map();
    plan.dependencyOrder.forEach((stepId, index) => {
        if (typeof stepId !== 'string' || !byId.has(stepId) || positions.has(stepId)) {
            throw new TypeError('Dependency order содержит неизвестный или повторяющийся шаг.');
        }
        positions.set(stepId, index);
    });

    for (const step of plan.steps) {
        for (const dependencyId of step.dependsOn) {
            if (!byId.has(dependencyId) || positions.get(dependencyId) >= positions.get(step.stepId)) {
                throw new TypeError('Dependency order нарушает зависимость шага "' + step.stepId + '".');
            }
        }
        if (step.proposal !== undefined) {
            if (!isPlainObject(step.proposal) ||
                Object.keys(step.proposal).some(key => !['action', 'arguments'].includes(key)) ||
                typeof step.proposal.action !== 'string' ||
                !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(step.proposal.action) ||
                !isPlainObject(step.proposal.arguments)) {
                throw new TypeError('Action proposal шага "' + step.stepId + '" некорректен.');
            }
            cloneJson(step.proposal.arguments, 'Аргументы proposal шага "' + step.stepId + '"');
        }
    }

    return { byId };
}

/**
 * Builds an immutable, data-only dry-run preview.
 * It never changes the plan, requests approval, persists data, or executes actions.
 */
function createPlanPreview(plan) {
    try {
        const { byId } = validatePlanForPreview(plan);
        const steps = plan.dependencyOrder.map((stepId, index) => {
            const step = byId.get(stepId);
            const hasProposal = step.proposal !== undefined;
            return {
                position: index + 1,
                stepId: step.stepId,
                description: step.description,
                status: step.status,
                dependsOn: [...step.dependsOn],
                proposal: hasProposal ? {
                    action: step.proposal.action,
                    arguments: cloneJson(step.proposal.arguments, 'Аргументы proposal шага "' + step.stepId + '"')
                } : null,
                approval: hasProposal ? 'required_before_execution' : 'not_assessed',
                sideEffects: NOT_DECLARED,
                affectedData: NOT_DECLARED,
                limits: NOT_DECLARED,
                expectedCost: NOT_DECLARED
            };
        });

        const preview = {
            previewVersion: PREVIEW_VERSION,
            mode: 'dry-run',
            planId: plan.planId,
            planVersion: plan.version,
            goal: plan.goal,
            planStatus: plan.status,
            createdAt: plan.createdAt,
            dependencyOrder: steps.map(step => step.stepId),
            executionStarted: false,
            approvalGranted: false,
            steps,
            warnings: [
                'Preview is informational and does not authorize execution.',
                'No action, approval request, persistence, or memory write was performed.',
                'Side effects, affected data, limits, and expected costs are not declared by the current plan schema.'
            ]
        };

        return success({ preview: deepFreeze(preview) });
    } catch (error) {
        return failure(ERROR_CODES.INVALID_INPUT,
            error instanceof Error ? error.message : 'Не удалось построить dry-run preview.');
    }
}

/**
 * Formats a preview for explicit display by a host/UI.
 * Proposal arguments are shown exactly as stored; this function performs no actions.
 */
function formatPlanPreview(preview) {
    if (!isPlainObject(preview) || preview.mode !== 'dry-run' ||
        !Array.isArray(preview.steps) || typeof preview.planId !== 'string') {
        throw new TypeError('Некорректный объект dry-run preview.');
    }

    const lines = [
        'PLAN PREVIEW — DRY RUN (NO ACTIONS EXECUTED)',
        'Plan: ' + preview.planId + ' (version ' + preview.planVersion + ')',
        'Goal: ' + preview.goal,
        'Status: ' + preview.planStatus,
        'Execution started: NO',
        'Approval granted: NO',
        '',
        'Execution order:'
    ];

    for (const step of preview.steps) {
        lines.push('');
        lines.push(String(step.position).padStart(2, '0') + '. [' + step.status + '] ' + step.stepId);
        lines.push('   ' + step.description);
        lines.push('   Depends on: ' + (step.dependsOn.length ? step.dependsOn.join(', ') : 'none'));
        if (step.proposal) {
            lines.push('   Action: ' + step.proposal.action);
            lines.push('   Arguments: ' + JSON.stringify(step.proposal.arguments));
            lines.push('   Approval: required through the existing approval gate before execution');
        } else {
            lines.push('   Action: not specified');
            lines.push('   Approval: not assessed (no action proposal attached)');
        }
        lines.push('   Side effects: ' + step.sideEffects);
        lines.push('   Affected data: ' + step.affectedData);
        lines.push('   Limits: ' + step.limits);
        lines.push('   Expected cost: ' + step.expectedCost);
    }

    lines.push('');
    lines.push('WARNING: This preview is not permission or approval.');
    lines.push('No actions were executed and no state was changed.');
    return lines.join('\n');
}

module.exports = {
    createPlanPreview,
    formatPlanPreview,
    PREVIEW_VERSION
};
