'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { fork } = require('node:child_process');

const MemoryStore = require('../src/memory/memory-store');

const WORKER_SOURCE = String.raw`
'use strict';
const MemoryStore = require(process.argv[2]);

(async () => {
    const store = new MemoryStore({ filePath: process.argv[3] });
    await store.initialize();
    process.send({ type: 'ready' });

    process.on('message', async message => {
        if (message !== 'write') return;
        try {
            await store.add(
                { type: 'fact', content: process.argv[4], source: 'multi-instance-test' },
                { actor: 'system', source: 'multi-instance-test', reason: 'parallel writer check' }
            );
            process.send({ type: 'result', ok: true }, () => process.disconnect());
        } catch (error) {
            process.send({ type: 'result', ok: false, code: error.code ?? null, message: error.message }, () => process.disconnect());
        }
    });
})().catch(error => {
    process.send({ type: 'fatal', message: error.stack || error.message }, () => process.disconnect());
    process.exitCode = 1;
});
`;

function waitForMessage(child, expectedType) {
    return new Promise((resolve, reject) => {
        const onMessage = message => {
            if (message.type === 'fatal') {
                child.off('message', onMessage);
                reject(new Error(message.message));
                return;
            }
            if (message.type === expectedType) {
                child.off('message', onMessage);
                resolve(message);
            }
        };
        child.on('message', onMessage);
        child.once('error', reject);
        child.once('exit', code => {
            if (code !== 0) reject(new Error(`Worker exited with code ${code}.`));
        });
    });
}

function startWorker(workerPath, filePath, label) {
    return fork(workerPath, [
        require.resolve('../src/memory/memory-store'),
        filePath,
        label
    ], {
        stdio: ['ignore', 'ignore', 'pipe', 'ipc']
    });
}

async function waitForExit(child) {
    if (child.exitCode !== null) return;
    await new Promise((resolve, reject) => {
        child.once('exit', code => code === 0
            ? resolve()
            : reject(new Error(`Worker exited with code ${code}.`))
        );
        child.once('error', reject);
    });
}

test('separate processes cannot silently overwrite each other memory updates', async t => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'kapuna-multi-instance-'));
    t.after(() => fs.rm(directory, { recursive: true, force: true }));

    const filePath = path.join(directory, 'store.json');
    const seedStore = new MemoryStore({ filePath });
    await seedStore.initialize();
    await seedStore.add(
        { type: 'fact', content: 'seed', source: 'multi-instance-test' },
        { actor: 'system', source: 'multi-instance-test', reason: 'seed' }
    );

    const workerPath = path.join(directory, 'writer.js');
    await fs.writeFile(workerPath, WORKER_SOURCE, 'utf8');

    const workers = [
        startWorker(workerPath, filePath, 'writer-A'),
        startWorker(workerPath, filePath, 'writer-B')
    ];

    t.after(async () => {
        for (const worker of workers) {
            if (worker.exitCode === null) worker.kill();
        }
    });

    await Promise.all(workers.map(worker => waitForMessage(worker, 'ready')));

    const resultPromises = workers.map(worker => waitForMessage(worker, 'result'));
    for (const worker of workers) worker.send('write');
    const results = await Promise.all(resultPromises);
    await Promise.all(workers.map(waitForExit));

    assert.equal(results.filter(result => result.ok).length, 1);
    assert.equal(results.filter(result => result.code === 'MEMORY_CONFLICT').length, 1);

    const reopened = new MemoryStore({ filePath });
    await reopened.initialize();
    await reopened.add(
        { type: 'fact', content: 'fresh-writer-after-conflict', source: 'multi-instance-test' },
        { actor: 'system', source: 'multi-instance-test', reason: 'verify lock release after conflict' }
    );
    const entries = await reopened.list();
    const integrity = await reopened.verifyIntegrity();

    assert.equal(integrity.isValid, true, integrity.errors.join('\n'));
    assert.equal(entries.length, 3);
    assert.ok(entries.some(entry => entry.content === 'seed'));
    assert.ok(entries.some(entry => entry.content === 'writer-A' || entry.content === 'writer-B'));
    assert.ok(entries.some(entry => entry.content === 'fresh-writer-after-conflict'));
});
