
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

function createApprovalCommandEnvironment(initialProposals = []) {
    const permissions = new PermissionManager();
    const registry = new CommandRegistry(permissions);
    let pending = initialProposals.map(proposal => ({ ...proposal }));
    const approvedIds = [];
    const rejectedIds = [];

    const approvalControl = {
        listPending() {
            return pending.map(proposal => ({ ...proposal }));
        },
        async approveFromCli(proposalId) {
            approvedIds.push(proposalId);
            const proposal = pending.find(item => item.proposalId === proposalId);
            if (!proposal) return { success: false, code: 'LLM_TOOL_PROPOSAL_NOT_FOUND', message: 'Предложение не найдено.' };
            pending = pending.filter(item => item.proposalId !== proposalId);
            return { success: true, result: { action: proposal.name, result: { executed: true } } };
        },
        rejectFromCli(proposalId) {
            rejectedIds.push(proposalId);
            const proposal = pending.find(item => item.proposalId === proposalId);
            if (!proposal) return { success: false, code: 'LLM_TOOL_PROPOSAL_NOT_FOUND', message: 'Предложение не найдено.' };
            pending = pending.filter(item => item.proposalId !== proposalId);
            return { success: true, result: { proposalId, rejected: true } };
        }
    };

    registerCoreCommands(registry, permissions, {}, approvalControl);
    return {
        registry,
        approvedIds,
        rejectedIds,
        setPending(proposals) {
            pending = proposals.map(proposal => ({ ...proposal }));
        }
    };
}

function makePendingProposal(proposalId, name = 'memory.recall') {
    return {
        proposalId,
        name,
        permission: 'memory.read',
        arguments: { query: 'status' },
        expiresAt: '2026-12-24T12:00:00.000Z'
    };
}

test('предложения показывает 1-based индексы, полные ID, действие, аргументы, разрешение и срок', async () => {
    const firstId = '11111111-1111-4111-8111-111111111111';
    const secondId = '22222222-2222-4222-8222-222222222222';
    const { registry } = createApprovalCommandEnvironment([
        makePendingProposal(firstId),
        makePendingProposal(secondId, 'memory.search')
    ]);

    const listed = await registry.execute('предложения');

    assert.equal(listed.success, true);
    assert.match(listed.result, new RegExp('1\\. ID: ' + firstId));
    assert.match(listed.result, new RegExp('2\\. ID: ' + secondId));
    assert.match(listed.result, /Действие: memory\.recall/);
    assert.match(listed.result, /Аргументы: \{"query":"status"\}/);
    assert.match(listed.result, /Разрешение: memory\.read/);
    assert.match(listed.result, /Истекает: 2026-12-24T12:00:00\.000Z/);
});

test('подтвердить 1 передаёт точный ID первого предложения', async () => {
    const firstId = '11111111-1111-4111-8111-111111111111';
    const secondId = '22222222-2222-4222-8222-222222222222';
    const { registry, approvedIds } = createApprovalCommandEnvironment([
        makePendingProposal(firstId),
        makePendingProposal(secondId, 'memory.search')
    ]);

    await registry.execute('предложения');
    const result = await registry.execute('подтвердить', { arguments: '1' });

    assert.equal(result.success, true);
    assert.deepEqual(approvedIds, [firstId]);
    assert.match(result.result, /Подтверждённое действие/);
});

test('отклонить 1 отклоняет точное первое предложение', async () => {
    const firstId = '11111111-1111-4111-8111-111111111111';
    const secondId = '22222222-2222-4222-8222-222222222222';
    const { registry, rejectedIds } = createApprovalCommandEnvironment([
        makePendingProposal(firstId),
        makePendingProposal(secondId, 'memory.search')
    ]);

    await registry.execute('предложения');
    const result = await registry.execute('отклонить', { arguments: '1' });

    assert.equal(result.success, true);
    assert.deepEqual(rejectedIds, [firstId]);
    assert.match(result.result, new RegExp(firstId));
});

test('неизвестный или устаревший индекс завершается отказом без approve/reject', async () => {
    const firstId = '11111111-1111-4111-8111-111111111111';
    const environment = createApprovalCommandEnvironment([makePendingProposal(firstId)]);

    const unknown = await environment.registry.execute('подтвердить', { arguments: '1' });
    assert.equal(unknown.success, true);
    assert.match(unknown.result, /отсутствует в последнем списке/);
    assert.deepEqual(environment.approvedIds, []);

    await environment.registry.execute('предложения');
    environment.setPending([]);
    const expired = await environment.registry.execute('отклонить', { arguments: '1' });
    assert.equal(expired.success, true);
    assert.match(expired.result, /больше не ожидает решения/);
    assert.deepEqual(environment.rejectedIds, []);
});

