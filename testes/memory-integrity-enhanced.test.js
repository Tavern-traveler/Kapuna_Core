'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const MemoryStore = require('../src/memory/memory-store');

const TEST_METADATA = {
    actor: 'system',
    source: 'memory-integrity-test',
    reason: 'Проверка целостности памяти'
};

test('Проверка целостности пустого хранилища', async (t) => {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'karina-memory-')
    );

    const store = new MemoryStore({
        filePath: path.join(directory, 'store.json')
    });

    t.after(async () => {
        try {
            await fs.rm(directory, { recursive: true, force: true });
        } catch {
            // Игнорируем ошибки очистки
        }
    });

    await store.initialize();

    const integrity = await store.verifyIntegrity();

    assert.ok(integrity.isValid, 'Пустое хранилище должно быть корректным');
    assert.deepEqual(integrity.errors, []);
    assert.deepEqual(integrity.statistics, {
        entries: 0,
        relations: 0,
        historyEvents: 0,
        legacyHistoryEvents: 0,
        baselineEntries: 0,
        baselineRelations: 0,
        uniqueEntryIds: 0,
        uniqueRelationIds: 0
    });
});

test('Проверка целостности после добавления записей', async (t) => {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'karina-memory-')
    );

    const store = new MemoryStore({
        filePath: path.join(directory, 'store.json')
    });

    t.after(async () => {
        try {
            await fs.rm(directory, { recursive: true, force: true });
        } catch {
            // Игнорируем ошибки очистки
        }
    });

    await store.initialize();

    // Добавляем несколько записей
    const entry1 = await store.add({
        type: 'fact',
        content: 'Тестовая запись 1',
        source: 'test'
    }, TEST_METADATA);

    const entry2 = await store.add({
        type: 'fact',
        content: 'Тестовая запись 2',
        source: 'test'
    }, TEST_METADATA);

    const integrity = await store.verifyIntegrity();

    assert.ok(integrity.isValid, 'Хранилище с записями должно быть корректным');
    assert.deepEqual(integrity.errors, []);
    assert.equal(integrity.statistics.entries, 2);
    assert.equal(integrity.statistics.historyEvents, 2); // 2 события created
});

test('Проверка целостности после создания связи', async (t) => {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'karina-memory-')
    );

    const store = new MemoryStore({
        filePath: path.join(directory, 'store.json')
    });

    t.after(async () => {
        try {
            await fs.rm(directory, { recursive: true, force: true });
        } catch {
            // Игнорируем ошибки очистки
        }
    });

    await store.initialize();

    // Добавляем записи
    const entry1 = await store.add({
        type: 'fact',
        content: 'Запись для связи 1',
        source: 'test'
    }, TEST_METADATA);

    const entry2 = await store.add({
        type: 'fact',
        content: 'Запись для связи 2',
        source: 'test'
    }, TEST_METADATA);

    // Создаём связь
    const relation = await store.link(
        entry1.id,
        entry2.id,
        'related',
        'test-relation',
        TEST_METADATA
    );

    const integrity = await store.verifyIntegrity();

    assert.ok(integrity.isValid, 'Хранилище со связью должно быть корректным');
    assert.deepEqual(integrity.errors, []);
    assert.equal(integrity.statistics.entries, 2);
    assert.equal(integrity.statistics.relations, 1);
    assert.equal(integrity.statistics.historyEvents, 3); // 2 created + 1 relation_created
});

test('Проверка целостности после обновления записи', async (t) => {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'karina-memory-')
    );

    const store = new MemoryStore({
        filePath: path.join(directory, 'store.json')
    });

    t.after(async () => {
        try {
            await fs.rm(directory, { recursive: true, force: true });
        } catch {
            // Игнорируем ошибки очистки
        }
    });

    await store.initialize();

    // Добавляем запись
    const entry = await store.add({
        type: 'fact',
        content: 'Исходное содержание',
        source: 'test'
    }, TEST_METADATA);

    // Обновляем запись
    const updated = await store.update(entry.id, {
        content: 'Обновлённое содержание'
    }, TEST_METADATA);

    const integrity = await store.verifyIntegrity();

    assert.ok(integrity.isValid, 'Хранилище после обновления должно быть корректным');
    assert.deepEqual(integrity.errors, []);
    assert.equal(integrity.statistics.entries, 1);
    assert.equal(integrity.statistics.historyEvents, 2); // created + updated
});

