'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { ContextManager } = require('../src/llm/context-manager');

test('ContextManager accepts bounded messages and reports character-guarded mode without claiming token precision', () => {
    const manager = new ContextManager();
    const result = manager.prepare({
        messages: [{ role: 'system', content: 'rules' }, { role: 'user', content: 'hello' }],
        historyMessages: 1
    });
    assert.equal(result.success, true);
    assert.equal(result.budget.mode, 'character-guarded');
    assert.equal(result.budget.estimatedTokens, null);
    assert.equal(manager.getCapabilities().tokenBudgetAvailable, false);
});

test('ContextManager rejects history beyond the existing hard limit instead of silently discarding turns', () => {
    const manager = new ContextManager();
    const messages = Array.from({ length: 42 }, (_, index) => ({
        role: index % 2 ? 'assistant' : 'user', content: 'x'
    }));
    const result = manager.prepare({ messages, historyMessages: 41 });
    assert.equal(result.success, false);
    assert.equal(result.code, 'LLM_INPUT_TOO_LARGE');
});

test('ContextManager rejects a token budget without a tokenizer and validates tokenizer estimates', () => {
    assert.throws(() => new ContextManager({ contextWindowTokens: 16384 }), /tokenCounter/);
    const manager = new ContextManager({
        tokenCounter: messages => messages.reduce((sum, item) => sum + item.content.length, 0),
        contextWindowTokens: 12,
        reservedOutputTokens: 5
    });
    const result = manager.prepare({ messages: [{ role: 'user', content: '12345678' }], historyMessages: 1 });
    assert.equal(result.success, false);
    assert.match(result.message, /превышает доступное окно/);
});

test('ContextManager fails closed when tokenizer returns an invalid estimate', () => {
    const manager = new ContextManager({ tokenCounter: () => NaN, contextWindowTokens: 100 });
    const result = manager.prepare({ messages: [{ role: 'user', content: 'hello' }], historyMessages: 1 });
    assert.equal(result.success, false);
    assert.match(result.message, /некорректную оценку/);
});

test('ContextManager rejects unknown limits and malformed message objects', () => {
    assert.throws(() => new ContextManager({ limits: { maxToknes: 100 } }), /Неизвестный лимит/);
    const manager = new ContextManager();
    const result = manager.prepare({ messages: [{ role: 'user' }], historyMessages: 1 });
    assert.equal(result.success, false);
    assert.equal(result.code, 'INVALID_INPUT');
});


test('ContextManager enforces the history character limit independently of the total context limit', () => {
    const manager = new ContextManager({ limits: { maxHistoryChars: 4 } });
    const result = manager.prepare({
        messages: [{ role: 'system', content: 'rules' }, { role: 'user', content: '12345' }],
        historyMessages: 1,
        historyChars: 5
    });
    assert.equal(result.success, false);
    assert.equal(result.code, 'LLM_INPUT_TOO_LARGE');
    assert.match(result.message, /История диалога/);
});

test('ContextManager allows the full 40-message history with all four reserved context messages', () => {
    const manager = new ContextManager();
    const messages = [
        { role: 'system', content: 'system' },
        { role: 'system', content: 'runtime' },
        { role: 'user', content: 'memory' },
        { role: 'user', content: 'vision' },
        ...Array.from({ length: 40 }, (_, index) => ({
            role: index % 2 ? 'assistant' : 'user', content: `m${index}`
        }))
    ];
    const result = manager.prepare({ messages, historyMessages: 40, historyChars: 200 });
    assert.equal(result.success, true);
    assert.equal(messages.length, 44);
});

test('ContextManager includes tool definitions in serialized-size checks and token estimates', () => {
    let receivedTools;
    const manager = new ContextManager({
        tokenCounter: (messages, tools) => {
            receivedTools = tools;
            return messages.length + tools.length;
        },
        contextWindowTokens: 10
    });
    const tools = [{ name: 'memory.read', description: 'x'.repeat(100), inputSchema: { type: 'object' } }];
    const result = manager.prepare({
        messages: [{ role: 'user', content: 'hello' }],
        tools,
        historyMessages: 1,
        historyChars: 5
    });
    assert.equal(result.success, true);
    assert.equal(receivedTools, tools);
    assert.equal(result.budget.estimatedTokens, 2);
    assert.equal(result.budget.toolChars, JSON.stringify(tools).length);
    assert.equal(result.budget.serializedChars, JSON.stringify([{ role: 'user', content: 'hello' }]).length + JSON.stringify(tools).length);
});

test('ContextManager rejects malformed tool collections', () => {
    const manager = new ContextManager();
    const result = manager.prepare({
        messages: [{ role: 'user', content: 'hello' }],
        tools: [null],
        historyMessages: 1,
        historyChars: 5
    });
    assert.equal(result.success, false);
    assert.equal(result.code, 'INVALID_INPUT');
});
