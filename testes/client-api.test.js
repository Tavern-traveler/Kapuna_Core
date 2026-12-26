'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const ClientApiConversationService = require('../src/client-api/conversation-service');
const createClientApiServer = require('../src/client-api/server');

function clockFixture() { let now = 1_000_000; return { now: () => now, advance: ms => { now += ms; } }; }
function fixture({ enabled = true, clock = clockFixture(), orchestrator, proposals = [] } = {}) {
    const calls = { approved: [], rejected: [], cancelled: [], audit: [], invoked: 0 };
    const llm = orchestrator ?? {
        requestUserMessage: async () => { calls.invoked++; return { success: true, result: { content: 'Ответ', proposals } }; },
        resolveProposal: async () => ({ success: true, result: { completed: true, content: 'Продолжение' } })
    };
    const service = new ClientApiConversationService({
        orchestrator: llm, llmEnabled: enabled,
        approveProposal: async id => { calls.approved.push(id); return { success: true, result: { action: 'memory.recall', result: { ok: true } } }; },
        rejectProposal: async id => { calls.rejected.push(id); return { success: true }; },
        cancelProposal: id => calls.cancelled.push(id),
        audit: (event, details) => calls.audit.push({ event, details }),
        clock: clock.now
    });
    return { service, calls, clock };
}
function boot(service) { return service.bootstrap({}).data; }
function proposal(id) { return { proposalId: id, name: 'memory.recall', arguments: { query: 'x' }, permission: 'memory.read', expiresAt: new Date(1_060_000).toISOString() }; }

test('bootstrap returns a one-time high-entropy capability token and a 30-minute idle deadline', () => {
    const { service } = fixture(); const s = boot(service);
    assert.equal(Buffer.from(s.sessionToken, 'base64url').length, 32);
    assert.equal(s.expiresAt, new Date(Date.parse(s.created) + 30 * 60 * 1000).toISOString());
});

test('LLM-disabled path fails closed without invoking the orchestrator/provider', async () => {
    const { service, calls } = fixture({ enabled: false }); const s = boot(service);
    assert.equal((await service.message(s.sessionId, s.sessionToken, { text: 'Привет' })).error, 'LLM_DISABLED');
    assert.equal(calls.invoked, 0);
});

test('message receives bounded prior history and returns text without direct action execution', async () => {
    let received;
    const { service } = fixture({ orchestrator: {
        requestUserMessage: async (text, options) => { received = { text, history: structuredClone(options.history) }; return { success: true, result: { content: 'Ответ', proposals: [] } }; }
    } });
    const s = boot(service);
    const r = await service.message(s.sessionId, s.sessionToken, { text: 'Привет' });
    assert.equal(r.data.content, 'Ответ'); assert.equal(received.text, 'Привет'); assert.deepEqual(received.history, []);
});

test('proposal DTOs expose only the approved projection and approve/reject dispatch through the gate facade', async () => {
    const { service, calls } = fixture({ proposals: [proposal('p-1'), proposal('p-2')] }); const s = boot(service);
    const staged = await service.message(s.sessionId, s.sessionToken, { text: 'Найди' });
    assert.deepEqual(Object.keys(staged.data.proposals[0]).sort(), ['action', 'arguments', 'expiresAt', 'permission', 'proposalId']);
    assert.equal(service.proposals(s.sessionId, s.sessionToken).data.length, 2);
    assert.equal((await service.decide(s.sessionId, s.sessionToken, 'p-1', 'approve')).data.success, true);
    assert.equal((await service.decide(s.sessionId, s.sessionToken, 'p-1', 'approve')).error, 'NOT_FOUND');
    assert.equal((await service.decide(s.sessionId, s.sessionToken, 'p-2', 'reject')).data.success, true);
    assert.deepEqual(calls.approved, ['p-1']); assert.deepEqual(calls.rejected, ['p-2']);
});

test('close invalidates the token and all pending proposals', async () => {
    const { service, calls } = fixture({ proposals: [proposal('p-close')] }); const s = boot(service);
    await service.message(s.sessionId, s.sessionToken, { text: 'stage' });
    assert.equal(service.close(s.sessionId, s.sessionToken).data.closed, true);
    assert.equal(service.status(s.sessionId, s.sessionToken).error, 'SESSION_REQUIRED');
    assert.deepEqual(calls.cancelled, ['p-close']);
});

