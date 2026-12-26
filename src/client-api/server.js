'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const ClientApiConversationService = require('./conversation-service');
const WEB_ROOT = path.join(__dirname, 'web');
const WEB_FILES = new Map([
    ['/', ['index.html', 'text/html; charset=utf-8']],
    ['/index.html', ['index.html', 'text/html; charset=utf-8']],
    ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
    ['/styles.css', ['styles.css', 'text/css; charset=utf-8']]
]);
const SECURITY_HEADERS = Object.freeze({
    'cache-control': 'no-store', 'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY',
    'cross-origin-resource-policy': 'same-origin',
    'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'",
    'permissions-policy': 'camera=(), microphone=(), geolocation=()'
});
function tokenFrom(req) {
    const auth = req.headers.authorization;
    if (typeof auth === 'string' && auth.startsWith('Bearer ')) return auth.slice(7);
    return typeof req.headers['x-session-token'] === 'string' ? req.headers['x-session-token'] : null;
}
function isEmptyObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value) &&
        (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null) &&
        Object.keys(value).length === 0;
}
function send(res, status, payload) {
    const data = JSON.stringify(payload);
    res.writeHead(status, { ...SECURITY_HEADERS, 'content-type': 'application/json; charset=utf-8', 'content-length': Buffer.byteLength(data) });
    res.end(data);
}
function sendStatic(req, res, pathname) {
    const entry = WEB_FILES.get(pathname);
    if (!entry) return false;
    if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, { ...SECURITY_HEADERS, allow: 'GET, HEAD', 'content-length': 0 });
        res.end(); return true;
    }
    try {
        const body = fs.readFileSync(path.join(WEB_ROOT, entry[0]));
        res.writeHead(200, { ...SECURITY_HEADERS, 'content-type': entry[1], 'content-length': body.length });
        res.end(req.method === 'HEAD' ? undefined : body);
    } catch { send(res, 500, { ok: false, error: { code: 'STATIC_ASSET_UNAVAILABLE' } }); }
    return true;
}
function safeEqual(left, right) {
    if (typeof left !== 'string' || typeof right !== 'string') return false;
    const a = Buffer.from(left, 'utf8'), b = Buffer.from(right, 'utf8');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function createClientApiServer({ service, host = '127.0.0.1', port = 3210 } = {}) {
    if (!(service instanceof ClientApiConversationService)) throw new TypeError('ClientApiConversationService required');
    if (host !== '127.0.0.1') throw new TypeError('Client API may bind only to 127.0.0.1');
    const csrfSessions = new Map();
    const server = http.createServer(async (req, res) => {
        if (!['127.0.0.1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) return send(res, 403, { ok: false, error: { code: 'LOOPBACK_ONLY' } });
        const boundPort = server.address()?.port ?? port;
        const expectedHost = \`127.0.0.1:\${boundPort}\`;
        if (req.headers.host !== expectedHost) return send(res, 403, { ok: false, error: { code: 'HOST_REJECTED' } });
        const hasOrigin = typeof req.headers.origin === 'string';
        if (hasOrigin && req.headers.origin !== \`http://\${expectedHost}\`) return send(res, 403, { ok: false, error: { code: 'ORIGIN_REJECTED' } });
        const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
        for (const [id, record] of csrfSessions) if (Date.now() >= record.absoluteExpiresAt) csrfSessions.delete(id);
        if (sendStatic(req, res, pathname)) return;
        let size = 0; const chunks = [];
        for await (const chunk of req) {
            size += chunk.length;
            if (size > ClientApiConversationService.limits.bodyBytes) {
                send(res, 413, { ok: false, error: { code: 'BODY_TOO_LARGE' } }); req.resume(); return;
            }
            chunks.push(chunk);
        }
        try {
            const raw = Buffer.concat(chunks).toString('utf8');
            let body = {};
            if (raw) {
                if (!String(req.headers['content-type'] ?? '').toLowerCase().startsWith('application/json')) return send(res, 415, { ok: false, error: { code: 'UNSUPPORTED_MEDIA_TYPE' } });
                body = JSON.parse(raw);
            }
            let result;
            if (req.method === 'POST' && pathname === '/session/bootstrap') {
                result = service.bootstrap(body);
                if (result.status === 201 && hasOrigin) {
                    const csrfToken = crypto.randomBytes(32).toString('base64url');
                    csrfSessions.set(result.data.sessionId, { token: csrfToken, absoluteExpiresAt: Date.now() + ClientApiConversationService.limits.sessionAbsoluteMs });
                    result.data.csrfToken = csrfToken;
                }
            } else {
                const m = /^\/session\/([^/]+)(?:\/(message|proposals|status|close)|\/proposals\/([^/]+)\/(approve|reject))?$/.exec(pathname);
                if (!m) result = { status: 404, error: 'NOT_FOUND' };
                else {
                    const id = decodeURIComponent(m[1]), token = tokenFrom(req);
                    const isMutation = req.method === 'POST' && (m[2] === 'message' || m[2] === 'close' || Boolean(m[3]));
                    if (hasOrigin && isMutation) {
                        if (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin') return send(res, 403, { ok: false, error: { code: 'FETCH_SITE_REJECTED' } });
                        if (!safeEqual(req.headers['x-csrf-token'], csrfSessions.get(id)?.token)) return send(res, 403, { ok: false, error: { code: 'CSRF_REJECTED' } });
                    }
                    if (m[2] === 'message' && req.method === 'POST') result = await service.message(id, token, body);
                    else if (m[2] === 'proposals' && req.method === 'GET') result = service.proposals(id, token);
                    else if (m[2] === 'status' && req.method === 'GET') result = service.status(id, token);
                    else if (m[2] === 'close' && req.method === 'POST' && isEmptyObject(body)) {
                        result = service.close(id, token);
                        if (result.status === 200) csrfSessions.delete(id);
                    } else if (m[3] && req.method === 'POST' && isEmptyObject(body)) result = await service.decide(id, token, decodeURIComponent(m[3]), m[4]);
                    else result = { status: 404, error: 'NOT_FOUND' };
                }
            }
            send(res, result.status, result.error ? { ok: false, error: { code: result.error, message: result.error } } : { ok: true, data: result.data });
        } catch { if (!res.headersSent) send(res, 400, { ok: false, error: { code: 'INVALID_REQUEST' } }); }
    });
    let started = false;
    return Object.freeze({
        listen: () => new Promise((resolve, reject) => {
            if (started) return reject(new Error('Client API server already started'));
            server.once('error', reject);
            server.listen(port, host, () => { started = true; server.removeListener('error', reject); resolve(server.address()); });
        }),
        close: () => new Promise((resolve, reject) => {
            if (!server.listening) return resolve();
            server.close(error => { if (error) reject(error); else { started = false; resolve(); } });
        }),
        server
    });
}
module.exports = createClientApiServer;
