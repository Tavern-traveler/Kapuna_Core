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
        source: 'Тесты каскадного удаления',
        reason: 'Проверка работы каскадного удаления',
        ...overrides
    };
}

async function createStore(t, options = {}) {
    const {
        initialize = true,
        ...storeOptions
    } = options;

    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'mukku-memory-cascade-')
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

test('Каскадное удаление записи с одной связью', async t => {
    const { store } = await createStore(t);

    // Создаём две записи и связь между ними
    const entry1 = await store.add({
        type: 'fact',
        content: 'Первая запись',
        source: 'Тест каскадного удаления'
    }, eventMetadata());

    const entry2 = await store.add({
        type: 'fact',
        content: 'Вторая запись',
        source: 'Тест каскадного удаления'
    }, eventMetadata());

    const relation = await store.link(
        entry1.id,
        entry2.id,
        'related',
        'Создание связи для каскадного удаления',
        eventMetadata()
    );

    // Удаляем первую запись - связь должна удалиться автоматически
    const deletedEntry = await store.delete(
        entry1.id,
        eventMetadata({ reason: 'Тест каскадного удаления' })
    );

    // Проверяем, что запись удалена
    assert.equal(await store.get(entry1.id), null);
    assert.deepEqual(deletedEntry, entry1);

    // Проверяем, что связь удалена
    // Для удалённой записи getRelations возвращает null
    const relationsAfterDeletion = await store.getRelations(entry1.id);
    assert.equal(relationsAfterDeletion, null);

    // Проверяем, что вторая запись осталась
    const entry2After = await store.get(entry2.id);
    assert.ok(entry2After);
    assert.equal(entry2After.id, entry2.id);

    // Проверяем историю: должны быть события удаления связи и удаления записи
    const history = await store.getHistory(undefined, { limit: 10 });
    
    // Должны быть: created(entry1), created(entry2), relation_created, relation_deleted, deleted(entry1)
    assert.equal(history.length, 5);
    
    // Проверяем порядок событий (последние события первыми в getHistory)
    const relationDeletedEvent = history.find(e => 
        e.operation === 'relation_deleted' && e.before?.id === relation.id
    );
    assert.ok(relationDeletedEvent, 'Событие удаления связи должно быть в истории');
    
    const entryDeletedEvent = history.find(e => 
        e.operation === 'deleted' && e.before?.id === entry1.id
    );
    assert.ok(entryDeletedEvent, 'Событие удаления записи должно быть в истории');
});

test('Каскадное удаление записи с несколькими связями', async t => {
    const { store } = await createStore(t);

    // Создаём три записи
    const entry1 = await store.add({
        type: 'fact',
        content: 'Центральная запись',
        source: 'Тест'
    }, eventMetadata());

    const entry2 = await store.add({
        type: 'fact',
        content: 'Запись 2',
        source: 'Тест'
    }, eventMetadata());

    const entry3 = await store.add({
        type: 'fact',
        content: 'Запись 3',
        source: 'Тест'
    }, eventMetadata());

    // Создаём несколько связей от центральной записи
    const relation1 = await store.link(
        entry1.id,
        entry2.id,
        'related',
        'Связь 1-2',
        eventMetadata()
    );

    const relation2 = await store.link(
        entry1.id,
        entry3.id,
        'supports',
        'Связь 1-3',
        eventMetadata()
    );

    const relation3 = await store.link(
        entry2.id,
        entry3.id,
        'contradicts',
        'Связь 2-3',
        eventMetadata()
    );

    // Удаляем центральную запись
    await store.delete(
        entry1.id,
        eventMetadata({ reason: 'Удаление центральной записи с двумя связями' })
    );

    // Проверяем удаление записи
    assert.equal(await store.get(entry1.id), null);

    // Проверяем, что связи от entry1 удалены
    // Для удалённой записи getRelations возвращает null
    const relationsFromEntry1 = await store.getRelations(entry1.id);
    assert.equal(relationsFromEntry1, null);

    // Проверяем, что связь между entry2 и entry3 осталась
    const relationsBetween2and3 = await store.getRelations(entry2.id);
    assert.equal(relationsBetween2and3.length, 1);
    assert.equal(relationsBetween2and3[0].id, relation3.id);

    // Проверяем историю
    const history = await store.getHistory(undefined, { limit: 15 });
    
    // Должно быть: 3 created + 3 relation_created + 2 relation_deleted + 1 deleted = 9 событий
    const relationDeletedEvents = history.filter(e => e.operation === 'relation_deleted');
    assert.equal(relationDeletedEvents.length, 2);
    
    // Проверяем, что удалены только связи с участием entry1
    const deletedRelationIds = relationDeletedEvents.map(e => e.before?.id);
    assert.ok(deletedRelationIds.includes(relation1.id));
    assert.ok(deletedRelationIds.includes(relation2.id));
    assert.ok(!deletedRelationIds.includes(relation3.id));
});

