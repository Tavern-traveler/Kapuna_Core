'use strict';

const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { execFile: defaultExecFile } = require('node:child_process');
const { promisify } = require('node:util');
const { success, failure, ERROR_CODES } = require('../core/result');

const WINDOWS_CAPTURE_SCRIPT = [
    "$ErrorActionPreference = 'Stop'",
    'Add-Type -AssemblyName System.Windows.Forms',
    'Add-Type -AssemblyName System.Drawing',
    '$bounds = [System.Windows.Forms.SystemInformation]::VirtualScreen',
    'if ($bounds.Width -le 0 -or $bounds.Height -le 0) { throw \'No interactive desktop is available.\' }',
    '$bitmap = [System.Drawing.Bitmap]::new($bounds.Width, $bounds.Height)',
    '$graphics = [System.Drawing.Graphics]::FromImage($bitmap)',
    'try {',
    '  $graphics.CopyFromScreen($bounds.Left, $bounds.Top, 0, 0, $bounds.Size)',
    '  $bitmap.Save($env:KARINA_CAPTURE_PATH, [System.Drawing.Imaging.ImageFormat]::Png)',
    '} finally { $graphics.Dispose(); $bitmap.Dispose() }'
].join('; ');

function inspectPng(buffer, maxBytes) {
    if (!Buffer.isBuffer(buffer) || buffer.length < 24 || buffer.length > maxBytes ||
        !buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
        buffer.toString('ascii', 12, 16) !== 'IHDR') {
        throw new Error('Снимок экрана не является корректным PNG или превышает допустимый размер.');
    }
    const width = buffer.readUInt32BE(16);
    const height = buffer.readUInt32BE(20);
    if (!width || !height || width > 8192 || height > 8192 || width * height > 40000000) {
        throw new Error('Размеры снимка экрана превышают безопасные ограничения.');
    }
    return { width, height, mimeType: 'image/png', sizeBytes: buffer.length };
}

class DesktopCapture {
    #permissions;
    #audit;
    #platform;
    #execFile;
    #tempDir;
    #timeoutMs;
    #maxImageBytes;
    #busy = false;

    constructor({ permissionManager, auditLogger, platform = process.platform, execFile = defaultExecFile,
        tempDir = os.tmpdir(), timeoutMs = 15000, maxImageBytes = 10 * 1024 * 1024 } = {}) {
        if (!permissionManager || typeof permissionManager.require !== 'function') throw new TypeError('DesktopCapture требует PermissionManager.');
        if (auditLogger !== undefined && typeof auditLogger !== 'function') throw new TypeError('auditLogger должен быть функцией.');
        if (typeof platform !== 'string' || typeof execFile !== 'function') throw new TypeError('Некорректные параметры DesktopCapture.');
        if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 60000) throw new TypeError('timeoutMs должен быть от 1000 до 60000.');
        if (!Number.isSafeInteger(maxImageBytes) || maxImageBytes < 1024 || maxImageBytes > 25 * 1024 * 1024) throw new TypeError('Некорректный maxImageBytes.');
        this.#permissions = permissionManager;
        this.#audit = auditLogger;
        this.#platform = platform;
        this.#execFile = promisify(execFile);
        this.#tempDir = tempDir;
        this.#timeoutMs = timeoutMs;
        this.#maxImageBytes = maxImageBytes;
    }

    async capture() {
        try { this.#permissions.require('desktop.capture'); } catch (error) {
            try { this.#audit?.('desktop.capture.denied', { reason: 'permission_missing' }); } catch { /* Access remains denied if auditing fails. */ }
            return failure(ERROR_CODES.PERMISSION_DENIED, error.message);
        }
        if (this.#platform !== 'win32') return failure(ERROR_CODES.LLM_CAPABILITY_UNSUPPORTED, 'Захват рабочего стола пока реализован для Windows.');
        if (this.#busy) return failure(ERROR_CODES.INVALID_INPUT, 'Захват экрана уже выполняется.');
        this.#busy = true;
        let directory;
        try {
            this.#audit?.('desktop.capture.started', { scope: 'virtual_screen', persistence: 'temporary_only' });
            directory = await fs.mkdtemp(path.join(this.#tempDir, 'karina-screen-'));
            const imagePath = path.join(directory, 'capture.png');
            const powershellPath = path.win32.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
            await this.#execFile(powershellPath, [
                '-NoProfile', '-NonInteractive', '-Command', WINDOWS_CAPTURE_SCRIPT
            ], {
                windowsHide: true,
                timeout: this.#timeoutMs,
                maxBuffer: 1024 * 1024,
                env: { ...process.env, KARINA_CAPTURE_PATH: imagePath }
            });
            const image = await fs.readFile(imagePath);
            const metadata = inspectPng(image, this.#maxImageBytes);
            this.#audit?.('desktop.capture.completed', metadata);
            return success({ image, ...metadata });
        } catch (error) {
            try { this.#audit?.('desktop.capture.failed', { reason: error?.code || error?.name || 'capture_error' }); } catch { /* Preserve the original capture failure. */ }
            return failure(ERROR_CODES.LLM_REQUEST_FAILED, error instanceof Error ? error.message.slice(0, 500) : 'Не удалось получить снимок экрана.');
        } finally {
            if (directory) await fs.rm(directory, { recursive: true, force: true }).catch(() => {});
            this.#busy = false;
        }
    }
}

DesktopCapture.WINDOWS_CAPTURE_SCRIPT = WINDOWS_CAPTURE_SCRIPT;
DesktopCapture.inspectPng = inspectPng;
module.exports = DesktopCapture;
