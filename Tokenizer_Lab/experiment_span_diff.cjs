'use strict';

// LAB-ONLY span-by-span pre-tokenization diagnostic.
// Run from the repository root:
//   node .\Tokenizer_Lab\experiment_span_diff.cjs
//
// The production-side diagnostic spans use the SAME composition as
// experiment_pretokenization_compare.cjs: exported production
// splitPreservingMatches() and splitGpt2Custom(), plus the same three
// source-verified private regex-stage literals. This is NOT a public
// production spans API and must not be described as actual production spans.
// The comparison side uses the Lab compatibility pattern + category collapse.
// Every span shown by this script is diagnostic/Lab output only.
//
// No Ollama requests, generation, prompt assembly, num_ctx changes, or
// production writes are performed.

const fs = require('node:fs');
const path = require('node:path');
const {
    TEKKEN_LLAMA_CPP_PATTERN
} = require('./tekken-bpe-lab.cjs');
const {
    splitPreservingMatches: productionSplitPreservingMatches,
    splitGpt2Custom: productionSplitGpt2Custom
} = require('../src/llm/tokenizers/tekken-v13.js');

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

// These private production regex-stage literals are copied unchanged from
// experiment_pretokenization_compare.cjs and checked against tekken-v13.js.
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

// Exact exported-helper composition reused from
// experiment_pretokenization_compare.cjs. It is not a public full-pipeline API.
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

// Exact compatibility-pattern + category-collapse Lab mode reused from
// experiment_pretokenization_compare.cjs.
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

function displaySpan(spans, index) {
    if (index < 0) return '<START>';
    if (index >= spans.length) return '<END>';
    return JSON.stringify(spans[index]);
}

function printFirstDifference(productionSpans, labSpans) {
    const commonLength = Math.min(productionSpans.length, labSpans.length);
    let firstDifference = 0;
    while (firstDifference < commonLength &&
        productionSpans[firstDifference] === labSpans[firstDifference]) {
        firstDifference += 1;
    }

    if (firstDifference === commonLength &&
        productionSpans.length === labSpans.length) {
        console.log('Span sequences: IDENTICAL (all spans match element by element).');
        return;
    }

    console.log('First differing span index (zero-based): ' + firstDifference);
    console.log('Context (previous / differing / next; JSON-escaped text):');
    for (let index = firstDifference - 1; index <= firstDifference + 1; index += 1) {
        const marker = index === firstDifference ? 'DIFF' : 'context';
        console.log(
            '  ' + marker + ' index ' + index +
            ' | production-helper composition: ' + displaySpan(productionSpans, index) +
            ' | Lab: ' + displaySpan(labSpans, index)
        );
    }
    if (productionSpans.length !== labSpans.length) {
        console.log('Span-list lengths differ; later positional entries may be shifted.');
    }
}

function main() {
    if (!ASSET || !ASSET.config || typeof ASSET.config.pattern !== 'string' ||
        ASSET.config.pattern.length === 0) {
        throw new Error('Tekken asset config.pattern is missing.');
    }

    console.log('LAB-ONLY SPAN-BY-SPAN PRE-TOKENIZATION DIFF');
    console.log('Production-side spans are a diagnostic composition of exported production helpers + source-verified private regex stages.');
    console.log('There is no public production full-pipeline spans API; these are NOT direct production spans.');
    console.log('Lab-side spans use compatibility pattern + category collapse (Lab default).');
    console.log('All displayed span text is diagnostic output, not production token IDs.');
    console.log('');

    for (const fragment of makeFragments()) {
        const productionSpans = productionHelperSpans(fragment.text);
        const labSpans = splitCompatibilityCollapsed(fragment.text, TEKKEN_LLAMA_CPP_PATTERN);

        console.log('Fixture: ' + fragment.fixture);
        console.log('Fragment: ' + fragment.label);
        console.log('Production-helper composition span count: ' + productionSpans.length);
        console.log('Lab compatibility + category-collapse span count: ' + labSpans.length);
        printFirstDifference(productionSpans, labSpans);
        console.log('');
    }

    console.log('No Ollama request or generation was performed.');
    console.log('No prompt was assembled; no num_ctx or Ollama settings were changed.');
    console.log('No production code or production tokenizer behavior was changed.');
    console.log('The diagnostic does not identify a rule until the local span output is inspected.');
}

try {
    main();
} catch (error) {
    console.error('LAB-ONLY SPAN-DIFF FAILED: ' + error.message);
    process.exitCode = 1;
}
