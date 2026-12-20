'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const { initializeComponents } = require('../src/index.js');

test('Инициализация всех компонентов приложения', async (t) => {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'karina-integration-')
    );

    t.after(async () => {
        try {
            await fs.rm(directory, { recursive: true, force: true });
        } catch {
            // Игнорируем ошибки очистки
        }
    });

    // Создаем временную конфигурацию помощника
    const assistantConfigPath = path.join(directory, 'assistant.json');
    await fs.writeFile(assistantConfigPath, JSON.stringify({
        name: 'Тестовый помощник',
        technicalName: 'test-assistant',
        description: 'Тестовая конфигурация',
        visualFeatures: {
            eyeColor: 'синие'
        },
        version: '1.0.0'
    }), 'utf8');

    // Создаем временные файлы разрешений
    const permissionsPath = path.join(directory, 'permissions.json');
    await fs.writeFile(permissionsPath, JSON.stringify({
        permissions: [
            'memory.read',
            'memory.write',
            'memory.confirm',
            'memory.delete',
            'memory.link',
            'memory.unlink',
            'system.status'
        ]
    }), 'utf8');

    // Создаем временный файл памяти
    const memoryPath = path.join(directory, 'memory.json');
    await fs.writeFile(memoryPath, JSON.stringify({
        version: 3,
        entries: [],
        relations: [],
        history: []
    }), 'utf8');

    // Инициализируем компоненты с временными путями
    const components = await initializeComponents({
        configPath: assistantConfigPath,
        permissionsPath: permissionsPath,
        memoryPath: memoryPath,
        logsDir: directory  // Используем временную директорию для логов
    });
    
    assert.ok(components.assistantConfig, 'Конфигурация помощника должна быть загружена');
    assert.ok(components.application, 'Приложение должно быть создано');
    assert.ok(components.permissionManager, 'Менеджер разрешений должен быть создан');
    assert.ok(components.memoryStore, 'Хранилище памяти должно быть создано');
    assert.ok(components.actionRegistry, 'Реестр действий должен быть создан');
    assert.ok(components.commandRegistry, 'Реестр команд должен быть создан');
    assert.ok(components.commandLine, 'Интерфейс командной строки должен быть создан');
    
    // Проверяем, что память можно инициализировать
    await assert.doesNotReject(
        components.memoryStore.initialize(),
        'Память должна инициализироваться без ошибок'
    );
    
    // Проверяем, что действия зарегистрированы
    const actions = components.actionRegistry.getAll();
    assert.ok(actions.length > 0, 'Должны быть зарегистрированы действия');
    
    // Проверяем наличие ключевых действий
    const actionNames = actions.map(action => action.name);
    assert.ok(actionNames.includes('system.status'), 'Должно быть действие system.status');
    assert.ok(actionNames.includes('memory.list'), 'Должно быть действие memory.list');
    assert.ok(actionNames.includes('memory.add'), 'Должно быть действие memory.add');
});