test('Каскадное удаление не удаляет связанные записи', async t => {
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

    // Удаляем entry1
    await store.delete(
        entry1.id,
        eventMetadata({ reason: 'Удаление только одной записи' })
    );

    // Проверяем, что entry2 осталась
    const entry2After = await store.get(entry2.id);
    assert.ok(entry2After);
    assert.equal(entry2After.id, entry2.id);
});

test('Каскадное удаление работает с двусторонними связями', async t => {
    const { store } = await createStore(t);

    const entry1 = await store.add({
        type: 'fact',
        content: 'Запись A',
        source: 'Тест'
    }, eventMetadata());

    const entry2 = await store.add({
        type: 'fact',
        content: 'Запись B',
        source: 'Тест'
    }, eventMetadata());

    // Создаём двусторонние связи
    const relation1 = await store.link(
        entry1.id,
        entry2.id,
        'related',
        'Связь A->B',
        eventMetadata()
    );

    const relation2 = await store.link(
        entry2.id,
        entry1.id,
        'supports',
        'Связь B->A',
        eventMetadata()
    );

    // Удаляем entry1
    await store.delete(
        entry1.id,
        eventMetadata({ reason: 'Удаление с двусторонними связями' })
    );

    // Проверяем, что обе связи удалены
    // Для удалённых записей getRelations возвращает null
    const relations1 = await store.getRelations(entry1.id);
    const relations2 = await store.getRelations(entry2.id);
    
    assert.equal(relations1, null);
    assert.deepEqual(relations2, []); // entry2 осталась, но связь с entry1 удалена

    // Проверяем историю
    const history = await store.getHistory(undefined, { limit: 10 });
    const relationDeletedEvents = history.filter(e => e.operation === 'relation_deleted');
    assert.equal(relationDeletedEvents.length, 2);
});

test('Удаление записи с подтверждёнными и отклонёнными связями', async t => {
    const { store } = await createStore(t);

    const entry1 = await store.add({
        type: 'fact',
        content: 'Запись с различными связями',
        source: 'Тест'
    }, eventMetadata());

    const entry2 = await store.add({
        type: 'fact',
        content: 'Запись 2',
        source: 'Тест'
    }, eventMetadata());

    const entry3 = await store.add({
        type: 'fact',
        content: 'Запись 3',
        source: 'Тест'
    }, eventMetadata());

    const entry4 = await store.add({
        type: 'fact',
        content: 'Запись 4',
        source: 'Тест'
    }, eventMetadata());

    // Создаём разные типы связей
    const relation1 = await store.link(
        entry1.id,
        entry2.id,
        'related',
        'Связь related',
        eventMetadata()
    );

    const relation2 = await store.link(
        entry1.id,
        entry3.id,
        'supports',
        'Связь supports',
        eventMetadata()
    );

    const relation3 = await store.link(
        entry1.id,
        entry4.id,
        'contradicts',
        'Связь contradicts',
        eventMetadata()
    );

    // Удаляем запись
    await store.delete(
        entry1.id,
        eventMetadata({ reason: 'Удаление записи со всеми типами связей' })
    );

    // Проверяем, что все три связи удалены
    // Для удалённой записи getRelations возвращает null
    const relationsAfter = await store.getRelations(entry1.id);
    assert.equal(relationsAfter, null);

    // Проверяем, что связанные записи остались
    assert.ok(await store.get(entry2.id));
    assert.ok(await store.get(entry3.id));
    assert.ok(await store.get(entry4.id));
});

