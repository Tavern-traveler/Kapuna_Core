'use strict';

// Lab-only pre-tokenization comparison.
// Run from the repository root:
//   node .\Tokenizer_Lab\experiment_pretokenization_compare.cjs
//
// Production-helper mode composes the actual exported production helpers
// splitPreservingMatches() and splitGpt2Custom(). The three regex stage patterns
// are source-checked copies of the private constructor literals in
// src/llm/tokenizers/tekken-v13.js. There is no exported full-pipeline spans API.
// BPE is always performed by TekkenBpeLab, never by production.
//
// The other three modes are Lab-only pattern variants. Their counts are not
// production spans or production token IDs. This script makes no Ollama calls.

const fs = require('node:fs');
const path = require('node:path');
const {
    TekkenBpeLab,
    TEKKEN_LLAMA_CPP_PATTERN
} = require('./tekken-bpe-lab.cjs');
const {
    TekkenV13Tokenizer,
    splitPreservingMatches: productionSplitPreservingMatches,
    splitGpt2Custom: productionSplitGpt2Custom
} = require('../src/llm/tokenizers/tekken-v13.js');

const ROOT = path.resolve(__dirname, '..');
const TOKENIZER_PATH = path.join(__dirname, 'tekken.json');
const ASSET = JSON.parse(fs.readFileSync(TOKENIZER_PATH, 'utf8'));

const USER_TEXT = 'Привет! Расскажи о себе.';
const LONG_SYSTEM_TEXT = (
    'Ты — Карина Хитори, персональный помощник. ' +
    'Твоя задача — помогать пользователю внимательно, честно и последовательно. ' +
    'Перед выполнением потенциально опасных или необратимых действий проверяй ' +
    'контекст и необходимые разрешения. Если данных недостаточно, прямо сообщай ' +
    'об этом и задавай один уточняющий вопрос. Не выдумывай факты, результаты ' +
    'проверок или возможности инструментов. Сохраняй историю диалога в рамках ' +
    'переданного контекста, различай подтверждённые сведения и предположения, ' +
    'а при обнаружении противоречий указывай на них. Отвечай на русском языке, ' +
    'если пользователь не попросил другой язык.\n' +
    'Дополнительное правило: не изменяй настройки модели и не выполняй ' +
    'внешние действия без соответствующего разрешения.'
);
const SYSTEM_TEXT = 'Ты — Карина Хитори, персональный помощник.';
const MULTILINE_USER_TEXT = (
    'Проверь, что сообщение с несколькими строками считается корректно.\n' +
    'Список требований:\n' +
    '- сохрани переносы строк;\n' +
    '- учти кириллицу, числа 1234567890 и знаки препинания;\n' +
    '- не потеряй символы: ё, —, €, 🙂.\n\n' +
    'В конце дай короткий вывод и перечисли обнаруженные ограничения.'
);

// Keep fixture text aligned with experiment_whole_fragment_lookup.cjs.
const FIXTURES = [
    {
        name: 'long_system_plus_user',
        system: LONG_SYSTEM_TEXT,
        user: USER_TEXT
    },
    {
        name: 'system_plus_multiline_user',
        system: SYSTEM_TEXT,
        user: MULTILINE_USER_TEXT
    }
];

// These exact three regex stages are private in production. Their literals
// are copied from TekkenV13Tokenizer's constructor, not independently designed.
const PRODUCTION_STAGE_PATTERNS = [
    /[\p{P}$+<=>^~|]+/gu,
    /\p{N}+/gu,
    /[0-9]{3}/gu
];

const CATEGORY = {
    number: { marker: '\u00D1', ascii: '0-9' },
    letter: { marker: '\u00D2', ascii: 'A-Za-z' },
    mark: { marker: '\u00D4', ascii: '' }
};

const PROPERTY_TESTS = {
    number: /^\p{N}$/u,
    letter: /^\p{L}$/u,
    mark: /^\p{M}$/u,
    whitespace: /^\p{White_Space}$/u
};

