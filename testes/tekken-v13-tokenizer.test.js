'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { ContextManager } = require('../src/llm/context-manager');
const {
    EXPECTED_TEKKEN_SHA256,
    TekkenV13Tokenizer,
    createMinistral3TokenCounter,
    toTemplateTools,
    collateMessages,
    splitGpt2Custom
} = require('../src/llm/tokenizers/tekken-v13');
const { TekkenBpeLab } = require('../Tokenizer_Lab/tekken-bpe-lab.cjs');

const tokenizerPath = path.join(__dirname, '..', 'Tokenizer_Lab', 'tekken.json');
const mergesPath = path.join(__dirname, '..', 'Tokenizer_Lab', 'ollama-ministral-3-3b-merges.json');

function createLabTokenizer() {
    return new TekkenBpeLab({ tokenizerPath, mergesPath });
}

function createTokenizer() {
    return new TekkenV13Tokenizer({ tokenizerPath });
}

test('Ministral 3 Tekken v13 asset is loaded only when its SHA-256 matches the verified model asset', () => {
    const tokenizer = createTokenizer();
    const metadata = tokenizer.getMetadata();
    assert.equal(metadata.tokenizer, 'Tekken vocabulary v13');
    assert.equal(metadata.version, 'v13');
    assert.equal(metadata.preTokenizer, 'llama.cpp b10242 Tekken compatibility pattern + category collapse');
    assert.equal(metadata.preTokenizerVersion, 'b10242');
    assert.equal(metadata.ollamaVersion, '0.32.6');
    assert.equal(metadata.vocabSize, 131072);
    assert.equal(metadata.sha256, EXPECTED_TEKKEN_SHA256);
    assert.throws(() => new TekkenV13Tokenizer({ tokenizerPath, expectedSha256: '0'.repeat(64) }), /SHA-256/);
});

test('Tekken v13 text tokenization matches pinned multilingual golden counts', () => {
    const tokenizer = createTokenizer();
    assert.equal(tokenizer.countText('Hello world'), 2);
    assert.equal(tokenizer.countText('Привет! Расскажи о себе.'), 10);
    assert.equal(tokenizer.countText('The quick brown fox jumps over the lazy dog.'), 10);
    const lab = createLabTokenizer();
    assert.equal(tokenizer.countText('Ты — Карина Хитори.'), lab.countText('Ты — Карина Хитори.'));
    assert.equal(tokenizer.countText('1234567890'), 10);
});

test('llama.cpp b10242 custom GPT-2 splitting preserves the expected whitespace and digit boundaries', () => {
    assert.deepEqual(splitGpt2Custom('a  b\n\n1234567 test'), [
        'a', ' ', ' b', '\n', '\n', '1234567', ' test'
    ]);
    assert.deepEqual(splitGpt2Custom('\u0378\u0379'), ['\u0378\u0379']);
});

test('BPE heap handles long repeated input without quadratic rescanning', () => {
    const tokenizer = createTokenizer();
    assert.equal(tokenizer.countText('a'.repeat(10000)), 5000);
});

test('Ollama Ministral 3 prompt count includes BOS and the exact system/user control-token layout', () => {
    const tokenizer = createTokenizer();
    const count = tokenizer.countOllamaMinistral3Prompt([
        { role: 'system', content: 'Ты — Карина Хитори.' },
        { role: 'user', content: 'Привет! Расскажи о себе.' }
    ]);
    const lab = createLabTokenizer();
    assert.equal(count, lab.encodeOllamaMinistral3Prompt([
        { role: 'system', content: 'Ты — Карина Хитори.' },
        { role: 'user', content: 'Привет! Расскажи о себе.' }
    ]).length);
});

test('prompt counting fails closed when the model-level SYSTEM fallback could be applied', () => {
    const tokenizer = createTokenizer();
    assert.throws(() => tokenizer.countOllamaMinistral3Prompt([
        { role: 'user', content: 'Привет.' }
    ]), /явное system-сообщение/);
});

test('Ollama message collation merges adjacent non-tool roles with two newlines', () => {
    const collated = collateMessages([
        { role: 'system', content: 'Первое системное сообщение.' },
        { role: 'system', content: 'Второе системное сообщение.' },
        { role: 'user', content: 'Контекст памяти.' },
        { role: 'user', content: 'Вопрос пользователя.' },
        { role: 'tool', content: '{"ok":true}' },
        { role: 'tool', content: '{"ok":false}' }
    ]);
    assert.deepEqual(collated, [
        { role: 'system', content: 'Первое системное сообщение.\n\nВторое системное сообщение.' },
        { role: 'user', content: 'Контекст памяти.\n\nВопрос пользователя.' },
        { role: 'tool', content: '{"ok":true}' },
        { role: 'tool', content: '{"ok":false}' }
    ]);
});

