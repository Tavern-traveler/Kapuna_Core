'use strict';

const fs = require('node:fs');
const crypto = require('node:crypto');

const EXPECTED_TEKKEN_SHA256 = '600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843';
const OLLAMA_VERSION = '0.32.6';
const LLAMA_CPP_PRETOKENIZER_VERSION = 'b10242';
const REQUIRED_SPECIAL_TOKENS = Object.freeze([
    '<s>',
    '</s>',
    '[INST]',
    '[/INST]',
    '[AVAILABLE_TOOLS]',
    '[/AVAILABLE_TOOLS]',
    '[TOOL_RESULTS]',
    '[/TOOL_RESULTS]',
    '[TOOL_CALLS]',
    '[SYSTEM_PROMPT]',
    '[/SYSTEM_PROMPT]'
]);

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isPlainObject(value) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
}

function stableObject(value) {
    if (Array.isArray(value)) return value.map(stableObject);
    if (!isPlainObject(value)) return value;
    const result = {};
    for (const key of Object.keys(value).sort()) result[key] = stableObject(value[key]);
    return result;
}

function goJsonStringify(value) {
    return JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, character => ({
        '<': '\\u003c',
        '>': '\\u003e',
        '&': '\\u0026',
        '\u2028': '\\u2028',
        '\u2029': '\\u2029'
    })[character]);
}

function orderedPropertySchema(schema) {
    if (!isPlainObject(schema)) throw new TypeError('Определение свойства инструмента должно быть объектом.');
    const result = {};
    if (Array.isArray(schema.anyOf) && schema.anyOf.length > 0) {
        result.anyOf = schema.anyOf.map(orderedPropertySchema);
    }
    if (typeof schema.type === 'string' && schema.type.length > 0) {
        result.type = schema.type;
    } else if (Array.isArray(schema.type) && schema.type.length > 0) {
        result.type = schema.type.length === 1 ? schema.type[0] : [...schema.type];
    }
    if (schema.items !== undefined && schema.items !== null) result.items = stableObject(schema.items);
    if (typeof schema.description === 'string' && schema.description.length > 0) result.description = schema.description;
    if (Array.isArray(schema.enum) && schema.enum.length > 0) result.enum = stableObject(schema.enum);
    if (isPlainObject(schema.properties)) {
        const nested = {};
        for (const name of Object.keys(schema.properties).sort()) {
            nested[name] = orderedPropertySchema(schema.properties[name]);
        }
        result.properties = nested;
    }
    if (Array.isArray(schema.required) && schema.required.length > 0) result.required = [...schema.required];
    // Ollama v0.32.6 api.ToolProperty discards unknown JSON Schema keys.
    return result;
}

function toTemplateTools(tools) {
    if (!Array.isArray(tools) || tools.length === 0) return [];
    return tools.map((tool, index) => {
        if (!isPlainObject(tool) || typeof tool.name !== 'string' ||
            typeof tool.description !== 'string' || !isPlainObject(tool.inputSchema)) {
            throw new TypeError(`Некорректное описание инструмента ${index} для подсчёта токенов.`);
        }
        const source = tool.inputSchema;
        if (typeof source.type !== 'string' || source.type.length === 0) {
            throw new TypeError(`Некорректный type в inputSchema инструмента ${tool.name}.`);
        }
        const parameters = { type: source.type };
        if (source.$defs !== undefined && source.$defs !== null) parameters.$defs = stableObject(source.$defs);
        if (source.items !== undefined && source.items !== null) parameters.items = stableObject(source.items);
        if (Array.isArray(source.required) && source.required.length > 0) parameters.required = [...source.required];
        const properties = {};
        if (isPlainObject(source.properties)) {
            for (const name of Object.keys(source.properties).sort()) {
                properties[name] = orderedPropertySchema(source.properties[name]);
            }
        }
        parameters.properties = properties;
        const templateTool = {
            type: 'function',
            function: {
                name: tool.name,
                description: tool.description,
                parameters
            }
        };
        if (tool.items !== undefined && tool.items !== null) {
            return { type: 'function', items: stableObject(tool.items), function: templateTool.function };
        }
        return templateTool;
    });
}

function splitPreservingMatches(text, pattern) {
    if (text.length === 0) return [];
    const regex = new RegExp(pattern.source, pattern.flags);
    const parts = [];
    let lastIndex = 0;
    for (const match of text.matchAll(regex)) {
        if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));
        if (match[0].length > 0) parts.push(match[0]);
        lastIndex = match.index + match[0].length;
    }
    if (lastIndex < text.length) parts.push(text.slice(lastIndex));
    return parts;
}

