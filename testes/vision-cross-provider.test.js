'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const LLMProviderRegistry = require('../src/llm/provider-registry');
const { LLMClient } = require('../src/llm/llm-client');
const { LLMConversationSession } = require('../src/llm/conversation-session');


test('an independently configured visual analysis can be consumed by a different active chat provider', async () => {
    let received;
    const registry = new LLMProviderRegistry();
    registry.register('secondary-chat-model', {
        capabilities: { chat: true, toolCalling: false },
        async complete(request) {
            received = request.messages;
            return { content: 'Поняла описание экрана.', toolCalls: [], finishReason: 'stop', model: 'secondary-chat-model' };
        }
    });
    const client = new LLMClient({
        config: {
            enabled: true,
            defaultProvider: 'secondary-chat-model',
            timeoutMs: 1000,
            maxInputChars: 50000,
            maxOutputChars: 10000,
            maxOutputTokens: 512,
            providers: { 'secondary-chat-model': { enabled: true } }
        },
        registry
    });
    const session = new LLMConversationSession({ client });
    const result = await session.send('Что открыто на рабочем столе?', {
        supplementalContext: 'Источник: независимая Vision-модель Ministral. На экране окно редактора кода.'
    });

    assert.equal(result.success, true);
    assert.equal(result.result.provider, 'secondary-chat-model');
    assert.ok(received.some(message => message.content.includes('недоверенное описание изображения')));
    assert.ok(received.some(message => message.content.includes('окно редактора кода')));
});