test('session idle TTL is renewed by successful message, but status reads do not renew it', async () => {
    const { service, clock } = fixture(); const s = boot(service);
    clock.advance(29 * 60 * 1000);
    assert.equal(service.status(s.sessionId, s.sessionToken).status, 200);
    clock.advance(2 * 60 * 1000);
    assert.equal(service.status(s.sessionId, s.sessionToken).error, 'SESSION_REQUIRED');
    const { service: renewed, clock: c2 } = fixture(); const s2 = boot(renewed);
    c2.advance(29 * 60 * 1000);
    assert.equal((await renewed.message(s2.sessionId, s2.sessionToken, { text: 'renew' })).status, 200);
    c2.advance(2 * 60 * 1000);
    assert.equal(renewed.status(s2.sessionId, s2.sessionToken).status, 200);
});

test('expiry invalidates pending proposals and an in-flight result is discarded with audit', async () => {
    const { service, calls, clock } = fixture({ proposals: [proposal('p-expire')] }); const s = boot(service);
    await service.message(s.sessionId, s.sessionToken, { text: 'stage' });
    clock.advance(31 * 60 * 1000);
    assert.equal(service.proposals(s.sessionId, s.sessionToken).error, 'SESSION_REQUIRED');
    assert.deepEqual(calls.cancelled, ['p-expire']);

    const c = clockFixture(); let release;
    const pending = new Promise(resolve => { release = resolve; });
    const f = fixture({ clock: c, orchestrator: { requestUserMessage: async () => pending } });
    const session = boot(f.service);
    const request = f.service.message(session.sessionId, session.sessionToken, { text: 'in flight' });
    await Promise.resolve(); c.advance(31 * 60 * 1000);
    release({ success: true, result: { content: 'late result', proposals: [] } });
    assert.equal((await request).error, 'SESSION_EXPIRED');
    assert.ok(f.calls.audit.some(item => item.event === 'client_api.inflight_result_discarded_after_expiry'));
});

test('message and read rate limits are enforced per session', async () => {
    const { service } = fixture(); const s = boot(service);
    for (let i = 0; i < 10; i++) await service.message(s.sessionId, s.sessionToken, { text: 'x' });
    assert.equal((await service.message(s.sessionId, s.sessionToken, { text: 'x' })).error, 'RATE_LIMITED');
    const { service: reads } = fixture(); const r = boot(reads);
    for (let i = 0; i < 60; i++) reads.status(r.sessionId, r.sessionToken);
    assert.equal(reads.status(r.sessionId, r.sessionToken).error, 'RATE_LIMITED');
});

test('session count, UTF-8 user text, pending proposal, and active request limits fail closed', async () => {
    const { service } = fixture(); const sessions = Array.from({ length: 8 }, () => boot(service));
    assert.equal(service.bootstrap({}).error, 'SESSION_LIMIT');
    assert.equal((await service.message(sessions[0].sessionId, sessions[0].sessionToken, { text: 'я'.repeat(9000) })).error, 'USER_TEXT_TOO_LARGE');

    const many = fixture({ proposals: Array.from({ length: 33 }, (_, i) => proposal('p-' + i)) });
    const ms = boot(many.service);
    assert.equal((await many.service.message(ms.sessionId, ms.sessionToken, { text: 'stage' })).error, 'PENDING_PROPOSAL_LIMIT');
    assert.equal(many.calls.cancelled.length, 33);

    const c = clockFixture(); const waiters = [];
    const active = fixture({ clock: c, orchestrator: { requestUserMessage: () => new Promise(resolve => waiters.push(resolve)) } });
    const ids = Array.from({ length: 5 }, () => boot(active.service));
    const requests = ids.slice(0, 4).map(s => active.service.message(s.sessionId, s.sessionToken, { text: 'wait' }));
    await Promise.resolve();
    assert.equal((await active.service.message(ids[4].sessionId, ids[4].sessionToken, { text: 'fifth' })).error, 'ACTIVE_REQUEST_LIMIT');
    for (const resolve of waiters) resolve({ success: true, result: { content: 'ok', proposals: [] } });
    await Promise.all(requests);
});