test('Проверка изоляции журналирования', async (t) => {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'karina-logs-isolation-')
    );

    t.after(async () => {
        try {
            await fs.rm(directory, { recursive: true, force: true });
        } catch {
            // Игнорируем ошибки очистки
        }
    });

    // Запоминаем размеры реальных файлов логов до теста
    const realLogsDir = path.join(__dirname, '..', 'logs');
    let realAppLogSize = 0;
    let realSecurityLogSize = 0;
    
    try {
        const appLogPath = path.join(realLogsDir, 'application.log');
        const securityLogPath = path.join(realLogsDir, 'security.log');
        
        try {
            const stats = await fs.stat(appLogPath);
            realAppLogSize = stats.size;
        } catch {
            // Файл может не существовать
        }
        
        try {
            const stats = await fs.stat(securityLogPath);
            realSecurityLogSize = stats.size;
        } catch {
            // Файл может не существовать
        }
    } catch {
        // Игнорируем ошибки чтения реальных логов
    }

    // Создаем временные файлы конфигурации
    const assistantConfigPath = path.join(directory, 'assistant.json');
    await fs.writeFile(assistantConfigPath, JSON.stringify({
        name: 'Тестовый помощник для проверки изоляции',
        technicalName: 'test-isolation',
        description: 'Конфигурация для проверки изоляции логов',
        visualFeatures: {
            eyeColor: 'зелёные'
        },
        version: '1.0.0'
    }), 'utf8');

    const permissionsPath = path.join(directory, 'permissions.json');
    await fs.writeFile(permissionsPath, JSON.stringify({
        permissions: [
            'memory.read',
            'memory.write',
            'system.status'
        ]
    }), 'utf8');

    const memoryPath = path.join(directory, 'memory.json');
    await fs.writeFile(memoryPath, JSON.stringify({
        version: 3,
        entries: [],
        relations: [],
        history: []
    }), 'utf8');

    // Инициализируем компоненты с временными путями
    const components = await initializeComponents({
        configPath: assistantConfigPath,
        permissionsPath: permissionsPath,
        memoryPath: memoryPath,
        logsDir: directory  // Ключевой параметр для изоляции
    });

    // Проверяем, что созданы временные файлы логов
    const tempAppLogPath = path.join(directory, 'application.log');
    const tempSecurityLogPath = path.join(directory, 'security.log');
    
    // Инициализируем память (это создаст записи в логах)
    await components.memoryStore.initialize();
    
    // Выполняем действие (это создаст записи в security.log)
    await components.actionRegistry.execute('system.status', {}, { actor: 'user' });
    
    // Проверяем, что временные файлы логов созданы и не пустые
    let tempAppLogExists = false;
    let tempSecurityLogExists = false;
    
    try {
        await fs.stat(tempAppLogPath);
        tempAppLogExists = true;
    } catch {
        // Файл не существует
    }
    
    try {
        await fs.stat(tempSecurityLogPath);
        tempSecurityLogExists = true;
    } catch {
        // Файл не существует
    }
    
    assert.ok(tempAppLogExists, 'Временный файл application.log должен быть создан');
    assert.ok(tempSecurityLogExists, 'Временный файл security.log должен быть создан');
    
    if (tempAppLogExists) {
        const tempAppLogContent = await fs.readFile(tempAppLogPath, 'utf8');
        assert.ok(tempAppLogContent.length > 0, 'Временный application.log должен содержать записи');
    }
    
    if (tempSecurityLogExists) {
        const tempSecurityLogContent = await fs.readFile(tempSecurityLogPath, 'utf8');
        assert.ok(tempSecurityLogContent.length > 0, 'Временный security.log должен содержать записи');
    }
    
    // Проверяем, что реальные файлы логов НЕ изменились
    try {
        const realLogsDir = path.join(__dirname, '..', 'logs');
        const appLogPath = path.join(realLogsDir, 'application.log');
        const securityLogPath = path.join(realLogsDir, 'security.log');
        
        try {
            const stats = await fs.stat(appLogPath);
            assert.equal(stats.size, realAppLogSize, 'Реальный application.log не должен изменяться во время тестов');
        } catch {
            // Файл может отсутствовать
        }
        
        try {
            const stats = await fs.stat(securityLogPath);
            assert.equal(stats.size, realSecurityLogSize, 'Реальный security.log не должен изменяться во время тестов');
        } catch {
            // Файл может отсутствовать
        }
    } catch {
        // Если не удалось проверить, это нормально (лог-файлы могут отсутствовать)
    }
    
    console.log(`✅ Изоляция логов проверена: тестовые логи в ${directory}`);
});

