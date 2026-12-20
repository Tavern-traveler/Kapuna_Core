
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
const WorkingMemoryStore = require('./memory/working-memory-store');
const KnowledgeEngine = require('./knowledge/knowledge-engine');
const MemoryRecallEngine = require('./knowledge/memory-recall-engine');
const KnowledgeContextBuilder = require('./knowledge/knowledge-context-builder');
const { loadAssistantConfig } = require('./config/assistant-config');
const { loadLLMConfig } = require('./config/llm-config');
const {
    LLMProviderRegistry,
    LLMClient,
    MockLLMProvider,
    OllamaProvider,
    OpenAICompatibleProvider,
    LLMToolProposalValidator,
    LLMToolApprovalGate,
    LLMConversationSession
} = require('./llm');
const createCliApprovalBridge = require('./llm/cli-approval-bridge');
const LLMToolRequestOrchestrator = require('./llm/tool-request-orchestrator');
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
        workingMemoryPath = null,
        logsDir = null,
        permissionsPath = null,
        // Trusted host-side permission catalogue; never model-controlled.
        permissionCatalog = undefined,
        // Функция загрузки конфигурации для подмены
        loadConfig = null,
        // Функция загрузки разрешений для подмены
        loadPermissions = null,
        // Конфигурация LLM загружается, но реальные провайдеры не подключаются.
        llmConfigPath = null,
        loadLLMConfiguration = null
    } = options;

    // Все зависимости принадлежат только этому экземпляру компонентов.
    let assistantConfig;
    let permissionManager;
    let memoryStore;
    let workingMemoryStore;
    let actionRegistry;
    let commandRegistry;
    let commandLine;
    let application;
    let logger;
    let securityLogger;
    let llmToolApprovalGate;
    let cliApprovalBridge;
    let llmToolRequestOrchestrator;
    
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
    const permissionCatalogOptions = permissionCatalog === undefined
        ? {}
        : { allowedPermissions: permissionCatalog };
    if (loadPermissions) {
        initialPermissions = loadPermissions();
    } else {
        initialPermissions = loadPermissionConfig(
            permissionsPath ?? undefined,
            permissionCatalogOptions
        );
    }

    // Записываем аудит безопасности только после инициализации логгера
    securityLogger.writeSecurityLog('permissions.config_loaded', {
        count: initialPermissions.length
    });

    // 4. Создаём менеджер разрешений.
    permissionManager = new PermissionManager(
        initialPermissions,
        securityLogger.writeSecurityLog,
        permissionCatalogOptions
    );

    // 5. Создаём хранилище памяти.
    const memoryStorePath = memoryPath || path.join(__dirname, '..', 'memory', 'store.json');
    memoryStore = new MemoryStore({
        filePath: memoryStorePath
    });
    const workingMemoryStorePath = workingMemoryPath || (memoryPath
        ? path.join(path.dirname(memoryPath), 'working-memory.json')
        : path.join(__dirname, '..', 'memory', 'working-memory.json'));
    workingMemoryStore = new WorkingMemoryStore({ filePath: workingMemoryStorePath });

    // 6. Создаём движок анализа знаний.
    const knowledgeEngine = new KnowledgeEngine({
        memory: memoryStore
    });

    // 7. Создаём построитель контекста знаний.
    const knowledgeContextBuilder = new KnowledgeContextBuilder();
    const memoryRecallEngine = new MemoryRecallEngine({ memory: memoryStore });

    // 8. Подготавливаем provider-independent LLM boundary.
    // По умолчанию интеграция отключена; mock, Ollama и OpenAI-compatible adapters
    // регистрируются без сетевых обращений. Реальный вызов требует явного opt-in в конфигурации.
    const llmConfig = loadLLMConfiguration
        ? await loadLLMConfiguration(llmConfigPath)
        : await loadLLMConfig(llmConfigPath);
    const llmProviderRegistry = new LLMProviderRegistry();
    llmProviderRegistry.register('mock', new MockLLMProvider());
    const ollamaConfig = llmConfig.providers.ollama ?? {};
    llmProviderRegistry.register('ollama', new OllamaProvider({
        model: ollamaConfig.model ?? null,
        baseUrl: ollamaConfig.baseUrl ?? OllamaProvider.DEFAULT_BASE_URL
    }));
    const openAIConfig = llmConfig.providers['openai-compatible'] ?? {};
    llmProviderRegistry.register('openai-compatible', new OpenAICompatibleProvider({
        model: openAIConfig.model ?? null,
        baseUrl: openAIConfig.baseUrl ?? OpenAICompatibleProvider.DEFAULT_BASE_URL,
        apiKeyEnv: openAIConfig.apiKeyEnv ?? null,
        maxTokensField: openAIConfig.maxTokensField ?? 'max_tokens'
    }));
    const llmClient = new LLMClient({
        config: llmConfig,
        registry: llmProviderRegistry
    });
    // Безопасная текстовая сессия: без инструментов, памяти и доступа к действиям.
    const llmConversationSession = new LLMConversationSession({ client: llmClient });

    // 9. Создаём реестр системных действий.
    actionRegistry = new ActionRegistry(
        permissionManager,
        {
            application,
            memory: memoryStore,
            workingMemory: workingMemoryStore,
            knowledge: knowledgeEngine,
            knowledgeContextBuilder,
            memoryRecall: memoryRecallEngine
        },
        { handleError: instanceErrorHandler }
    );

    // 10. Регистрируем базовые действия.
    registerCoreActions(actionRegistry);

    // 11. Создаём закрытый мост явного CLI-подтверждения для предложений модели.
    // Мост не передаётся LLM-клиенту или provider adapter.
    const proposalValidator = new LLMToolProposalValidator(actionRegistry);
    cliApprovalBridge = createCliApprovalBridge();
    llmToolApprovalGate = new LLMToolApprovalGate({
        validator: proposalValidator,
        actionRegistry,
        auditLogger: (event, details) =>
            securityLogger.writeSecurityLog(event, details),
        approvalAuthorizer: cliApprovalBridge.approvalAuthorizer
    });
    cliApprovalBridge.attach(llmToolApprovalGate);
    llmToolRequestOrchestrator = new LLMToolRequestOrchestrator({
        client: llmClient,
        actionRegistry,
        approvalGate: llmToolApprovalGate,
        // Narrow read-only allowlist. Write/delete actions are not advertised.
        allowedActions: [
            'memory.recall',
            'memory.search',
            'memory.list',
            'memory.get',
            'working-memory.list',
            'knowledge.context'
        ]
    });

    // 12. Создаём диспетчер команд.
    commandRegistry = new CommandRegistry(permissionManager, {
        handleError: instanceErrorHandler
    });

    registerCoreCommands(
        commandRegistry,
        permissionManager,
        actionRegistry,
        cliApprovalBridge,
        llmConversationSession,
        llmToolRequestOrchestrator
    );

    // 13. Создаём интерфейс командной строки.
    commandLine = new CommandLine(application, commandRegistry);

    return {
        assistantConfig,
        llmConfig,
        llmProviderRegistry,
        llmClient,
        llmConversationSession,
        llmToolRequestOrchestrator,
        // Gate and CLI approval bridge remain private; only the narrow
        // read-only request orchestrator is exposed to trusted host code.
        application,
        permissionManager,
        memoryStore,
        workingMemoryStore,
        actionRegistry,
        commandRegistry,
        commandLine,
        logger,           // Экспортируем логгер
        securityLogger    // Экспортируем securityLogger
    };
}