test('Проверка целостности после подтверждения записи', async (t) => {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'karina-memory-')
    );

    const store = new MemoryStore({
        filePath: path.join(directory, 'store.json')
    });

    t.after(async () => {
        try {
            await fs.rm(directory, { recursive: true, force: true });
        } catch {
            // Игнорируем ошибки очистки
        }
    });

    await store.initialize();

    // Добавляем запись
    const entry = await store.add({
        type: 'fact',
        content: 'Запись для подтверждения',
        source: 'test'
    }, TEST_METADATA);

    // Подтверждаем запись
    const confirmed = await store.confirm(entry.id, TEST_METADATA);

    const integrity = await store.verifyIntegrity();

    assert.ok(integrity.isValid, 'Хранилище после подтверждения должно быть корректным');
    assert.deepEqual(integrity.errors, []);
    assert.equal(integrity.statistics.entries, 1);
    assert.equal(integrity.statistics.historyEvents, 2); // created + confirmed
});

test('Проверка целостности после удаления записи', async (t) => {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'karina-memory-')
    );

    const store = new MemoryStore({
        filePath: path.join(directory, 'store.json')
    });

    t.after(async () => {
        try {
            await fs.rm(directory, { recursive: true, force: true });
        } catch {
            // Игнорируем ошибки очистки
        }
    });

    await store.initialize();

    // Добавляем запись
    const entry = await store.add({
        type: 'fact',
        content: 'Запись для удаления',
        source: 'test'
    }, TEST_METADATA);

    // Удаляем запись
    const deleted = await store.delete(entry.id, TEST_METADATA);

    const integrity = await store.verifyIntegrity();

    assert.ok(integrity.isValid, 'Хранилище после удаления должно быть корректным');
    assert.deepEqual(integrity.errors, []);
    assert.equal(integrity.statistics.entries, 0);
    assert.equal(integrity.statistics.historyEvents, 2); // created + deleted
});

test('Обнаружение нарушения целостности истории', async (t) => {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'karina-memory-')
    );

    const storePath = path.join(directory, 'store.json');
    const store = new MemoryStore({
        filePath: storePath
    });

    t.after(async () => {
        try {
            await fs.rm(directory, { recursive: true, force: true });
        } catch {
            // Игнорируем ошибки очистки
        }
    });

    await store.initialize();

    // Добавляем запись
    const entry = await store.add({
        type: 'fact',
        content: 'Тестовая запись',
        source: 'test'
    }, TEST_METADATA);

    // Вручную портим файл хранилища
    const rawData = await fs.readFile(storePath, 'utf8');
    const data = JSON.parse(rawData);
    
    // Нарушаем хеш+цепочку
    if (data.history.length > 0) {
        // Устанавливаем хеш правильного формата (64 шестнадцатеричных символа),
        // но с неправильным значением, чтобы сработала проверка соответствия хеша
        data.history[0].hash = 'a'.repeat(64);
    }
    
    await fs.writeFile(storePath, JSON.stringify(data, null, 2), 'utf8');

    // Создаём новый экземпляр хранилища с испорченным файлом
    const corruptedStore = new MemoryStore({
        filePath: storePath
    });

    // Инициализация должна обнаружить нарушение целостности
    await assert.rejects(
        () => corruptedStore.initialize(),
        {
            name: 'Error',
            message: /Проверка хеша истории не пройдена/
        }
    );
});

test('Обнаружение дублирующихся ID записей', async (t) => {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'karina-memory-')
    );

    const storePath = path.join(directory, 'store.json');
    
    // Создаём хранилище с дублирующимися ID
    const corruptedData = {
        version: 3,
        entries: [
            {
                id: 'duplicate-id',
                type: 'fact',
                content: 'Запись 1',
                source: 'test',
                confidence: 'unverified',
                createdAt: '2026-12-18T15:00:00.000Z',
                updatedAt: '2026-12-18T15:00:00.000Z'
            },
            {
                id: 'duplicate-id', // Дублирующийся ID
                type: 'fact',
                content: 'Запись 2',
                source: 'test',
                confidence: 'unverified',
                createdAt: '2026-12-18T15:01:00.000Z',
                updatedAt: '2026-12-18T15:01:00.000Z'
            }
        ],
        relations: [],
        history: []
    };

    await fs.writeFile(storePath, JSON.stringify(corruptedData, null, 2), 'utf8');

    const corruptedStore = new MemoryStore({
        filePath: storePath
    });

    t.after(async () => {
        try {
            await fs.rm(directory, { recursive: true, force: true });
        } catch {
            // Игнорируем ошибки очистки
        }
    });

    // Инициализация должна обнаружить дублирующиеся ID
    await assert.rejects(
        () => corruptedStore.initialize(),
        {
            name: 'Error',
            message: /Повторяющийся ID записи/
        }
    );
});

