'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');

const MemoryStore = require('../src/memory/memory-store');

const METADATA = {
    actor: 'user',
    source: 'legacy-compatibility-test',
    reason: 'Проверка сохранения старой истории'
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

async function temporaryStore(t) {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'karina-legacy-'));
    const filePath = path.join(directory, 'store.json');
    t.after(() => fs.rm(directory, { recursive: true, force: true }));
    return { directory, filePath };
}

test('v3 legacy type/payload история сохраняется отдельно и не переписывается при чтении', async t => {
    const { filePath } = await temporaryStore(t);
    const timestamp = '2026-12-01T10:00:00.000Z';
    const entry = {
        id: 'legacy-entry-1',
        type: 'fact',
        content: 'Старая запись памяти',
        source: 'legacy-source',
        confidence: 'unverified',
        createdAt: timestamp,
        updatedAt: timestamp
    };
    const legacyEvent = {
        id: 'legacy-event-1',
        sequence: 1,
        type: 'entry.created',
        entryId: entry.id,
        payload: {
            entryId: entry.id,
            type: entry.type,
            content: entry.content,
            source: entry.source,
            confidence: entry.confidence
        },
        createdAt: timestamp,
        previousHash: 'legacy-previous-hash',
        hash: 'legacy-hash'
    };
    const original = {
        version: 3,
        entries: [entry],
        relations: [],
        history: [legacyEvent]
    };
    const originalText = JSON.stringify(original, null, 2);
    await fs.writeFile(filePath, originalText, 'utf8');

    const store = new MemoryStore({ filePath });
    await store.initialize();

    assert.deepEqual(await store.get(entry.id), entry);
    assert.deepEqual(await store.getHistory(), []);
    assert.deepEqual(await store.getLegacyHistory(), [legacyEvent]);
    const integrityBeforeWrite = await store.verifyIntegrity();
    assert.equal(integrityBeforeWrite.isValid, true);
    assert.equal(integrityBeforeWrite.statistics.legacyHistoryEvents, 1);
    assert.equal(integrityBeforeWrite.warnings.length, 2);
    assert.equal(await fs.readFile(filePath, 'utf8'), originalText);

    await store.add({ type: 'note', content: 'Новая запись', source: 'test' }, METADATA);
    const upgraded = JSON.parse(await fs.readFile(filePath, 'utf8'));
    assert.equal(upgraded.version, 4);
    assert.deepEqual(upgraded.legacyHistory, [legacyEvent]);
    assert.deepEqual(upgraded.baseline.entries, [entry]);
    assert.equal(upgraded.history.length, 1);

    const reopened = new MemoryStore({ filePath });
    await reopened.initialize();
    assert.deepEqual(await reopened.getLegacyHistory(), [legacyEvent]);
    assert.equal((await reopened.verifyIntegrity()).isValid, true);
});

test('v3 modern история сохраняется, а запись без события помещается в baseline без выдуманного события', async t => {
    const { filePath } = await temporaryStore(t);
    const store = new MemoryStore({ filePath });
    await store.initialize();
    const first = await store.add({ type: 'fact', content: 'Событийная запись', source: 'test' }, METADATA);
    const second = await store.add({ type: 'fact', content: 'Запись без истории', source: 'test' }, METADATA);

    const document = JSON.parse(await fs.readFile(filePath, 'utf8'));
    document.version = 3;
    delete document.baseline;
    delete document.legacyHistory;
    document.entries = [first, second];
    document.history = document.history.filter(event => event.entryId !== second.id);
    rehash(document.history);
    await fs.writeFile(filePath, JSON.stringify(document, null, 2), 'utf8');

    const reopened = new MemoryStore({ filePath });
    await reopened.initialize();
    assert.equal((await reopened.getHistory()).length, 1);
    assert.deepEqual(await reopened.getLegacyHistory(), []);
    assert.equal((await reopened.verifyIntegrity()).isValid, true);

    await reopened.add({ type: 'note', content: 'Новая запись', source: 'test' }, METADATA);
    const upgraded = JSON.parse(await fs.readFile(filePath, 'utf8'));
    assert.equal(upgraded.version, 4);
    assert.deepEqual(upgraded.baseline.entries, [second]);
    assert.equal(upgraded.history.length, 2);
});

test('смешанные legacy и modern события v3 отклоняются без изменения файла', async t => {
    const { filePath } = await temporaryStore(t);
    const timestamp = '2026-12-01T10:00:00.000Z';
    const entry = {
        id: 'legacy-entry-2', type: 'fact', content: 'Запись', source: 'test',
        confidence: 'unverified', createdAt: timestamp, updatedAt: timestamp
    };
    const legacy = {
        id: 'legacy-event-2', sequence: 1, type: 'entry.created', entryId: entry.id,
        payload: { entryId: entry.id }, createdAt: timestamp,
        previousHash: 'old', hash: 'old'
    };
    const modern = {
        id: 'modern-event', entryId: entry.id, operation: 'created',
        timestamp, actor: 'user', source: 'test', reason: 'test',
        before: null, after: entry, sequence: 1,
        previousHash: '0'.repeat(64), hash: '0'.repeat(64)
    };
    const original = JSON.stringify({ version: 3, entries: [entry], relations: [], history: [legacy, modern] });
    await fs.writeFile(filePath, original, 'utf8');

    const store = new MemoryStore({ filePath });
    await assert.rejects(() => store.initialize(), /смешанные форматы/);
    assert.equal(await fs.readFile(filePath, 'utf8'), original);
});


