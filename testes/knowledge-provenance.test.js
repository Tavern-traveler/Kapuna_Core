'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const MemoryStore = require('../src/memory/memory-store');
const KnowledgeContextBuilder = require('../src/knowledge/knowledge-context-builder');

async function createStore(t) {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'kapuna-knowledge-provenance-')
    );
    t.after(() => fs.rm(directory, { recursive: true, force: true }));

    const filePath = path.join(directory, 'store.json');
    const store = new MemoryStore({ filePath });
    await store.initialize();

    return { store, filePath };
}

function eventMetadata() {
    return {
        actor: 'user',
        source: 'provenance regression test',
        reason: 'verify source metadata preservation'
    };
}

test('MemoryStore preserves a formatted provenance source through list and search', async t => {
    const { store } = await createStore(t);
    const source = 'Winter Survival Manual — National Emergency Agency, 2025-03-14, https://example.invalid/winter-manual';

    await store.add({
        type: 'fact',
        content: 'Preparedness guidance for winter outages.',
        source
    }, eventMetadata());

    const listed = await store.list({
        type: 'fact',
        confidence: 'unverified'
    });
    assert.equal(listed.length, 1);
    assert.equal(listed[0].source, source);

    const searched = await store.search({
        query: 'Winter Survival Manual'
    });
    assert.equal(searched.length, 1);
    assert.equal(searched[0].source, source);
});

test('MemoryStore accepts a minimal source string without imposing a citation format or schema change', async t => {
    const { store, filePath } = await createStore(t);
    const source = 'Personal note';

    await store.add({
        type: 'note',
        content: 'A short manually recorded note.',
        source
    }, eventMetadata());

    const listed = await store.list();
    assert.equal(listed.length, 1);
    assert.equal(listed[0].source, source);

    const searched = await store.search({ query: source });
    assert.equal(searched.length, 1);
    assert.equal(searched[0].source, source);

    const document = JSON.parse(await fs.readFile(filePath, 'utf8'));
    assert.equal(document.version, 4);
    assert.deepEqual(
        Object.keys(document.entries[0]).sort(),
        ['id', 'type', 'content', 'source', 'confidence', 'createdAt', 'updatedAt'].sort()
    );
    assert.equal(document.entries[0].source, source);
});

test('KnowledgeContextBuilder exposes the exact entry source in its sources array', () => {
    const source = 'Field Guide — Example Publisher, 2026-01-15, https://example.invalid/field-guide';
    const entry = {
        id: 'knowledge-provenance-1',
        type: 'fact',
        content: 'A source-backed statement.',
        source,
        confidence: 'confirmed',
        createdAt: '2026-01-15T00:00:00.000Z',
        updatedAt: '2026-01-15T00:00:00.000Z'
    };

    const result = new KnowledgeContextBuilder().build({
        query: 'field guide',
        knowledge: [entry],
        uncertain: [],
        relations: [],
        contradictions: []
    });

    assert.deepEqual(result.sources, [source]);
    assert.deepEqual(result.unknown, []);
});