test('Ollama tool definitions are converted to compact template JSON in Go struct field order', () => {
    const tools = toTemplateTools([{
        name: 'memory.recall',
        description: 'Read memory.',
        inputSchema: {
            type: 'object',
            required: ['query'],
            properties: {
                query: { type: ['string'], description: 'Search query.', minLength: 1 }
            },
            additionalProperties: false
        }
    }]);
    assert.equal(JSON.stringify(tools), '[{"type":"function","function":{"name":"memory.recall","description":"Read memory.","parameters":{"type":"object","required":["query"],"properties":{"query":{"type":"string","description":"Search query."}}}}}]');
});

test('tool definitions contribute to the exact rendered prompt token count', () => {
    const tokenizer = createTokenizer();
    const messages = [
        { role: 'system', content: 'Системная инструкция.' },
        { role: 'user', content: 'Найди запись.' }
    ];
    const tools = [{
        name: 'memory.recall',
        description: 'Read memory.',
        inputSchema: {
            type: 'object',
            required: ['query'],
            properties: { query: { type: ['string'], description: 'Search query.', minLength: 1 } }
        }
    }];
    assert.ok(tokenizer.countOllamaMinistral3Prompt(messages, tools) > tokenizer.countOllamaMinistral3Prompt(messages));
});

test('literal special-token spellings in rendered message content are counted as control tokens', () => {
    const tokenizer = createTokenizer();
    const baseline = tokenizer.countOllamaMinistral3Prompt([
        { role: 'system', content: 'System.' },
        { role: 'user', content: '' }
    ]);
    const withControlSpelling = tokenizer.countOllamaMinistral3Prompt([
        { role: 'system', content: 'System.' },
        { role: 'user', content: '[INST]' }
    ]);
    assert.equal(withControlSpelling - baseline, 1);
});

test('ContextManager enforces the configured context window plus output reserve using Tekken counts', () => {
    const tokenCounter = createMinistral3TokenCounter({ tokenizerPath });
    const messages = [
        { role: 'system', content: 'Ты — Карина Хитори.' },
        { role: 'user', content: 'Привет! Расскажи о себе.' }
    ];
    const expectedTokens = tokenCounter(messages);
    const manager = new ContextManager({
        tokenCounter,
        contextWindowTokens: expectedTokens + 7,
        reservedOutputTokens: 8
    });
    const result = manager.prepare({ messages, historyMessages: 1, historyChars: 24 });
    assert.equal(result.success, false);
    assert.equal(result.code, 'LLM_INPUT_TOO_LARGE');

    const exactFit = new ContextManager({
        tokenCounter,
        contextWindowTokens: expectedTokens + 8,
        reservedOutputTokens: 8
    }).prepare({ messages, historyMessages: 1, historyChars: 24 });
    assert.equal(exactFit.success, true);
    assert.equal(exactFit.budget.estimatedTokens, expectedTokens);
    assert.equal(exactFit.budget.mode, 'token-aware');
});


test('production pre-tokenization counts the localized boundary fragments exactly like the Lab reference', () => {
    const production = createTokenizer();
    const lab = createLabTokenizer();
    for (const fragment of [' —', '.\n']) {
        assert.equal(production.countText(fragment), lab.countText(fragment), JSON.stringify(fragment));
    }
});

test('production Ministral prompt counter matches all four pinned Ollama fixtures', () => {
    const production = createTokenizer();
    const system = 'Ты — Карина Хитори, персональный помощник.';
    const longSystem = [
        'Ты — Карина Хитори, персональный помощник. ',
        'Твоя задача — помогать пользователю внимательно, честно и последовательно. ',
        'Перед выполнением потенциально опасных или необратимых действий проверяй ',
        'контекст и необходимые разрешения. Если данных недостаточно, прямо сообщай ',
        'об этом и задавай один уточняющий вопрос. Не выдумывай факты, результаты ',
        'проверок или возможности инструментов. Сохраняй историю диалога в рамках ',
        'переданного контекста, различай подтверждённые сведения и предположения, ',
        'а при обнаружении противоречий указывай на них. Отвечай на русском языке, ',
        'если пользователь не попросил другой язык.\n',
        'Дополнительное правило: не изменяй настройки модели и не выполняй ',
        'внешние действия без соответствующего разрешения.'
    ].join('');
    const multilineUser = [
        'Проверь, что сообщение с несколькими строками считается корректно.\n',
        'Список требований:\n',
        '- сохрани переносы строк;\n',
        '- учти кириллицу, числа 1234567890 и знаки препинания;\n',
        '- не потеряй символы: ё, —, €, 🙂.\n\n',
        'В конце дай короткий вывод и перечисли обнаруженные ограничения.'
    ].join('');
    const fixtures = [
        { messages: [{ role: 'system', content: system }, { role: 'user', content: 'Привет! Расскажи о себе.' }], expected: 29 },
        { messages: [{ role: 'system', content: system }, { role: 'user', content: 'Назови своё имя.' }], expected: 25 },
        { messages: [{ role: 'system', content: longSystem }, { role: 'user', content: 'Привет! Расскажи о себе.' }], expected: 204 },
        { messages: [{ role: 'system', content: system }, { role: 'user', content: multilineUser }], expected: 113 }
    ];
    for (const fixture of fixtures) {
        assert.equal(production.countOllamaMinistral3Prompt(fixture.messages), fixture.expected);
    }
});