test('повреждённая контрольная сумма baseline отклоняется без перезаписи', async t => {
    const { filePath } = await temporaryStore(t);
    const timestamp = '2026-12-01T10:00:00.000Z';
    const entry = {
        id: 'baseline-entry', type: 'fact', content: 'Базовая запись', source: 'test',
        confidence: 'unverified', createdAt: timestamp, updatedAt: timestamp
    };
    const store = new MemoryStore({ filePath });
    await store.initialize();
    await store.add({ type: 'fact', content: 'Дополнительная запись', source: 'test' }, METADATA);
    const document = JSON.parse(await fs.readFile(filePath, 'utf8'));
    document.baseline.entries.push(entry);
    const original = JSON.stringify(document);
    await fs.writeFile(filePath, original, 'utf8');

    const reopened = new MemoryStore({ filePath });
    await assert.rejects(() => reopened.initialize(), /Контрольная сумма базового состояния/);
    assert.equal(await fs.readFile(filePath, 'utf8'), original);
});


test('v1 сохраняет старую историю в исходном виде при миграции', async t => {
    const { filePath } = await temporaryStore(t);
    const timestamp = '2026-12-01T10:00:00.000Z';
    const entry = {
        id: 'v1-entry', type: 'fact', content: 'Запись v1', source: 'legacy',
        confidence: 'unverified', createdAt: timestamp, updatedAt: timestamp
    };
    const legacyEvent = {
        id: 'v1-event', type: 'entry.created', entryId: entry.id,
        payload: { content: entry.content }, createdAt: timestamp,
        hash: 'legacy-hash-v1'
    };
    await fs.writeFile(filePath, JSON.stringify({
        version: 1, entries: [entry], history: [legacyEvent]
    }), 'utf8');

    const store = new MemoryStore({ filePath });
    await store.initialize();

    const migrated = JSON.parse(await fs.readFile(filePath, 'utf8'));
    assert.equal(migrated.version, 4);
    assert.deepEqual(migrated.legacyHistory, [legacyEvent]);
    assert.deepEqual(migrated.baseline.entries, [entry]);
    assert.deepEqual(migrated.history, []);
});

test('v2 сохраняет старую историю и связи при миграции', async t => {
    const { filePath } = await temporaryStore(t);
    const timestamp = '2026-12-01T10:00:00.000Z';
    const entries = [
        { id: 'v2-a', type: 'fact', content: 'A', source: 'legacy', confidence: 'unverified', createdAt: timestamp, updatedAt: timestamp },
        { id: 'v2-b', type: 'note', content: 'B', source: 'legacy', confidence: 'confirmed', createdAt: timestamp, updatedAt: timestamp }
    ];
    const relations = [{
        id: 'v2-relation', fromId: 'v2-a', toId: 'v2-b', type: 'related',
        source: 'legacy', createdAt: timestamp
    }];
    const legacyEvent = {
        id: 'v2-event', type: 'relation.created',
        payload: { relationId: 'v2-relation' }, createdAt: timestamp,
        hash: 'legacy-hash-v2'
    };
    await fs.writeFile(filePath, JSON.stringify({
        version: 2, entries, relations, history: [legacyEvent]
    }), 'utf8');

    const store = new MemoryStore({ filePath });
    await store.initialize();

    const migrated = JSON.parse(await fs.readFile(filePath, 'utf8'));
    assert.equal(migrated.version, 4);
    assert.deepEqual(migrated.entries, entries);
    assert.deepEqual(migrated.relations, relations);
    assert.deepEqual(migrated.legacyHistory, [legacyEvent]);
    assert.deepEqual(migrated.baseline.entries, entries);
    assert.deepEqual(migrated.baseline.relations, relations);
    assert.deepEqual(migrated.history, []);
});

test('v1/v2 с некорректным типом history отклоняется без перезаписи', async t => {
    for (const version of [1, 2]) {
        const { filePath } = await temporaryStore(t);
        const original = JSON.stringify({
            version,
            entries: [],
            ...(version === 2 ? { relations: [] } : {}),
            history: { unexpected: true }
        });
        await fs.writeFile(filePath, original, 'utf8');

        const store = new MemoryStore({ filePath });
        await assert.rejects(() => store.initialize(), /legacyHistory должен быть массивом/);
        assert.equal(await fs.readFile(filePath, 'utf8'), original);
    }
});

test('v4 отклоняет событие записи без entryId даже при корректной хеш-цепочке', async t => {
    const { filePath } = await temporaryStore(t);
    const store = new MemoryStore({ filePath });
    await store.initialize();
    await store.add({ type: 'fact', content: 'Проверка entryId', source: 'test' }, METADATA);

    const document = JSON.parse(await fs.readFile(filePath, 'utf8'));
    delete document.history[0].entryId;
    rehash(document.history);
    const original = JSON.stringify(document);
    await fs.writeFile(filePath, original, 'utf8');

    const reopened = new MemoryStore({ filePath });
    await assert.rejects(() => reopened.initialize(), /должно содержать корректный entryId/);
    assert.equal(await fs.readFile(filePath, 'utf8'), original);
});