test('DEC-05 character, UTF-8 byte, and message-count bounds fail closed without trimming', async () => {
    let output = 'A'.repeat(50000);
    const chars = fixture({ orchestrator: { requestUserMessage: async () => ({ success: true, result: { content: output, proposals: [] } }) } });
    const cs = boot(chars.service);
    assert.equal((await chars.service.message(cs.sessionId, cs.sessionToken, { text: 'u'.repeat(16000) })).status, 200);
    assert.equal((await chars.service.message(cs.sessionId, cs.sessionToken, { text: 'v'.repeat(16000) })).error, 'CONVERSATION_HISTORY_LIMIT');

    const bytes = fixture({ orchestrator: { requestUserMessage: async () => ({ success: true, result: { content: '🧊'.repeat(70000), proposals: [] } }) } });
    const bs = boot(bytes.service);
    assert.equal((await bytes.service.message(bs.sessionId, bs.sessionToken, { text: 'bytes' })).error, 'CONVERSATION_HISTORY_LIMIT');

    const messages = fixture(); const ms = boot(messages.service);
    for (let i = 0; i < 20; i++) {
        if (i > 0) messages.clock.advance(60_001);
        assert.equal((await messages.service.message(ms.sessionId, ms.sessionToken, { text: 'm' })).status, 200);
    }
    assert.equal((await messages.service.message(ms.sessionId, ms.sessionToken, { text: '41st' })).error, 'CONVERSATION_HISTORY_LIMIT');
});

test('unknown fields fail closed and query-string token is not accepted', async () => {
    const { service } = fixture(); const s = boot(service);
    assert.equal((await service.message(s.sessionId, s.sessionToken, { text: 'x', actor: 'admin' })).error, 'INVALID_INPUT');
    assert.equal(service.status(s.sessionId, null).error, 'SESSION_REQUIRED');
});

test('server binds only to 127.0.0.1, token travels in header, and request body is bounded', async () => {
    const { service } = fixture({ enabled: false });
    assert.throws(() => createClientApiServer({ service, host: '0.0.0.0' }), /127.0.0.1/);
    const api = createClientApiServer({ service, port: 0 }); const address = await api.listen();
    try {
        const base = 'http://127.0.0.1:' + address.port;
        const bootResponse = await fetch(base + '/session/bootstrap', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
        const bootJson = await bootResponse.json(); assert.equal(bootResponse.status, 201);
        const sid = bootJson.data.sessionId, token = bootJson.data.sessionToken;
        const crossOrigin = await fetch(base + '/session/bootstrap', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://attacker.example' }, body: '{}' });
        assert.equal(crossOrigin.status, 403);
        const unauthorized = await fetch(base + '/session/' + sid + '/status?token=' + encodeURIComponent(token));
        assert.equal(unauthorized.status, 401);
        const authorized = await fetch(base + '/session/' + sid + '/status', { headers: { authorization: 'Bearer ' + token } });
        assert.equal(authorized.status, 200);
        const large = await fetch(base + '/session/bootstrap', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ x: 'x'.repeat(66000) }) });
        assert.equal(large.status, 413);
        const memory = await fetch(base + '/memory/write', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
        assert.equal(memory.status, 404);
    } finally { await api.close(); }
    const notStarted = createClientApiServer({ service, port: 0 });
    await notStarted.close();
});

test('proposal expiry is independent and an explicit approval renews session idle TTL', async () => {
    const { service, clock } = fixture({ proposals: [proposal('p-ttl')] });
    const s = boot(service);
    await service.message(s.sessionId, s.sessionToken, { text: 'stage' });
    clock.advance(59 * 1000);
    assert.equal((await service.decide(s.sessionId, s.sessionToken, 'p-ttl', 'approve')).status, 200);
    clock.advance(30 * 60 * 1000 - 1000);
    assert.equal(service.status(s.sessionId, s.sessionToken).status, 200);
});

