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
    source: 'memory-v3-baseline-test',
    reason: 'Проверка восстановления baseline v3'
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
        event.hash = crypto.createHash('sha256')
            .update(JSON.stringify(canonicalize(event)), 'utf8')
            .digest('hex');
        previousHash = event.hash;
    }
}

async function createEnvironment(t) {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'karina-memory-v3-baseline-')
    );
    const filePath = path.join(directory, 'store.json');

    t.after(async () => {
        await fs.rm(directory, { recursive: true, force: true });
    });

    const store = new MemoryStore({ filePath });
    await store.initialize();
    return { directory, filePath, store };
}

async function convertToV3(filePath, transformHistory) {
    const document = JSON.parse(await fs.readFile(filePath, 'utf8'));
    document.version = 3;
    delete document.baseline;
    delete document.legacyHistory;
    document.history = transformHistory(document.history);
    rehash(document.history);
    await fs.writeFile(filePath, JSON.stringify(document, null, 2), 'utf8');
    return document;
}

async function assertUpgradeAndReopen(filePath, store) {
    await store.add({
        type: 'note',
        content: 'Проверка сохранения после миграции',
        source: 'test'
    }, METADATA);

    const upgraded = JSON.parse(await fs.readFile(filePath, 'utf8'));
    assert.equal(upgraded.version, 4);

    const reopened = new MemoryStore({ filePath });
    await reopened.initialize();
    const integrity = await reopened.verifyIntegrity();
    assert.equal(integrity.isValid, true, integrity.errors.join('\n'));
    return { upgraded, reopened, integrity };
}

test('v3: первая операция записи updated восстанавливает before в baseline', async t => {
    const { filePath, store } = await createEnvironment(t);
    const original = await store.add({
        type: 'fact', content: 'Исходное состояние', source: 'test'
    }, METADATA);
    const updated = await store.update(original.id, {
        content: 'Изменённое состояние'
    }, METADATA);

    await convertToV3(filePath, history => history.filter(event => event.operation === 'updated'));

    const migrated = new MemoryStore({ filePath });
    await migrated.initialize();
    const integrity = await migrated.verifyIntegrity();
    assert.equal(integrity.isValid, true, integrity.errors.join('\n'));

    const { upgraded } = await assertUpgradeAndReopen(filePath, migrated);
    assert.deepEqual(upgraded.baseline.entries, [original]);
    assert.equal(upgraded.entries.find(entry => entry.id === original.id).content, updated.content);
});

test('v3: первая операция записи deleted восстанавливает before в baseline', async t => {
    const { filePath, store } = await createEnvironment(t);
    const original = await store.add({
        type: 'fact', content: 'Запись до удаления', source: 'test'
    }, METADATA);
    await store.delete(original.id, METADATA);

    await convertToV3(filePath, history => history.filter(event => event.operation === 'deleted'));

    const migrated = new MemoryStore({ filePath });
    await migrated.initialize();
    const integrity = await migrated.verifyIntegrity();
    assert.equal(integrity.isValid, true, integrity.errors.join('\n'));
    assert.equal(await migrated.get(original.id), null);

    const { upgraded } = await assertUpgradeAndReopen(filePath, migrated);
    assert.deepEqual(upgraded.baseline.entries, [original]);
});

test('v3: первая операция записи confirmed восстанавливает исходный confidence', async t => {
    const { filePath, store } = await createEnvironment(t);
    const original = await store.add({
        type: 'fact', content: 'Неподтверждённый факт', source: 'test'
    }, METADATA);
    const confirmed = await store.confirm(original.id, METADATA);

    await convertToV3(filePath, history => history.filter(event => event.operation === 'confirmed'));

    const migrated = new MemoryStore({ filePath });
    await migrated.initialize();
    const integrity = await migrated.verifyIntegrity();
    assert.equal(integrity.isValid, true, integrity.errors.join('\n'));
    assert.equal((await migrated.get(original.id)).confidence, confirmed.confidence);

    const { upgraded } = await assertUpgradeAndReopen(filePath, migrated);
    assert.deepEqual(upgraded.baseline.entries, [original]);
});

test('v3: первая операция записи rejected восстанавливает исходный confidence', async t => {
    const { filePath, store } = await createEnvironment(t);
    const original = await store.add({
        type: 'fact', content: 'Опровергаемый факт', source: 'test'
    }, METADATA);
    const rejected = await store.reject(original.id, METADATA);

    await convertToV3(filePath, history => history.filter(event => event.operation === 'rejected'));

    const migrated = new MemoryStore({ filePath });
    await migrated.initialize();
    const integrity = await migrated.verifyIntegrity();
    assert.equal(integrity.isValid, true, integrity.errors.join('\n'));
    assert.equal((await migrated.get(original.id)).confidence, rejected.confidence);

    const { upgraded } = await assertUpgradeAndReopen(filePath, migrated);
    assert.deepEqual(upgraded.baseline.entries, [original]);
});

