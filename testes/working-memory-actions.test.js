'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { initializeComponents } = require('../src/index');
const { success } = require('../src/core/result');

async function setup(t, permissionsPath = path.join(__dirname, '..', 'config', 'permissions.json')) {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'karina-working-memory-actions-'));
    t.after(() => fs.rm(directory, { recursive: true, force: true }));
    const components = await initializeComponents({
        memoryPath: path.join(directory, 'memory', 'store.json'),
        logsDir: path.join(directory, 'logs'),
        permissionsPath
    });
    await components.memoryStore.initialize();
    await components.workingMemoryStore.initialize();
    return components;
}

test('working-memory actions use the trusted actor, permissions and audited store', async t => {
    const components = await setup(t);
    const added = await components.actionRegistry.execute('working-memory.add', {
        kind: 'reminder',
        content: 'Проверить итоговый архив.',
        source: 'Пользователь',
        reason: 'Пользователь попросил сохранить напоминание.'
    }, { actor: 'user' });

    assert.equal(added.success, true);
    assert.equal(added.result.status, 'active');
    assert.equal(added.result.expiresAt !== null, true);

    const listed = await components.actionRegistry.execute('working-memory.list', {}, { actor: 'user' });
    assert.equal(listed.success, true);
    assert.equal(listed.result.length, 1);
    assert.equal(listed.result[0].id, added.result.id);

    const completed = await components.actionRegistry.execute('working-memory.complete', {
        id: added.result.id,
        reason: 'Напоминание выполнено.'
    }, { actor: 'user' });
    assert.equal(completed.success, true);
    assert.equal(completed.result.status, 'completed');
    assert.equal(components.workingMemoryStore.verifyIntegrity().isValid, true);
});

test('working-memory writes fail without memory.write permission', async t => {
    const components = await setup(t, path.join(__dirname, '..', 'testes', 'fixtures', 'permissions-read-only.json'));
    const result = await components.actionRegistry.execute('working-memory.add', {
        kind: 'task',
        content: 'Не должно сохраниться.',
        source: 'Пользователь',
        reason: 'Проверка разрешения.'
    }, { actor: 'user' });

    assert.equal(result.success, false);
    assert.equal(result.code, 'PERMISSION_DENIED');
    assert.deepEqual(await components.workingMemoryStore.list(), []);
});

test('working-memory mutation actions are not part of the LLM read-only tool catalog', async t => {
    const components = await setup(t);
    const allowed = [
        'memory.recall',
        'memory.search',
        'memory.list',
        'memory.get',
        'working-memory.list',
        'knowledge.context'
    ];
    const definitions = components.actionRegistry.getToolDefinitions(allowed);
    const names = definitions.map(tool => tool.name);

    assert.equal(names.includes('working-memory.list'), true);
    assert.equal(names.includes('working-memory.add'), false);
    assert.equal(names.includes('working-memory.complete'), false);
    assert.equal(names.includes('working-memory.cancel'), false);
});


test('model working-memory.add remains a pending proposal until explicit approval', async t => {
    const components = await setup(t);
    let addExecutions = 0;
    const originalExecute = components.actionRegistry.execute.bind(components.actionRegistry);
    components.actionRegistry.execute = async (name, input, context) => {
        if (name === 'working-memory.add') addExecutions += 1;
        return originalExecute(name, input, context);
    };

    components.llmClient.complete = async request => {
        assert.ok(request.tools.some(tool => tool.name === 'working-memory.add'));
        return success({
            content: 'Предлагаю сохранить это напоминание.',
            toolCalls: [{
                id: 'call-reminder-add',
                name: 'working-memory.add',
                arguments: {
                    kind: 'reminder',
                    content: 'Проверить напоминание после согласования.',
                    source: 'Пользователь',
                    reason: 'Пользователь попросил создать напоминание.'
                }
            }],
            provider: 'mock',
            model: 'fake-proposal-provider',
            usage: null,
            finishReason: 'tool_calls'
        });
    };

    const proposal = await components.llmToolRequestOrchestrator.requestUserMessage(
        'Предложи сохранить напоминание о проверке.'
    );

    assert.equal(proposal.success, true);
    assert.equal(proposal.result.awaitingApproval, true);
    assert.equal(proposal.result.proposals.length, 1);
    assert.equal(proposal.result.proposals[0].name, 'working-memory.add');
    assert.equal(proposal.result.proposals[0].requiresApproval, true);
    assert.equal(proposal.result.proposals[0].status, 'pending');
    assert.equal(addExecutions, 0);
    assert.deepEqual(await components.workingMemoryStore.list(), []);
});

test('working-memory update and history actions preserve an auditable lifecycle', async t => {
    const components = await setup(t);
    const added = await components.actionRegistry.execute('working-memory.add', {
        kind: 'task', content: 'Проверить сборку.', source: 'Пользователь', reason: 'Создать задачу.'
    }, { actor: 'user' });
    assert.equal(added.success, true);

    const updated = await components.actionRegistry.execute('working-memory.update', {
        id: added.result.id,
        content: 'Проверить полную сборку.',
        reason: 'Уточнить формулировку.'
    }, { actor: 'user' });
    assert.equal(updated.success, true);
    assert.equal(updated.result.content, 'Проверить полную сборку.');

    const history = await components.actionRegistry.execute('working-memory.history', {
        id: added.result.id
    }, { actor: 'user' });
    assert.equal(history.success, true);
    assert.deepEqual(history.result.map(event => event.operation), ['created', 'updated']);
    assert.equal(components.workingMemoryStore.verifyIntegrity().isValid, true);
});