const LETTER_RE = /\p{L}/u;
const NUMBER_RE = /\p{N}/u;
const WHITESPACE_RE = /\p{White_Space}/u;

function splitGpt2Custom(text) {
    const codePoints = Array.from(text);
    const parts = [];
    let position = 0;
    let previousEnd = 0;
    const isLetter = index => index >= 0 && index < codePoints.length && LETTER_RE.test(codePoints[index]);
    const isNumber = index => index >= 0 && index < codePoints.length && NUMBER_RE.test(codePoints[index]);
    const isWhitespace = index => index >= 0 && index < codePoints.length && WHITESPACE_RE.test(codePoints[index]);
    // llama.cpp sets UNDEFINED (0x0001) for unassigned code points, so they still
    // have a non-zero flags word and join the custom non-word run.
    const hasFlags = index => index >= 0 && index < codePoints.length;
    while (position < codePoints.length) {
        const current = codePoints[position];

        // The b10242 GPT-2 splitter isolates the lowercase contraction suffixes.
        if (current === "'" && position + 1 < codePoints.length) {
            const next = codePoints[position + 1];
            if (next === 's' || next === 't' || next === 'm' || next === 'd') {
                position += 2;
                parts.push(codePoints.slice(previousEnd, position).join(''));
                previousEnd = position;
                continue;
            }
            if (position + 2 < codePoints.length) {
                const nextNext = codePoints[position + 2];
                if ((next === 'r' && nextNext === 'e') ||
                    (next === 'v' && nextNext === 'e') ||
                    (next === 'l' && nextNext === 'l')) {
                    position += 3;
                    parts.push(codePoints.slice(previousEnd, position).join(''));
                    previousEnd = position;
                    continue;
                }
            }
        }

        const flags2Index = current === ' ' ? position + 1 : position;
        if (isLetter(flags2Index)) {
            if (current === ' ') position += 1;
            while (isLetter(position)) position += 1;
            parts.push(codePoints.slice(previousEnd, position).join(''));
            previousEnd = position;
            continue;
        }
        if (isNumber(flags2Index)) {
            if (current === ' ') position += 1;
            while (isNumber(position)) position += 1;
            parts.push(codePoints.slice(previousEnd, position).join(''));
            previousEnd = position;
            continue;
        }
        if (!isWhitespace(flags2Index) && !isLetter(flags2Index) && !isNumber(flags2Index) && hasFlags(flags2Index)) {
            if (current === ' ') position += 1;
            while (!isWhitespace(position) && !isLetter(position) && !isNumber(position) && hasFlags(position)) position += 1;
            parts.push(codePoints.slice(previousEnd, position).join(''));
            previousEnd = position;
            continue;
        }

        let whitespaceCount = 0;
        while (isWhitespace(position + whitespaceCount)) whitespaceCount += 1;
        if (whitespaceCount > 1 && position + whitespaceCount < codePoints.length) {
            position += whitespaceCount - 1;
            parts.push(codePoints.slice(previousEnd, position).join(''));
            previousEnd = position;
            continue;
        }
        if (whitespaceCount > 0) {
            position += whitespaceCount;
            parts.push(codePoints.slice(previousEnd, position).join(''));
            previousEnd = position;
            continue;
        }

        position += 1;
        parts.push(codePoints.slice(previousEnd, position).join(''));
        previousEnd = position;
    }

    if (previousEnd < codePoints.length) parts.push(codePoints.slice(previousEnd).join(''));
    if (parts.join('') !== text) throw new Error('GPT-2 custom splitter llama.cpp не сохранил исходный текст.');
    return parts.filter(part => part.length > 0);
}


const TEKKEN_LLAMA_CPP_PATTERN = "[^\\r\\n\\p{L}\\p{N}]?((?=[\\p{L}])([^a-z]))*((?=[\\p{L}])([^A-Z]))+|[^\\r\\n\\p{L}\\p{N}]?((?=[\\p{L}])([^a-z]))+((?=[\\p{L}])([^A-Z]))*|\\p{N}| ?[^\\s\\p{L}\\p{N}]+[\\r\\n/]*|\\s*[\\r\\n]+|\\s+(?!\\S)|\\s+";

const CATEGORY_MARKERS = Object.freeze({
    number: { marker: '\u00D1', ascii: '0-9' },
    letter: { marker: '\u00D2', ascii: 'A-Za-z' },
    mark: { marker: '\u00D4', ascii: '' }
});

