'use strict';
const http = require('node:http');
const ClientApiConversationService = require('./conversation-service');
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
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'content-length': Buffer.byteLength(data) });
    res.end(data);
}
function createClientApiServer({ service, host = '127.0.0.1', port = 3210 } = {}) {
    if (!(service instanceof ClientApiConversationService)) throw new TypeError('ClientApiConversationService required');
    if (host !== '127.0.0.1') throw new TypeError('Client API may bind only to 127.0.0.1');
    const server = http.createServer(async (req, res) => {
        if (!['127.0.0.1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) return send(res, 403, { ok: false, error: { code: 'LOOPBACK_ONLY' } });
        const boundPort = server.address()?.port ?? port;
        const expectedHost = `127.0.0.1:${boundPort}`;
        if (req.headers.host !== expectedHost) return send(res, 403, { ok: false, error: { code: 'HOST_REJECTED' } });
        if (req.headers.origin && req.headers.origin !== `http://${expectedHost}`) return send(res, 403, { ok: false, error: { code: 'ORIGIN_REJECTED' } });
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
            const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
            let result;
            if (req.method === 'POST' && pathname === '/session/bootstrap') result = service.bootstrap(body);
            else {
                const m = /^\/session\/([^/]+)(?:\/(message|proposals|status|close)|\/proposals\/([^/]+)\/(approve|reject))?$/.exec(pathname);
                if (!m) result = { status: 404, error: 'NOT_FOUND' };
                else {
                    const id = decodeURIComponent(m[1]), token = tokenFrom(req);
                    if (m[2] === 'message' && req.method === 'POST') result = await service.message(id, token, body);
                    else if (m[2] === 'proposals' && req.method === 'GET') result = service.proposals(id, token);
                    else if (m[2] === 'status' && req.method === 'GET') result = service.status(id, token);
                    else if (m[2] === 'close' && req.method === 'POST' && isEmptyObject(body)) result = service.close(id, token);
                    else if (m[3] && req.method === 'POST' && isEmptyObject(body)) result = await service.decide(id, token, decodeURIComponent(m[3]), m[4]);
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
