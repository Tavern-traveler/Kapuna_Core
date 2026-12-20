
'use strict';

const Application = require('./core/application');
const CommandLine = require('./core/command-line');
const securityLoggerModule = require('./security/security-logger');
const { createErrorHandler } = require('./core/error-handler');
const PermissionManager = require('./security/permission-manager');
const loadPermissionConfig = require('./security/permission-config');
const CommandRegistry = require('./commands/command-registry');
const registerCoreCommands = require('./commands/core-commands');
const ActionRegistry = require('./actions/action-registry');
const registerCoreActions = require('./actions/core-actions');
const MemoryStore = require('./memory/memory-store');
const KnowledgeEngine = require('./knowledge/knowledge-engine');
const KnowledgeContextBuilder = require('./knowledge/knowledge-context-builder');
const { loadAssistantConfig } = require('./config/assistant-config');
const path = require('node:path');

// Ошибка журналирования не должна нарушать работу приложения.
async function safeLog(logger, level, message, details = null) {
    try {
        if (logger) {
            await logger[level](message, details);
        }
    } catch {
        // Ошибка записи не должна прерывать работу приложения.
    }
}

async function initializeComponents(options = {}) {
    const {
        // Конфигурация путей для тестов
        configPath = null,
        memoryPath = null,
        logsDir = null,
        permissionsPath = null,
        // Функция загрузки конфигурации для подмены
        loadConfig = null,
        // Функция загрузки разрешений для подмены
        loadPermissions = null
    } = options;

    // Все зависимости принадлежат только этому экземпляру компонентов.
    let assistantConfig;
    let permissionManager;
    let memoryStore;
    let actionRegistry;
    let commandRegistry;
    let commandLine;
    let application;
    let logger;
    let securityLogger;
    
    // Инициализируем логгеры с учетом logsDir
    const loggerModule = require('./core/logger');
    
    if (logsDir) {
        // Используем временные пути для изоляции
        logger = loggerModule.createLogger({ 
            logFile: path.join(logsDir, 'application.log') 
        });
        
        // Создаем обертку для securityLogger с изолированным путем
        securityLogger = {
            writeSecurityLog: (event, details) => {
                securityLoggerModule.writeSecurityLog(
                    event, 
                    details, 
                    path.join(logsDir, 'security.log')
                );
            }
        };
    } else {
        // Даже при стандартных путях каждый экземпляр получает свои объекты.
        logger = loggerModule.createLogger();
        securityLogger = {
            writeSecurityLog: (event, details) =>
                securityLoggerModule.writeSecurityLog(event, details)
        };
    }
    
    const instanceErrorHandler = createErrorHandler(logger);
    
    // 1. Загружаем конфигурацию помощника
    if (loadConfig) {
        assistantConfig = loadConfig();
    } else {
        assistantConfig = await loadAssistantConfig(configPath);
    }
    
    await safeLog(
        logger,
        'info',
        `Загружена конфигурация помощника: ${assistantConfig.name}`
    );

    // 2. Создаём ядро приложения
    application = new Application(assistantConfig, { logger });

    // 3. Загружаем конфигурацию разрешений.
    let initialPermissions;
    if (loadPermissions) {
        initialPermissions = loadPermissions();
    } else {
        initialPermissions = loadPermissionConfig(permissionsPath);
    }

    // Записываем аудит безопасности только после инициализации логгера
    securityLogger.writeSecurityLog('permissions.config_loaded', {
        count: initialPermissions.length
    });

    // 4. Создаём менеджер разрешений.
    permissionManager = new PermissionManager(
        initialPermissions,
        securityLogger.writeSecurityLog
    );

    // 5. Создаём хранилище памяти.
    const memoryStorePath = memoryPath || path.join(__dirname, '..', 'memory', 'store.json');
    memoryStore = new MemoryStore({
        filePath: memoryStorePath
    });

    // 6. Создаём движок анализа знаний.
    const knowledgeEngine = new KnowledgeEngine({
        memory: memoryStore
    });

    // 7. Создаём построитель контекста знаний.
    const knowledgeContextBuilder = new KnowledgeContextBuilder();

    // 8. Создаём реестр системных действий.
    actionRegistry = new ActionRegistry(
        permissionManager,
        {
            application,
            memory: memoryStore,
            knowledge: knowledgeEngine,
            knowledgeContextBuilder
        },
        { handleError: instanceErrorHandler }
    );

    // 9. Регистрируем базовые действия.
    registerCoreActions(actionRegistry);

    // 10. Создаём диспетчер команд.
    commandRegistry = new CommandRegistry(permissionManager, {
        handleError: instanceErrorHandler
    });

    registerCoreCommands(
        commandRegistry,
        permissionManager,
        actionRegistry
    );

    // 11. Создаём интерфейс командной строки.
    commandLine = new CommandLine(application, commandRegistry);

    return {
        assistantConfig,
        application,
        permissionManager,
        memoryStore,
        actionRegistry,
        commandRegistry,
        commandLine,
        logger,           // Экспортируем логгер
        securityLogger    // Экспортируем securityLogger
    };
}

async function main() {
    let components = null;
    try {
        // Инициализируем все компоненты
        components = await initializeComponents();
        
        // Проверяем и загружаем память до запуска ядра.
        await components.memoryStore.initialize();

        await safeLog(
            components.logger,
            'info',
            'Хранилище памяти успешно инициализировано.'
        );

        await safeLog(
            components.logger,
            'info',
            `Зарегистрировано системных действий: ${components.actionRegistry.getAll().length}`
        );

        // Запускаем приложение
        await components.application.start();
        await components.commandLine.start();
    } catch (error) {
        if (components && components.logger) {
            await safeLog(
                components.logger,
                'error',
                'Критическая ошибка приложения.',
                error.stack
            );
        } else {
            console.error('Критическая ошибка приложения:', error);
        }

        process.exitCode = 1;
    } finally {
        try {
            if (components && components.application) {
                await components.application.stop();
            }
        } catch (error) {
            if (components && components.logger) {
                await safeLog(
                    components.logger,
                    'error',
                    'Ошибка при остановке ядра.',
                    error.stack
                );
            }

            process.exitCode = 1;
        }

        try {
            if (components && components.logger) {
                await components.logger.flush();
            }
        } catch {
            process.exitCode = 1;
        }
    }
}

// Экспортируем компоненты для тестов
module.exports = {
    main,
    initializeComponents
};

// Запускаем приложение только если файл выполняется напрямую
if (require.main === module) {
    main();
}





