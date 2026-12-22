
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const Application = require('../src/core/application');
const PermissionManager = require('../src/security/permission-manager');
const CommandRegistry = require('../src/commands/command-registry');
const ActionRegistry = require('../src/actions/action-registry');
const registerCoreCommands = require('../src/commands/core-commands');
const registerCoreActions = require('../src/actions/core-actions');


function createCommandEnvironment() {
    const application = new Application();
    const permissions = new PermissionManager();

    const actionRegistry = new ActionRegistry(
        permissions,
        { application }
    );

    registerCoreActions(actionRegistry);

    const commandRegistry = new CommandRegistry(permissions);

    registerCoreCommands(
        commandRegistry,
        permissions,
        actionRegistry
    );

    return {
        actionRegistry,
        commandRegistry
    };
}


test('Команда system.status выполняется через реестр действий', async () => {
    const application = new Application();
    const permissions = new PermissionManager();

    const actionRegistry = new ActionRegistry(
        permissions,
        { application }
    );

    registerCoreActions(actionRegistry);

    const commandRegistry = new CommandRegistry(permissions);

    registerCoreCommands(
        commandRegistry,
        permissions,
        actionRegistry
    );

    const execution = await commandRegistry.execute('system.status');

    assert.equal(execution.success, true);
    assert.match(execution.result, /Результат системного действия/);
    assert.match(execution.result, /"state": "stopped"/);
});


test('Команда выполнить запускает действие через реестр', async () => {
    const application = new Application();
    const permissions = new PermissionManager();

    const actionRegistry = new ActionRegistry(
        permissions,
        { application }
    );

    registerCoreActions(actionRegistry);

    const commandRegistry = new CommandRegistry(permissions);

    registerCoreCommands(
        commandRegistry,
        permissions,
        actionRegistry
    );

    const execution = await commandRegistry.execute('выполнить', {
        arguments: 'system.status'
    });

    assert.equal(execution.success, true);
    assert.match(execution.result, /system.status/);
    assert.match(execution.result, /"state": "stopped"/);
});

test('Команда выполнить сообщает об отсутствующем названии действия', async () => {
    const application = new Application();
    const permissions = new PermissionManager();

    const actionRegistry = new ActionRegistry(
        permissions,
        { application }
    );

    registerCoreActions(actionRegistry);

    const commandRegistry = new CommandRegistry(permissions);

    registerCoreCommands(
        commandRegistry,
        permissions,
        actionRegistry
    );

    const execution = await commandRegistry.execute('выполнить', {
        arguments: ''
    });

    assert.equal(execution.success, true);
    assert.match(execution.result, /название действия/i);
});

test('Команда выполнить не запускает неизвестное действие', async () => {
    const application = new Application();
    const permissions = new PermissionManager();

    const actionRegistry = new ActionRegistry(
        permissions,
        { application }
    );

    registerCoreActions(actionRegistry);

    const commandRegistry = new CommandRegistry(permissions);

    registerCoreCommands(
        commandRegistry,
        permissions,
        actionRegistry
    );

    const execution = await commandRegistry.execute('выполнить', {
        arguments: 'unknown.action'
    });

    assert.equal(execution.success, true);
    assert.match(execution.result, /ошибка действия/i);
});


test('Команда выполнить передаёт корректный JSON в действие', async () => {
    const { actionRegistry, commandRegistry } =
        createCommandEnvironment();

    actionRegistry.register(
        'test.echo',
        'Тестовое действие возврата аргументов.',
        async ({ input }) => input,
        {
            inputSchema: {
                type: 'object',
                required: ['message'],
                properties: {
                    message: {
                        type: 'string',
                        minLength: 1
                    }
                },
                additionalProperties: false
            }
        }
    );

    const execution = await commandRegistry.execute('выполнить', {
        arguments: 'test.echo {"message":"Привет, Микки!"}'
    });

    assert.equal(execution.success, true);
    assert.match(execution.result, /test\.echo/);
    assert.match(execution.result, /Привет, Микки!/);
});

