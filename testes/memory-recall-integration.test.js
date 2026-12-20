'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { initializeComponents } = require('../src/index');

const metadata = {
    actor: 'user',
    source: 'Тест интеграции',
    reason: 'Проверка безопасного поиска воспоминаний'
};

test('memory.recall is a permission-checked read-only action', async t => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'karina-recall-'));
    t.after(() => fs.rm(root, { recursive: true, force: true }));

    const components = await initializeComponents({
        memoryPath: path.join(root, 'memory', 'store.json'),
        logsDir: path.join(root, 'logs'),
        permissionsPath: path.join(__dirname, '..', 'config', 'permissions.json')
    });
    await components.memoryStore.initialize();
    const entry = await components.memoryStore.add({
        type: 'project',
        content: 'Карина использует независимый поиск воспоминаний.',
        source: 'Пользователь'
    }, metadata);
    const before = await components.memoryStore.verifyIntegrity();

    const execution = await components.actionRegistry.execute(
        'memory.recall',
        { query: 'независимый поиск воспоминаний' },
        { actor: 'user' }
    );
    const after = await components.memoryStore.verifyIntegrity();

    assert.equal(execution.success, true);
    assert.equal(execution.result.matches[0].entry.id, entry.id);
    assert.equal(execution.result.matches[0].entry.confidence, 'unverified');
    assert.equal(before.isValid, true);
    assert.equal(after.isValid, true);
    assert.equal(after.statistics.events, before.statistics.events);
});

test('memory.recall rejects malformed input before reading memory', async t => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'karina-recall-invalid-'));
    t.after(() => fs.rm(root, { recursive: true, force: true }));

    const components = await initializeComponents({
        memoryPath: path.join(root, 'memory', 'store.json'),
        logsDir: path.join(root, 'logs'),
        permissionsPath: path.join(__dirname, '..', 'config', 'permissions.json')
    });
    await components.memoryStore.initialize();

    const execution = await components.actionRegistry.execute(
        'memory.recall',
        { query: '   ', extra: true },
        { actor: 'user' }
    );

    assert.equal(execution.success, false);
    assert.equal(execution.code, 'INVALID_INPUT');
});