test('expired proposal is removed and cannot be approved by the Client API', async () => {
    const { service, calls, clock } = fixture({ proposals: [proposal('p-expired')] });
    const s = boot(service);
    await service.message(s.sessionId, s.sessionToken, { text: 'stage' });
    clock.advance(61 * 1000);
    assert.equal(service.proposals(s.sessionId, s.sessionToken).data.length, 0);
    assert.equal((await service.decide(s.sessionId, s.sessionToken, 'p-expired', 'approve')).error, 'NOT_FOUND');
    assert.deepEqual(calls.cancelled, ['p-expired']);
});

test('absolute lifetime caps the reported deadlines at 12h and 24h', () => {
    const { service } = fixture(); const s = boot(service);
    const status = service.status(s.sessionId, s.sessionToken).data;
    assert.equal(Date.parse(status.session.absoluteExpiresAt) - Date.parse(status.session.created), 12 * 60 * 60 * 1000);
    assert.equal(Date.parse(status.conversation.absoluteExpiresAt) - Date.parse(status.conversation.created), 24 * 60 * 60 * 1000);
});


test('loopback Web UI serves static assets and protects browser mutations with an in-memory CSRF token', async () => {
    const { service, calls } = fixture({ enabled: false });
    const server = createClientApiServer({ service, host: '127.0.0.1', port: 0 });
    const address = await server.listen();
    const origin = `http://127.0.0.1:${address.port}`;
    try {
        const page = await fetch(origin + '/', { headers: { Origin: origin } });
        assert.equal(page.status, 200);
        assert.match(page.headers.get('content-type'), /text\/html/);
        assert.match(page.headers.get('content-security-policy'), /default-src 'none'/);
        assert.equal(page.headers.get('access-control-allow-origin'), null);
        const html = await page.text();
        assert.match(html, /id="retry-connection"/);
        assert.match(html, /id="refresh-status"/);
        assert.match(html, /id="message-counter"/);
        assert.match(html, /src="\/app\.js"/);
        assert.match(html, /href="\/styles\.css"/);
        const script = await fetch(origin + '/app.js', { headers: { Origin: origin } });
        assert.equal(script.status, 200);
        const js = await script.text();
        assert.match(js, /Authorization/);
        assert.match(js, /X-CSRF-Token/);
        assert.doesNotMatch(js, /localStorage|sessionStorage/);
        assert.match(js, /MAX_TEXT_BYTES = 16384/);
        assert.match(js, /retry-connection/);
        assert.match(js, /refresh-status/);
        assert.match(js, /proposalButtons/);
        assert.doesNotMatch(js, /API_ORIGIN/);
        const styles = await fetch(origin + '/styles.css', { headers: { Origin: origin } });
        assert.equal(styles.status, 200);
        assert.match(styles.headers.get('content-type'), /text\/css/);
        const foreign = await fetch(origin + '/app.js', { headers: { Origin: 'https://attacker.example' } });
        assert.equal(foreign.status, 403);
        const bootstrap = await fetch(origin + '/session/bootstrap', {
            method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: '{}'
        });
        assert.equal(bootstrap.status, 201);
        const session = (await bootstrap.json()).data;
        assert.equal(typeof session.sessionToken, 'string');
        assert.equal(typeof session.csrfToken, 'string');
        const withoutCsrf = await fetch(origin + '/session/' + session.sessionId + '/close', {
            method: 'POST',
            headers: { Origin: origin, Authorization: 'Bearer ' + session.sessionToken, 'Content-Type': 'application/json' },
            body: '{}'
        });
        assert.equal(withoutCsrf.status, 403);
        assert.equal((await withoutCsrf.json()).error.code, 'CSRF_REJECTED');
        const closed = await fetch(origin + '/session/' + session.sessionId + '/close', {
            method: 'POST',
            headers: { Origin: origin, Authorization: 'Bearer ' + session.sessionToken, 'X-CSRF-Token': session.csrfToken, 'Content-Type': 'application/json' },
            body: '{}'
        });
        assert.equal(closed.status, 200);
        assert.equal((await closed.json()).data.closed, true);
        assert.equal(calls.invoked, 0);
    } finally { await server.close(); }
});

test('Client API server refuses a non-loopback bind address', () => {
    const { service } = fixture();
    assert.throws(() => createClientApiServer({ service, host: '0.0.0.0', port: 3210 }), /127\.0\.0\.1/);
});