const UNICODE_CATEGORY_TESTS = Object.freeze({
    number: /^\p{N}$/u,
    letter: /^\p{L}$/u,
    mark: /^\p{M}$/u,
    whitespace: /^\p{White_Space}$/u
});

function collapseCodePoint(character) {
    if (character.codePointAt(0) < 128) return character;
    if (UNICODE_CATEGORY_TESTS.whitespace.test(character)) return '\u000B';
    if (UNICODE_CATEGORY_TESTS.number.test(character)) return CATEGORY_MARKERS.number.marker;
    if (UNICODE_CATEGORY_TESTS.letter.test(character)) return CATEGORY_MARKERS.letter.marker;
    if (UNICODE_CATEGORY_TESTS.mark.test(character)) return CATEGORY_MARKERS.mark.marker;
    return '\u00D0';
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
                const info = CATEGORY_MARKERS[property === '\\p{N}' ? 'number'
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
    if (insideClass) throw new Error('Unclosed character class in collapsed pre-tokenizer pattern.');
    return output;
}

const COLLAPSED_TEKKEN_PATTERN = collapsePattern(TEKKEN_LLAMA_CPP_PATTERN);

function splitCompatibilityCollapsed(text) {
    if (text.length === 0) return [];
    const codePoints = Array.from(text);
    const collapsed = codePoints.map(collapseCodePoint).join('');
    if (collapsed.length !== codePoints.length) {
        throw new Error('Collapsed pre-tokenizer representation must contain one UTF-16 code unit per code point.');
    }
    const regex = new RegExp(COLLAPSED_TEKKEN_PATTERN, 'g');
    const pieces = [];
    let offset = 0;
    for (const match of collapsed.matchAll(regex)) {
        if (match.index > offset) pieces.push(codePoints.slice(offset, match.index).join(''));
        if (match[0].length > 0) {
            pieces.push(codePoints.slice(match.index, match.index + match[0].length).join(''));
        }
        offset = match.index + match[0].length;
    }
    if (offset < codePoints.length) pieces.push(codePoints.slice(offset).join(''));
    if (pieces.join('') !== text) {
        throw new Error('Category-collapsed Tekken compatibility pattern changed or lost source text.');
    }
    return pieces.filter(piece => piece.length > 0);
}

function collateMessages(messages) {
    if (!Array.isArray(messages) || messages.length === 0) {
        throw new TypeError('Для подсчёта prompt tokens нужен непустой массив messages.');
    }
    const collated = [];
    for (const [index, message] of messages.entries()) {
        if (!isPlainObject(message) || !['system', 'user', 'assistant', 'tool'].includes(message.role) ||
            typeof message.content !== 'string') {
            throw new TypeError(`Некорректное сообщение ${index} для подсчёта токенов.`);
        }
        const previous = collated[collated.length - 1];
        if (previous && previous.role === message.role && message.role !== 'tool') {
            previous.content += `\n\n${message.content}`;
        } else {
            collated.push({
                role: message.role,
                content: message.content,
                ...(Array.isArray(message.toolCalls) ? { toolCalls: message.toolCalls } : {})
            });
        }
    }
    return collated;
}

class TekkenV13Tokenizer {
    #ranks;
    #specialTokens;
    #specialPattern;
    #filePath;

    constructor({ tokenizerPath, expectedSha256 = EXPECTED_TEKKEN_SHA256 } = {}) {
        if (typeof tokenizerPath !== 'string' || tokenizerPath.trim() === '') {
            throw new TypeError('tokenizerPath должен быть непустым путём к tekken.json.');
        }
        const raw = fs.readFileSync(tokenizerPath);
        const actualHash = crypto.createHash('sha256').update(raw).digest('hex');
        if (expectedSha256 && actualHash !== expectedSha256) {
            throw new Error(`SHA-256 Tekken tokenizer не совпадает с ожидаемым: ${actualHash}.`);
        }
        let data;
        try {
            data = JSON.parse(raw.toString('utf8'));
        } catch (error) {
            throw new Error('Файл Tekken tokenizer содержит некорректный JSON.', { cause: error });
        }
        if (!isPlainObject(data) || !isPlainObject(data.config) ||
            data.config.version !== 'v13' || !Array.isArray(data.vocab) || !Array.isArray(data.special_tokens) ||
            data.config.num_vocab_tokens !== data.config.default_vocab_size ||
            data.vocab.length !== data.config.default_vocab_size - data.config.default_num_special_tokens ||
            data.config.default_num_special_tokens !== data.special_tokens.length) {
            throw new Error('Файл не соответствует ожидаемой структуре Tekken v13.');
        }
        if (typeof data.config.pattern !== 'string' || data.config.pattern.length === 0) {
            throw new Error('В Tekken v13 отсутствует исходный pre-tokenization pattern.');
        }
        this.#ranks = new Map();
        for (let index = 0; index < data.vocab.length; index += 1) {
            const item = data.vocab[index];
            if (!isPlainObject(item) || item.rank !== index || typeof item.token_bytes !== 'string') {
                throw new Error(`Некорректная запись Tekken vocabulary с индексом ${index}.`);
            }
            const bytes = Buffer.from(item.token_bytes, 'base64').toString('latin1');
            if (this.#ranks.has(bytes)) throw new Error(`Повторяющийся token byte sequence в индексе ${index}.`);
            this.#ranks.set(bytes, index);
        }
        this.#specialTokens = new Map();
        for (const item of data.special_tokens) {
            if (!isPlainObject(item) || typeof item.token_str !== 'string' || !Number.isSafeInteger(item.rank)) {
                throw new Error('Некорректная запись special token в Tekken vocabulary.');
            }
            this.#specialTokens.set(item.token_str, item.rank);
        }
        for (const token of REQUIRED_SPECIAL_TOKENS) {
            if (!this.#specialTokens.has(token)) throw new Error(`В Tekken v13 отсутствует special token ${token}.`);
        }
        const specialSpellings = [...this.#specialTokens.keys()].sort((left, right) => right.length - left.length);
        this.#specialPattern = new RegExp(specialSpellings.map(escapeRegex).join('|'), 'gu');
        this.#filePath = tokenizerPath;
    }

    getMetadata() {
        return Object.freeze({
            tokenizer: 'Tekken vocabulary v13',
            version: 'v13',
            preTokenizer: 'llama.cpp b10242 Tekken compatibility pattern + category collapse',
            preTokenizerVersion: LLAMA_CPP_PRETOKENIZER_VERSION,
            preTokenizerImplementation: 'Tekken compatibility regex over one-code-unit Unicode-category-collapsed text',
            ollamaVersion: OLLAMA_VERSION,
            vocabSize: this.#ranks.size + this.#specialTokens.size,
            sha256: EXPECTED_TEKKEN_SHA256,
            filePath: this.#filePath
        });
    }

    #countPiece(piece) {
        const bytes = Buffer.from(piece, 'utf8');
        if (bytes.length === 0) return 0;
        const nodes = Array.from(bytes, (byte, index) => ({
            text: String.fromCharCode(byte),
            previous: index - 1,
            next: index + 1 < bytes.length ? index + 1 : -1,
            generation: 0,
            alive: true
        }));
        const heap = [];
        const isEarlier = (left, right) => left.rank < right.rank ||
            (left.rank === right.rank && left.left < right.left);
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
            if (!left.alive || !right.alive || left.next !== rightIndex) return;
            const rank = this.#ranks.get(left.text + right.text);
            if (rank === undefined) return;
            push({
                rank,
                left: leftIndex,
                right: rightIndex,
                leftGeneration: left.generation,
                rightGeneration: right.generation
            });
        };

        for (let index = 0; index < nodes.length - 1; index += 1) pushPair(index, index + 1);
        while (heap.length > 0) {
            const candidate = pop();
            const left = nodes[candidate.left];
            const right = nodes[candidate.right];
            if (!left.alive || !right.alive || left.next !== candidate.right ||
                left.generation !== candidate.leftGeneration || right.generation !== candidate.rightGeneration) {
                continue;
            }
            const merged = left.text + right.text;
            if (this.#ranks.get(merged) !== candidate.rank) continue;
            left.text = merged;
            left.generation += 1;
            left.next = right.next;
            right.alive = false;
            right.generation += 1;
            if (right.next >= 0) nodes[right.next].previous = candidate.left;
            pushPair(left.previous, candidate.left);
            pushPair(candidate.left, left.next);
        }
        let count = 0;
        for (const node of nodes) if (node.alive) count += 1;
        return count;
    }

    countText(text) {
        if (typeof text !== 'string') throw new TypeError('Tekken tokenizer принимает только строки.');
        const normalizedText = Buffer.from(text, 'utf8').toString('utf8');
        const pieces = splitCompatibilityCollapsed(normalizedText);
        if (pieces.join('') !== normalizedText) throw new Error('Tekken compatibility pre-tokenizer потерял часть исходного текста.');
        return pieces.reduce((total, piece) => total + this.#countPiece(piece), 0);
    }

    #special(token) {
        const rank = this.#specialTokens.get(token);
        if (rank === undefined) throw new Error(`Неизвестный special token: ${token}.`);
        return 1;
    }

    #countRenderedText(text) {
        if (typeof text !== 'string') throw new TypeError('Rendered prompt content должен быть строкой.');
        const normalizedText = Buffer.from(text, 'utf8').toString('utf8');
        let count = 0;
        let lastIndex = 0;
        this.#specialPattern.lastIndex = 0;
        for (const match of normalizedText.matchAll(this.#specialPattern)) {
            count += this.countText(normalizedText.slice(lastIndex, match.index));
            count += 1;
            lastIndex = match.index + match[0].length;
        }
        count += this.countText(normalizedText.slice(lastIndex));
        return count;
    }

    countOllamaMinistral3Prompt(messages, tools = []) {
        if (!Array.isArray(tools)) throw new TypeError('tools должен быть массивом.');
        const collated = collateMessages(messages);
        if (!collated.some(message => message.role === 'system')) {
            throw new Error('Для точного подсчёта Ministral 3 требуется явное system-сообщение; model-level SYSTEM fallback не угадывается.');
        }
        const templateTools = toTemplateTools(tools);
        let count = this.#special('<s>'); // GGUF metadata: tokenizer.ggml.add_bos_token=true.

        for (let index = 0; index < collated.length; index += 1) {
            const message = collated[index];
            const remainingMessages = collated.length - index;
            if (message.role === 'system') {
                count += this.#special('[SYSTEM_PROMPT]');
                count += this.#countRenderedText(message.content);
                count += this.#special('[/SYSTEM_PROMPT]');
            } else if (message.role === 'user') {
                if (templateTools.length > 0 && remainingMessages <= 2) {
                    count += this.#special('[AVAILABLE_TOOLS]');
                    count += this.#countRenderedText(goJsonStringify(templateTools));
                    count += this.#special('[/AVAILABLE_TOOLS]');
                }
                count += this.#special('[INST]');
                count += this.#countRenderedText(message.content);
                count += this.#special('[/INST]');
            } else if (message.role === 'assistant') {
                if (message.content) {
                    count += this.#countRenderedText(message.content);
                    if (remainingMessages > 1) count += this.#special('</s>');
                } else if (Array.isArray(message.toolCalls) && message.toolCalls.length > 0) {
                    count += this.#special('[TOOL_CALLS]');
                    count += this.countText('[');
                    for (const call of message.toolCalls) {
                        if (!isPlainObject(call) || typeof call.name !== 'string' || !isPlainObject(call.arguments)) {
                            throw new TypeError('Некорректный tool call в истории для подсчёта токенов.');
                        }
                        count += this.#countRenderedText(goJsonStringify({ name: call.name, arguments: stableObject(call.arguments) }));
                    }
                    count += this.countText(']');
                    count += this.#special('</s>');
                }
            } else if (message.role === 'tool') {
                count += this.#special('[TOOL_RESULTS]');
                count += this.#countRenderedText(`{"content": ${message.content}}`);
                count += this.#special('[/TOOL_RESULTS]');
            }
        }
        // The pinned Ollama Ministral 3 template emits one terminal LF after the rendered prompt.
        // This path requires an explicit System message above; the model-level fallback remains fail-closed.
        count += this.countText('\n');
        if (!Number.isSafeInteger(count) || count < 1) throw new Error('Tekken вернул некорректное число prompt tokens.');
        return count;
    }
}

function createMinistral3TokenCounter({ tokenizerPath } = {}) {
    const tokenizer = new TekkenV13Tokenizer({ tokenizerPath });
    const counter = (messages, tools = []) => tokenizer.countOllamaMinistral3Prompt(messages, tools);
    Object.defineProperty(counter, 'metadata', { value: tokenizer.getMetadata(), enumerable: true });
    return counter;
}

module.exports = {
    EXPECTED_TEKKEN_SHA256,
    LLAMA_CPP_PRETOKENIZER_VERSION,
    OLLAMA_VERSION,
    TekkenV13Tokenizer,
    createMinistral3TokenCounter,
    toTemplateTools,
    collateMessages,
    goJsonStringify,
    splitPreservingMatches,
    splitGpt2Custom
};
