'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');

const MemoryStore = require('../src/memory/memory-store');

const METADATA = {
    actor: 'system',
    source: 'memory-history-replay-test',
    reason: 'Проверка воспроизведения истории'
};

function canonicalize(value) {
    if (value === null || typeof value !== 'object') return value;
    if (Array.isArray(value)) return value.map(canonicalize);
    return Object.fromEntries(
        Object.keys(value).sort().map(key => [key, canonicalize(value[key])])
    );
}

function rehash(history) {
    let previousHash = '0'.repeat(64);

    for (let index = 0; index < history.length; index += 1) {
        const event = history[index];
        event.sequence = index + 1;
        event.previousHash = previousHash;
        delete event.hash;
        event.hash = crypto
            .createHash('sha256')
            .update(JSON.stringify(canonicalize(event)), 'utf8')
            .digest('hex');
        previousHash = event.hash;
    }
}

async function createFixture(t) {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'karina-history-replay-'));
    const filePath = path.join(directory, 'store.json');
    const store = new MemoryStore({ filePath });

    t.after(async () => {
        await fs.rm(directory, { recursive: true, force: true });
    });

    await store.initialize();
    return { directory, filePath, store };
}

async function reopenAndVerify(filePath) {
    const store = new MemoryStore({ filePath });
    await store.initialize();
    return store.verifyIntegrity();
}

test('verifyIntegrity обнаруживает несовпадение before с предыдущим состоянием записи', async t => {
    const { filePath, store } = await createFixture(t);
    const entry = await store.add({
        type: 'fact', content: 'Исходный текст', source: 'test'
    }, METADATA);
    await store.update(entry.id, { content: 'Новый текст' }, METADATA);

    const document = JSON.parse(await fs.readFile(filePath, 'utf8'));
    document.history[1].before.content = 'Подменённый предыдущий текст';
    rehash(document.history);
    await fs.writeFile(filePath, JSON.stringify(document, null, 2), 'utf8');

    const result = await reopenAndVerify(filePath);
    assert.equal(result.isValid, false);
    assert.ok(result.errors.some(error => error.includes('before записи')));
});

test('verifyIntegrity обнаруживает повторное создание записи без удаления', async t => {
    const { filePath, store } = await createFixture(t);
    await store.add({
        type: 'fact', content: 'Единственная запись', source: 'test'
    }, METADATA);

    const document = JSON.parse(await fs.readFile(filePath, 'utf8'));
    const duplicate = structuredClone(document.history[0]);
    duplicate.id = 'duplicate-created-event';
    document.history.push(duplicate);
    rehash(document.history);
    await fs.writeFile(filePath, JSON.stringify(document, null, 2), 'utf8');

    const result = await reopenAndVerify(filePath);
    assert.equal(result.isValid, false);
    assert.ok(result.errors.some(error => error.includes('создана повторно')));
});

test('verifyIntegrity обнаруживает удаление связи без предшествующего создания', async t => {
    const { filePath, store } = await createFixture(t);
    const first = await store.add({
        type: 'fact', content: 'Первая запись', source: 'test'
    }, METADATA);
    const second = await store.add({
        type: 'fact', content: 'Вторая запись', source: 'test'
    }, METADATA);
    const relation = await store.link(first.id, second.id, 'related', 'test', METADATA);
    await store.unlink(relation.id, METADATA);

    const document = JSON.parse(await fs.readFile(filePath, 'utf8'));
    document.history = document.history.filter(
        event => event.operation !== 'relation_created'
    );
    rehash(document.history);
    await fs.writeFile(filePath, JSON.stringify(document, null, 2), 'utf8');

    const result = await reopenAndVerify(filePath);
    assert.equal(result.isValid, false);
    assert.ok(result.errors.some(error => error.includes('ранее не была создана')));
});
