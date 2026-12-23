'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const WorkingMemoryStore = require('../src/memory/working-memory-store');

const META = { actor: 'user', reason: 'Проверка working memory' };
const START = new Date('2026-12-20T12:00:00.000Z');

async function createStore(t, options = {}) {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'karina-working-memory-'));
    t.after(() => fs.rm(directory, { recursive: true, force: true }));
    let counter = 0;
    const store = new WorkingMemoryStore({
        filePath: path.join(directory, 'working-memory.json'),
        clock: options.clock ?? (() => START),
        idGenerator: options.idGenerator ?? (() => `working-${++counter}`)
    });
    await store.initialize();
    return { store, directory };
}

test('new working memory starts empty and has a valid audit chain', async t => {
    const { store } = await createStore(t);
    assert.deepEqual(await store.list(), []);
    assert.deepEqual(store.getHistory(), []);
    assert.deepEqual(store.verifyIntegrity(), {
        isValid: true,
        errors: [],
        statistics: { items: 0, events: 0 }
    });
});

test('add creates an active short-term item with a default three-day expiry', async t => {
    const { store } = await createStore(t);
    const item = await store.add({
        kind: 'reminder',
        content: 'Напомнить о проверке проекта.',
        source: 'Пользователь'
    }, META);

    assert.equal(item.status, 'active');
    assert.equal(item.expiresAt, '2026-12-23T12:00:00.000Z');
    assert.equal((await store.list())[0].id, item.id);
    assert.equal(store.getHistory().length, 1);
    assert.equal(store.verifyIntegrity().isValid, true);
});

test('expired items are hidden by default but retained for inspection', async t => {
    let now = new Date(START);
    const { store } = await createStore(t, { clock: () => now });
    const item = await store.add({
        kind: 'task', content: 'Временная задача', source: 'Пользователь',
        expiresAt: '2026-12-20T13:00:00.000Z'
    }, META);

    now = new Date('2026-12-20T14:00:00.000Z');
    assert.deepEqual(await store.list(), []);
    const expired = await store.list({ includeExpired: true });
    assert.equal(expired.length, 1);
    assert.equal(expired[0].id, item.id);
    assert.equal(expired[0].isExpired, true);
    assert.equal((await store.get(item.id)).isExpired, true);
    assert.equal(store.getHistory().length, 1);
});

test('an item can be updated while active and its before/after snapshots are audited', async t => {
    const { store } = await createStore(t);
    const item = await store.add({ kind: 'task', content: 'Старая задача', source: 'Пользователь' }, META);
    const updated = await store.update(item.id, {
        content: 'Уточнённая задача',
        expiresAt: null
    }, { actor: 'user', reason: 'Уточнение задачи' });

    assert.equal(updated.content, 'Уточнённая задача');
    assert.equal(updated.expiresAt, null);
    assert.equal(store.getHistory().length, 2);
    assert.equal(store.getHistory(item.id)[1].operation, 'updated');
    assert.equal(store.verifyIntegrity().isValid, true);
});

test('completed and cancelled items remain in history and are not listed as active', async t => {
    const { store } = await createStore(t);
    const completed = await store.add({ kind: 'promise', content: 'Отправить отчёт', source: 'Пользователь' }, META);
    const cancelled = await store.add({ kind: 'reminder', content: 'Проверить старый черновик', source: 'Пользователь' }, META);

    await store.complete(completed.id, { actor: 'user', reason: 'Обещание выполнено' });
    await store.cancel(cancelled.id, { actor: 'user', reason: 'Напоминание больше не нужно' });

    assert.deepEqual(await store.list(), []);
    assert.equal((await store.list({ status: 'completed' }))[0].id, completed.id);
    assert.equal((await store.list({ status: 'cancelled' }))[0].id, cancelled.id);
    assert.deepEqual(store.getHistory().map(event => event.operation), ['created', 'created', 'completed', 'cancelled']);
    assert.equal(store.verifyIntegrity().isValid, true);
});

test('model/assistant actor cannot write working memory', async t => {
    const { store } = await createStore(t);
    await assert.rejects(() => store.add({
        kind: 'task', content: 'Автоматическая запись', source: 'Модель'
    }, { actor: 'assistant', reason: 'Model generated' }), /actor должен быть user или system/);
    assert.deepEqual(await store.list(), []);
    assert.equal(store.getHistory().length, 0);
});