test('полный UUID по-прежнему принимается командой подтвердить', async () => {
    const proposalId = '33333333-3333-4333-8333-333333333333';
    const { registry, approvedIds } = createApprovalCommandEnvironment([makePendingProposal(proposalId)]);

    const result = await registry.execute('подтвердить', { arguments: proposalId });

    assert.equal(result.success, true);
    assert.deepEqual(approvedIds, [proposalId]);
});


test('план просмотр shows a dry-run preview without starting execution; план выполнить starts approval-gated execution', async () => {
    const permissions = new PermissionManager();
    const actionRegistry = new ActionRegistry(permissions, {});
    const commandRegistry = new CommandRegistry(permissions);
    let starts = 0;
    const planSnapshot = {
        planId: 'plan-cli-test',
        goal: 'Create a test record.',
        status: 'awaiting_approval',
        deadlineAt: '2026-12-24T12:05:00.000Z',
        currentStepId: 'create',
        pendingProposalId: 'proposal-cli-test',
        steps: [{ stepId: 'create', status: 'awaiting_approval' }],
        results: {},
        failure: null
    };
    const planExecutor = {
        start() { starts += 1; return { success: true, result: { plan: planSnapshot } }; },
        getStatus() { return planSnapshot; },
        async cancel() { return { success: true, result: { plan: { ...planSnapshot, status: 'cancelled' } } }; },
        isPlanProposal() { return false; }
    };
    registerCoreCommands(
        commandRegistry, permissions, actionRegistry,
        null, null, null, null, null, null, planExecutor
    );

    const input = {
        goal: 'Create a test record.',
        steps: [{
            stepId: 'create',
            description: 'Create the record.',
            proposal: { action: 'memory.add', arguments: { content: 'test' } }
        }]
    };
    const preview = await commandRegistry.execute('план', {
        arguments: 'просмотр ' + JSON.stringify(input)
    });
    assert.equal(preview.success, true);
    assert.match(preview.result, /PLAN PREVIEW — DRY RUN/);
    assert.equal(starts, 0);

    const started = await commandRegistry.execute('план', {
        arguments: 'выполнить ' + JSON.stringify(input)
    });
    assert.equal(started.success, true);
    assert.match(started.result, /PLAN PREVIEW — DRY RUN/);
    assert.match(started.result, /Ожидает подтверждения/);
    assert.equal(starts, 1);
});


test('LLM CLI commands pass the active AbortSignal to their request layers', async () => {
    const permissions = new PermissionManager();
    const actionRegistry = new ActionRegistry(permissions, {});
    const commandRegistry = new CommandRegistry(permissions);
    const controller = new AbortController();
    let dialogueOptions = null;
    let toolOptions = null;

    const conversationSession = {
        async send(_message, options) {
            dialogueOptions = options;
            return { success: true, result: { content: 'Ответ диалога.' } };
        }
    };
    const toolOrchestrator = {
        async requestUserMessage(_message, options) {
            toolOptions = options;
            return { success: true, result: { content: 'Ответ инструментов.', proposals: [] } };
        }
    };

    registerCoreCommands(
        commandRegistry,
        permissions,
        actionRegistry,
        null,
        conversationSession,
        toolOrchestrator
    );

    await commandRegistry.execute('диалог', {
        arguments: 'Проверка отмены.',
        signal: controller.signal
    });
    await commandRegistry.execute('инструменты', {
        arguments: 'Проверка отмены.',
        signal: controller.signal
    });

    assert.strictEqual(dialogueOptions.signal, controller.signal);
    assert.strictEqual(toolOptions.signal, controller.signal);
});


test('Screen command forwards the active AbortSignal to Vision and chat', async () => {
    const permissions = new PermissionManager();
    permissions.grant('desktop.capture');
    const actionRegistry = new ActionRegistry(permissions, {});
    const commandRegistry = new CommandRegistry(permissions);
    const controller = new AbortController();
    let visionOptions = null;
    let sessionOptions = null;

    const desktopCapture = {
        async capture() {
            return {
                success: true,
                result: {
                    image: Buffer.from('image'),
                    mimeType: 'image/png',
                    width: 1,
                    height: 1
                }
            };
        }
    };
    const visionService = {
        async analyze(_request, options) {
            visionOptions = options;
            return { success: true, result: { model: 'vision-test', content: 'Описание экрана.' } };
        }
    };
    const conversationSession = {
        async send(_message, options) {
            sessionOptions = options;
            return { success: true, result: { content: 'Ответ.' } };
        }
    };

    registerCoreCommands(
        commandRegistry,
        permissions,
        actionRegistry,
        null,
        conversationSession,
        null,
        null,
        desktopCapture,
        visionService
    );

    const result = await commandRegistry.execute('экран', {
        arguments: 'посмотреть Что на экране?',
        signal: controller.signal
    });

    assert.equal(result.success, true);
    assert.strictEqual(visionOptions.signal, controller.signal);
    assert.strictEqual(sessionOptions.signal, controller.signal);
});
