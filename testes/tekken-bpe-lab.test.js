'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const {
    TekkenBpeLab,
    EXPECTED_TEKKEN_SHA256,
    EXPECTED_MERGES_SHA256,
    EXPECTED_MERGE_COUNT
} = require('../Tokenizer_Lab/tekken-bpe-lab.cjs');

const tokenizer = new TekkenBpeLab({
    tokenizerPath: path.join(__dirname, '..', 'Tokenizer_Lab', 'tekken.json'),
    mergesPath: path.join(__dirname, '..', 'Tokenizer_Lab', 'ollama-ministral-3-3b-merges.json')
});

test('lab tokenizer loads the exact pinned Tekken and GGUF merge assets', () => {
    const metadata = tokenizer.getMetadata();
    assert.equal(metadata.tokenizerSha256, EXPECTED_TEKKEN_SHA256);
    assert.equal(metadata.mergesSha256, EXPECTED_MERGES_SHA256);
    assert.equal(metadata.mergeRecords, EXPECTED_MERGE_COUNT);
    assert.equal(metadata.llamaCppRevision, 'b10242');
    assert.equal(metadata.ignoreMerges, true);
    assert.equal(metadata.specialTokenOffset, 1000);
    assert.equal(metadata.specialTokenCount, 1000);
    assert.equal(metadata.preTokenizer, 'llama.cpp b10242 Tekken compatibility pattern');
});

test('merge priority is the original merge-table index, not the output vocabulary rank', () => {
    assert.equal(tokenizer.getMergePriority(' ', 'a'), 7);
    assert.equal(tokenizer.getVocabularyRankForBytes(' a'), 261);
    assert.equal(tokenizer.getTokenIdForBytes(' a'), 1261);
    assert.notEqual(tokenizer.getMergePriority(' ', 'a'), tokenizer.getVocabularyRankForBytes(' a'));
    assert.equal(tokenizer.getTokenIdForBytes(String.fromCharCode(0)), 1000);
    assert.equal(tokenizer.getTokenIdForBytes(String.fromCharCode(255)), 1255);
});

test('Tekken whole-fragment vocabulary lookup emits a complete token directly', () => {
    assert.deepEqual(tokenizer.encodeText('a'), [1097]);
    assert.deepEqual(tokenizer.encodeText(' a'), [1261]);
});

test('lab BPE output reconstructs ASCII, Cyrillic, punctuation, digits, whitespace and Unicode bytes', () => {
    const samples = [
        'Hello world',
        'Привет! Расскажи о себе.',
        'Ты — Карина Хитори.',
        '1234567890',
        'Tabs\tand  repeated   spaces',
        'CRLF\r\nand LF\n\n',
        'Emoji 🙂 and combining e\u0301',
        'العربية 中文 日本語'
    ];
    for (const sample of samples) {
        const ids = tokenizer.encodeText(sample);
        const reconstructed = Buffer.concat(ids.map(id => {
            const bytes = tokenizer.getTokenBytes(id);
            assert.ok(bytes, 'Missing token bytes for token ID ' + id);
            return bytes;
        })).toString('utf8');
        assert.equal(reconstructed, sample);
    }
});

test('empty text produces no ordinary tokens and invalid inputs fail closed', () => {
    assert.deepEqual(tokenizer.encodeText(''), []);
    assert.equal(tokenizer.countText(''), 0);
    assert.throws(() => tokenizer.encodeText(null), /strings only/);
});


test('rendered Ministral prompt IDs include control-token IDs and the verified terminal LF', () => {
    const ids = tokenizer.encodeOllamaMinistral3Prompt([
        { role: 'system', content: 'Ты — Карина Хитори, персональный помощник.' },
        { role: 'user', content: 'Привет! Расскажи о себе.' }
    ]);
    assert.equal(ids[0], 1);
    assert.ok(ids.includes(17));
    assert.ok(ids.includes(18));
    assert.ok(ids.includes(3));
    assert.ok(ids.includes(4));
    assert.deepEqual(tokenizer.encodeRenderedText('[SYSTEM_PROMPT][/SYSTEM_PROMPT]'), [17, 18]);
    assert.deepEqual(ids.slice(-1), tokenizer.encodeText('\n'));
    assert.equal(ids[ids.length - 1], 1010);
    assert.ok(ids.length > 10);
    assert.throws(() => tokenizer.encodeOllamaMinistral3Prompt([
        { role: 'user', content: 'No explicit system.' }
    ]), /explicit system/);
});


test('controlled Ministral prompt shapes reproduce the previously measured Ollama token counts', () => {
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

    const cases = [
        { messages: [{ role: 'system', content: system }, { role: 'user', content: 'Привет! Расскажи о себе.' }], expected: 29 },
        { messages: [{ role: 'system', content: system }, { role: 'user', content: 'Назови своё имя.' }], expected: 25 },
        { messages: [{ role: 'system', content: longSystem }, { role: 'user', content: 'Привет! Расскажи о себе.' }], expected: 204 },
        { messages: [{ role: 'system', content: system }, { role: 'user', content: multilineUser }], expected: 113 }
    ];

    for (const item of cases) {
        assert.equal(tokenizer.encodeOllamaMinistral3Prompt(item.messages).length, item.expected);
    }
});


test('diagnostic pre-tokenizer override uses the same BPE and leaves the default path unchanged', () => {
    const asset = require('../Tokenizer_Lab/tekken.json');
    const { TEKKEN_LLAMA_CPP_PATTERN } = require('../Tokenizer_Lab/tekken-bpe-lab.cjs');
    const text = 'العَرَبِيَّة हिन्दी';
    const original = tokenizer.encodeTextWithPattern(text, asset.config.pattern);
    const compatibility = tokenizer.encodeTextWithPattern(text, TEKKEN_LLAMA_CPP_PATTERN);
    assert.ok(original.length > 0);
    assert.ok(compatibility.length > 0);
    assert.deepEqual(tokenizer.encodeText(text), compatibility);
});