test('expired or invalid expiry dates are rejected before storage changes', async t => {
    const { store } = await createStore(t);
    await assert.rejects(() => store.add({
        kind: 'task', content: 'Уже истекло', source: 'Пользователь', expiresAt: '2026-12-19T00:00:00.000Z'
    }, META), /в будущем/);
    await assert.rejects(() => store.add({
        kind: 'task', content: 'Неверная дата', source: 'Пользователь', expiresAt: 'не дата'
    }, META), /некорректную дату/);
    assert.deepEqual(await store.list(), []);
});

test('unknown fields and invalid status transitions are rejected', async t => {
    const { store } = await createStore(t);
    await assert.rejects(() => store.add({
        kind: 'task', content: 'Задача', source: 'Пользователь', hidden: true
    }, META), /Неизвестное поле/);
    const item = await store.add({ kind: 'task', content: 'Задача', source: 'Пользователь' }, META);
    await store.complete(item.id, { actor: 'user', reason: 'Готово' });
    await assert.rejects(() => store.update(item.id, { content: 'Позднее изменение' }, META), /только активную/);
    await assert.rejects(() => store.cancel(item.id, META), /уже закрыта/);
});

test('working memory detects tampering in its hash chain on reload', async t => {
    const { store, directory } = await createStore(t);
    await store.add({ kind: 'context', content: 'Контекстная заметка', source: 'Пользователь' }, META);
    const filePath = path.join(directory, 'working-memory.json');
    const document = JSON.parse(await fs.readFile(filePath, 'utf8'));
    document.items[0].content = 'Подменённая заметка';
    await fs.writeFile(filePath, JSON.stringify(document, null, 2), 'utf8');

    const reloaded = new WorkingMemoryStore({ filePath, clock: () => START });
    await assert.rejects(() => reloaded.initialize(), /hash-chain|не совпадает с историей/);
});

test('stale working-memory instances cannot silently overwrite a newer revision', async t => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'karina-working-memory-conflict-'));
    t.after(() => fs.rm(directory, { recursive: true, force: true }));
    const filePath = path.join(directory, 'working-memory.json');
    const first = new WorkingMemoryStore({ filePath, clock: () => START, idGenerator: () => 'first' });
    const second = new WorkingMemoryStore({ filePath, clock: () => START, idGenerator: () => 'second' });
    await first.initialize();
    await second.initialize();

    await first.add({ kind: 'task', content: 'Первая запись', source: 'Пользователь' }, META);
    await assert.rejects(
        () => second.add({ kind: 'task', content: 'Устаревшая запись', source: 'Пользователь' }, META),
        error => error.code === 'WORKING_MEMORY_CONFLICT'
    );
    const fresh = new WorkingMemoryStore({ filePath, clock: () => START, idGenerator: () => 'fresh' });
    await fresh.initialize();
    assert.deepEqual((await fresh.list()).map(item => item.id), ['first']);
});

test('two separate Node.js processes cannot overwrite the same working-memory revision', async t => {
    const { spawn } = require('node:child_process');
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'karina-working-memory-processes-'));
    t.after(() => fs.rm(directory, { recursive: true, force: true }));
    const filePath = path.join(directory, 'working-memory.json');
    const first = new WorkingMemoryStore({ filePath, clock: () => START });
    await first.initialize();

    const script = `
        const fs = require('node:fs/promises');
        const WorkingMemoryStore = require(process.env.WM_MODULE);
        (async () => {
            const store = new WorkingMemoryStore({
                filePath: process.env.WM_FILE,
                clock: () => new Date('2026-12-20T12:00:00.000Z'),
                idGenerator: () => process.env.WM_ID
            });
            await store.initialize();
            await fs.writeFile(process.env.WM_READY, 'ready');
            while (true) {
                try {
                    await fs.access(process.env.WM_READY_A);
                    await fs.access(process.env.WM_READY_B);
                    break;
                } catch { await new Promise(resolve => setTimeout(resolve, 5)); }
            }
            try {
                await store.add({ kind: 'task', content: process.env.WM_ID, source: 'process test' }, {
                    actor: 'user', reason: 'multi-process test'
                });
                process.stdout.write('success');
            } catch (error) {
                if (error.code === 'WORKING_MEMORY_CONFLICT') process.stdout.write('conflict');
                else throw error;
            }
        })().catch(error => { console.error(error); process.exitCode = 1; });
    `;

    const readyA = path.join(directory, 'ready-a');
    const readyB = path.join(directory, 'ready-b');
    const run = (id, ready) => new Promise((resolve, reject) => {
        const child = spawn(process.execPath, ['-e', script], {
            env: {
                ...process.env,
                WM_MODULE: path.join(__dirname, '..', 'src', 'memory', 'working-memory-store.js'),
                WM_FILE: filePath,
                WM_ID: id,
                WM_READY: ready,
                WM_READY_A: readyA,
                WM_READY_B: readyB
            },
            stdio: ['ignore', 'pipe', 'pipe']
        });
        let stdout = '';
        let stderr = '';
        child.stdout.on('data', chunk => { stdout += chunk; });
        child.stderr.on('data', chunk => { stderr += chunk; });
        child.on('error', reject);
        child.on('close', code => code === 0 ? resolve(stdout) : reject(new Error(stderr || `child exited ${code}`)));
    });

    const results = await Promise.all([run('process-a', readyA), run('process-b', readyB)]);
    assert.deepEqual(results.sort(), ['conflict', 'success']);
    const fresh = new WorkingMemoryStore({ filePath, clock: () => START });
    await fresh.initialize();
    assert.equal((await fresh.list()).length, 1);
    assert.equal(fresh.verifyIntegrity().isValid, true);
});