function splitLabPattern(text, pattern) {
    const regex = new RegExp(pattern, 'gu');
    const pieces = [];
    let offset = 0;
    for (const match of text.matchAll(regex)) {
        if (match.index > offset) pieces.push(text.slice(offset, match.index));
        if (match[0].length > 0) pieces.push(match[0]);
        offset = match.index + match[0].length;
    }
    if (offset < text.length) pieces.push(text.slice(offset));
    if (pieces.join('') !== text) {
        throw new Error('Lab pattern changed or lost source text.');
    }
    return pieces.filter(piece => piece.length > 0);
}

function productionHelperSpans(text) {
    let pieces = text.length === 0 ? [] : [text];
    pieces = pieces.flatMap(piece =>
        productionSplitPreservingMatches(piece, PRODUCTION_STAGE_PATTERNS[0])
    );
    pieces = pieces.flatMap(productionSplitGpt2Custom);
    pieces = pieces.flatMap(piece =>
        productionSplitPreservingMatches(piece, PRODUCTION_STAGE_PATTERNS[1])
    );
    pieces = pieces.flatMap(piece =>
        productionSplitPreservingMatches(piece, PRODUCTION_STAGE_PATTERNS[2])
    );
    if (pieces.join('') !== text) {
        throw new Error('Production exported-helper composition did not preserve source text.');
    }
    return pieces.filter(piece => piece.length > 0);
}

function collapseCodePoint(character) {
    const codePoint = character.codePointAt(0);
    if (codePoint < 128) return character;
    if (PROPERTY_TESTS.whitespace.test(character)) return '\u000B';
    if (PROPERTY_TESTS.number.test(character)) return CATEGORY.number.marker;
    if (PROPERTY_TESTS.letter.test(character)) return CATEGORY.letter.marker;
    if (PROPERTY_TESTS.mark.test(character)) return CATEGORY.mark.marker;
    return '\u00D0';
}

function collapseText(text) {
    return Array.from(text, collapseCodePoint).join('');
}

function collapsePattern(pattern) {
    let output = '';
    let insideClass = false;
    for (let index = 0; index < pattern.length; index += 1) {
        const character = pattern[index];
        if (character === '[' && (index === 0 || pattern[index - 1] !== '\\')) {
            output += '[';
            insideClass = true;
            continue;
        }
        if (insideClass && character === ']' && pattern[index - 1] !== '\\') {
            output += ']';
            insideClass = false;
            continue;
        }
        if (character === '\\' && pattern[index + 1] === 'p' && pattern[index + 2] === '{') {
            const closing = pattern.indexOf('}', index + 3);
            if (closing !== -1 && closing <= index + 10) {
                const property = pattern.slice(index, closing + 1);
                const info = CATEGORY[property === '\\p{N}' ? 'number'
                    : property === '\\p{L}' || property === '\\p{Lu}' ||
                        property === '\\p{Ll}' || property === '\\p{Lt}' ||
                        property === '\\p{Lm}' || property === '\\p{Lo}' ? 'letter'
                    : property === '\\p{M}' ? 'mark'
                    : ''];
                if (info) {
                    if (!insideClass) output += '[';
                    output += info.marker + info.ascii;
                    if (!insideClass) output += ']';
                    index = closing;
                    continue;
                }
            }
        }
        output += character;
    }
    if (insideClass) throw new Error('Unclosed character class in collapsed pattern.');
    return output;
}

function splitCompatibilityCollapsed(text, pattern) {
    const codePoints = Array.from(text);
    const collapsed = collapseText(text);
    if (collapsed.length !== codePoints.length) {
        throw new Error('Collapsed representation must contain one UTF-16 code unit per code point.');
    }
    const regex = new RegExp(collapsePattern(pattern), 'g');
    const pieces = [];
    let offset = 0;
    for (const match of collapsed.matchAll(regex)) {
        if (match.index > offset) {
            pieces.push(codePoints.slice(offset, match.index).join(''));
        }
        if (match[0].length > 0) {
            pieces.push(codePoints.slice(match.index, match.index + match[0].length).join(''));
        }
        offset = match.index + match[0].length;
    }
    if (offset < codePoints.length) {
        pieces.push(codePoints.slice(offset).join(''));
    }
    if (pieces.join('') !== text) {
        throw new Error('Category-collapsed Lab pattern changed or lost source text.');
    }
    return pieces.filter(piece => piece.length > 0);
}

