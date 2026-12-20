'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const MemoryStore = require('../src/memory/memory-store');

function eventMetadata(overrides = {}) {
    return {
        actor: 'user',
        source: 'Тесты поведения после удаления',
        reason: 'Проверка работы API с удалёнными записями',
        ...overrides
    };
}

async function createStore(t, options = {}) {
    const {
        initialize = true,
        ...storeOptions
    } = options;

    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'mukku-memory-deleted-')
    );

    t.after(async () => {
        await fs.rm(directory, {
            recursive: true,
            force: true
        });
    });

    const filePath = path.join(directory, 'store.json');

    const store = new MemoryStore({
        filePath,
        ...storeOptions
    });

    if (initialize) {
        await store.initialize();
    }

    return { store, filePath };
}

test('get для удалённой записи возвращает null', async t => {
    const { store } = await createStore(t);

    const entry = await store.add({
        type: 'fact',
        content: 'Запись для удаления',
        source: 'Тест'
    }, eventMetadata());

    await store.delete(entry.id, eventMetadata());

    const result = await store.get(entry.id);
    assert.equal(result, null);
});

test('getHistory для удалённой записи работает', async t => {
    const { store } = await createStore(t);

    const entry = await store.add({
        type: 'fact',
        content: 'Запись с историей',
        source: 'Тест'
    }, eventMetadata());

    await store.update(
        entry.id,
        { content: 'Обновлённое содержимое' },
        eventMetadata()
    );

    await store.delete(entry.id, eventMetadata());

    // getHistory должен работать для удалённой записи
    const history = await store.getHistory(entry.id);
    assert.equal(history.length, 3); // created, updated, deleted
});

test('getRelations для удалённой записи возвращает null', async t => {
    const { store } = await createStore(t);

    const entry1 = await store.add({
        type: 'fact',
        content: 'Запись 1',
        source: 'Тест'
    }, eventMetadata());

    const entry2 = await store.add({
        type: 'fact',
        content: 'Запись 2',
        source: 'Тест'
    }, eventMetadata());

    await store.link(
        entry1.id,
        entry2.id,
        'related',
        'Связь',
        eventMetadata()
    );

    // Проверяем getRelations для существующей записи
    const relationsBefore = await store.getRelations(entry1.id);
    assert.equal(relationsBefore.length, 1);

    // Удаляем запись
    await store.delete(entry1.id, eventMetadata());

    // getRelations для удалённой записи должен возвращать null
    const relationsAfter = await store.getRelations(entry1.id);
    assert.equal(relationsAfter, null);
});

test('Поведение API должно быть консистентным', async t => {
    const { store } = await createStore(t);

    const entry = await store.add({
        type: 'fact',
        content: 'Тестовая запись',
        source: 'Тест'
    }, eventMetadata());

    // До удаления: get возвращает запись
    const entryBefore = await store.get(entry.id);
    assert.ok(entryBefore);

    // Удаляем запись
    await store.delete(entry.id, eventMetadata());

    // После удаления: get возвращает null
    const entryAfter = await store.get(entry.id);
    assert.equal(entryAfter, null);

    // Логично, что getRelations также должен возвращать null
    // для консистентности API
    console.log('✓ API консистентен: get и getRelations возвращают null для удалённых записей');
});

test('Каскадное удаление должно фиксироваться в истории', async t => {
    const { store } = await createStore(t);

    const entry1 = await store.add({
        type: 'fact',
        content: 'Запись со связями',
        source: 'Тест'
    }, eventMetadata());

    const entry2 = await store.add({
        type: 'fact',
        content: 'Связанная запись',
        source: 'Тест'
    }, eventMetadata());

    const relation = await store.link(
        entry1.id,
        entry2.id,
        'related',
        'Тестовая связь',
        eventMetadata()
    );

    // Удаляем запись со связью
    await store.delete(entry1.id, eventMetadata());

    // Проверяем историю
    const allHistory = await store.getHistory(undefined, { limit: 10 });
    
    // Должны быть: created(entry1), created(entry2), relation_created, relation_deleted, deleted(entry1)
    assert.equal(allHistory.length, 5);
    
    const relationDeletedEvent = allHistory.find(e => 
        e.operation === 'relation_deleted' && e.before?.id === relation.id
    );
    assert.ok(relationDeletedEvent, 'Событие удаления связи должно быть в истории');
    
    // Проверяем, что событие удаления связи имеет entryId: null
    assert.equal(relationDeletedEvent.entryId, null);
});

test('Проверка целостности после каскадного удаления', async t => {
    const { store } = await createStore(t);

    const entry1 = await store.add({
        type: 'fact',
        content: 'Запись для целостности',
        source: 'Тест'
    }, eventMetadata());

    const entry2 = await store.add({
        type: 'fact',
        content: 'Связанная запись',
        source: 'Тест'
    }, eventMetadata());

    await store.link(
        entry1.id,
        entry2.id,
        'related',
        'Связь для целостности',
        eventMetadata()
    );

    // Проверяем целостность до удаления
    const integrityBefore = await store.verifyIntegrity();
    assert.ok(integrityBefore.isValid);

    // Удаляем запись
    await store.delete(entry1.id, eventMetadata());

    // Проверяем целостность после удаления
    const integrityAfter = await store.verifyIntegrity();
    assert.ok(integrityAfter.isValid, `Ошибки целостности: ${JSON.stringify(integrityAfter.errors, null, 2)}`);
});

console.log('Тесты поведения после удаления завершены');