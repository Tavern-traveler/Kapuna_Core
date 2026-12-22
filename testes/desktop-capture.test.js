'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const PermissionManager = require('../src/security/permission-manager');
const DesktopCapture = require('../src/vision/desktop-capture');

function tinyPng() {
    const buffer = Buffer.alloc(24);
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(buffer, 0);
    buffer.write('IHDR', 12, 4, 'ascii');
    buffer.writeUInt32BE(1920, 16);
    buffer.writeUInt32BE(1080, 20);
    return buffer;
}

test('DesktopCapture denies access unless the user explicitly grants desktop.capture', async () => {
    const permissions = new PermissionManager();
    const capture = new DesktopCapture({ permissionManager: permissions, platform: 'win32' });
    const result = await capture.capture();
    assert.equal(result.success, false);
    assert.equal(result.code, 'PERMISSION_DENIED');
});

test('DesktopCapture reports unsupported platforms without invoking capture process', async () => {
    const permissions = new PermissionManager(['desktop.capture']);
    let calls = 0;
    const capture = new DesktopCapture({ permissionManager: permissions, platform: 'linux', execFile: () => { calls += 1; } });
    const result = await capture.capture();
    assert.equal(result.success, false);
    assert.equal(result.code, 'LLM_CAPABILITY_UNSUPPORTED');
    assert.equal(calls, 0);
});

test('DesktopCapture validates screenshot, returns bytes and removes temporary file', async () => {
    const permissions = new PermissionManager(['desktop.capture']);
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'karina-capture-test-'));
    let capturedPath;
    const fakeExecFile = (_command, _args, options, callback) => {
        capturedPath = options.env.KARINA_CAPTURE_PATH;
        fs.writeFile(capturedPath, tinyPng()).then(() => callback(null, '', '')).catch(callback);
    };
    const capture = new DesktopCapture({ permissionManager: permissions, platform: 'win32', execFile: fakeExecFile, tempDir });
    try {
        const result = await capture.capture();
        assert.equal(result.success, true);
        assert.equal(result.result.width, 1920);
        assert.equal(result.result.height, 1080);
        assert.equal(result.result.mimeType, 'image/png');
        assert.equal(result.result.image.length, 24);
        await assert.rejects(() => fs.access(capturedPath));
    } finally {
        await fs.rm(tempDir, { recursive: true, force: true });
    }
});

test('DesktopCapture audit never receives screenshot contents', async () => {
    const events = [];
    const permissions = new PermissionManager(['desktop.capture']);
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'karina-capture-audit-'));
    const fakeExecFile = (_command, _args, options, callback) => {
        fs.writeFile(options.env.KARINA_CAPTURE_PATH, tinyPng()).then(() => callback(null, '', '')).catch(callback);
    };
    const capture = new DesktopCapture({ permissionManager: permissions, platform: 'win32', execFile: fakeExecFile, tempDir,
        auditLogger: (event, details) => events.push({ event, details }) });
    try {
        await capture.capture();
        assert.deepEqual(events.map(item => item.event), ['desktop.capture.started', 'desktop.capture.completed']);
        assert.equal(JSON.stringify(events).includes('137,80,78,71'), false);
    } finally {
        await fs.rm(tempDir, { recursive: true, force: true });
    }
});
