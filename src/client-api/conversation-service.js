'use strict';
const crypto = require('node:crypto');

const LIMITS = Object.freeze({
    sessions: 8, conversations: 64, activeRequests: 4, pendingProposalsPerSession: 32,
    bodyBytes: 65536, userTextBytes: 16384, messagesPerMinute: 10, readsPerMinute: 60,
    historyChars: 80000, historyBytes: 256 * 1024, historyMessages: 40,
    sessionIdleMs: 30 * 60 * 1000, sessionAbsoluteMs: 12 * 60 * 60 * 1000,
    conversationIdleMs: 60 * 60 * 1000, conversationAbsoluteMs: 24 * 60 * 60 * 1000
});
const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const hasOnly = (value, fields) => plain(value) && Object.keys(value).every(key => fields.includes(key));
const iso = value => new Date(value).toISOString();

class ClientApiConversationService {
    #sessions = new Map(); #deps; #audit; #clock; #active = 0;
    constructor({ orchestrator, llmEnabled = false, approveProposal, rejectProposal, cancelProposal, audit = () => {}, clock = Date.now } = {}) {
        if (!orchestrator || typeof orchestrator.requestUserMessage !== 'function') throw new TypeError('orchestrator required');
        this.#deps = { orchestrator, llmEnabled, approveProposal, rejectProposal, cancelProposal };
        this.#audit = audit; this.#clock = clock;
    }
    #now() { return this.#clock(); }
    #auditEvent(event, details) { try { this.#audit(event, details); } catch {} }
    #invalidate(session, reason) {
        if (session.closed) return;
        session.closed = true;
        for (const id of session.proposals.keys()) { try { this.#deps.cancelProposal?.(id); } catch {} }
        session.proposals.clear(); session.tokenHash = null;
        this.#auditEvent('client_api.session_invalidated', { sessionId: session.id, reason });
    }
    #expire() {
        const now = this.#now();
        for (const [id, s] of this.#sessions) {
            for (const [proposalId, proposal] of s.proposals) {
                if (typeof proposal.expiresAt === 'string' && Date.parse(proposal.expiresAt) <= now) {
                    s.proposals.delete(proposalId);
                    try { this.#deps.cancelProposal?.(proposalId); } catch {}
                }
            }
            if (s.closed || now >= s.sessionIdleAt || now >= s.sessionAbsoluteAt ||
                now >= s.conversationIdleAt || now >= s.conversationAbsoluteAt) {
                this.#invalidate(s, 'expired'); this.#sessions.delete(id);
            }
        }
    }
    #auth(id, token) {
        this.#expire();
        const s = this.#sessions.get(id);
        if (!s || s.closed || typeof token !== 'string' || !s.tokenHash) return null;
        const actual = crypto.createHash('sha256').update(token, 'utf8').digest();
        const expected = Buffer.from(s.tokenHash, 'hex');
        return actual.length === expected.length && crypto.timingSafeEqual(actual, expected) ? s : null;
    }
    #renew(s, action) {
        const now = this.#now();
        if (['message', 'approve', 'reject', 'command'].includes(action)) s.sessionIdleAt = Math.min(now + LIMITS.sessionIdleMs, s.sessionAbsoluteAt);
        if (action === 'message') s.conversationIdleAt = Math.min(now + LIMITS.conversationIdleMs, s.conversationAbsoluteAt);
    }
    #rate(s, type) {
        const now = this.#now(), values = s.rates[type];
        while (values.length && now - values[0] >= 60000) values.shift();
        const limit = type === 'messages' ? LIMITS.messagesPerMinute : LIMITS.readsPerMinute;
        if (values.length >= limit) return false;
        values.push(now); return true;
    }
    #fits(s, extra = []) {
        const messages = [...s.history, ...extra];
        return messages.length <= LIMITS.historyMessages &&
            messages.reduce((n, m) => n + Array.from(m.content).length, 0) <= LIMITS.historyChars &&
            messages.reduce((n, m) => n + Buffer.byteLength(m.content, 'utf8'), 0) <= LIMITS.historyBytes;
    }
    bootstrap(body = {}) {
        this.#expire();
        if (!hasOnly(body, [])) return { status: 400, error: 'INVALID_INPUT' };
        if (this.#sessions.size >= LIMITS.sessions) return { status: 429, error: 'SESSION_LIMIT' };
        const now = this.#now(), id = crypto.randomUUID(), token = crypto.randomBytes(32).toString('base64url');
        const s = {
            id, tokenHash: crypto.createHash('sha256').update(token).digest('hex'),
            createdAt: now, sessionIdleAt: now + LIMITS.sessionIdleMs, sessionAbsoluteAt: now + LIMITS.sessionAbsoluteMs,
            conversationCreatedAt: now, conversationIdleAt: now + LIMITS.conversationIdleMs,
            conversationAbsoluteAt: now + LIMITS.conversationAbsoluteMs,
            history: [], proposals: new Map(), rates: { messages: [], reads: [] }, active: false, closed: false
        };
        this.#sessions.set(id, s);
        return { status: 201, data: { sessionId: id, sessionToken: token, created: iso(now), expiresAt: iso(s.sessionIdleAt) } };
    }
    async message(id, token, body) {
        const s = this.#auth(id, token);
        if (!s) return { status: 401, error: 'SESSION_REQUIRED' };
        if (!hasOnly(body, ['text']) || typeof body.text !== 'string' || !body.text.trim()) return { status: 400, error: 'INVALID_INPUT' };
        if (Buffer.byteLength(body.text, 'utf8') > LIMITS.userTextBytes) return { status: 413, error: 'USER_TEXT_TOO_LARGE' };
        if (!this.#rate(s, 'messages')) return { status: 429, error: 'RATE_LIMITED' };
        if (!this.#deps.llmEnabled) return { status: 503, error: 'LLM_DISABLED' };
        if (s.proposals.size) return { status: 409, error: 'PROPOSALS_PENDING' };
        if (s.active || this.#active >= LIMITS.activeRequests) return { status: 429, error: 'ACTIVE_REQUEST_LIMIT' };
        if (!this.#fits(s, [{ role: 'user', content: body.text }])) return { status: 413, error: 'CONVERSATION_HISTORY_LIMIT' };
        s.active = true; this.#active++;
        try {
            const result = await this.#deps.orchestrator.requestUserMessage(body.text, { history: s.history });
            if (!this.#auth(id, token)) {
                this.#auditEvent('client_api.inflight_result_discarded_after_expiry', { sessionId: id });
                for (const p of result?.result?.proposals ?? []) { try { this.#deps.cancelProposal?.(p.proposalId); } catch {} }
                return { status: 401, error: 'SESSION_EXPIRED' };
            }
            if (!result?.success) return { status: 502, error: 'REQUEST_FAILED' };
            const proposals = Array.isArray(result.result.proposals) ? result.result.proposals : [];
            if (s.proposals.size + proposals.length > LIMITS.pendingProposalsPerSession) {
                for (const p of proposals) { try { this.#deps.cancelProposal?.(p.proposalId); } catch {} }
                return { status: 429, error: 'PENDING_PROPOSAL_LIMIT' };
            }
            const userTurn = { role: 'user', content: body.text };
            if (proposals.length === 0) {
                const assistantTurn = { role: 'assistant', content: typeof result.result.content === 'string' ? result.result.content : '' };
                if (!this.#fits(s, [userTurn, assistantTurn])) return { status: 413, error: 'CONVERSATION_HISTORY_LIMIT' };
                s.history.push(userTurn, assistantTurn);
            } else {
                s.history.push(userTurn);
                for (const p of proposals) s.proposals.set(p.proposalId, p);
            }
            this.#renew(s, 'message');
            return { status: 200, data: {
                content: result.result.content ?? '', awaitingApproval: proposals.length > 0,
                proposals: proposals.map(p => ({ proposalId: p.proposalId, action: p.name ?? p.action ?? 'unknown', arguments: JSON.parse(JSON.stringify(p.arguments ?? {})), permission: p.permission ?? null, expiresAt: p.expiresAt ?? null }))
            } };
        } finally { s.active = false; this.#active = Math.max(0, this.#active - 1); }
    }
    #read(s, type) { return this.#rate(s, type) ? null : { status: 429, error: 'RATE_LIMITED' }; }
    proposals(id, token) {
        const s = this.#auth(id, token); if (!s) return { status: 401, error: 'SESSION_REQUIRED' };
        const limited = this.#read(s, 'reads'); if (limited) return limited;
        return { status: 200, data: [...s.proposals.values()].map(p => ({ proposalId: p.proposalId, action: p.name ?? p.action ?? 'unknown', arguments: p.arguments ?? {}, permission: p.permission ?? null, expiresAt: p.expiresAt ?? null })) };
    }
    async decide(id, token, proposalId, decision) {
        const s = this.#auth(id, token); if (!s) return { status: 401, error: 'SESSION_REQUIRED' };
        const p = s.proposals.get(proposalId); if (!p) return { status: 404, error: 'NOT_FOUND' };
        let gate;
        try { gate = decision === 'approve' ? await this.#deps.approveProposal(proposalId, 'client-api') : await this.#deps.rejectProposal(proposalId, 'client-api'); }
        catch { return { status: 502, error: 'DECISION_FAILED' }; }
        if (!gate?.success) return { status: 409, error: gate?.code ?? 'DECISION_REJECTED' };
        s.proposals.delete(proposalId);
        this.#renew(s, decision);
        const continuation = await this.#deps.orchestrator.resolveProposal(proposalId, decision === 'approve'
            ? { approved: true, action: gate.result.action, result: gate.result.result }
            : { approved: false, rejected: true, message: 'Пользователь отклонил предложение.' });
        if (!continuation?.success) return { status: 502, error: 'CONTINUATION_FAILED' };
        if (continuation?.success && continuation.result?.completed && typeof continuation.result.content === 'string') {
            const turn = { role: 'assistant', content: continuation.result.content };
            if (!this.#fits(s, [turn])) return { status: 413, error: 'CONVERSATION_HISTORY_LIMIT' };
            s.history.push(turn);
        }
        this.#auditEvent('client_api.proposal_decision', { sessionId: id, proposalId, actor: 'client-api', decision });
        return { status: 200, data: { proposalId, decision, success: true } };
    }
    status(id, token) {
        const s = this.#auth(id, token); if (!s) return { status: 401, error: 'SESSION_REQUIRED' };
        const limited = this.#read(s, 'reads'); if (limited) return limited;
        return { status: 200, data: {
            session: { created: iso(s.createdAt), idleExpiresAt: iso(s.sessionIdleAt), absoluteExpiresAt: iso(s.sessionAbsoluteAt) },
            conversation: { created: iso(s.conversationCreatedAt), idleExpiresAt: iso(s.conversationIdleAt), absoluteExpiresAt: iso(s.conversationAbsoluteAt) },
            notifications: { proposalsPending: s.proposals.size > 0 }
        } };
    }
    close(id, token) {
        const s = this.#auth(id, token); if (!s) return { status: 401, error: 'SESSION_REQUIRED' };
        this.#invalidate(s, 'closed'); this.#sessions.delete(id);
        return { status: 200, data: { closed: true } };
    }
    static get limits() { return LIMITS; }
}
module.exports = ClientApiConversationService;