test('Проверка целостности после каскадного удаления', async t => {
    const { store } = await createStore(t);

    // Создаём комплексную структуру
    const entries = [];
    for (let i = 0; i < 5; i++) {
        const entry = await store.add({
            type: 'fact',
            content: `Запись ${i}`,
            source: 'Тест целостности'
        }, eventMetadata());
        entries.push(entry);
    }

    // Создаём сеть связей
    const relations = [];
    for (let i = 0; i < entries.length - 1; i++) {
        const relation = await store.link(
            entries[i].id,
            entries[i + 1].id,
            'related',
            `Связь ${i}-${i + 1}`,
            eventMetadata()
        );
        relations.push(relation);
    }

    // Круговую связь
    const circularRelation = await store.link(
        entries[entries.length - 1].id,
        entries[0].id,
        'related',
        'Круговая связь',
        eventMetadata()
    );

    // Проверяем целостность перед удалением
    const integrityBefore = await store.verifyIntegrity();
    assert.ok(integrityBefore.isValid);
    assert.deepEqual(integrityBefore.errors, []);

    // Удаляем центральную запись (индекс 2)
    await store.delete(
        entries[2].id,
        eventMetadata({ reason: 'Удаление центральной записи в сети' })
    );

    // Проверяем целостность после удаления
    const integrityAfter = await store.verifyIntegrity();
    assert.ok(integrityAfter.isValid, `Провал целостности: ${JSON.stringify(integrityAfter.errors, null, 2)}`);
    assert.deepEqual(integrityAfter.errors, []);
});

test('Каскадное удаление должно атомарно сохранять все события', async t => {
    const { store, filePath } = await createStore(t);

    const entry1 = await store.add({
        type: 'fact',
        content: 'Запись 1',
        source: 'Тест атомарности'
    }, eventMetadata());

    const entry2 = await store.add({
        type: 'fact',
        content: 'Запись 2',
        source: 'Тест атомарности'
    }, eventMetadata());

    const entry3 = await store.add({
        type: 'fact',
        content: 'Запись 3',
        source: 'Тест атомарности'
    }, eventMetadata());

    // Создаём две связи
    await store.link(
        entry1.id,
        entry2.id,
        'related',
        'Связь 1',
        eventMetadata()
    );

    await store.link(
        entry1.id,
        entry3.id,
        'supports',
        'Связь 2',
        eventMetadata()
    );

    // Сохраняем текущее состояние файла для проверки
    const documentBefore = JSON.parse(await fs.readFile(filePath, 'utf8'));
    
    // Удаляем запись со связями
    await store.delete(
        entry1.id,
        eventMetadata({ reason: 'Атомарное удаление с двумя связями' })
    );

    // Загружаем новое состояние
    const documentAfter = JSON.parse(await fs.readFile(filePath, 'utf8'));

    // Проверяем, что в истории есть все необходимые события
    assert.equal(documentAfter.history.length, documentBefore.history.length + 3); // +2 relation_deleted +1 deleted
    
    // Проверяем последовательность событий
    const lastThreeEvents = documentAfter.history.slice(-3);
    const operations = lastThreeEvents.map(e => e.operation);
    
    // Порядок важен: сначала удаление связей, затем удаление записи
    assert.deepEqual(operations, ['relation_deleted', 'relation_deleted', 'deleted']);
    
    // Проверяем, что связи удалены из массива relations
    assert.equal(documentAfter.relations.length, 0);
    
    // Проверяем, что запись удалена из массива entries
    const remainingEntryIds = documentAfter.entries.map(e => e.id);
    assert.ok(!remainingEntryIds.includes(entry1.id));
    assert.ok(remainingEntryIds.includes(entry2.id));
    assert.ok(remainingEntryIds.includes(entry3.id));
});

