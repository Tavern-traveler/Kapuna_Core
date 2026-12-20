'use strict';

/**
 * Bridges the approval gate to explicit commands entered by a human at the CLI.
 * The one-use permit is private to this closure and is never exposed to providers.
 */
function createCliApprovalBridge() {
    let gate = null;
    let permittedProposalId = null;
    let busy = false;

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
                return await gate.approve(proposalId);
            } finally {
                permittedProposalId = null;
                busy = false;
            }
        },

        rejectFromCli(proposalId) {
            if (!gate) throw new Error('LLMToolApprovalGate не подключён.');
            return gate.reject(proposalId);
        }
    });
}

module.exports = createCliApprovalBridge;