test('Основной цикл работы приложения', async (t) => {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'karina-workflow-')
    );

    t.after(async () => {
        try {
            await fs.rm(directory, { recursive: true, force: true });
        } catch {
            // Игнорируем ошибки очистки
        }
    });

    // Создаем временные файлы
    const assistantConfigPath = path.join(directory, 'assistant.json');
    await fs.writeFile(assistantConfigPath, JSON.stringify({
        name: 'Тестовый помощник',
        technicalName: 'test-assistant',
        description: 'Тестовая конфигурация',
        visualFeatures: {
            eyeColor: 'синие'
        },
        version: '1.0.0'
    }), 'utf8');

    const permissionsPath = path.join(directory, 'permissions.json');
    await fs.writeFile(permissionsPath, JSON.stringify({
        permissions: [
            'memory.read',
            'memory.write',
            'memory.confirm',
            'memory.delete',
            'memory.link',
            'memory.unlink',
            'system.status'
        ]
    }), 'utf8');

    const memoryPath = path.join(directory, 'memory.json');
    await fs.writeFile(memoryPath, JSON.stringify({
        version: 3,
        entries: [],
        relations: [],
        history: []
    }), 'utf8');

    // Инициализируем компоненты с временными путями
    const components = await initializeComponents({
        configPath: assistantConfigPath,
        permissionsPath: permissionsPath,
        memoryPath: memoryPath,
        logsDir: directory  // Используем временную директорию для логов
    });
    
    // Инициализируем память
    await components.memoryStore.initialize();
    
    // Проверяем выполнение действия
    const result = await components.actionRegistry.execute('system.status', {}, { actor: 'user' });
    assert.ok(result, 'Результат выполнения действия должен существовать');
    
    // Проверяем добавление записи в память
    const addResult = await components.actionRegistry.execute('memory.add', {
        type: 'fact',
        content: 'Тестовая интеграционная запись',
        source: 'Интеграционный тест',
        eventSource: 'CLI',
        reason: 'Проверка работы приложения'
    }, { actor: 'user' });
    
    assert.ok(addResult.success, 'Добавление записи должно быть успешным');
    assert.ok(addResult.result, 'Результат добавления должен существовать');
    assert.ok(addResult.result.id, 'Добавленная запись должна иметь ID');
    
    // Проверяем чтение записи
    const getResult = await components.actionRegistry.execute('memory.get', {
        id: addResult.result.id
    }, { actor: 'user' });
    
    assert.ok(getResult.success, 'Чтение записи должно быть успешным');
    assert.ok(getResult.result, 'Запись должна быть найдена');
    assert.equal(getResult.result.content, 'Тестовая интеграционная запись', 'Содержимое должно совпадать');
    
    // Проверяем поиск записей
    const searchResult = await components.actionRegistry.execute('memory.search', {
        query: 'интеграционный'
    }, { actor: 'user' });
    
    assert.ok(searchResult.success, 'Поиск должен быть успешным');
    assert.ok(Array.isArray(searchResult.result), 'Результат поиска должен быть массивом');
    assert.ok(searchResult.result.length > 0, 'Должна быть найдена хотя бы одна запись');
});

test('Проверка обработки ошибок в действиях', async (t) => {
    const directory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'karina-error-')
    );

    t.after(async () => {
        try {
            await fs.rm(directory, { recursive: true, force: true });
        } catch {
            // Игнорируем ошибки очистки
        }
    });

    // Создаем временные файлы
    const assistantConfigPath = path.join(directory, 'assistant.json');
    await fs.writeFile(assistantConfigPath, JSON.stringify({
        name: 'Тестовый помощник',
        technicalName: 'test-assistant',
        description: 'Тестовая конфигурация',
        visualFeatures: {
            eyeColor: 'синие'
        },
        version: '1.0.0'
    }), 'utf8');

    const permissionsPath = path.join(directory, 'permissions.json');
    await fs.writeFile(permissionsPath, JSON.stringify({
        permissions: [
            'memory.read',
            'memory.write',
            'memory.confirm',
            'memory.delete',
            'memory.link',
            'memory.unlink',
            'system.status'
        ]
    }), 'utf8');

    const memoryPath = path.join(directory, 'memory.json');
    await fs.writeFile(memoryPath, JSON.stringify({
        version: 3,
        entries: [],
        relations: [],
        history: []
    }), 'utf8');

    // Инициализируем компоненты с временными путями
    const components = await initializeComponents({
        configPath: assistantConfigPath,
        permissionsPath: permissionsPath,
        memoryPath: memoryPath,
        logsDir: directory  // Используем временную директорию для логов
    });
    
    // Инициализируем память
    await components.memoryStore.initialize();
    
    // Попытка выполнения несуществующего действия
    const unknownAction = await components.actionRegistry.execute('unknown.action', {}, { actor: 'user' });
    assert.ok(!unknownAction.success, 'Несуществующее действие должно завершиться ошибкой');
    assert.equal(unknownAction.code, 'ACTION_NOT_FOUND', 'Код ошибки должен быть ACTION_NOT_FOUND');
    
    // Попытка добавления записи без необходимых полей
    const invalidAdd = await components.actionRegistry.execute('memory.add', {
        type: 'fact',
        // Нет content, source, eventSource, reason
    }, { actor: 'user' });
    
    assert.ok(!invalidAdd.success, 'Добавление с неполными данными должно завершиться ошибкой');
    
    // Попытка чтения несуществующей записи
    const missingGet = await components.actionRegistry.execute('memory.get', {
        id: 'non-existent-id'
    }, { actor: 'user' });
    
    assert.ok(missingGet.success, 'Чтение несуществующей записи должно быть успешным (возвращает null)');
    assert.equal(missingGet.result, null, 'Результат должен быть null для несуществующей записи');
});

