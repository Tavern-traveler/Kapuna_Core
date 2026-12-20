'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const MemoryRecallEngine = require('../src/knowledge/memory-recall-engine');

const NOW = new Date('2026-12-20T12:00:00.000Z');

function entry(id, content, confidence = 'confirmed', updatedAt = '2026-12-19T12:00:00.000Z', source = 'Пользователь') {
    return {
        id,
        type: 'note',
        content,
        source,
        confidence,
        createdAt: '2026-12-01T12:00:00.000Z',
        updatedAt
    };
}

function createMemory({ confirmed = [], unverified = [], rejected = [] } = {}) {
    const calls = [];
    return {
        calls,
        async list(options = {}) {
            calls.push(options.confidence);
            if (options.confidence === 'confirmed') return confirmed.map(item => ({ ...item }));
            if (options.confidence === 'unverified') return unverified.map(item => ({ ...item }));
            if (options.confidence === 'rejected') return rejected.map(item => ({ ...item }));
            return [];
        }
    };
}

test('MemoryRecallEngine ranks exact phrase and matching terms', async () => {
    const memory = createMemory({
        confirmed: [
            entry('a', 'Проект Карины использует независимый LLM адаптер.'),
            entry('b', 'В проекте описан интерфейс без привязки к провайдеру.')
        ]
    });
    const recall = new MemoryRecallEngine({ memory, clock: () => NOW });
    const result = await recall.recall('независимый LLM адаптер');

    assert.equal(result.matches[0].entry.id, 'a');
    assert.match(result.matches[0].reason, /совпали слова/);
    assert.equal(result.metadata.strategy, 'lexical');
    assert.equal(result.metadata.semanticSearch, false);
});

test('rejected records are never requested or returned', async () => {
    const memory = createMemory({
        confirmed: [entry('known', 'Проект Карина')],
        rejected: [entry('rejected', 'Проект Карина', 'rejected')]
    });
    const recall = new MemoryRecallEngine({ memory, clock: () => NOW });
    const result = await recall.recall('проект карина');

    assert.deepEqual(memory.calls.sort(), ['confirmed', 'unverified']);
    assert.deepEqual(result.matches.map(match => match.entry.id), ['known']);
});

test('unverified records remain visibly unverified', async () => {
    const memory = createMemory({
        unverified: [entry('maybe', 'Пользователь может предпочитать чай.', 'unverified')]
    });
    const recall = new MemoryRecallEngine({ memory, clock: () => NOW });
    const result = await recall.recall('предпочитать чай');

    assert.equal(result.matches[0].entry.confidence, 'unverified');
    assert.equal(result.summary.unverified, 1);
    assert.equal(result.summary.confirmed, 0);
});

test('confirmed records win a score tie over unverified records', async () => {
    const memory = createMemory({
        confirmed: [entry('confirmed', 'Карина использует локальную память.')],
        unverified: [entry('unverified', 'Карина использует локальную память.', 'unverified')]
    });
    const recall = new MemoryRecallEngine({ memory, clock: () => NOW });
    const result = await recall.recall('Карина локальную память');

    assert.deepEqual(result.matches.map(match => match.entry.id), ['confirmed', 'unverified']);
});

test('more recent matching records receive a small recency advantage', async () => {
    const memory = createMemory({
        confirmed: [
            entry('old', 'План разработки Карины.', 'confirmed', '2026-01-01T00:00:00.000Z'),
            entry('new', 'План разработки Карины.', 'confirmed', '2026-12-19T00:00:00.000Z')
        ]
    });
    const recall = new MemoryRecallEngine({ memory, clock: () => NOW });
    const result = await recall.recall('план разработки');

    assert.equal(result.matches[0].entry.id, 'new');
});

test('limit bounds returned candidates', async () => {
    const memory = createMemory({
        confirmed: [
            entry('a', 'Память Карины'),
            entry('b', 'Память проекта'),
            entry('c', 'Память ассистента')
        ]
    });
    const recall = new MemoryRecallEngine({ memory, clock: () => NOW });
    const result = await recall.recall('память', { limit: 2 });

    assert.equal(result.matches.length, 2);
    assert.equal(result.metadata.omitted, 1);
});

test('empty or stopword-only query returns no candidates', async () => {
    const memory = createMemory({ confirmed: [entry('a', 'Проект Карина')] });
    const recall = new MemoryRecallEngine({ memory, clock: () => NOW });
    const result = await recall.recall('и в на');

    assert.equal(result.matches.length, 0);
    assert.equal(result.metadata.reason, 'Запрос не содержит поисковых слов.');
    assert.equal(memory.calls.length, 0);
});

test('invalid query, options and limits are rejected', async () => {
    const recall = new MemoryRecallEngine({ memory: createMemory(), clock: () => NOW });
    await assert.rejects(() => recall.recall('   '), /непустой строкой/);
    await assert.rejects(() => recall.recall('карина', { unknown: true }), /Неизвестный параметр/);
    await assert.rejects(() => recall.recall('карина', { limit: 51 }), /от 1 до 50/);
    await assert.rejects(() => recall.recall('карина', null), /должны быть объектом/);
});

test('malformed memory records fail closed', async () => {
    const memory = createMemory({ confirmed: [{ id: 'broken', content: 'Карина' }] });
    const recall = new MemoryRecallEngine({ memory, clock: () => NOW });
    await assert.rejects(() => recall.recall('карина'), /source должен быть непустой строкой/);
});

test('recall is read-only and returned candidate records are immutable snapshots', async () => {
    const memory = createMemory({ confirmed: [entry('a', 'Карина использует MemoryStore')] });
    const recall = new MemoryRecallEngine({ memory, clock: () => NOW });
    const result = await recall.recall('Карина MemoryStore');

    assert.equal(memory.calls.length, 2);
    assert.equal(Object.isFrozen(result), true);
    assert.equal(Object.isFrozen(result.matches), true);
    assert.equal(Object.isFrozen(result.matches[0].entry), true);
    assert.throws(() => { result.matches[0].entry.content = 'изменено'; }, TypeError);
});
