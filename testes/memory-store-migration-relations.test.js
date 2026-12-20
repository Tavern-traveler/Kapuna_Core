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
        source: 'Тесты миграции с связями',
        reason: 'Проверка миграции v3 → v4 с реляционными данными',
        ...overrides
    };
}

async function createStore(t, options = {}) {
    const {
        initialize = true,
        ...storeOptions
    } = options;

    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'mukku-memory-migration-')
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

test('Миграция v3 → v4 с связями и старой историей', async t => {
    const { store, filePath } = await createStore(t, {
        initialize: false
    });

    // Создаём v3 документ с связями и старой историей (тип type/payload)
    const v3Document = {
        version: 3,
        entries: [
            {
                id: 'entry-1',
                type: 'fact',
                content: 'Запись 1 v3',
                source: 'Миграция',
                confidence: 'confirmed',
                createdAt: '2026-12-20T10:00:00.000Z',
                updatedAt: '2026-12-20T10:00:00.000Z'
            },
            {
                id: 'entry-2',
                type: 'fact',
                content: 'Запись 2 v3',
                source: 'Миграция',
                confidence: 'unverified',
                createdAt: '2026-12-20T10:01:00.000Z',
                updatedAt: '2026-12-20T10:01:00.000Z'
            }
        ],
        relations: [
            {
                id: 'relation-1',
                fromId: 'entry-1',
                toId: 'entry-2',
                type: 'related',
                source: 'Миграция',
                createdAt: '2026-12-20T10:02:00.000Z'
            }
        ],
        history: [
            {
                id: 'event-1',
                sequence: 1,
                type: 'entry.created',
                entryId: 'entry-1',
                payload: {
                    entryId: 'entry-1',
                    type: 'fact',
                    content: 'Запись 1 v3',
                    source: 'Миграция',
                    confidence: 'confirmed'
                },
                createdAt: '2026-12-20T10:00:00.000Z',
                previousHash: '0'.repeat(64),
                hash: 'hash1'
            },
            {
                id: 'event-2',
                sequence: 2,
                type: 'entry.created',
                entryId: 'entry-2',
                payload: {
                    entryId: 'entry-2',
                    type: 'fact',
                    content: 'Запись 2 v3',
                    source: 'Миграция',
                    confidence: 'unverified'
                },
                createdAt: '2026-12-20T10:01:00.000Z',
                previousHash: 'hash1',
                hash: 'hash2'
            }
            // Для связей в v3 нет событий истории
        ]
    };

    await fs.writeFile(
        filePath,
        JSON.stringify(v3Document, null, 2),
        'utf8'
    );

    // Инициализируем store - должна произойти миграция
    await store.initialize();

    // Проверяем, что данные загружены
    const entry1 = await store.get('entry-1');
    const entry2 = await store.get('entry-2');
    
    assert.ok(entry1);
    assert.ok(entry2);
    
    assert.equal(entry1.content, 'Запись 1 v3');
    assert.equal(entry2.content, 'Запись 2 v3');

    // Проверяем связь
    const relations = await store.getRelations('entry-1');
    assert.ok(relations);
    assert.equal(relations.length, 1);
    assert.equal(relations[0].id, 'relation-1');

    // Проверяем, что старая история сохранена в legacyHistory
    const legacyHistory = await store.getLegacyHistory();
    assert.equal(legacyHistory.length, 2);
    assert.equal(legacyHistory[0].type, 'entry.created');

    // Проверяем, что новая история (hash-chain) пуста для v3 с type/payload событиями
    const history = await store.getHistory(undefined, { limit: 10 });
    assert.equal(history.length, 0, 'Для v3 с type/payload событиями новая история должна быть пустой');

    // Проверяем целостность
    const integrity = await store.verifyIntegrity();
    assert.ok(integrity.isValid);
    
    // В warnings должно быть сообщение о legacy истории
    assert.ok(integrity.warnings.some(w => w.includes('legacy-событий')));
});

