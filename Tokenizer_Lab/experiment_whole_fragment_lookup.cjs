'use strict';

// Lab-only whole-fragment lookup comparison.
// Run from the repository root:
//   node .\\Tokenizer_Lab\\experiment_whole_fragment_lookup.cjs
//
// Both modes use the same pinned Lab pre-tokenizer, merge-table candidates,
// and merge-index priority. Only the pre-BPE whole-fragment vocabulary lookup
// is enabled or skipped. This script does not call Ollama or production code.

const {
    TekkenBpeLab,
    TEKKEN_LLAMA_CPP_PATTERN
} = require('./tekken-bpe-lab.cjs');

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
    'если пользователь не попросил другой язык.\\n' +
    'Дополнительное правило: не изменяй настройки модели и не выполняй ' +
    'внешние действия без соответствующего разрешения.'
);
const SYSTEM_TEXT = 'Ты — Карина Хитори, персональный помощник.';
const MULTILINE_USER_TEXT = (
    'Проверь, что сообщение с несколькими строками считается корректно.\\n' +
    'Список требований:\\n' +
    '- сохрани переносы строк;\\n' +
    '- учти кириллицу, числа 1234567890 и знаки препинания;\\n' +
    '- не потеряй символы: ё, —, €, 🙂.\\n\\n' +
    'В конце дай короткий вывод и перечисли обнаруженные ограничения.'
);

// Keep these fixture strings aligned with experiment_bpe_priority.cjs.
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

function splitPreservingMatches(text, pattern) {
    if (text.length === 0) return [];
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
        throw new Error('Lab pre-tokenizer did not preserve the input text.');
    }
    return pieces.filter(piece => piece.length > 0);
}

function countPiece(lab, piece, mode) {
    const bytes = Buffer.from(piece, 'utf8').toString('latin1');
    if (bytes.length === 0) return 0;

    if (mode === 'with-lookup' && lab.getTokenIdForBytes(bytes) !== null) {
        return 1;
    }
    if (mode !== 'with-lookup' && mode !== 'without-lookup') {
        throw new Error('Unsupported lookup mode: ' + mode);
    }

    const nodes = Array.from(bytes, (byte, index) => ({
        text: byte,
        previous: index - 1,
        next: index + 1 < bytes.length ? index + 1 : -1,
        alive: true
    }));
    const heap = [];
    const isEarlier = (left, right) =>
        left.priority < right.priority ||
        (left.priority === right.priority && left.left < right.left);

    const push = candidate => {
        let index = heap.length;
        heap.push(candidate);
        while (index > 0) {
            const parent = Math.floor((index - 1) / 2);
            if (!isEarlier(heap[index], heap[parent])) break;
            [heap[index], heap[parent]] = [heap[parent], heap[index]];
            index = parent;
        }
    };

    const pop = () => {
        if (heap.length === 0) return null;
        const first = heap[0];
        const last = heap.pop();
        if (heap.length > 0) {
            heap[0] = last;
            let index = 0;
            while (true) {
                const left = index * 2 + 1;
                const right = left + 1;
                let smallest = index;
                if (left < heap.length && isEarlier(heap[left], heap[smallest])) smallest = left;
                if (right < heap.length && isEarlier(heap[right], heap[smallest])) smallest = right;
                if (smallest === index) break;
                [heap[index], heap[smallest]] = [heap[smallest], heap[index]];
                index = smallest;
            }
        }
        return first;
    };

    const pushPair = (leftIndex, rightIndex) => {
        if (leftIndex < 0 || rightIndex < 0) return;
        const left = nodes[leftIndex];
        const right = nodes[rightIndex];
        if (!left.alive || !right.alive) return;
        const priority = lab.getMergePriority(left.text, right.text);
        if (priority === null) return;
        push({
            priority,
            left: leftIndex,
            right: rightIndex,
            text: left.text + right.text
        });
    };

    for (let index = 0; index < nodes.length - 1; index += 1) {
        pushPair(index, index + 1);
    }

    while (heap.length > 0) {
        const candidate = pop();
        const left = nodes[candidate.left];
        const right = nodes[candidate.right];
        if (!left.alive || !right.alive || left.text + right.text !== candidate.text) continue;

        left.text += right.text;
        left.next = right.next;
        right.alive = false;
        if (right.next >= 0) nodes[right.next].previous = candidate.left;

        pushPair(left.previous, candidate.left);
        pushPair(candidate.left, left.next);
    }

    let count = 0;
    for (const node of nodes) {
        if (!node.alive) continue;
        if (lab.getTokenIdForBytes(node.text) !== null) {
            count += 1;
        } else {
            for (const byte of node.text) {
                if (lab.getTokenIdForBytes(byte) === null) {
                    throw new Error('Lab vocabulary has no byte fallback token.');
                }
                count += 1;
            }
        }
    }
    return count;
}

function countText(lab, text, mode) {
    const normalized = Buffer.from(text, 'utf8').toString('utf8');
    const pieces = splitPreservingMatches(normalized, TEKKEN_LLAMA_CPP_PATTERN);
    return pieces.reduce((total, piece) => total + countPiece(lab, piece, mode), 0);
}

function main() {
    const lab = new TekkenBpeLab();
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
        text: LONG_SYSTEM_TEXT.split('\\n', 1)[0]
    });

    console.log('LAB-ONLY WHOLE-FRAGMENT LOOKUP EXPERIMENT');
    console.log('Both modes use identical Lab pre-tokenization, merge candidates, and merge-index priority.');
    console.log('with-lookup = current Lab behavior; without-lookup = skip the pre-BPE whole-fragment lookup.');
    console.log('Delta = without-lookup count minus with-lookup count.');
    console.log('');

    for (const fragment of fragments) {
        const withLookupCount = countText(lab, fragment.text, 'with-lookup');
        const withoutLookupCount = countText(lab, fragment.text, 'without-lookup');
        const baselineCount = lab.countText(fragment.text);
        if (withLookupCount !== baselineCount) {
            throw new Error(
                'with-lookup baseline does not match TekkenBpeLab.countText() for ' +
                fragment.fixture + ' / ' + fragment.label + ': ' +
                withLookupCount + ' vs ' + baselineCount + '.'
            );
        }

        console.log('Fixture: ' + fragment.fixture);
        console.log('Fragment: ' + fragment.label);
        console.log('Lab with-lookup count: ' + withLookupCount);
        console.log('Lab without-lookup count: ' + withoutLookupCount);
        console.log('Lab delta (without-lookup - with-lookup): ' +
            (withoutLookupCount - withLookupCount));
        console.log('Lab default baseline: PASS');
        console.log('');
    }

    console.log('No Ollama request or generation was performed.');
    console.log('These are Lab-only counts, not production spans or production token IDs.');
}

try {
    main();
} catch (error) {
    console.error('LAB-ONLY EXPERIMENT FAILED: ' + error.message);
    process.exitCode = 1;
}
