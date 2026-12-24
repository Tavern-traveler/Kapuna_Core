'use strict';

const crypto = require('node:crypto');
const { success, failure, ERROR_CODES } = require('../core/result');

const MAX_PENDING_PROPOSALS = 128;
const MAX_USED_PROPOSAL_IDS = 10000;
const READ_ONLY_AUTO_APPROVE_ACTIONS = new Set([
    'memory.recall', 'memory.search', 'memory.list', 'memory.get',
    'knowledge.context', 'working-memory.list'
]);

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

class LLMToolApprovalGate {
    #validator;
    #actionRegistry;
    #auditLogger;
    #approvalAuthorizer;
    #ttlMs;
    #clock;
    #idGenerator;
    #readOnlyAutoApprove;
    #pending = new Map();
    #usedProposalIds = new Set();

    constructor({
        validator,
        actionRegistry,
        auditLogger,
        approvalAuthorizer,
        ttlMs = 60000,
        clock = () => new Date(),
        idGenerator = () => crypto.randomUUID(),
        approvalPolicy = { readOnlyAutoApprove: { enabled: false, actions: [] } }
    } = {}) {
        if (!validator || typeof validator.validate !== 'function') {
            throw new TypeError('LLMToolApprovalGate требует LLMToolProposalValidator.');
        }
        if (
            !actionRegistry ||
            typeof actionRegistry.execute !== 'function' ||
            typeof actionRegistry.validate !== 'function'
        ) {
            throw new TypeError('LLMToolApprovalGate требует ActionRegistry с методами validate() и execute().');
        }
        if (typeof auditLogger !== 'function') {
            throw new TypeError('LLMToolApprovalGate требует синхронный auditLogger.');
        }
        if (typeof approvalAuthorizer !== 'function') {
            throw new TypeError('LLMToolApprovalGate требует доверенный approvalAuthorizer для подтверждения пользователем.');
        }
        if (!Number.isSafeInteger(ttlMs) || ttlMs < 1000 || ttlMs > 300000) {
            throw new TypeError('ttlMs должен быть целым числом от 1000 до 300000.');
        }
        if (typeof clock !== 'function' || typeof idGenerator !== 'function') {
            throw new TypeError('clock и idGenerator должны быть функциями.');
        }

        this.#validator = validator;
        this.#actionRegistry = actionRegistry;
        this.#auditLogger = auditLogger;
        this.#approvalAuthorizer = approvalAuthorizer;
        this.#ttlMs = ttlMs;
        this.#clock = clock;
        this.#idGenerator = idGenerator;
        const policy = approvalPolicy?.readOnlyAutoApprove;
        this.#readOnlyAutoApprove = Object.freeze({
            enabled: policy?.enabled === true,
            actions: new Set(Array.isArray(policy?.actions) ? policy.actions.filter(name =>
                typeof name === 'string' && READ_ONLY_AUTO_APPROVE_ACTIONS.has(name)
            ) : [])
        });
    }

    #now() {
        const value = this.#clock();
        const date = value instanceof Date ? value : new Date(value);
        if (Number.isNaN(date.getTime())) {
            throw new TypeError('clock вернул некорректное время.');
        }
        return date;
    }

    #writeAudit(event, details) {
        try {
            const result = this.#auditLogger(event, details);
            if (result && typeof result.then === 'function') {
                Promise.resolve(result).catch(() => {});
                throw new Error('auditLogger должен быть синхронным.');
            }
        } catch (error) {
            const auditError = new Error(`Не удалось записать событие аудита: ${error.message}`, {
                cause: error
            });
            auditError.code = 'LLM_TOOL_AUDIT_FAILED';
            throw auditError;
        }
    }

    #snapshot(record) {
        return deepFreeze({
            proposalId: record.proposalId,
            callId: record.callId,
            name: record.name,
            arguments: cloneJson(record.arguments, 'Аргументы предложения'),
            permission: record.permission,
            status: record.status,
            requiresApproval: true,
            expiresAt: record.expiresAt,
            ...(record.policyRule ? { policyRule: record.policyRule } : {})
        });
    }

    #expireOld(now) {
        const expired = [];
        for (const [proposalId, record] of this.#pending) {
            if (record.status === 'pending' && record.expiresAtMs <= now.getTime()) {
                this.#pending.delete(proposalId);
                expired.push({ proposalId, name: record.name });
            }
        }
        if (expired.length > 0) {
            try {
                this.#writeAudit('llm.tool.proposals_expired', { proposals: expired });
            } catch {
                // Expired proposals must remain non-executable even if audit storage fails.
            }
        }
    }

    prepare(toolCalls, declaredTools) {
        let now;
        try {
            now = this.#now();
        } catch (error) {
            return failure(ERROR_CODES.INVALID_INPUT, error.message);
        }
        this.#expireOld(now);

        const validation = this.#validator.validate(toolCalls, declaredTools);
        if (!validation.success) return validation;
        if (validation.result.proposals.length === 0) {
            return success({ proposals: [] });
        }

        if (this.#pending.size + validation.result.proposals.length > MAX_PENDING_PROPOSALS) {
            return failure(ERROR_CODES.INVALID_INPUT, `Превышен лимит ${MAX_PENDING_PROPOSALS} ожидающих подтверждения предложений.`);
        }
        if (this.#usedProposalIds.size + validation.result.proposals.length > MAX_USED_PROPOSAL_IDS) {
            return failure(ERROR_CODES.INVALID_INPUT, `Достигнут лимит ${MAX_USED_PROPOSAL_IDS} ID предложений за время жизни gate. Создайте новый gate после остановки текущего workflow.`);
        }

        const proposalIds = new Set([...this.#pending.keys(), ...this.#usedProposalIds]);
        const records = [];
        const expiresAtMs = now.getTime() + this.#ttlMs;

        try {
            for (const proposal of validation.result.proposals) {
                const actionValidation = this.#actionRegistry.validate(
                    proposal.name,
                    proposal.arguments
                );
                if (!actionValidation.success) {
                    return failure(
                        actionValidation.code,
                        `Предложение "${proposal.name}" отклонено: ${actionValidation.message}`
                    );
                }

                const generatedId = this.#idGenerator();
                if (typeof generatedId !== 'string' || !generatedId.trim()) {
                    throw new TypeError('idGenerator создал некорректный ID предложения.');
                }
                const proposalId = generatedId.trim();
                if (proposalIds.has(proposalId)) {
                    throw new TypeError('idGenerator создал повторяющийся ID предложения.');
                }
                proposalIds.add(proposalId);
                records.push({
                    proposalId,
                    callId: proposal.id,
                    name: proposal.name,
                    arguments: cloneJson(proposal.arguments, 'Аргументы предложения'),
                    permission: actionValidation.result.permission,
                    status: 'pending',
                    expiresAtMs,
                    expiresAt: new Date(expiresAtMs).toISOString(),
                    policyRule: this.#readOnlyAutoApprove.enabled &&
                        this.#readOnlyAutoApprove.actions.has(proposal.name) &&
                        READ_ONLY_AUTO_APPROVE_ACTIONS.has(proposal.name) &&
                        actionValidation.result.permission === 'memory.read'
                        ? `readOnlyAutoApprove:${proposal.name}`
                        : null
                });
            }

            this.#writeAudit('llm.tool.proposals_prepared', {
                proposals: records.map(record => ({
                    proposalId: record.proposalId,
                    callId: record.callId,
                    name: record.name,
                    permission: record.permission,
                    expiresAt: record.expiresAt
                }))
            });
        } catch (error) {
            return failure(
                error.code === 'LLM_TOOL_AUDIT_FAILED'
                    ? ERROR_CODES.LLM_TOOL_AUDIT_FAILED
                    : ERROR_CODES.INVALID_INPUT,
                error.message
            );
        }

        for (const record of records) {
            this.#usedProposalIds.add(record.proposalId);
            this.#pending.set(record.proposalId, record);
        }
        return success({ proposals: records.map(record => this.#snapshot(record)) });
    }

    listPending() {
        const now = this.#now();
        this.#expireOld(now);
        return [...this.#pending.values()]
            .filter(record => record.status === 'pending')
            .map(record => this.#snapshot(record));
    }

    async approve(proposalId) {
        if (typeof proposalId !== 'string' || !proposalId.trim()) {
            return failure(ERROR_CODES.INVALID_INPUT, 'Некорректный ID предложения.');
        }

        let now;
        try {
            now = this.#now();
        } catch (error) {
            return failure(ERROR_CODES.INVALID_INPUT, error.message);
        }

        const record = this.#pending.get(proposalId);
        if (!record) {
            return failure(ERROR_CODES.LLM_TOOL_PROPOSAL_NOT_FOUND, 'Предложение не найдено или уже обработано.');
        }
        if (record.status !== 'pending') {
            return failure(ERROR_CODES.LLM_TOOL_PROPOSAL_ALREADY_USED, 'Предложение уже обрабатывается или было использовано.');
        }
        if (record.expiresAtMs <= now.getTime()) {
            this.#pending.delete(proposalId);
            try {
                this.#writeAudit('llm.tool.proposal_expired', {
                    proposalId,
                    name: record.name
                });
            } catch {
                // Expired proposals remain rejected even if the audit store is unavailable.
            }
            return failure(ERROR_CODES.LLM_TOOL_PROPOSAL_EXPIRED, 'Срок действия предложения истёк. Запросите новое предложение.');
        }

        // Reserve before awaiting the trusted host confirmation callback.
        record.status = 'authorizing';
        let authorized = false;
        try {
            authorized = await this.#approvalAuthorizer(this.#snapshot(record));
        } catch {
            record.status = 'pending';
            return failure(
                ERROR_CODES.LLM_TOOL_APPROVAL_REQUIRED,
                'Доверенный интерфейс не смог подтвердить действие. Выполнение отменено.'
            );
        }

        if (authorized !== true) {
            record.status = 'pending';
            return failure(
                ERROR_CODES.LLM_TOOL_APPROVAL_REQUIRED,
                'Пользователь не подтвердил действие. Выполнение не произведено.'
            );
        }

        // Recheck expiry after a potentially slow UI confirmation.
        try {
            now = this.#now();
        } catch (error) {
            record.status = 'pending';
            return failure(ERROR_CODES.INVALID_INPUT, error.message);
        }
        if (record.expiresAtMs <= now.getTime()) {
            this.#pending.delete(proposalId);
            return failure(ERROR_CODES.LLM_TOOL_PROPOSAL_EXPIRED, 'Срок действия предложения истёк во время подтверждения. Запросите новое предложение.');
        }

        // Claim before audit/execution to prevent concurrent or replayed approval.
        record.status = 'executing';
        try {
            this.#writeAudit('llm.tool.proposal_approved', {
                proposalId,
                callId: record.callId,
                name: record.name,
                permission: record.permission,
                approvedBy: 'user'
            });
        } catch (error) {
            record.status = 'pending';
            return failure(ERROR_CODES.LLM_TOOL_AUDIT_FAILED, error.message);
        }

        let execution;
        try {
            // Actor is assigned here by trusted host code, never read from model arguments.
            execution = await this.#actionRegistry.execute(
                record.name,
                cloneJson(record.arguments, 'Аргументы предложения'),
                { actor: 'user' }
            );
        } catch (error) {
            execution = failure(ERROR_CODES.ACTION_FAILED, error.message || 'Ошибка выполнения действия.');
        }

        this.#pending.delete(proposalId);
        try {
            this.#writeAudit('llm.tool.proposal_execution_finished', {
                proposalId,
                name: record.name,
                success: execution.success,
                code: execution.code
            });
        } catch {
            // The approval event was already durably recorded before execution.
        }

        if (!execution.success) {
            return failure(execution.code, execution.message);
        }
        return success({
            proposalId,
            action: record.name,
            result: execution.result
        });
    }

    async approvePolicy(proposalId) {
        if (typeof proposalId !== 'string' || !proposalId.trim()) {
            return failure(ERROR_CODES.INVALID_INPUT, 'Некорректный ID предложения.');
        }
        const record = this.#pending.get(proposalId);
        if (!record) return failure(ERROR_CODES.LLM_TOOL_PROPOSAL_NOT_FOUND, 'Предложение не найдено или уже обработано.');
        if (record.status !== 'pending') return failure(ERROR_CODES.LLM_TOOL_PROPOSAL_ALREADY_USED, 'Предложение уже обрабатывается или было использовано.');
        const expectedRule = `readOnlyAutoApprove:${record.name}`;
        if (!record.policyRule || record.policyRule !== expectedRule ||
            !this.#readOnlyAutoApprove.enabled ||
            !this.#readOnlyAutoApprove.actions.has(record.name) ||
            !READ_ONLY_AUTO_APPROVE_ACTIONS.has(record.name) || record.permission !== 'memory.read') {
            return failure(ERROR_CODES.LLM_TOOL_APPROVAL_REQUIRED, 'Предложение не покрывается доверенной read-only политикой.');
        }
        let now;
        try { now = this.#now(); } catch (error) {
            return failure(ERROR_CODES.INVALID_INPUT, error.message);
        }
        if (record.expiresAtMs <= now.getTime()) {
            this.#pending.delete(proposalId);
            return failure(ERROR_CODES.LLM_TOOL_PROPOSAL_EXPIRED, 'Срок действия предложения истёк. Запросите новое предложение.');
        }
        record.status = 'executing';
        const timestamp = now.toISOString();
        try {
            this.#writeAudit('llm.tool.proposal_policy_approved', {
                proposalId,
                callId: record.callId,
                policyId: 'readOnlyAutoApprove/v1',
                matchedRule: record.policyRule,
                authorizationSource: 'human-set-policy',
                policyApproved: true,
                name: record.name,
                arguments: cloneJson(record.arguments, 'Аргументы предложения'),
                permission: record.permission,
                timestamp
            });
        } catch (error) {
            record.status = 'pending';
            return failure(ERROR_CODES.LLM_TOOL_AUDIT_FAILED, error.message);
        }
        try { now = this.#now(); } catch (error) {
            this.#pending.delete(proposalId);
            return failure(ERROR_CODES.INVALID_INPUT, error.message);
        }
        if (record.expiresAtMs <= now.getTime()) {
            this.#pending.delete(proposalId);
            return failure(ERROR_CODES.LLM_TOOL_PROPOSAL_EXPIRED, 'Срок действия предложения истёк до исполнения.');
        }
        let execution;
        try {
            execution = await this.#actionRegistry.execute(
                record.name,
                cloneJson(record.arguments, 'Аргументы предложения'),
                { actor: 'user' }
            );
        } catch (error) {
            execution = failure(ERROR_CODES.ACTION_FAILED, error.message || 'Ошибка выполнения действия.');
        }
        this.#pending.delete(proposalId);
        try {
            this.#writeAudit('llm.tool.proposal_execution_finished', {
                proposalId, name: record.name, success: execution.success, code: execution.code,
                authorizationSource: 'human-set-policy'
            });
        } catch { /* The policy approval audit was written synchronously before execution. */ }
        if (!execution.success) return failure(execution.code, execution.message);
        return success({ proposalId, action: record.name, authorizationSource: 'human-set-policy', result: execution.result });
    }

    cancelPending(proposalId) {
        if (typeof proposalId !== 'string' || !proposalId.trim()) {
            return failure(ERROR_CODES.INVALID_INPUT, 'Некорректный ID предложения.');
        }
        const record = this.#pending.get(proposalId);
        if (!record) {
            return failure(ERROR_CODES.LLM_TOOL_PROPOSAL_NOT_FOUND, 'Предложение не найдено или уже обработано.');
        }
        if (record.status !== 'pending') {
            return failure(ERROR_CODES.LLM_TOOL_PROPOSAL_ALREADY_USED, 'Предложение уже обрабатывается или было использовано.');
        }
        this.#pending.delete(proposalId);
        try {
            this.#writeAudit('llm.tool.proposal_cancelled', {
                proposalId,
                callId: record.callId,
                name: record.name,
                cancelledBy: 'user',
                reason: 'plan_cancelled'
            });
        } catch (error) {
            return failure(ERROR_CODES.LLM_TOOL_AUDIT_FAILED, error.message);
        }
        return success({ proposalId, cancelled: true });
    }

    reject(proposalId) {
        if (typeof proposalId !== 'string' || !proposalId.trim()) {
            return failure(ERROR_CODES.INVALID_INPUT, 'Некорректный ID предложения.');
        }
        const record = this.#pending.get(proposalId);
        if (!record) {
            return failure(ERROR_CODES.LLM_TOOL_PROPOSAL_NOT_FOUND, 'Предложение не найдено или уже обработано.');
        }
        if (record.status !== 'pending') {
            return failure(ERROR_CODES.LLM_TOOL_PROPOSAL_ALREADY_USED, 'Предложение уже обрабатывается или было использовано.');
        }

        let now;
        try {
            now = this.#now();
        } catch (error) {
            return failure(ERROR_CODES.INVALID_INPUT, error.message);
        }
        if (record.expiresAtMs <= now.getTime()) {
            this.#pending.delete(proposalId);
            try {
                this.#writeAudit('llm.tool.proposal_expired', {
                    proposalId,
                    name: record.name
                });
            } catch {
                // An expired proposal must remain non-executable even if audit storage fails.
            }
            return failure(ERROR_CODES.LLM_TOOL_PROPOSAL_EXPIRED, 'Срок действия предложения истёк. Запросите новое предложение.');
        }

        try {
            this.#writeAudit('llm.tool.proposal_rejected', {
                proposalId,
                callId: record.callId,
                name: record.name,
                rejectedBy: 'user'
            });
        } catch (error) {
            return failure(ERROR_CODES.LLM_TOOL_AUDIT_FAILED, error.message);
        }

        this.#pending.delete(proposalId);
        return success({ proposalId, rejected: true });
    }
}

module.exports = LLMToolApprovalGate;