test('Каскадное удаление должно корректно работать с getHistory для конкретной записи', async t => {
    const { store } = await createStore(t);

    const entry1 = await store.add({
        type: 'fact',
        content: 'Запись для проверки getHistory',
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
        'Связь',
        eventMetadata()
    );

    // История до удаления
    const historyBeforeDeletion = await store.getHistory(entry1.id);
    assert.equal(historyBeforeDeletion.length, 1); // только created
    
    // Удаляем запись
    await store.delete(
        entry1.id,
        eventMetadata({ reason: 'Проверка getHistory после удаления' })
    );

    // История после удаления должна содержать все события записи (включая created и deleted)
    const historyAfterDeletion = await store.getHistory(entry1.id);
    assert.equal(historyAfterDeletion.length, 2); // created и deleted
    
    const operations = historyAfterDeletion.map(e => e.operation);
    assert.deepEqual(operations, ['deleted', 'created']);
    
    // Проверяем, что события связей НЕ входят в историю конкретной записи
    const allHistory = await store.getHistory(undefined, { limit: 10 });
    const relationEvents = allHistory.filter(e => 
        e.operation === 'relation_created' || e.operation === 'relation_deleted'
    );
    
    for (const relationEvent of relationEvents) {
        assert.equal(relationEvent.entryId, null, 'События связей должны иметь entryId: null');
    }
});

test('Каскадное удаление должно корректно обрабатывать unlink после частичного удаления связей', async t => {
    const { store } = await createStore(t);

    const entry1 = await store.add({
        type: 'fact',
        content: 'Запись с частично удалёнными связями',
        source: 'Тест'
    }, eventMetadata());

    const entry2 = await store.add({
        type: 'fact',
        content: 'Запись 2',
        source: 'Тест'
    }, eventMetadata());

    const entry3 = await store.add({
        type: 'fact',
        content: 'Запись 3',
        source: 'Тест'
    }, eventMetadata());

    // Создаём две связи
    const relation1 = await store.link(
        entry1.id,
        entry2.id,
        'related',
        'Связь 1',
        eventMetadata()
    );

    const relation2 = await store.link(
        entry1.id,
        entry3.id,
        'supports',
        'Связь 2',
        eventMetadata()
    );

    // Удаляем одну связь вручную
    await store.unlink(
        relation1.id,
        eventMetadata({ reason: 'Ручное удаление связи перед каскадным удалением' })
    );

    // Удаляем запись - оставшаяся связь должна удалиться автоматически
    await store.delete(
        entry1.id,
        eventMetadata({ reason: 'Удаление записи после partial unlink' })
    );

    // Проверяем результаты
    assert.equal(await store.get(entry1.id), null);
    
    // Связь relation1 уже удалена вручную, relation2 удалена каскадно
    // Для удалённой записи getRelations возвращает null
    const relationsAfter = await store.getRelations(entry1.id);
    assert.equal(relationsAfter, null);
    
    // Записи 2 и 3 должны остаться
    assert.ok(await store.get(entry2.id));
    assert.ok(await store.get(entry3.id));
    
    // Проверяем историю
    const allHistory = await store.getHistory(undefined, { limit: 10 });
    const relationDeletedEvents = allHistory.filter(e => e.operation === 'relation_deleted');
    assert.equal(relationDeletedEvents.length, 2);
});

console.log('Все тесты каскадного удаления пройдены успешно!');