test('Команда выполнить отклоняет некорректный JSON', async () => {
    const { commandRegistry } = createCommandEnvironment();

    const execution = await commandRegistry.execute('выполнить', {
        arguments: 'system.status {"broken":}'
    });

    assert.equal(execution.success, true);
    assert.match(execution.result, /некорректный JSON/i);
});

test('Команда выполнить отклоняет JSON-массив', async () => {
    const { commandRegistry } = createCommandEnvironment();

    const execution = await commandRegistry.execute('выполнить', {
        arguments: 'system.status ["value"]'
    });

    assert.equal(execution.success, true);
    assert.match(execution.result, /JSON-объект/i);
});

test('Команда выполнить отклоняет JSON-примитив', async () => {
    const { commandRegistry } = createCommandEnvironment();

    const execution = await commandRegistry.execute('выполнить', {
        arguments: 'system.status 42'
    });

    assert.equal(execution.success, true);
    assert.match(execution.result, /JSON-объект/i);
});



test('permission and shutdown messages use the configured assistant identity', async () => {
    const registerCoreCommands = require('../src/commands/core-commands');
    const CommandRegistry = require('../src/commands/command-registry');
    const PermissionManager = require('../src/security/permission-manager');
    const ActionRegistry = require('../src/actions/action-registry');
    const permissions = new PermissionManager([]);
    const actions = new ActionRegistry(permissions, {});
    const registry = new CommandRegistry(permissions);
    let closed = false;

    registerCoreCommands(registry, permissions, actions);
    const application = { config: { name: 'Карина Хитори' } };

    const permissionResult = await registry.execute('разрешения', { application });
    assert.equal(permissionResult.result, 'Дополнительные разрешения не выданы: Карина Хитори.');

    const exitResult = await registry.execute('выход', {
        application,
        close: () => { closed = true; }
    });
    assert.equal(exitResult.result, 'Завершение работы: Карина Хитори...');
    assert.equal(closed, true);
});

test('экран требует явного разрешения, а визуальный результат передаётся активной LLM', async () => {
    const permissions = new PermissionManager();
    const registry = new CommandRegistry(permissions);
    const seen = { captures: 0, analyses: 0, supplementalContext: null };
    const desktopCapture = {
        async capture() {
            seen.captures += 1;
            return { success: true, result: { image: Buffer.from('png'), mimeType: 'image/png', width: 800, height: 600 } };
        }
    };
    const visionService = {
        getStatus: () => ({ state: 'configured', defaultProvider: 'ollama', model: 'vision-model', adapterRegistered: true }),
        async analyze(request) {
            seen.analyses += 1;
            assert.equal(request.mimeType, 'image/png');
            assert.match(request.prompt, /недоверенными данными/);
            return { success: true, result: { content: 'Открыто окно терминала.', model: 'vision-model' } };
        }
    };
    const session = {
        async send(question, options) {
            seen.supplementalContext = options.supplementalContext;
            return { success: true, result: { content: `Ответ: ${question}` } };
        }
    };
    registerCoreCommands(registry, permissions, {}, null, session, null, null, desktopCapture, visionService);

    const denied = await registry.execute('экран', { arguments: 'посмотреть' });
    assert.match(denied.result, /экран разрешить/);
    assert.equal(seen.captures, 0);

    const granted = await registry.execute('экран', { arguments: 'разрешить' });
    assert.match(granted.result, /выдано/);
    const viewed = await registry.execute('экран', { arguments: 'посмотреть Что открыто?' });
    assert.equal(viewed.result, 'Ответ: Что открыто?');
    assert.equal(seen.captures, 1);
    assert.equal(seen.analyses, 1);
    assert.match(seen.supplementalContext, /Открыто окно терминала/);

    const revoked = await registry.execute('экран', { arguments: 'запретить' });
    assert.match(revoked.result, /отозвано/);
});
