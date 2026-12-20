'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

const { initializeComponents } = require('../src/index');
const MockLLMProvider = require('../src/llm/providers/mock-provider');

async function withComponents(options, callback) {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'kapuna-llm-integration-'));
    let components;

    try {
        components = await initializeComponents({
            memoryPath: path.join(directory, 'memory', 'store.json'),
            logsDir: path.join(directory, 'logs'),
            loadPermissions: () => [],
            ...options
        });

        await callback(components);
    } finally {
        if (components?.logger) {
            await components.logger.flush();
        }
        await fs.rm(directory, { recursive: true, force: true });
    }
}

test('core initializes with LLM disabled and without external provider calls', async () => {
    await withComponents({}, async components => {
        assert.equal(components.llmConfig.enabled, false);
        assert.equal(components.llmProviderRegistry.size, 3);
        assert.deepEqual(components.llmProviderRegistry.list().map(item => item.name).sort(), ['mock', 'ollama', 'openai-compatible']);
        assert.equal(components.llmConfig.providers.ollama.enabled, false);

        const result = await components.llmClient.complete({
            messages: [{ role: 'user', content: 'hello' }]
        });

        assert.equal(result.success, false);
        assert.equal(result.code, 'LLM_DISABLED');
    });
});

test('mock LLM can be enabled explicitly for integration tests', async () => {
    await withComponents({
        loadLLMConfiguration: async () => ({
            enabled: true,
            defaultProvider: 'mock',
            timeoutMs: 1000,
            maxInputChars: 10000,
            maxOutputChars: 10000,
            maxOutputTokens: 512,
            providers: { mock: { enabled: true } }
        })
    }, async components => {
        const result = await components.llmClient.complete({
            messages: [{ role: 'user', content: 'hello' }]
        });

        assert.equal(result.success, true);
        assert.equal(result.result.provider, 'mock');
        assert.equal(result.result.content, 'Mock LLM response.');
    });
});


test('safe conversation session works with mock and exposes no action or memory access', async () => {
    await withComponents({
        loadLLMConfiguration: async () => ({
            enabled: true,
            defaultProvider: 'mock',
            timeoutMs: 1000,
            maxInputChars: 10000,
            maxOutputChars: 10000,
            maxOutputTokens: 512,
            providers: { mock: { enabled: true } }
        })
    }, async components => {
        assert.equal(typeof components.llmConversationSession.send, 'function');
        assert.deepEqual(Object.keys(components.llmConversationSession), []);

        const result = await components.llmConversationSession.send('Привет, Карина!');

        assert.equal(result.success, true);
        assert.equal(result.result.content, 'Mock LLM response.');
        assert.equal(result.result.provider, 'mock');
        assert.equal(components.llmConversationSession.getHistory().length, 2);
    });
});

test('new provider adapters can be registered without changing the core', async () => {
    await withComponents({
        loadLLMConfiguration: async () => ({
            enabled: true,
            defaultProvider: 'mock',
            timeoutMs: 1000,
            maxInputChars: 10000,
            maxOutputChars: 10000,
            maxOutputTokens: 512,
            providers: {
                mock: { enabled: true },
                secondary: { enabled: true }
            }
        })
    }, async components => {
        components.llmProviderRegistry.register(
            'secondary',
            new MockLLMProvider({
                defaultResponse: { content: 'secondary adapter works' }
            })
        );

        const result = await components.llmClient.complete(
            { messages: [{ role: 'user', content: 'hello' }] },
            { provider: 'secondary' }
        );

        assert.equal(result.success, true);
        assert.equal(result.result.provider, 'secondary');
        assert.equal(result.result.content, 'secondary adapter works');
    });
});


test('CLI dialogue command uses only the safe text session and supports clearing its history', async () => {
    await withComponents({
        loadLLMConfiguration: async () => ({
            enabled: true,
            defaultProvider: 'mock',
            timeoutMs: 1000,
            maxInputChars: 10000,
            maxOutputChars: 10000,
            maxOutputTokens: 512,
            providers: { mock: { enabled: true } }
        })
    }, async components => {
        const reply = await components.commandRegistry.execute('диалог', {
            arguments: 'Привет, Карина!'
        });
        assert.equal(reply.success, true);
        assert.equal(reply.result, 'Mock LLM response.');
        assert.equal(components.llmConversationSession.getHistory().length, 2);

        const cleared = await components.commandRegistry.execute('диалог', {
            arguments: 'очистить'
        });
        assert.equal(cleared.success, true);
        assert.equal(cleared.result, 'История текущего диалога очищена.');
        assert.deepEqual(components.llmConversationSession.getHistory(), []);
    });
});

test('CLI dialogue command explains that LLM is disabled by default', async () => {
    await withComponents({}, async components => {
        const reply = await components.commandRegistry.execute('диалог', {
            arguments: 'Привет'
        });
        assert.equal(reply.success, true);
        assert.match(reply.result, /LLM_DISABLED/);
        assert.deepEqual(components.llmConversationSession.getHistory(), []);
    });
});

test('approval internals remain private while the trusted request facade exposes no approval methods', async () => {
    await withComponents({}, async components => {
        assert.equal(Object.hasOwn(components, 'llmToolApproval'), false);
        assert.equal(Object.hasOwn(components, 'llmToolApprovalGate'), false);
        assert.equal(Object.hasOwn(components, 'cliApprovalBridge'), false);
        assert.equal(typeof components.llmClient.complete, 'function');
        assert.equal(typeof components.commandRegistry.execute, 'function');
    });
});

