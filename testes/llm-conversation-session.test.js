'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { LLMConversationSession, DEFAULT_SYSTEM_PROMPT } = require('../src/llm/conversation-session');
const { success, failure, ERROR_CODES } = require('../src/core/result');

function makeClient(handler) {
    const calls = [];
    return {
        calls,
        async complete(request, options) {
            calls.push({ request, options });
            return handler(request, options, calls.length);
        }
    };
}

test('conversation session sends a bounded text-only request and remembers successful turns', async () => {
    const client = makeClient(async (_request, _options, count) => success({
        content: count === 1 ? 'Привет! Я Карина.' : 'Меня зовут Карина.',
        toolCalls: [], provider: 'mock', model: 'mock-v1', usage: null
    }));
    const session = new LLMConversationSession({ client });

    const first = await session.send('Привет!');
    const second = await session.send('Как тебя зовут?');

    assert.equal(first.success, true);
    assert.equal(second.success, true);
    assert.equal(client.calls[0].request.messages[0].role, 'system');
    assert.equal(client.calls[0].request.messages[0].content, DEFAULT_SYSTEM_PROMPT);
    assert.deepEqual(client.calls[0].request.tools, undefined);
    assert.deepEqual(client.calls[1].request.messages.slice(1).map(item => item.role), [
        'user', 'assistant', 'user'
    ]);
    assert.equal(session.getHistory().length, 4);
});

test('failed provider request does not alter conversation history', async () => {
    const client = makeClient(async () => failure(ERROR_CODES.LLM_TIMEOUT, 'timeout'));
    const session = new LLMConversationSession({ client });

    const result = await session.send('Привет');

    assert.equal(result.success, false);
    assert.equal(result.code, ERROR_CODES.LLM_TIMEOUT);
    assert.deepEqual(session.getHistory(), []);
});

test('tool calls are rejected and never added to conversation history', async () => {
    const client = makeClient(async () => success({
        content: '', toolCalls: [{ id: 'c1', name: 'memory.add', arguments: { content: 'x' } }]
    }));
    const session = new LLMConversationSession({ client });

    const result = await session.send('Сделай что-нибудь');

    assert.equal(result.success, false);
    assert.equal(result.code, ERROR_CODES.LLM_TOOL_APPROVAL_REQUIRED);
    assert.deepEqual(session.getHistory(), []);
    assert.equal(Object.hasOwn(client.calls[0].request, 'tools'), false);
});

test('concurrent sends to one session are rejected', async () => {
    let release;
    const client = makeClient(() => new Promise(resolve => { release = resolve; }));
    const session = new LLMConversationSession({ client });
    const first = session.send('Первое сообщение');
    await new Promise(resolve => setImmediate(resolve));
    const second = await session.send('Второе сообщение');
    release(success({ content: 'Ответ', toolCalls: [] }));
    const firstResult = await first;

    assert.equal(second.success, false);
    assert.equal(second.code, ERROR_CODES.INVALID_INPUT);
    assert.equal(firstResult.success, true);
    assert.equal(client.calls.length, 1);
});

test('session rejects unsupported options and invalid user messages', async () => {
    const client = makeClient(async () => success({ content: 'ok', toolCalls: [] }));
    const session = new LLMConversationSession({ client });

    assert.equal((await session.send(' ')).code, ERROR_CODES.INVALID_INPUT);
    assert.equal((await session.send('hello', { provider: 'untrusted' })).code, ERROR_CODES.INVALID_INPUT);
    assert.equal(client.calls.length, 0);
});

test('clear resets only an idle in-memory session', async () => {
    const client = makeClient(async () => success({ content: 'ok', toolCalls: [] }));
    const session = new LLMConversationSession({ client });
    await session.send('hello');

    assert.equal(session.clear().success, true);
    assert.deepEqual(session.getHistory(), []);
});

test('session stops at the fixed history limit instead of silently dropping context', async () => {
    const client = makeClient(async (_request, _options, count) => success({
        content: `Ответ ${count}`,
        toolCalls: []
    }));
    const session = new LLMConversationSession({ client });

    for (let index = 0; index < 20; index += 1) {
        const result = await session.send(`Сообщение ${index + 1}`);
        assert.equal(result.success, true);
    }

    assert.equal(session.getHistory().length, 40);
    const overflow = await session.send('Ещё одно сообщение');
    assert.equal(overflow.success, false);
    assert.equal(overflow.code, ERROR_CODES.LLM_INPUT_TOO_LARGE);
    assert.equal(client.calls.length, 20);
    assert.equal(session.getHistory().length, 40);
});

test('session cannot be cleared while a request is in flight', async () => {
    let release;
    const client = makeClient(() => new Promise(resolve => { release = resolve; }));
    const session = new LLMConversationSession({ client });
    const pending = session.send('Подожди');
    await new Promise(resolve => setImmediate(resolve));

    const clearResult = session.clear();
    release(success({ content: 'Готово', toolCalls: [] }));
    await pending;

    assert.equal(clearResult.success, false);
    assert.equal(session.getHistory().length, 2);
});