function parseStartupOptions(args = []) {
    if (!Array.isArray(args)) throw new TypeError('Аргументы запуска должны быть массивом.');
    let llmConfigPath = null;
    for (let index = 0; index < args.length; index += 1) {
        const argument = args[index];
        if (typeof argument !== 'string') throw new TypeError('Аргумент запуска должен быть строкой.');
        if (argument === '--llm-config') {
            if (llmConfigPath !== null || typeof args[index + 1] !== 'string' || args[index + 1].trim() === '') {
                throw new Error('Использование: --llm-config <путь-к-json>');
            }
            llmConfigPath = path.resolve(args[index + 1]);
            index += 1;
            continue;
        }
        if (argument.startsWith('--llm-config=')) {
            if (llmConfigPath !== null || argument.slice('--llm-config='.length).trim() === '') {
                throw new Error('Использование: --llm-config <путь-к-json>');
            }
            llmConfigPath = path.resolve(argument.slice('--llm-config='.length));
            continue;
        }
        throw new Error(`Неизвестный аргумент запуска: ${argument}`);
    }
    return { llmConfigPath };
}

async function main(argv = process.argv.slice(2)) {
    let components = null;
    try {
        // Инициализируем все компоненты; LLM config override requires an explicit CLI argument.
        components = await initializeComponents(parseStartupOptions(argv));
        
        // Проверяем и загружаем память до запуска ядра.
        await components.memoryStore.initialize();
        await components.workingMemoryStore.initialize();

        await safeLog(
            components.logger,
            'info',
            'Хранилище памяти успешно инициализировано.'
        );

        await safeLog(
            components.logger,
            'info',
            'Краткосрочная рабочая память успешно инициализирована.'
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
    initializeComponents,
    parseStartupOptions
};

// Запускаем приложение только если файл выполняется напрямую
if (require.main === module) {
    main();
}