test('Миграция v3 → v4 с современными событиями истории', async t => {
    // Сначала создадим v4 документ с современными событиями
    const { store: v4store, filePath } = await createStore(t);
    
    const entryA = await v4store.add({
        type: 'fact',
        content: 'Запись A с современной историей',
        source: 'Миграция'
    }, eventMetadata());
    
    const entryB = await v4store.add({
        type: 'fact',
        content: 'Запись B с современной историей',
        source: 'Миграция'
    }, eventMetadata());
    
    await v4store.link(
        entryA.id,
        entryB.id,
        'related',
        'Связь после миграции',
        eventMetadata()
    );
    
    // Прочитаем документ v4
    const v4Document = JSON.parse(await fs.readFile(filePath, 'utf8'));
    
    // Изменим версию на 3 для теста миграции
    v4Document.version = 3;
    
    // Сохраним как v3 документ
    const v3FilePath = filePath + '.v3';
    await fs.writeFile(v3FilePath, JSON.stringify(v4Document, null, 2), 'utf8');
    
    // Создадим новый store с v3 документом
    const store = new MemoryStore({ filePath: v3FilePath });
    await store.initialize();
    
    // Проверяем данные
    const loadedEntryA = await store.get(entryA.id);
    const loadedEntryB = await store.get(entryB.id);
    
    assert.ok(loadedEntryA);
    assert.ok(loadedEntryB);
    
    // Проверяем связь
    const relations = await store.getRelations(entryA.id);
    assert.ok(relations);
    assert.equal(relations.length, 1);
    
    // Проверяем историю - современные события v3 должны быть перенесены
    const history = await store.getHistory(undefined, { limit: 10 });
    assert.equal(history.length, 3, 'События v3 (2 created + 1 relation_created) должны быть перенесены в историю v4');
    
    // Проверяем, что legacyHistory пуста для современных событий
    const legacyHistory = await store.getLegacyHistory();
    assert.equal(legacyHistory.length, 0);
    
    // Проверяем целостность
    const integrity = await store.verifyIntegrity();
    assert.ok(integrity.isValid, `Ошибки целостности: ${JSON.stringify(integrity.errors, null, 2)}`);
    
    // Убираем временный файл
    await fs.unlink(v3FilePath);
});

test('Миграция v3 → v4 со смешанной историей отклоняется', async t => {
    const { store, filePath } = await createStore(t, {
        initialize: false
    });

    // Создаём v3 документ со смешанной историей (type/payload и operation)
    const v3Document = {
        version: 3,
        entries: [
            {
                id: 'entry-mixed',
                type: 'fact',
                content: 'Запись со смешанной историей',
                source: 'Тест',
                confidence: 'unverified',
                createdAt: '2026-12-20T12:00:00.000Z',
                updatedAt: '2026-12-20T12:00:00.000Z'
            }
        ],
        relations: [],
        history: [
            {
                id: 'event-1',
                sequence: 1,
                type: 'entry.created',  // Старый формат
                entryId: 'entry-mixed',
                payload: { /* ... */ },
                createdAt: '2026-12-20T12:00:00.000Z',
                previousHash: '0'.repeat(64),
                hash: 'hash1'
            },
            {
                id: 'event-2',
                entryId: 'entry-mixed',
                operation: 'updated',  // Новый формат
                timestamp: '2026-12-20T12:01:00.000Z',
                actor: 'user',
                source: 'Тест',
                reason: 'Обновление',
                before: { /* ... */ },
                after: { /* ... */ },
                sequence: 2,
                previousHash: 'hash1',
                hash: 'hash2'
            }
        ]
    };

    await fs.writeFile(
        filePath,
        JSON.stringify(v3Document, null, 2),
        'utf8'
    );

    // Миграция должна завершиться ошибкой
    await assert.rejects(
        store.initialize(),
        /смешанные форматы событий/
    );
});