function countLabBpeOnSpans(lab, spans) {
    const oneSpanPattern = '[\\s\\S]+';
    return spans.reduce((total, span) =>
        total + lab.encodeTextWithPattern(span, oneSpanPattern).length, 0
    );
}

function makeFragments() {
    const fragments = [];
    for (const fixture of FIXTURES) {
        fragments.push({
            fixture: fixture.name,
            label: 'full System body',
            text: fixture.system
        });
        fragments.push({
            fixture: fixture.name,
            label: 'full User body',
            text: fixture.user
        });
    }
    fragments.push({
        fixture: 'long_system_plus_user',
        label: 'first line of long System',
        text: LONG_SYSTEM_TEXT.split('\n', 1)[0]
    });
    return fragments;
}

function main() {
    if (!ASSET || !ASSET.config || typeof ASSET.config.pattern !== 'string' ||
        ASSET.config.pattern.length === 0) {
        throw new Error('Tekken asset config.pattern is missing.');
    }

    const lab = new TekkenBpeLab();
    const production = new TekkenV13Tokenizer({ tokenizerPath: TOKENIZER_PATH });
    const fragments = makeFragments();

    console.log('LAB-ONLY PRE-TOKENIZATION COMPARISON');
    console.log('Production countText() is the reference count; all alternative BPE counts use TekkenBpeLab.');
    console.log('Production-helper mode composes exported production helpers with source-verified private regex stages.');
    console.log('Lab variants: original Tekken pattern, compatibility pattern, compatibility pattern + category collapse.');
    console.log('Delta = Lab BPE count minus production countText().');
    console.log('');

    for (const fragment of fragments) {
        const productionCount = production.countText(fragment.text);
        const productionSpans = productionHelperSpans(fragment.text);
        const productionHelperCount = countLabBpeOnSpans(lab, productionSpans);

        const originalSpans = splitLabPattern(fragment.text, ASSET.config.pattern);
        const originalCount = countLabBpeOnSpans(lab, originalSpans);

        const compatibilitySpans = splitLabPattern(fragment.text, TEKKEN_LLAMA_CPP_PATTERN);
        const compatibilityCount = countLabBpeOnSpans(lab, compatibilitySpans);

        const collapsedSpans = splitCompatibilityCollapsed(fragment.text, TEKKEN_LLAMA_CPP_PATTERN);
        const collapsedCount = countLabBpeOnSpans(lab, collapsedSpans);

        const labDefaultCount = lab.countText(fragment.text);
        if (compatibilityCount !== labDefaultCount) {
            throw new Error(
                'Raw compatibility-pattern Lab variant does not match TekkenBpeLab.countText() for ' +
                fragment.fixture + ' / ' + fragment.label + ': ' +
                compatibilityCount + ' vs ' + labDefaultCount + '.'
            );
        }

        console.log('Fixture: ' + fragment.fixture);
        console.log('Fragment: ' + fragment.label);
        console.log('Production countText(): ' + productionCount);
        console.log('Production exported-helper composition + Lab BPE: ' +
            productionHelperCount + ' (spans: ' + productionSpans.length +
            ', delta: ' + (productionHelperCount - productionCount) + ')');
        console.log('Lab original Tekken config.pattern (no collapse): ' +
            originalCount + ' (spans: ' + originalSpans.length +
            ', delta: ' + (originalCount - productionCount) + ')');
        console.log('Lab compatibility pattern (no collapse): ' +
            compatibilityCount + ' (spans: ' + compatibilitySpans.length +
            ', delta: ' + (compatibilityCount - productionCount) + ')');
        console.log('Lab compatibility pattern + category collapse: ' +
            collapsedCount + ' (spans: ' + collapsedSpans.length +
            ', delta: ' + (collapsedCount - productionCount) + ')');
        console.log('Lab default compatibility baseline: PASS');
        console.log('');
    }

    console.log('No Ollama request or generation was performed.');
    console.log('No num_ctx or Ollama settings were changed.');
    console.log('Only the production countText() values are production counts.');
    console.log('All splitter-variant spans and all BPE results above are diagnostic/Lab output, not production token IDs.');
}

try {
    main();
} catch (error) {
    console.error('LAB-ONLY PRE-TOKENIZATION EXPERIMENT FAILED: ' + error.message);
    process.exitCode = 1;
}