test('failed lock metadata write removes the lock created by this instance and allows retry', async t => {
    const { store, directory } = await createStore(t);
    const filePath = path.join(directory, 'working-memory.json');
    const lockPath = `${filePath}.lock`;
    const originalOpen = fs.open;

    fs.open = async (target, ...args) => {
        const handle = await originalOpen(target, ...args);
        if (target !== lockPath) return handle;
        return {
            writeFile: async () => {
                const error = new Error('simulated lock metadata write failure');
                error.code = 'EIO';
                throw error;
            },
            sync: (...syncArgs) => handle.sync(...syncArgs),
            close: (...closeArgs) => handle.close(...closeArgs)
        };
    };

    try {
        await assert.rejects(
            () => store.add({ kind: 'task', content: 'Не должна сохраниться', source: 'Тест' }, META),
            error => error.code === 'EIO'
        );
    } finally {
        fs.open = originalOpen;
    }

    await assert.rejects(fs.access(lockPath), error => error.code === 'ENOENT');
    assert.deepEqual(await store.list(), []);

    const recovered = await store.add({ kind: 'task', content: 'Повтор после сбоя', source: 'Тест' }, META);
    assert.equal(recovered.content, 'Повтор после сбоя');
    assert.equal(store.verifyIntegrity().isValid, true);
});

test('working-memory temporary write failure preserves the previous file and in-memory state', async t => {
    const { store, directory } = await createStore(t);
    const filePath = path.join(directory, 'working-memory.json');
    const stable = await store.add({ kind: 'task', content: 'Стабильная запись', source: 'Тест' }, META);
    const originalRaw = await fs.readFile(filePath, 'utf8');
    const originalWriteFile = fs.writeFile;
    let failNextTemporaryWrite = true;

    fs.writeFile = async (target, data, options) => {
        if (failNextTemporaryWrite && String(target).startsWith(`${filePath}.`) && String(target).endsWith('.tmp')) {
            failNextTemporaryWrite = false;
            const error = new Error('simulated temporary write failure');
            error.code = 'EIO';
            throw error;
        }
        return originalWriteFile(target, data, options);
    };

    try {
        await assert.rejects(
            () => store.add({ kind: 'task', content: 'Не должна сохраниться', source: 'Тест' }, META),
            error => error.code === 'EIO'
        );
    } finally {
        fs.writeFile = originalWriteFile;
    }

    assert.equal(await fs.readFile(filePath, 'utf8'), originalRaw);
    assert.deepEqual((await store.list()).map(item => item.id), [stable.id]);
    const recovered = await store.add({ kind: 'task', content: 'Повтор после сбоя записи', source: 'Тест' }, META);
    assert.equal(recovered.content, 'Повтор после сбоя записи');
    assert.equal(store.verifyIntegrity().isValid, true);
});

