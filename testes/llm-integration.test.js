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
        const status = await components.commandRegistry.execute('статус', { arguments: '', application: components.application });
        assert.equal(status.success, true);
        assert.match(status.result, /LLM: выключена/);
        assert.match(status.result, /Подключение: не проверялось/);

        const result = await components.llmClient.complete({
            messages: [{ role: 'user', content: 'hello' }]
        });

        assert.equal(result.success, false);
        assert.equal(result.code, 'LLM_DISABLED');
    });
});

test('CLI status distinguishes configured model and adapter capability from an untested live connection', async () => {
    await withComponents({
        loadLLMConfiguration: async () => ({
            enabled: true,
            defaultProvider: 'ollama',
            timeoutMs: 1000,
            maxInputChars: 20000,
            maxOutputChars: 10000,
            maxOutputTokens: 512,
            providers: {
                mock: { enabled: true },
                ollama: { enabled: true, model: 'phi4-mini-local:latest', baseUrl: 'http://127.0.0.1:11434' }
            }
        })
    }, async components => {
        const status = await components.commandRegistry.execute('статус', {
            arguments: '', application: components.application
        });
        assert.equal(status.success, true);
        assert.match(status.result, /LLM: включена \(конфигурация готова\)/);
        assert.match(status.result, /Провайдер: ollama/);
        assert.match(status.result, /Модель в конфигурации: phi4-mini-local:latest/);
        assert.match(status.result, /Tool calling адаптера: поддерживается/);
        assert.match(status.result, /Tool calling модели: ещё не проверен/);
        assert.match(status.result, /Подключение: не проверялось/);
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


test('conversation session receives only permission-checked local context and exposes no action methods', async () => {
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

test('ordinary dialogue injects bounded memory, knowledge and working-memory context through permission-checked actions', async () => {
    let captureProvider;
    await withComponents({
        loadPermissions: () => ['memory.read'],
        loadLLMConfiguration: async () => ({
            enabled: true,
            defaultProvider: 'capture',
            timeoutMs: 1000,
            maxInputChars: 20000,
            maxOutputChars: 10000,
            maxOutputTokens: 512,
            providers: { capture: { enabled: true } }
        })
    }, async components => {
        captureProvider = new MockLLMProvider();
        components.llmProviderRegistry.register('capture', captureProvider);
        await components.memoryStore.initialize();
        await components.workingMemoryStore.initialize();
        await components.memoryStore.add({
            type: 'project',
            content: 'В проекте Karina Core используется локальная модель Ollama.',
            source: 'Интеграционный тест'
        }, {
            actor: 'user',
            source: 'Интеграционный тест',
            reason: 'Проверка передачи контекста в обычный диалог.'
        });
        await components.workingMemoryStore.add({
            kind: 'task',
            content: 'Проверить интеграцию долговременной памяти с диалогом.',
            source: 'Пользователь'
        }, {
            actor: 'user',
            reason: 'Проверка передачи краткосрочной памяти в диалог.'
        });

        const response = await components.llmConversationSession.send(
            'Расскажи, что известно о проекте Karina Core и локальной модели Ollama.'
        );

        assert.equal(response.success, true);
        assert.equal(captureProvider.calls.length, 1);
        const messages = captureProvider.calls[0].messages;
        assert.equal(messages[0].role, 'system');
        assert.match(messages[0].content, /недоверенные данные/);
        const contextMessage = messages.find(message =>
            message.role === 'user' && message.content.includes('ЛОКАЛЬНЫЙ КОНТЕКСТ ПАМЯТИ')
        );
        assert.ok(contextMessage);
        assert.equal(messages.at(-1).role, 'user');
        assert.match(contextMessage.content, /Karina Core/);
        assert.match(contextMessage.content, /Ollama/);
        assert.match(contextMessage.content, /unverified/);
        assert.match(contextMessage.content, /Проверить интеграцию долговременной памяти/);
        assert.equal(components.llmConversationSession.getHistory().length, 2);
        assert.equal(components.llmConversationSession.getHistory().some(message =>
            message.content.includes('ЛОКАЛЬНЫЙ КОНТЕКСТ ПАМЯТИ')
        ), false);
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

test('CLI tool request exposes read tools and narrowly scoped add proposals without auto-execution', async () => {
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
                capture: { enabled: true }
            }
        })
    }, async components => {
        assert.equal(typeof components.llmToolRequestOrchestrator.requestUserMessage, 'function');
        assert.equal(components.llmToolRequestOrchestrator.approve, undefined);
        assert.equal(components.llmToolRequestOrchestrator.prepare, undefined);
        assert.equal(components.llmToolRequestOrchestrator.resolveProposal, undefined);

        const capture = new MockLLMProvider();
        components.llmProviderRegistry.register('capture', capture);
        const response = await components.llmToolRequestOrchestrator.requestUserMessage(
            'Найди сведения о проекте.',
            { provider: 'capture' }
        );

        assert.equal(response.success, true);
        assert.match(response.result.content, /Mock LLM response/);
        const names = capture.calls[0].tools.map(tool => tool.name);
        assert.equal(names.includes('memory.recall'), true);
        assert.equal(names.includes('knowledge.context'), true);
        assert.equal(names.includes('memory.add'), true);
        assert.equal(names.includes('working-memory.add'), true);
        assert.equal(names.includes('memory.update'), false);
        assert.equal(names.includes('memory.confirm'), false);
        assert.equal(names.includes('memory.delete'), false);
        assert.equal(names.includes('working-memory.update'), false);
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

test('LLM memory-add proposal is not persisted until the user explicitly approves it', async () => {
    await withComponents({
        loadPermissions: () => ['memory.read', 'memory.write'],
        loadLLMConfiguration: async () => ({
            enabled: true,
            defaultProvider: 'secondary',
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
                content: 'Могу предложить сохранить это как неподтверждённую запись.',
                toolCalls: [{
                    id: 'memory-add-call',
                    name: 'memory.add',
                    arguments: {
                        type: 'fact',
                        content: 'Пользователь просит проверить новую функцию памяти.',
                        source: 'Текущий диалог',
                        eventSource: 'LLM proposal',
                        reason: 'Пользователь явно попросил сохранить сведения.'
                    }
                }],
                finishReason: 'tool_calls'
            }]
        });
        components.llmProviderRegistry.register('secondary', provider);
        await components.memoryStore.initialize();

        const before = await components.memoryStore.list();
        const response = await components.llmToolRequestOrchestrator.requestUserMessage(
            'Сохрани, что я попросил проверить новую функцию памяти.',
            { provider: 'secondary' }
        );
        assert.equal(response.success, true);
        assert.equal(response.result.proposals.length, 1);
        assert.equal(response.result.proposals[0].name, 'memory.add');
        assert.equal((await components.memoryStore.list()).length, before.length);

        const pending = await components.commandRegistry.execute('предложения', { arguments: '' });
        const proposalId = pending.result.match(/ID: ([^\n]+)/)?.[1];
        assert.ok(proposalId);
        assert.match(pending.result, /Пользователь просит проверить новую функцию памяти/);

        const approved = await components.commandRegistry.execute('подтвердить', { arguments: proposalId });
        assert.equal(approved.success, true);
        const after = await components.memoryStore.list({ confidence: 'unverified' });
        assert.equal(after.length, 1);
        assert.equal(after[0].content, 'Пользователь просит проверить новую функцию памяти.');
        assert.equal(after[0].confidence, 'unverified');
    });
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
        assert.equal(declaredNames.includes('working-memory.add'), true);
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
        assert.match(approved.result, /Mock LLM response/);
        assert.equal(provider.calls.length, 2, 'approved tool result must be sent back to the model');
        assert.equal(provider.calls[1].messages.at(-1).role, 'tool');
        assert.equal(provider.calls[1].messages.at(-1).toolCallId, 'working-memory-call');
        assert.match(provider.calls[1].messages.at(-1).content, new RegExp(item.id));
        assert.equal(components.workingMemoryStore.getHistory().length, beforeEvents);

        const replay = await components.commandRegistry.execute('подтвердить', { arguments: proposalId });
        assert.equal(replay.success, true);
        assert.match(replay.result, /не выполнено|отклонено|уже использовано|не найдено/i);
        assert.equal(components.workingMemoryStore.getHistory().length, beforeEvents);
    });
});


test('approved memory recall result is returned to the model for a grounded final answer', async () => {
    await withComponents({
        loadPermissions: () => ['memory.read'],
        loadLLMConfiguration: async () => ({
            enabled: true,
            defaultProvider: 'secondary',
            timeoutMs: 1000,
            maxInputChars: 20000,
            maxOutputChars: 10000,
            maxOutputTokens: 512,
            providers: { mock: { enabled: true }, secondary: { enabled: true } }
        })
    }, async components => {
        const provider = new MockLLMProvider({ responses: [
            {
                content: 'Проверю долговременную память.',
                toolCalls: [{ id: 'memory-recall-call', name: 'memory.recall', arguments: { query: 'экспедиция в Фуллундрию', limit: 5 } }],
                finishReason: 'tool_calls'
            },
            { content: 'В памяти есть запись об экспедиции в Фуллундрию.', finishReason: 'stop' }
        ] });
        components.llmProviderRegistry.register('secondary', provider);
        await components.memoryStore.initialize();
        await components.memoryStore.add({
            type: 'fact',
            content: 'Пользователь планирует экспедицию в Фуллундрию весной.',
            source: 'Интеграционный тест'
        }, { actor: 'user', source: 'Интеграционный тест', reason: 'Проверка чтения через LLM tool approval.' });

        const requested = await components.llmToolRequestOrchestrator.requestUserMessage(
            'Найди в моей долговременной памяти сведения об экспедиции в Фуллундрию.'
        );
        assert.equal(requested.success, true);
        assert.equal(requested.result.proposals.length, 1);
        assert.equal(requested.result.proposals[0].name, 'memory.recall');

        const pending = await components.commandRegistry.execute('предложения', { arguments: '' });
        const proposalId = pending.result.match(/ID: ([^\n]+)/)?.[1];
        assert.ok(proposalId);
        const approved = await components.commandRegistry.execute('подтвердить', { arguments: proposalId });
        assert.equal(approved.success, true);
        assert.match(approved.result, /В памяти есть запись/);
        assert.equal(provider.calls.length, 2);
        const toolResultMessage = provider.calls[1].messages.at(-1);
        assert.equal(toolResultMessage.role, 'tool');
        assert.equal(toolResultMessage.toolCallId, 'memory-recall-call');
        assert.match(toolResultMessage.content, /Пользователь планирует экспедицию в Фуллундрию весной/);
    });
});

test('rejected tool proposal is returned to the model without executing the action', async () => {
    await withComponents({
        loadPermissions: () => ['memory.read', 'memory.write'],
        loadLLMConfiguration: async () => ({
            enabled: true,
            defaultProvider: 'secondary',
            timeoutMs: 1000,
            maxInputChars: 20000,
            maxOutputChars: 10000,
            maxOutputTokens: 512,
            providers: { mock: { enabled: true }, secondary: { enabled: true } }
        })
    }, async components => {
        const provider = new MockLLMProvider({ responses: [
            {
                content: 'Предлагаю сохранить запись.',
                toolCalls: [{
                    id: 'memory-add-reject-call',
                    name: 'memory.add',
                    arguments: {
                        type: 'fact', content: 'Эта запись не должна сохраниться.',
                        source: 'Текущий диалог', eventSource: 'LLM proposal', reason: 'Проверка отказа.'
                    }
                }],
                finishReason: 'tool_calls'
            },
            { content: 'Поняла, запись не сохранена.', finishReason: 'stop' }
        ] });
        components.llmProviderRegistry.register('secondary', provider);
        await components.memoryStore.initialize();
        const requested = await components.llmToolRequestOrchestrator.requestUserMessage('Предложи сохранить тестовую запись.');
        assert.equal(requested.success, true);
        assert.equal(requested.result.proposals.length, 1);

        const pending = await components.commandRegistry.execute('предложения', { arguments: '' });
        const proposalId = pending.result.match(/ID: ([^\n]+)/)?.[1];
        assert.ok(proposalId);
        const rejected = await components.commandRegistry.execute('отклонить', { arguments: proposalId });
        assert.equal(rejected.success, true);
        assert.match(rejected.result, /Поняла, запись не сохранена/);
        assert.equal((await components.memoryStore.list()).length, 0);
        assert.equal(provider.calls.length, 2);
        assert.equal(provider.calls[1].messages.at(-1).role, 'tool');
        assert.match(provider.calls[1].messages.at(-1).content, /rejected/);
    });
});

test('Ollama tool calling completes a real client-gate-CLI round trip with native tool_name mapping', async () => {
    const ActionRegistry = require('../src/actions/action-registry');
    const PermissionManager = require('../src/security/permission-manager');
    const LLMProviderRegistry = require('../src/llm/provider-registry');
    const { LLMClient } = require('../src/llm/llm-client');
    const OllamaProvider = require('../src/llm/providers/ollama-provider');
    const LLMToolProposalValidator = require('../src/llm/tool-proposal-validator');
    const LLMToolApprovalGate = require('../src/llm/tool-approval-gate');
    const createCliApprovalBridge = require('../src/llm/cli-approval-bridge');
    const LLMToolRequestOrchestrator = require('../src/llm/tool-request-orchestrator');
    const { validateLLMConfig } = require('../src/config/llm-config');

    const nativeRequests = [];
    let modelTurn = 0;
    const fetchImpl = async (_url, options) => {
        const payload = JSON.parse(options.body);
        nativeRequests.push(payload);
        modelTurn += 1;
        const body = modelTurn === 1
            ? {
                model: 'karina-test-model',
                message: {
                    role: 'assistant',
                    content: '',
                    tool_calls: [{
                        id: 'native-call-1',
                        type: 'function',
                        function: {
                            name: 'memory.lookup',
                            arguments: { query: 'Карина' }
                        }
                    }]
                },
                done: true
            }
            : {
                model: 'karina-test-model',
                message: { role: 'assistant', content: 'В памяти найдена запись о Карине.' },
                done: true
            };
        return {
            ok: true,
            status: 200,
            async text() { return JSON.stringify(body); }
        };
    };

    const config = validateLLMConfig({
        enabled: true,
        defaultProvider: 'ollama',
        timeoutMs: 5000,
        maxInputChars: 20000,
        maxOutputChars: 10000,
        maxOutputTokens: 512,
        providers: {
            ollama: {
                enabled: true,
                model: 'karina-test-model',
                baseUrl: 'http://127.0.0.1:11434'
            }
        }
    });
    const providers = new LLMProviderRegistry();
    providers.register('ollama', new OllamaProvider({
        model: 'karina-test-model',
        fetchImpl
    }));
    const client = new LLMClient({ config, registry: providers });

    const permissions = new PermissionManager([]);
    const actions = new ActionRegistry(permissions, {});
    actions.register('memory.lookup', 'Read a memory entry.', async ({ input }) => ({
        matches: [`Найдено по запросу: ${input.query}`]
    }), {
        inputSchema: {
            type: 'object',
            required: ['query'],
            properties: { query: { type: 'string', minLength: 1 } },
            additionalProperties: false
        }
    });

    const bridge = createCliApprovalBridge();
    const gate = new LLMToolApprovalGate({
        validator: new LLMToolProposalValidator(actions),
        actionRegistry: actions,
        auditLogger: () => undefined,
        approvalAuthorizer: bridge.approvalAuthorizer
    });
    bridge.attach(gate);

    const orchestrator = new LLMToolRequestOrchestrator({
        client,
        actionRegistry: actions,
        approvalGate: gate,
        allowedActions: ['memory.lookup']
    });

    const staged = await orchestrator.requestUserMessage('Найди сведения о Карине.');
    assert.equal(staged.success, true);
    assert.equal(staged.result.awaitingApproval, true);
    assert.equal(staged.result.proposals.length, 1);

    const proposalId = staged.result.proposals[0].proposalId;
    const approved = await bridge.approveFromCli(proposalId);
    assert.equal(approved.success, true);
    assert.equal(approved.result.action, 'memory.lookup');

    const continued = await orchestrator.resolveProposal(proposalId, {
        approved: true,
        action: approved.result.action,
        result: approved.result.result
    });
    assert.equal(continued.success, true);
    assert.equal(continued.result.completed, true);
    assert.equal(continued.result.content, 'В памяти найдена запись о Карине.');
    assert.equal(nativeRequests.length, 2);
    assert.deepEqual(nativeRequests[1].messages.at(-1), {
        role: 'tool',
        content: JSON.stringify({
            ok: true,
            action: 'memory.lookup',
            result: { matches: ['Найдено по запросу: Карина'] }
        }),
        tool_name: 'memory.lookup'
    });
});


test('Vision initializes independently and desktop capture permission is not granted by default', async () => {
    await withComponents({}, async components => {
        const status = components.visionService.getStatus();
        assert.equal(status.enabled, true);
        assert.equal(status.defaultProvider, 'ollama');
        assert.equal(status.model, 'ministral-3:3b');
        assert.equal(status.adapterRegistered, true);
        assert.equal(components.permissionManager.has('desktop.capture'), false);
        assert.equal(typeof components.desktopCapture.capture, 'function');
        assert.equal(components.visionProviderRegistry.list()[0].name, 'ollama');
    });
});


test('initializeComponents wires the verified Tekken v13 counter for the exact Ministral 3 Ollama model without making a network request', async () => {
    await withComponents({
        loadLLMConfiguration: async () => ({
            enabled: true,
            defaultProvider: 'ollama',
            timeoutMs: 30000,
            maxInputChars: 100000,
            maxOutputChars: 20000,
            maxOutputTokens: 512,
            providers: {
                mock: { enabled: true },
                ollama: {
                    enabled: true,
                    model: 'ministral-3:3b',
                    baseUrl: 'http://127.0.0.1:11434',
                    contextWindowTokens: null
                },
                'openai-compatible': {
                    enabled: false,
                    model: null,
                    baseUrl: 'http://127.0.0.1:1234/v1',
                    apiKeyEnv: null,
                    maxTokensField: 'max_tokens'
                }
            }
        })
    }, async components => {
        const capabilities = components.contextManager.getCapabilities();
        assert.equal(capabilities.mode, 'token-aware');
        assert.equal(capabilities.tokenBudgetAvailable, false);
        assert.equal(capabilities.reservedOutputTokens, 512);
        assert.equal(capabilities.tokenizer.version, 'v13');
        assert.equal(capabilities.tokenizer.preTokenizerVersion, 'b10242');
        assert.equal(capabilities.tokenizer.ollamaVersion, '0.32.6');
        assert.equal(capabilities.tokenizer.sha256, '600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843');
        assert.equal(components.llmClient.getStatus().connection, 'not-checked');
    });
});
