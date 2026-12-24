'use strict';

const { success, failure, ERROR_CODES } = require('../core/result');
const { createPlanPreview } = require('./plan-preview');

const MAX_ARGUMENT_CHARS = 16000;
const MAX_RESULT_CHARS = 16000;
const DEFAULT_MAX_DURATION_MS = 300000;

function isPlainObject(value) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
}

function cloneJson(value) {
    return JSON.parse(JSON.stringify(value));
}

function freeze(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
        for (const nested of Object.values(value)) freeze(nested);
        Object.freeze(value);
    }
    return value;
}

/**
 * Host-owned sequential plan executor.
 * It only prepares one proposal at a time; the CLI approval bridge is the
 * sole path that can report a human-approved/rejected outcome.
 */
class PlanExecutor {
    #actionRegistry;
    #approvalGate;
    #approvalBridge;
    #clock;
    #maxDurationMs;
    #active = null;
    #proposalIds = new Set();
    #lastOutcomes = new Map();
    #unsubscribe;

    constructor({
        actionRegistry,
        approvalGate,
        approvalBridge,
        clock = () => Date.now(),
        maxDurationMs = DEFAULT_MAX_DURATION_MS
    } = {}) {
        if (!actionRegistry || typeof actionRegistry.getToolDefinitions !== 'function') {
            throw new TypeError('PlanExecutor требует ActionRegistry.');
        }
        if (!approvalGate || typeof approvalGate.prepare !== 'function' ||
            typeof approvalGate.listPending !== 'function') {
            throw new TypeError('PlanExecutor требует LLMToolApprovalGate.');
        }
        if (!approvalBridge || typeof approvalBridge.subscribe !== 'function' ||
            typeof approvalBridge.cancelFromCli !== 'function') {
            throw new TypeError('PlanExecutor требует CLI approval bridge с уведомлениями и отменой.');
        }
        if (typeof clock !== 'function' || !Number.isSafeInteger(maxDurationMs) ||
            maxDurationMs < 1000 || maxDurationMs > 900000) {
            throw new TypeError('Некорректные clock или maxDurationMs.');
        }
        this.#actionRegistry = actionRegistry;
        this.#approvalGate = approvalGate;
        this.#approvalBridge = approvalBridge;
        this.#clock = clock;
        this.#maxDurationMs = maxDurationMs;
        this.#unsubscribe = approvalBridge.subscribe(event => this.#onApprovalEvent(event));
    }