test('working-memory rename failure preserves the previous file and allows a later write', async t => {
    const { store, directory } = await createStore(t);
    const filePath = path.join(directory, 'working-memory.json');
    const stable = await store.add({ kind: 'task', content: 'Стабильная запись', source: 'Тест' }, META);
    const originalRaw = await fs.readFile(filePath, 'utf8');
    const originalRename = fs.rename;
    let failNextRename = true;

    fs.rename = async (...args) => {
        if (failNextRename) {
            failNextRename = false;
            const error = new Error('simulated rename failure');
            error.code = 'EIO';
            throw error;
        }
        return originalRename(...args);
    };

    try {
        await assert.rejects(
            () => store.update(stable.id, { content: 'Не должна заменить' }, META),
            error => error.code === 'EIO'
        );
    } finally {
        fs.rename = originalRename;
    }

    assert.equal(await fs.readFile(filePath, 'utf8'), originalRaw);
    assert.equal((await store.get(stable.id)).content, 'Стабильная запись');
    const recovered = await store.update(stable.id, { content: 'Успешное повторное обновление' }, META);
    assert.equal(recovered.content, 'Успешное повторное обновление');
    assert.equal(store.verifyIntegrity().isValid, true);
});

test('working-memory temporary snapshot is synced and closed before rename', async t => {
    const { store, directory } = await createStore(t);
    const filePath = path.join(directory, 'working-memory.json');
    const originalOpen = fs.open;
    const originalRename = fs.rename;
    const operations = [];

    t.mock.method(fs, 'open', async (...args) => {
        const [target, flags] = args;
        const handle = await originalOpen(...args);
        if (
            flags === 'r+' &&
            String(target).startsWith(`${filePath}.`) &&
            String(target).endsWith('.tmp')
        ) {
            return {
                sync: async () => {
                    operations.push('sync');
                    return handle.sync();
                },
                close: async () => {
                    operations.push('close');
                    return handle.close();
                }
            };
        }
        return handle;
    });

    t.mock.method(fs, 'rename', async (...args) => {
        operations.push('rename');
        return originalRename(...args);
    });

    await store.add({
        kind: 'context',
        content: 'Данные должны быть синхронизированы до замены.',
        source: 'Тест'
    }, META);

    assert.deepEqual(operations, ['sync', 'close', 'rename']);
    assert.equal(store.verifyIntegrity().isValid, true);
});

test('working-memory sync failure preserves the previous snapshot and allows retry', async t => {
    const { store, directory } = await createStore(t);
    const filePath = path.join(directory, 'working-memory.json');
    const stable = await store.add({
        kind: 'task',
        content: 'Стабильная запись до sync.',
        source: 'Тест'
    }, META);
    const originalRaw = await fs.readFile(filePath, 'utf8');
    const originalOpen = fs.open;
    let failNextSync = true;

    t.mock.method(fs, 'open', async (...args) => {
        const [target, flags] = args;
        const handle = await originalOpen(...args);
        if (
            flags === 'r+' &&
            String(target).startsWith(`${filePath}.`) &&
            String(target).endsWith('.tmp')
        ) {
            return {
                sync: async () => {
                    if (failNextSync) {
                        failNextSync = false;
                        const error = new Error('simulated working-memory sync failure');
                        error.code = 'EIO';
                        throw error;
                    }
                    return handle.sync();
                },
                close: (...closeArgs) => handle.close(...closeArgs)
            };
        }
        return handle;
    });

    await assert.rejects(
        () => store.add({
            kind: 'task',
            content: 'Эта запись не должна сохраниться.',
            source: 'Тест'
        }, META),
        error => error.code === 'EIO'
    );

    assert.equal(await fs.readFile(filePath, 'utf8'), originalRaw);
    assert.deepEqual((await store.list()).map(item => item.id), [stable.id]);
    assert.deepEqual(await fs.readdir(directory), ['working-memory.json']);

    const recovered = await store.add({
        kind: 'task',
        content: 'Повтор после ошибки sync.',
        source: 'Тест'
    }, META);

    assert.ok(recovered.id);
    assert.equal(store.verifyIntegrity().isValid, true);
    assert.deepEqual(await fs.readdir(directory), ['working-memory.json']);
});