test('Обнаружение связи с несуществующей записью', async (t) => {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'karina-memory-')
    );

    const storePath = path.join(directory, 'store.json');
    
    // Создаём хранилище с некорректной связью
    const corruptedData = {
        version: 3,
        entries: [
            {
                id: 'existing-entry',
                type: 'fact',
                content: 'Существующая запись',
                source: 'test',
                confidence: 'unverified',
                createdAt: '2026-12-18T15:00:00.000Z',
                updatedAt: '2026-12-18T15:00:00.000Z'
            }
        ],
        relations: [
            {
                id: 'bad-relation',
                fromId: 'existing-entry',
                toId: 'non-existent-entry', // Ссылка на несуществующую запись
                type: 'related',
                source: 'test',
                createdAt: '2026-12-18T15:01:00.000Z'
            }
        ],
        history: []
    };

    await fs.writeFile(storePath, JSON.stringify(corruptedData, null, 2), 'utf8');

    const corruptedStore = new MemoryStore({
        filePath: storePath
    });

    t.after(async () => {
        try {
            await fs.rm(directory, { recursive: true, force: true });
        } catch {
            // Игнорируем ошибки очистки
        }
    });

    // Инициализация должна обнаружить некорректную связь
    await assert.rejects(
        () => corruptedStore.initialize(),
        {
            name: 'Error',
            message: /Связь.*ссылается на отсутствующую запись/
        }
    );
});

test('Проверка восстановления после ошибки записи', async (t) => {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'karina-memory-')
    );

    const store = new MemoryStore({
        filePath: path.join(directory, 'store.json')
    });

    t.after(async () => {
        try {
            await fs.rm(directory, { recursive: true, force: true });
        } catch {
            // Игнорируем ошибки очистки
        }
    });

    await store.initialize();

    // Выполняем несколько операций
    const entry1 = await store.add({
        type: 'fact',
        content: 'Запись 1',
        source: 'test'
    }, TEST_METADATA);

    const entry2 = await store.add({
        type: 'fact',
        content: 'Запись 2',
        source: 'test'
    }, TEST_METADATA);

    await store.link(
        entry1.id,
        entry2.id,
        'related',
        'test-relation',
        TEST_METADATA
    );

    await store.confirm(entry1.id, TEST_METADATA);

    // Проверяем целостность
    const integrity = await store.verifyIntegrity();
    assert.ok(integrity.isValid, 'Хранилище должно оставаться корректным после нескольких операций');
    
    // Проверяем статистику
    assert.equal(integrity.statistics.entries, 2);
    assert.equal(integrity.statistics.relations, 1);
    assert.equal(integrity.statistics.historyEvents, 4); // 2 created + 1 relation_created + 1 confirmed
});

test('Проверка целостности после удаления связи', async (t) => {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'karina-memory-')
    );
    const store = new MemoryStore({
        filePath: path.join(directory, 'store.json')
    });
    t.after(async () => {
        await fs.rm(directory, { recursive: true, force: true });
    });

    await store.initialize();
    const first = await store.add({
        type: 'fact', content: 'Первая запись', source: 'test'
    }, TEST_METADATA);
    const second = await store.add({
        type: 'fact', content: 'Вторая запись', source: 'test'
    }, TEST_METADATA);
    const relation = await store.link(
        first.id, second.id, 'related', 'test', TEST_METADATA
    );

    await store.unlink(relation.id, TEST_METADATA);

    const integrity = await store.verifyIntegrity();
    assert.equal(integrity.isValid, true, integrity.errors.join('\n'));
    assert.equal(integrity.statistics.relations, 0);
    assert.equal(integrity.statistics.historyEvents, 4);
});

test('Удаление записи фиксирует удаление связанных отношений в истории', async (t) => {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'karina-memory-')
    );
    const store = new MemoryStore({
        filePath: path.join(directory, 'store.json')
    });
    t.after(async () => {
        await fs.rm(directory, { recursive: true, force: true });
    });

    await store.initialize();
    const first = await store.add({
        type: 'fact', content: 'Первая запись', source: 'test'
    }, TEST_METADATA);
    const second = await store.add({
        type: 'fact', content: 'Вторая запись', source: 'test'
    }, TEST_METADATA);
    const relation = await store.link(
        first.id, second.id, 'related', 'test', TEST_METADATA
    );

    await store.delete(first.id, TEST_METADATA);

    const history = await store.getHistory();
    assert.deepEqual(
        history.map(event => event.operation),
        ['deleted', 'relation_deleted', 'relation_created', 'created', 'created']
    );
    assert.equal(history[1].before.id, relation.id);

    const integrity = await store.verifyIntegrity();
    assert.equal(integrity.isValid, true, integrity.errors.join('\n'));
    assert.equal(integrity.statistics.entries, 1);
    assert.equal(integrity.statistics.relations, 0);
    assert.equal(integrity.statistics.historyEvents, 5);
});
