'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');

const MemoryStore = require('../src/memory/memory-store');
const WorkingMemoryStore = require('../src/memory/working-memory-store');

const META = {
    actor: 'system',
    source: 'memory-backup-validation-test',
    reason: 'Проверка резервной копии'
};
const WORKING_META = {
    actor: 'system',
    reason: 'Проверка резервной копии рабочей памяти'
};

async function createFixture(t) {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'kapuna-backup-test-'));
    t.after(() => fs.rm(directory, { recursive: true, force: true }));

    const memoryPath = path.join(directory, 'store.json');
    const workingMemoryPath = path.join(directory, 'working-memory.json');

    const memory = new MemoryStore({ filePath: memoryPath });
    await memory.initialize();
    await memory.add({
        type: 'fact',
        content: 'Проверочная запись долговременной памяти.',
        source: 'Тест'
    }, META);

    const workingMemory = new WorkingMemoryStore({ filePath: workingMemoryPath });
    await workingMemory.initialize();
    await workingMemory.add({
        kind: 'task',
        content: 'Проверочная задача краткосрочной памяти.',
        source: 'Тест'
    }, WORKING_META);

    const backupDirectory = path.join(directory, 'backup');
    await fs.mkdir(backupDirectory);
    const backupMemoryPath = path.join(backupDirectory, 'store.json');
    const backupWorkingPath = path.join(backupDirectory, 'working-memory.json');
    await fs.copyFile(memoryPath, backupMemoryPath);
    await fs.copyFile(workingMemoryPath, backupWorkingPath);

    return { backupMemoryPath, backupWorkingPath };
}

function runValidator(memoryPath, workingMemoryPath) {
    return spawnSync(process.execPath, [
        path.join(__dirname, '..', 'scripts', 'validate-memory-backup.js'),
        '--memory', memoryPath,
        '--working-memory', workingMemoryPath
    ], {
        encoding: 'utf8',
        timeout: 15000
    });
}

test('backup validator checks isolated copies and leaves valid source backups unchanged', async t => {
    const { backupMemoryPath, backupWorkingPath } = await createFixture(t);
    const [memoryBefore, workingBefore] = await Promise.all([
        fs.readFile(backupMemoryPath),
        fs.readFile(backupWorkingPath)
    ]);

    const result = runValidator(backupMemoryPath, backupWorkingPath);

    assert.equal(result.status, 0, result.stderr || result.stdout);
    assert.match(result.stdout, /Резервная копия MemoryStore: VALID/);
    assert.match(result.stdout, /Резервная копия WorkingMemoryStore: VALID/);
    assert.match(result.stdout, /Исходные файлы не изменялись/);
    assert.deepEqual(await fs.readFile(backupMemoryPath), memoryBefore);
    assert.deepEqual(await fs.readFile(backupWorkingPath), workingBefore);
});

test('backup validator rejects corrupt data without repairing or replacing the source', async t => {
    const { backupMemoryPath, backupWorkingPath } = await createFixture(t);
    const document = JSON.parse(await fs.readFile(backupMemoryPath, 'utf8'));
    document.entries[0].content = 'Подменённое содержимое без пересчёта истории.';
    await fs.writeFile(backupMemoryPath, JSON.stringify(document, null, 2), 'utf8');
    const corruptBefore = await fs.readFile(backupMemoryPath);
    const workingBefore = await fs.readFile(backupWorkingPath);

    const result = runValidator(backupMemoryPath, backupWorkingPath);

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /не прошёл проверку целостности/);
    assert.deepEqual(await fs.readFile(backupMemoryPath), corruptBefore);
    assert.deepEqual(await fs.readFile(backupWorkingPath), workingBefore);
});

test('backup validator requires explicit paths and does not search for backup files', () => {
    const result = spawnSync(process.execPath, [
        path.join(__dirname, '..', 'scripts', 'validate-memory-backup.js')
    ], {
        encoding: 'utf8',
        timeout: 15000
    });

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Укажите оба файла/);
});