test('working-memory partial temporary write failure preserves the committed snapshot and allows retry', async t => {
    const { store, directory } = await createStore(t);
    const filePath = path.join(directory, 'working-memory.json');
    const stable = await store.add({
        kind: 'task',
        content: 'Стабильная запись до частичной записи.',
        source: 'Тест'
    }, META);
    const originalRaw = await fs.readFile(filePath, 'utf8');
    const originalWriteFile = fs.writeFile;
    let failNextTemporaryWrite = true;

    t.mock.method(fs, 'writeFile', async (...args) => {
        const [target, data, options] = args;
        if (
            failNextTemporaryWrite &&
            String(target).startsWith(`${filePath}.`) &&
            String(target).endsWith('.tmp')
        ) {
            failNextTemporaryWrite = false;
            await originalWriteFile(
                target,
                String(data).slice(0, Math.max(1, Math.floor(String(data).length / 2))),
                options
            );
            const error = new Error('simulated partial working-memory write failure');
            error.code = 'EIO';
            throw error;
        }
        return originalWriteFile(...args);
    });

    await assert.rejects(
        () => store.add({
            kind: 'task',
            content: 'Эта частичная запись не должна сохраниться.',
            source: 'Тест'
        }, META),
        error => error.code === 'EIO'
    );

    assert.equal(await fs.readFile(filePath, 'utf8'), originalRaw);
    assert.deepEqual((await store.list()).map(item => item.id), [stable.id]);
    assert.deepEqual(await fs.readdir(directory), ['working-memory.json']);

    const recovered = await store.add({
        kind: 'task',
        content: 'Повтор после частичной записи.',
        source: 'Тест'
    }, META);

    assert.ok(recovered.id);
    assert.equal(store.verifyIntegrity().isValid, true);
    assert.deepEqual(await fs.readdir(directory), ['working-memory.json']);
});

test(
    'working-memory process interruption before rename preserves committed data and supports verified recovery',
    { timeout: 30000 },
    async t => {
        const { spawn } = require('node:child_process');
        const { store, directory } = await createStore(t);
        const filePath = path.join(directory, 'working-memory.json');
        const stable = await store.add({
            kind: 'task',
            content: 'Стабильная запись до аварийного завершения.',
            source: 'Тест'
        }, META);
        const originalRaw = await fs.readFile(filePath, 'utf8');
        const lockPath = `${filePath}.lock`;

        const childScript = `
            'use strict';
            const fs = require('node:fs/promises');
            const WorkingMemoryStore = require('./src/memory/working-memory-store');
            fs.rename = async () => {
                process.exit(86);
            };
            (async () => {
                const childStore = new WorkingMemoryStore({ filePath: process.argv[1] });
                await childStore.initialize();
                await childStore.add({
                    kind: 'task',
                    content: 'Запись прервана до rename.',
                    source: 'child-crash-test'
                }, {
                    actor: 'system',
                    reason: 'Контролируемое аварийное завершение'
                });
                process.exit(0);
            })().catch(error => {
                console.error(error);
                process.exit(1);
            });
        `;

        const child = spawn(
            process.execPath,
            ['-e', childScript, filePath],
            {
                cwd: path.join(__dirname, '..'),
                stdio: ['ignore', 'ignore', 'pipe']
            }
        );

        let childStderr = '';
        child.stderr.setEncoding('utf8');
        child.stderr.on('data', chunk => {
            childStderr += chunk;
        });

        const exit = await new Promise((resolve, reject) => {
            child.once('error', reject);
            child.once('exit', (code, signal) => resolve({ code, signal }));
        });

        assert.equal(
            exit.code,
            86,
            `Дочерний процесс должен завершиться до rename. stderr: ${childStderr}`
        );
        assert.equal(await fs.readFile(filePath, 'utf8'), originalRaw);

        const lockOwner = JSON.parse(await fs.readFile(lockPath, 'utf8'));
        assert.equal(lockOwner.pid, child.pid);
        assert.equal(lockOwner.hostname, os.hostname());

        const files = await fs.readdir(directory);
        const temporaryFiles = files.filter(name =>
            name.startsWith(`${path.basename(filePath)}.`) && name.endsWith('.tmp')
        );
        assert.equal(temporaryFiles.length, 1);

        const orphanSnapshot = JSON.parse(
            await fs.readFile(path.join(directory, temporaryFiles[0]), 'utf8')
        );
        assert.equal(orphanSnapshot.version, 1);
        assert.equal(orphanSnapshot.items.length, 2);

        // Remove artifacts only after the child has exited and lock ownership is verified.
        await fs.unlink(lockPath);
        await fs.unlink(path.join(directory, temporaryFiles[0]));

        const reopened = new WorkingMemoryStore({ filePath, clock: () => START });
        await reopened.initialize();
        assert.equal(reopened.verifyIntegrity().isValid, true);
        assert.deepEqual((await reopened.list()).map(item => item.id), [stable.id]);

        const recovered = await reopened.add({
            kind: 'task',
            content: 'Запись после восстановления.',
            source: 'Тест'
        }, META);
        assert.ok(recovered.id);
        assert.deepEqual(await fs.readdir(directory), ['working-memory.json']);
    }
);

