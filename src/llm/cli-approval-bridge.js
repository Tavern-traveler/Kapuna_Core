'use strict';

/**
 * Bridges the approval gate to explicit commands entered by a human at the CLI.
 * The one-use permit is private to this closure and is never exposed to providers.
 */
function createCliApprovalBridge() {
    let gate = null;
    let permittedProposalId = null;
    let busy = false;
    const listeners = new Set();

    async function notify(event) {
        for (const listener of [...listeners]) {
            try { await listener(Object.freeze({ ...event })); } catch { /* Observers cannot change gate outcomes. */ }
        }
    }

    return Object.freeze({
        approvalAuthorizer: async proposal => {
            if (
                !busy ||
                typeof permittedProposalId !== 'string' ||
                proposal?.proposalId !== permittedProposalId
            ) {
                return false;
            }
            permittedProposalId = null;
            return true;
        },

        attach(approvalGate) {
            if (!approvalGate || typeof approvalGate.approve !== 'function' || typeof approvalGate.reject !== 'function' || typeof approvalGate.listPending !== 'function') {
                throw new TypeError('CLI approval bridge требует LLMToolApprovalGate.');
            }
            if (gate) throw new Error('LLMToolApprovalGate уже подключён к CLI bridge.');
            gate = approvalGate;
        },

        subscribe(listener) {
            if (typeof listener !== 'function') throw new TypeError('Подписчик CLI approval bridge должен быть функцией.');
            listeners.add(listener);
            return () => listeners.delete(listener);
        },

        listPending() {
            if (!gate) throw new Error('LLMToolApprovalGate не подключён.');
            return gate.listPending();
        },

        async approveFromCli(proposalId) {
            if (!gate) throw new Error('LLMToolApprovalGate не подключён.');
            if (busy) throw new Error('Уже выполняется подтверждение другого предложения.');
            if (typeof proposalId !== 'string' || !proposalId.trim() || /\s/.test(proposalId)) throw new TypeError('Некорректный ID предложения.');
            busy = true;
            permittedProposalId = proposalId;
            try {
                const result = await gate.approve(proposalId);
                await notify({ proposalId, kind: result?.success === true ? 'approved' : 'approval_failed', result });
                return result;
            } finally {
                permittedProposalId = null;
                busy = false;
            }
        },

        async rejectFromCli(proposalId) {
            if (!gate) throw new Error('LLMToolApprovalGate не подключён.');
            const result = gate.reject(proposalId);
            if (result?.success === true) await notify({ proposalId, kind: 'rejected', result });
            return result;
        },

        async cancelFromCli(proposalId) {
            if (!gate) throw new Error('LLMToolApprovalGate не подключён.');
            if (busy) throw new Error('Нельзя отменить предложение во время подтверждения или выполнения действия.');
            const result = gate.cancelPending(proposalId);
            if (result?.success === true) await notify({ proposalId, kind: 'cancelled', result });
            return result;
        }
    });
}

module.exports = createCliApprovalBridge;