test('Связи создаются после миграции v3 → v4', async t => {
    const { store, filePath } = await createStore(t, {
        initialize: false
    });

    // Создаём чистый v3 документ без истории
    const v3Document = {
        version: 3,
        entries: [
            {
                id: 'migrated-entry-1',
                type: 'fact',
                content: 'Мигрированная запись 1',
                source: 'Миграция',
                confidence: 'unverified',
                createdAt: '2026-12-20T13:00:00.000Z',
                updatedAt: '2026-12-20T13:00:00.000Z'
            },
            {
                id: 'migrated-entry-2',
                type: 'fact',
                content: 'Мигрированная запись 2',
                source: 'Миграция',
                confidence: 'unverified',
                createdAt: '2026-12-20T13:01:00.000Z',
                updatedAt: '2026-12-20T13:01:00.000Z'
            }
        ],
        relations: [], // Пустые связи в v3
        history: [] // Пустая история
    };

    await fs.writeFile(
        filePath,
        JSON.stringify(v3Document, null, 2),
        'utf8'
    );

    await store.initialize();

    // Создаём связь после миграции
    const relation = await store.link(
        'migrated-entry-1',
        'migrated-entry-2',
        'related',
        'Создание связи после миграции',
        eventMetadata()
    );

    // Проверяем связь
    const relations = await store.getRelations('migrated-entry-1');
    assert.ok(relations);
    assert.equal(relations.length, 1);
    assert.equal(relations[0].id, relation.id);

    // Проверяем историю - должно быть событие relation_created
    const history = await store.getHistory(undefined, { limit: 10 });
    assert.equal(history.length, 1);
    assert.equal(history[0].operation, 'relation_created');
    assert.equal(history[0].entryId, null);

    // Проверяем целостность
    const integrity = await store.verifyIntegrity();
    assert.ok(integrity.isValid);
});

test('Каскадное удаление после миграции v3 → v4', async t => {
    const { store, filePath } = await createStore(t, {
        initialize: false
    });

    // Создаём v3 документ с записями и связями
    const v3Document = {
        version: 3,
        entries: [
            {
                id: 'migrated-for-deletion-1',
                type: 'fact',
                content: 'Запись для удаления после миграции',
                source: 'Миграция',
                confidence: 'unverified',
                createdAt: '2026-12-20T14:00:00.000Z',
                updatedAt: '2026-12-20T14:00:00.000Z'
            },
            {
                id: 'migrated-for-deletion-2',
                type: 'fact',
                content: 'Связанная запись',
                source: 'Миграция',
                confidence: 'unverified',
                createdAt: '2026-12-20T14:01:00.000Z',
                updatedAt: '2026-12-20T14:01:00.000Z'
            }
        ],
        relations: [
            {
                id: 'migrated-relation',
                fromId: 'migrated-for-deletion-1',
                toId: 'migrated-for-deletion-2',
                type: 'related',
                source: 'Миграция v3',
                createdAt: '2026-12-20T14:02:00.000Z'
            }
        ],
        history: [] // Пустая история в v3
    };

    await fs.writeFile(
        filePath,
        JSON.stringify(v3Document, null, 2),
        'utf8'
    );

    await store.initialize();

    // Удаляем запись - связь должна удалиться каскадно
    await store.delete(
        'migrated-for-deletion-1',
        eventMetadata({ reason: 'Удаление после миграции' })
    );

    // Проверяем результаты
    const deletedEntry = await store.get('migrated-for-deletion-1');
    assert.equal(deletedEntry, null);

    const remainingEntry = await store.get('migrated-for-deletion-2');
    assert.ok(remainingEntry);

    // Для удалённой записи getRelations возвращает null
    const relationsForDeleted = await store.getRelations('migrated-for-deletion-1');
    assert.equal(relationsForDeleted, null);

    // Проверяем историю
    const history = await store.getHistory(undefined, { limit: 10 });
    
    // Должны быть события: relation_created (неявное для мигрированной связи) и relation_deleted, deleted
    // Но так как в v3 не было истории для связи, то relation_created не создаётся
    
    // В истории должно быть только deleted событие для записи
    // relation_deleted не создаётся, потому что связь не была зафиксирована в истории v4
    
    const deletedEvents = history.filter(e => e.operation === 'deleted');
    assert.equal(deletedEvents.length, 1);
    assert.equal(deletedEvents[0].before.id, 'migrated-for-deletion-1');

    // Проверяем целостность
    const integrity = await store.verifyIntegrity();
    assert.ok(integrity.isValid, `Ошибки целостности: ${JSON.stringify(integrity.errors, null, 2)}`);
});

console.log('Тесты миграции с связями завершены');