    #now() {
        const value = this.#clock();
        if (!Number.isSafeInteger(value) || value < 0) throw new TypeError('clock вернул некорректное время.');
        return value;
    }

    #snapshot() {
        if (!this.#active) return null;
        return freeze(cloneJson({
            planId: this.#active.plan.planId,
            goal: this.#active.plan.goal,
            status: this.#active.status,
            startedAt: new Date(this.#active.startedAt).toISOString(),
            deadlineAt: new Date(this.#active.deadlineAt).toISOString(),
            currentStepId: this.#active.currentStepId,
            pendingProposalId: this.#active.pendingProposalId,
            steps: this.#active.steps,
            results: this.#active.results,
            failure: this.#active.failure
        }));
    }

    #finish(status, failureInfo = null) {
        const run = this.#active;
        if (!run) return;
        run.status = status === 'failed' && run.steps.some(step => step.status === 'succeeded')
            ? 'partially_completed'
            : status;
        run.failure = failureInfo;
        run.pendingProposalId = null;
        for (const step of run.steps) {
            if (step.status === 'pending' || step.status === 'awaiting_approval') {
                step.status = status === 'cancelled' ? 'cancelled' : 'skipped';
            }
        }
    }

    #checkDeadline() {
        if (!this.#active) return false;
        if (this.#now() >= this.#active.deadlineAt) {
            this.#finish('failed', { code: 'PLAN_DEADLINE_EXCEEDED', message: 'Истёк общий срок выполнения плана.' });
            return false;
        }
        return true;
    }

    #prepareNext() {
        const run = this.#active;
        if (!run || run.status === 'cancelled' || run.status === 'failed') return;
        if (!this.#checkDeadline()) return;

        const nextId = run.plan.dependencyOrder.find(id =>
            run.steps.find(step => step.stepId === id)?.status === 'pending'
        );
        if (!nextId) {
            this.#finish('completed');
            return;
        }
        const planStep = run.plan.steps.find(step => step.stepId === nextId);
        const stateStep = run.steps.find(step => step.stepId === nextId);
        if (!planStep || !planStep.proposal) {
            stateStep.status = 'failed';
            this.#finish('failed', { code: 'PLAN_STEP_NOT_EXECUTABLE', message: 'Каждый исполняемый шаг должен содержать action proposal.' });
            return;
        }
        if (JSON.stringify(planStep.proposal.arguments).length > MAX_ARGUMENT_CHARS) {
            stateStep.status = 'failed';
            this.#finish('failed', { code: 'PLAN_ARGUMENT_LIMIT', message: 'Аргументы шага превышают безопасный лимит.' });
            return;
        }

        let declaredTools;
        try {
            declaredTools = this.#actionRegistry.getToolDefinitions([planStep.proposal.action]);
        } catch (error) {
            stateStep.status = 'failed';
            this.#finish('failed', { code: 'PLAN_ACTION_LOOKUP_FAILED', message: error.message });
            return;
        }
        if (!Array.isArray(declaredTools) || declaredTools.length !== 1) {
            stateStep.status = 'failed';
            this.#finish('failed', { code: 'PLAN_ACTION_NOT_AVAILABLE', message: 'Действие шага отсутствует в реестре или не объявлено.' });
            return;
        }

        const prepared = this.#approvalGate.prepare([{
            id: run.plan.planId + ':' + planStep.stepId,
            name: planStep.proposal.action,
            arguments: cloneJson(planStep.proposal.arguments)
        }], declaredTools);
        if (!prepared || prepared.success !== true || !Array.isArray(prepared.result?.proposals) ||
            prepared.result.proposals.length !== 1) {
            stateStep.status = 'failed';
            this.#finish('failed', {
                code: prepared?.code || 'PLAN_PROPOSAL_PREPARATION_FAILED',
                message: prepared?.message || 'Не удалось подготовить единственное предложение шага.'
            });
            return;
        }

        const proposal = prepared.result.proposals[0];
        run.currentStepId = nextId;
        run.pendingProposalId = proposal.proposalId;
        run.status = 'awaiting_approval';
        stateStep.status = 'awaiting_approval';
        stateStep.proposalId = proposal.proposalId;
        this.#proposalIds.add(proposal.proposalId);
        while (this.#proposalIds.size > 1024) {
            this.#proposalIds.delete(this.#proposalIds.values().next().value);
        }
    }

    async #onApprovalEvent(event) {
        if (!this.#active || !event || event.proposalId !== this.#active.pendingProposalId) return;
        const run = this.#active;
        const step = run.steps.find(item => item.stepId === run.currentStepId);
        if (!step) return;
        if (event.kind === 'approval_failed' && event.result?.code === 'LLM_TOOL_AUDIT_FAILED' &&
            this.#approvalGate.listPending().some(item => item.proposalId === event.proposalId)) {
            this.#rememberOutcome(event.proposalId);
            return;
        }
        run.pendingProposalId = null;
        if (event.kind === 'cancelled') {
            step.status = 'cancelled';
            this.#finish('cancelled', { code: 'PLAN_CANCELLED', message: 'Пользователь отменил ожидающий шаг.' });
        } else if (event.kind === 'rejected') {
            step.status = 'rejected';
            this.#finish('failed', { code: 'PLAN_STEP_REJECTED', message: 'Пользователь отклонил шаг; последующие шаги не запускались.' });
        } else if (event.kind !== 'approved' || !event.result?.success) {
            step.status = 'failed';
            this.#finish('failed', {
                code: event.result?.code || 'PLAN_STEP_EXECUTION_FAILED',
                message: event.result?.message || 'Подтверждённое действие не выполнено.'
            });
        } else {
            step.status = 'succeeded';
            const value = event.result.result?.result;
            let serialized;
            try {
                serialized = JSON.stringify(value === undefined ? null : value);
            } catch {
                serialized = null;
            }
            if (typeof serialized === 'string' && serialized.length <= MAX_RESULT_CHARS) {
                run.results[step.stepId] = JSON.parse(serialized);
            } else {
                run.results[step.stepId] = {
                    omitted: true,
                    reason: 'result_not_json_or_over_limit',
                    ...(typeof serialized === 'string' ? { serializedChars: serialized.length } : {})
                };
            }
            if (this.#now() >= run.deadlineAt) {
                this.#finish('failed', {
                    code: 'PLAN_DEADLINE_EXCEEDED',
                    message: 'Общий срок плана истёк после завершения действия; следующий шаг не запускался.'
                });
            } else {
                run.status = 'running';
                this.#prepareNext();
            }
        }
        this.#rememberOutcome(event.proposalId);
    }

    #rememberOutcome(proposalId) {
        this.#lastOutcomes.set(proposalId, this.#snapshot());
        while (this.#lastOutcomes.size > 1024) {
            this.#lastOutcomes.delete(this.#lastOutcomes.keys().next().value);
        }
    }

    start(plan) {
        if (this.#active && ['running', 'awaiting_approval'].includes(this.#active.status)) {
            return failure(ERROR_CODES.INVALID_INPUT, 'Уже выполняется другой план.');
        }
        const preview = createPlanPreview(plan);
        if (!preview.success) return preview;
        if (!plan.steps.every(step => step.proposal)) {
            return failure(ERROR_CODES.INVALID_INPUT, 'Для исполнения каждый шаг плана должен содержать action proposal.');
        }
        let now;
        try { now = this.#now(); } catch (error) {
            return failure(ERROR_CODES.INVALID_INPUT, error.message);
        }
        this.#active = {
            plan: cloneJson(plan),
            status: 'running',
            startedAt: now,
            deadlineAt: now + this.#maxDurationMs,
            currentStepId: null,
            pendingProposalId: null,
            steps: plan.steps.map(step => ({ stepId: step.stepId, status: 'pending' })),
            results: {},
            failure: null
        };
        this.#prepareNext();
        if (this.#active.status === 'failed') {
            return failure(ERROR_CODES.INVALID_INPUT,
                this.#active.failure?.message || 'Не удалось подготовить первый шаг плана.');
        }
        return success({ status: this.#active.status, plan: this.#snapshot() });
    }

    getStatus() {
        if (this.#active?.status === 'awaiting_approval') {
            const stillPending = this.#approvalGate.listPending().some(item =>
                item.proposalId === this.#active.pendingProposalId
            );
            if (!stillPending) {
                const step = this.#active.steps.find(item => item.stepId === this.#active.currentStepId);
                if (step) step.status = 'failed';
                this.#finish('failed', { code: 'LLM_TOOL_PROPOSAL_EXPIRED', message: 'Предложение истекло или больше не ожидает подтверждения.' });
            }
        }
        return this.#snapshot();
    }

    isPlanProposal(proposalId) {
        return this.#proposalIds.has(proposalId);
    }

    getOutcome(proposalId) {
        return this.#lastOutcomes.get(proposalId) || null;
    }

    async cancel() {
        if (!this.#active || !['running', 'awaiting_approval'].includes(this.#active.status)) {
            return failure(ERROR_CODES.INVALID_INPUT, 'Нет активного плана, который можно отменить.');
        }
        if (this.#active.pendingProposalId) {
            const result = await this.#approvalBridge.cancelFromCli(this.#active.pendingProposalId);
            if (!result.success) return result;
            return success({ plan: this.#snapshot() });
        }
        this.#finish('cancelled', { code: 'PLAN_CANCELLED', message: 'План отменён на безопасной границе между шагами.' });
        return success({ plan: this.#snapshot() });
    }

    dispose() {
        if (typeof this.#unsubscribe === 'function') this.#unsubscribe();
        this.#unsubscribe = null;
    }
}

module.exports = PlanExecutor;