test('v3: первая операция связи relation_deleted восстанавливает связь в baseline', async t => {
    const { filePath, store } = await createEnvironment(t);
    const first = await store.add({ type: 'fact', content: 'A', source: 'test' }, METADATA);
    const second = await store.add({ type: 'fact', content: 'B', source: 'test' }, METADATA);
    const relation = await store.link(first.id, second.id, 'related', 'test', METADATA);
    await store.unlink(relation.id, METADATA);

    await convertToV3(filePath, history => history.filter(event =>
        event.operation !== 'relation_created' && event.operation !== 'created'
    ));

    const migrated = new MemoryStore({ filePath });
    await migrated.initialize();
    const integrity = await migrated.verifyIntegrity();
    assert.equal(integrity.isValid, true, integrity.errors.join('\n'));
    assert.deepEqual(await migrated.getRelations(first.id), []);

    const { upgraded } = await assertUpgradeAndReopen(filePath, migrated);
    assert.deepEqual(upgraded.baseline.entries, [first, second]);
    assert.deepEqual(upgraded.baseline.relations, [relation]);
});

test('v4: связь можно создать повторно после удаления предыдущей', async t => {
    const { store } = await createEnvironment(t);
    const first = await store.add({ type: 'fact', content: 'A', source: 'test' }, METADATA);
    const second = await store.add({ type: 'fact', content: 'B', source: 'test' }, METADATA);

    const firstRelation = await store.link(first.id, second.id, 'related', 'test', METADATA);
    await store.unlink(firstRelation.id, METADATA);
    const secondRelation = await store.link(first.id, second.id, 'related', 'test', METADATA);

    assert.notEqual(secondRelation.id, firstRelation.id);
    assert.deepEqual((await store.getRelations(first.id)).map(item => item.id), [secondRelation.id]);
    assert.deepEqual((await store.getHistory()).map(event => event.operation), [
        'relation_created', 'relation_deleted', 'relation_created', 'created', 'created'
    ]);
    const integrity = await store.verifyIntegrity();
    assert.equal(integrity.isValid, true, integrity.errors.join('\n'));
});

test('v3: смешанный baseline восстанавливает старые записи и связь вместе с новыми событиями', async t => {
    const { filePath, store } = await createEnvironment(t);

    const oldUpdated = await store.add({ type: 'fact', content: 'До обновления', source: 'test' }, METADATA);
    const oldDeleted = await store.add({ type: 'fact', content: 'До удаления', source: 'test' }, METADATA);
    const oldRelation = await store.link(oldUpdated.id, oldDeleted.id, 'related', 'legacy', METADATA);
    await store.unlink(oldRelation.id, METADATA);
    const updated = await store.update(oldUpdated.id, { content: 'После обновления' }, METADATA);
    await store.delete(oldDeleted.id, METADATA);

    const newEntry = await store.add({ type: 'note', content: 'Создана внутри истории', source: 'test' }, METADATA);
    const newRelation = await store.link(oldUpdated.id, newEntry.id, 'supports', 'new', METADATA);

    await convertToV3(filePath, history => history.filter(event => {
        if (event.operation === 'created' && event.entryId === oldUpdated.id) return false;
        if (event.operation === 'created' && event.entryId === oldDeleted.id) return false;
        if (event.operation === 'relation_created' && event.after.id === oldRelation.id) return false;
        return true;
    }));

    const migrated = new MemoryStore({ filePath });
    await migrated.initialize();
    const integrity = await migrated.verifyIntegrity();
    assert.equal(integrity.isValid, true, integrity.errors.join('\n'));

    const document = JSON.parse(await fs.readFile(filePath, 'utf8'));
    assert.equal(document.version, 3, 'Одно чтение v3 не должно переписывать исходный файл');

    const { upgraded } = await assertUpgradeAndReopen(filePath, migrated);
    assert.deepEqual(upgraded.baseline.entries, [oldUpdated, oldDeleted]);
    assert.deepEqual(upgraded.baseline.relations, [oldRelation]);
    assert.equal(upgraded.entries.find(entry => entry.id === oldUpdated.id).content, updated.content);
    assert.equal(upgraded.entries.some(entry => entry.id === oldDeleted.id), false);
    assert.equal(upgraded.relations.some(relation => relation.id === newRelation.id), true);
});