test('CLI tool request exposes only a narrow read-only catalog and does not auto-execute tools', async () => {
    await withComponents({
        loadLLMConfiguration: async () => ({
            enabled: true,
            defaultProvider: 'mock',
            timeoutMs: 1000,
            maxInputChars: 10000,
            maxOutputChars: 10000,
            maxOutputTokens: 512,
            providers: { mock: { enabled: true } }
        })
    }, async components => {
        assert.equal(typeof components.llmToolRequestOrchestrator.requestUserMessage, 'function');
        assert.equal(components.llmToolRequestOrchestrator.approve, undefined);
        assert.equal(components.llmToolRequestOrchestrator.prepare, undefined);

        const response = await components.commandRegistry.execute('инструменты', {
            arguments: 'Найди сведения о проекте.'
        });

        assert.equal(response.success, true);
        assert.match(response.result, /Mock LLM response/);
        assert.match(response.result, /Модель не предложила действий/);
        assert.equal(components.actionRegistry.getAll().some(action => action.name === 'memory.recall'), true);
    });
});

test('opt-in Mock startup profile enables only the local mock adapter', async () => {
    const { loadLLMConfig } = require('../src/config/llm-config');
    const { parseStartupOptions } = require('../src/index');
    const config = await loadLLMConfig(path.join(__dirname, '..', 'config', 'llm.mock.json'));

    assert.equal(config.enabled, true);
    assert.equal(config.defaultProvider, 'mock');
    assert.deepEqual(Object.keys(config.providers), ['mock']);
    assert.deepEqual(parseStartupOptions(['--llm-config=config/llm.mock.json']), {
        llmConfigPath: path.resolve(__dirname, '..', 'config', 'llm.mock.json')
    });
    assert.throws(() => parseStartupOptions(['--unknown']), /Неизвестный аргумент/);
    assert.throws(() => parseStartupOptions(['--llm-config']), /Использование/);
    assert.throws(() => parseStartupOptions(['--llm-config=a', '--llm-config=b']), /Использование/);
});

test('initializeComponents uses the default permissions file when no override is provided', async t => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'karina-default-permissions-'));
    t.after(() => fs.rm(root, { recursive: true, force: true }));

    const components = await initializeComponents({
        memoryPath: path.join(root, 'memory', 'store.json'),
        logsDir: path.join(root, 'logs')
    });

    assert.equal(components.permissionManager.has('memory.read'), true);
    assert.equal(components.permissionManager.has('memory.write'), true);
    assert.equal(components.permissionManager.has('memory.delete'), true);
    assert.equal(components.llmConfig.enabled, false);
});

test('end-to-end tool request stages working-memory read and requires one explicit CLI approval', async () => {
    await withComponents({
        loadPermissions: () => ['memory.read', 'memory.write', 'memory.delete'],
        loadLLMConfiguration: async () => ({
            enabled: true,
            defaultProvider: 'mock',
            timeoutMs: 1000,
            maxInputChars: 20000,
            maxOutputChars: 10000,
            maxOutputTokens: 512,
            providers: {
                mock: { enabled: true },
                secondary: { enabled: true }
            }
        })
    }, async components => {
        const provider = new MockLLMProvider({
            responses: [{
                content: 'Я могу проверить список напоминаний.',
                toolCalls: [{ id: 'working-memory-call', name: 'working-memory.list', arguments: {} }],
                finishReason: 'tool_calls',
                usage: { inputTokens: 10, outputTokens: 5 },
                model: 'mock-tool-test'
            }]
        });
        components.llmProviderRegistry.register('secondary', provider);
        await components.workingMemoryStore.initialize();
        const item = await components.workingMemoryStore.add({
            kind: 'reminder',
            content: 'Проверить итоговый архив.',
            source: 'Пользователь'
        }, { actor: 'user', reason: 'Подготовка end-to-end теста.' });
        const beforeEvents = components.workingMemoryStore.getHistory().length;

        const response = await components.llmToolRequestOrchestrator.requestUserMessage(
            'Какие напоминания у меня есть?',
            { provider: 'secondary' }
        );
        assert.equal(response.success, true);
        assert.equal(response.result.proposals.length, 1);
        assert.equal(response.result.proposals[0].name, 'working-memory.list');
        const declaredNames = provider.calls[0].tools.map(tool => tool.name);
        assert.equal(declaredNames.includes('working-memory.list'), true);
        assert.equal(declaredNames.includes('working-memory.add'), false);
        assert.equal(declaredNames.includes('working-memory.update'), false);
        assert.equal(declaredNames.includes('working-memory.complete'), false);
        assert.equal(declaredNames.includes('working-memory.cancel'), false);
        assert.equal(provider.calls[0].messages[0].role, 'system');
        assert.equal(components.workingMemoryStore.getHistory().length, beforeEvents);

        const pending = await components.commandRegistry.execute('предложения', { arguments: '' });
        assert.equal(pending.success, true);
        const proposalId = pending.result.match(/ID: ([^\n]+)/)?.[1];
        assert.ok(proposalId);
        assert.match(pending.result, /Аргументы: \{\}/);
        assert.equal(components.workingMemoryStore.getHistory().length, beforeEvents);

        const approved = await components.commandRegistry.execute('подтвердить', { arguments: proposalId });
        assert.equal(approved.success, true);
        assert.match(approved.result, /working-memory\.list/);
        assert.match(approved.result, new RegExp(item.id));
        assert.equal(components.workingMemoryStore.getHistory().length, beforeEvents);

        const replay = await components.commandRegistry.execute('подтвердить', { arguments: proposalId });
        assert.equal(replay.success, true);
        assert.match(replay.result, /не выполнено|отклонено|уже использовано|не найдено/i);
        assert.equal(components.workingMemoryStore.getHistory().length, beforeEvents);
    });
});