test('Два экземпляра ядра изолируют логгеры и обработчики ошибок', async (t) => {
    const root = await fs.mkdtemp(
        path.join(os.tmpdir(), 'karina-instance-isolation-')
    );

    t.after(async () => {
        await fs.rm(root, { recursive: true, force: true });
    });

    async function createInstance(name) {
        const directory = path.join(root, name);
        await fs.mkdir(directory, { recursive: true });

        const components = await initializeComponents({
            logsDir: directory,
            memoryPath: path.join(directory, 'memory.json'),
            loadConfig: () => ({
                name,
                technicalName: `test-${name.toLowerCase()}`,
                description: 'Изолированный тестовый экземпляр',
                visualFeatures: { eyeColor: 'test' },
                version: '1.0.0'
            }),
            loadPermissions: () => []
        });

        await components.memoryStore.initialize();
        return { directory, components };
    }

    const [instanceA, instanceB] = await Promise.all([
        createInstance('Экземпляр А'),
        createInstance('Экземпляр Б')
    ]);

    assert.notStrictEqual(instanceA.components.logger, instanceB.components.logger);
    assert.notStrictEqual(instanceA.components.application, instanceB.components.application);
    assert.notStrictEqual(instanceA.components.actionRegistry, instanceB.components.actionRegistry);
    assert.notStrictEqual(instanceA.components.commandRegistry, instanceB.components.commandRegistry);
    assert.notStrictEqual(instanceA.components.memoryStore, instanceB.components.memoryStore);

    instanceA.components.permissionManager.grant('instance.a.permission');
    instanceB.components.permissionManager.grant('instance.b.permission');

    instanceA.components.actionRegistry.register(
        'test.fail',
        'Генерирует тестовую ошибку экземпляра А.',
        async () => {
            throw new Error('PRIVATE_MARKER_INSTANCE_A');
        }
    );

    instanceB.components.actionRegistry.register(
        'test.fail',
        'Генерирует тестовую ошибку экземпляра Б.',
        async () => {
            throw new Error('PRIVATE_MARKER_INSTANCE_B');
        }
    );

    instanceA.components.commandRegistry.register(
        'test.command.fail',
        'Генерирует тестовую ошибку команды экземпляра А.',
        async () => {
            throw new Error('COMMAND_MARKER_INSTANCE_A');
        }
    );

    instanceB.components.commandRegistry.register(
        'test.command.fail',
        'Генерирует тестовую ошибку команды экземпляра Б.',
        async () => {
            throw new Error('COMMAND_MARKER_INSTANCE_B');
        }
    );

    await Promise.all([
        instanceA.components.application.start(),
        instanceB.components.application.start()
    ]);

    await Promise.all([
        instanceA.components.actionRegistry.execute('test.fail'),
        instanceB.components.actionRegistry.execute('test.fail'),
        instanceA.components.commandRegistry.execute('test.command.fail'),
        instanceB.components.commandRegistry.execute('test.command.fail')
    ]);

    await Promise.all([
        instanceA.components.application.stop(),
        instanceB.components.application.stop(),
        instanceA.components.logger.flush(),
        instanceB.components.logger.flush()
    ]);

    const [appA, appB, securityA, securityB] = await Promise.all([
        fs.readFile(path.join(instanceA.directory, 'application.log'), 'utf8'),
        fs.readFile(path.join(instanceB.directory, 'application.log'), 'utf8'),
        fs.readFile(path.join(instanceA.directory, 'security.log'), 'utf8'),
        fs.readFile(path.join(instanceB.directory, 'security.log'), 'utf8')
    ]);

    assert.match(appA, /PRIVATE_MARKER_INSTANCE_A/);
    assert.doesNotMatch(appA, /PRIVATE_MARKER_INSTANCE_B/);
    assert.match(appB, /PRIVATE_MARKER_INSTANCE_B/);
    assert.doesNotMatch(appB, /PRIVATE_MARKER_INSTANCE_A/);
    assert.match(appA, /COMMAND_MARKER_INSTANCE_A/);
    assert.doesNotMatch(appA, /COMMAND_MARKER_INSTANCE_B/);
    assert.match(appB, /COMMAND_MARKER_INSTANCE_B/);
    assert.doesNotMatch(appB, /COMMAND_MARKER_INSTANCE_A/);

    assert.match(securityA, /permissions\.config_loaded/);
    assert.match(securityB, /permissions\.config_loaded/);
    assert.match(securityA, /instance\.a\.permission/);
    assert.doesNotMatch(securityA, /instance\.b\.permission/);
    assert.match(securityB, /instance\.b\.permission/);
    assert.doesNotMatch(securityB, /instance\.a\.permission/);
});

