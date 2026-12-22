'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const EXPECTED_TEKKEN_SHA256 = '600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843';
const EXPECTED_MERGES_SHA256 = '7663c1c25db059ed473ab21d85ba53f3df50c48747296737990f0cfabe58ae30';
const EXPECTED_MERGE_COUNT = 269443;
const LLAMA_CPP_REVISION = 'b10242';
const TEKKEN_LLAMA_CPP_PATTERN = "[^\\r\\n\\p{L}\\p{N}]?((?=[\\p{L}])([^a-z]))*((?=[\\p{L}])([^A-Z]))+|[^\\r\\n\\p{L}\\p{N}]?((?=[\\p{L}])([^a-z]))+((?=[\\p{L}])([^A-Z]))*|\\p{N}| ?[^\\s\\p{L}\\p{N}]+[\\r\\n/]*|\\s*[\\r\\n]+|\\s+(?!\\S)|\\s+";

function sha256(buffer) {
    return crypto.createHash('sha256').update(buffer).digest('hex');
}

function buildGpt2ByteDecoder() {
    const bytes = [];
    const codePoints = [];
    for (let value = 33; value <= 126; value += 1) bytes.push(value);
    for (let value = 161; value <= 172; value += 1) bytes.push(value);
    for (let value = 174; value <= 255; value += 1) bytes.push(value);
    codePoints.push(...bytes);
    let extra = 0;
    const visible = new Set(bytes);
    for (let value = 0; value < 256; value += 1) {
        if (!visible.has(value)) {
            bytes.push(value);
            codePoints.push(256 + extra);
            extra += 1;
        }
    }
    const decoder = new Map();
    for (let index = 0; index < bytes.length; index += 1) {
        decoder.set(String.fromCodePoint(codePoints[index]), bytes[index]);
    }
    return decoder;
}

const GPT2_BYTE_DECODER = buildGpt2ByteDecoder();

function decodeGpt2ByteString(value) {
    let output = '';
    for (const character of value) {
        const byte = GPT2_BYTE_DECODER.get(character);
        if (byte === undefined) {
            throw new Error('Unknown GPT-2 byte-alphabet character: ' + JSON.stringify(character));
        }
        output += String.fromCharCode(byte);
    }
    return output;
}

function pairKey(leftBytes, rightBytes) {
    return JSON.stringify([leftBytes, rightBytes]);
}


function splitPreservingMatches(text, pattern) {
    if (text.length === 0) return [];
    const regex = new RegExp(pattern.source, pattern.flags);
    const pieces = [];
    let offset = 0;
    for (const match of text.matchAll(regex)) {
        if (match.index > offset) pieces.push(text.slice(offset, match.index));
        if (match[0].length > 0) pieces.push(match[0]);
        offset = match.index + match[0].length;
    }
    if (offset < text.length) pieces.push(text.slice(offset));
    return pieces.filter(piece => piece.length > 0);
}

class TekkenBpeLab {
    #tokenIds;
    #tokenBytesById;
    #specialTokenOffset;
    #specialTokenIds;
    #specialSpellings;
    #mergePriorities;
    #preTokenizer;
    #metadata;

    constructor({
        tokenizerPath = path.join(__dirname, 'tekken.json'),
        mergesPath = path.join(__dirname, 'ollama-ministral-3-3b-merges.json')
    } = {}) {
        if (typeof tokenizerPath !== 'string' || typeof mergesPath !== 'string') {
            throw new TypeError('Tokenizer and merge-table paths must be strings.');
        }

        const tokenizerRaw = fs.readFileSync(tokenizerPath);
        const tokenizerHash = sha256(tokenizerRaw);
        if (tokenizerHash !== EXPECTED_TEKKEN_SHA256) {
            throw new Error('Tekken asset SHA-256 mismatch: ' + tokenizerHash);
        }
        const mergesRaw = fs.readFileSync(mergesPath);
        const mergesHash = sha256(mergesRaw);
        if (mergesHash !== EXPECTED_MERGES_SHA256) {
            throw new Error('Merge-table SHA-256 mismatch: ' + mergesHash);
        }

        const tokenizer = JSON.parse(tokenizerRaw.toString('utf8'));
        const merges = JSON.parse(mergesRaw.toString('utf8'));
        if (!tokenizer || !tokenizer.config || tokenizer.config.version !== 'v13' ||
            !Array.isArray(tokenizer.vocab) || !Array.isArray(merges) ||
            merges.length !== EXPECTED_MERGE_COUNT ||
            tokenizer.config.num_vocab_tokens !== tokenizer.config.default_vocab_size ||
            tokenizer.vocab.length !== tokenizer.config.default_vocab_size - tokenizer.config.default_num_special_tokens) {
            throw new Error('Tekken v13 or merge-table structure does not match the pinned assets.');
        }
        if (typeof tokenizer.config.pattern !== 'string' || tokenizer.config.pattern.length === 0) {
            throw new Error('Tekken v13 pre-tokenizer pattern is missing.');
        }

        this.#specialTokenOffset = tokenizer.config.default_num_special_tokens;
        if (!Number.isSafeInteger(this.#specialTokenOffset) || this.#specialTokenOffset < 0 ||
            !Array.isArray(tokenizer.special_tokens) || tokenizer.special_tokens.length !== this.#specialTokenOffset) {
            throw new Error('Tekken special-token offset does not match the verified asset.');
        }
        this.#specialTokenIds = new Map();
        for (const item of tokenizer.special_tokens) {
            if (!item || typeof item.token_str !== 'string' || !Number.isSafeInteger(item.rank) ||
                item.rank < 0 || item.rank >= this.#specialTokenOffset || this.#specialTokenIds.has(item.token_str)) {
                throw new Error('Invalid or duplicate Tekken special-token record.');
            }
            this.#specialTokenIds.set(item.token_str, item.rank);
        }
        const specialSpellings = [...this.#specialTokenIds.keys()].sort((left, right) => right.length - left.length);
        this.#specialSpellings = specialSpellings;
        this.#tokenIds = new Map();
        this.#tokenBytesById = new Map();
        for (let index = 0; index < tokenizer.vocab.length; index += 1) {
            const item = tokenizer.vocab[index];
            if (!item || item.rank !== index || typeof item.token_bytes !== 'string') {
                throw new Error('Invalid Tekken vocabulary record at index ' + index + '.');
            }
            const bytes = Buffer.from(item.token_bytes, 'base64').toString('latin1');
            if (this.#tokenIds.has(bytes)) {
                throw new Error('Duplicate token byte sequence at vocabulary index ' + index + '.');
            }
            const tokenId = item.rank + this.#specialTokenOffset;
            this.#tokenIds.set(bytes, tokenId);
            this.#tokenBytesById.set(tokenId, bytes);
        }
        for (let byte = 0; byte < 256; byte += 1) {
            if (!this.#tokenIds.has(String.fromCharCode(byte))) {
                throw new Error('Tekken vocabulary is missing required byte token 0x' + byte.toString(16) + '.');
            }
        }

        this.#mergePriorities = new Map();
        for (let index = 0; index < merges.length; index += 1) {
            const record = merges[index];
            if (typeof record !== 'string') {
                throw new Error('Invalid merge-table record at index ' + index + '.');
            }
            const separator = record.indexOf(' ', 1);
            if (separator < 0) {
                throw new Error('Merge-table record ' + index + ' has no operand separator.');
            }
            const left = decodeGpt2ByteString(record.slice(0, separator));
            const right = decodeGpt2ByteString(record.slice(separator + 1));
            const key = pairKey(left, right);
            if (this.#mergePriorities.has(key)) {
                throw new Error('Duplicate decoded merge pair at index ' + index + '.');
            }
            if (!this.#tokenIds.has(left) || !this.#tokenIds.has(right) || !this.#tokenIds.has(left + right)) {
                throw new Error('Merge record ' + index + ' references bytes absent from Tekken vocabulary.');
            }
            this.#mergePriorities.set(key, index);
        }

        try {
            this.#preTokenizer = new RegExp(TEKKEN_LLAMA_CPP_PATTERN, 'gu');
        } catch (error) {
            throw new Error('Tekken v13 pre-tokenizer pattern cannot be compiled by this Node.js runtime.', { cause: error });
        }

        this.#metadata = Object.freeze({
            tokenizer: 'Tekken v13',
            llamaCppRevision: LLAMA_CPP_REVISION,
            preTokenizer: 'llama.cpp b10242 Tekken compatibility pattern',
            ignoreMerges: true,
            vocabularyTokens: this.#tokenIds.size,
            specialTokenOffset: this.#specialTokenOffset,
            specialTokenCount: this.#specialTokenIds.size,
            mergeRecords: this.#mergePriorities.size,
            tokenizerSha256: tokenizerHash,
            mergesSha256: mergesHash
        });
    }

    getMetadata() { return this.#metadata; }

    getMergePriority(leftBytes, rightBytes) {
        if (typeof leftBytes !== 'string' || typeof rightBytes !== 'string') {
            throw new TypeError('Merge operands must be latin1 byte strings.');
        }
        const priority = this.#mergePriorities.get(pairKey(leftBytes, rightBytes));
        return priority === undefined ? null : priority;
    }

    getTokenIdForBytes(bytes) {
        if (typeof bytes !== 'string') throw new TypeError('Token bytes must be a latin1 string.');
        const tokenId = this.#tokenIds.get(bytes);
        return tokenId === undefined ? null : tokenId;
    }

    getVocabularyRankForBytes(bytes) {
        const tokenId = this.getTokenIdForBytes(bytes);
        return tokenId === null ? null : tokenId - this.#specialTokenOffset;
    }

    getTokenBytes(tokenId) {
        const bytes = this.#tokenBytesById.get(tokenId);
        return bytes === undefined ? null : Buffer.from(bytes, 'latin1');
    }

    #encodePiece(piece) {
        const bytes = Buffer.from(piece, 'utf8').toString('latin1');
        if (bytes.length === 0) return [];

        const wholeWordToken = this.#tokenIds.get(bytes);
        if (wholeWordToken !== undefined) return [wholeWordToken];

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
            const priority = this.#mergePriorities.get(pairKey(left.text, right.text));
            if (priority === undefined) return;
            push({
                priority,
                left: leftIndex,
                right: rightIndex,
                text: left.text + right.text
            });
        };

        for (let index = 0; index < nodes.length - 1; index += 1) pushPair(index, index + 1);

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

        const output = [];
        for (const node of nodes) {
            if (!node.alive) continue;
            const tokenId = this.#tokenIds.get(node.text);
            if (tokenId !== undefined) {
                output.push(tokenId);
                continue;
            }
            for (const byte of node.text) {
                const byteToken = this.#tokenIds.get(byte);
                if (byteToken === undefined) {
                    throw new Error('Tekken vocabulary has no fallback token for byte 0x' +
                        byte.charCodeAt(0).toString(16) + '.');
                }
                output.push(byteToken);
            }
        }
        return output;
    }


    // Diagnostic entry point: use the same pinned BPE implementation with
    // an explicitly selected pre-tokenizer pattern. The default path is unchanged.
    encodeTextWithPattern(text, pattern) {
        if (typeof text !== 'string') throw new TypeError('Tekken tokenizer accepts strings only.');
        if (typeof pattern !== 'string' || pattern.length === 0) {
            throw new TypeError('A non-empty pre-tokenizer pattern string is required.');
        }
        const normalized = Buffer.from(text, 'utf8').toString('utf8');
        if (normalized.length === 0) return [];
        let regex;
        try {
            regex = new RegExp(pattern, 'gu');
        } catch (error) {
            throw new Error('The requested pre-tokenizer pattern cannot be compiled.', { cause: error });
        }
        const pieces = splitPreservingMatches(normalized, regex);
        if (pieces.join('') !== normalized) {
            throw new Error('The selected pre-tokenizer did not preserve the input text.');
        }
        return pieces.flatMap(piece => this.#encodePiece(piece));
    }

    encodeText(text) {
        if (typeof text !== 'string') throw new TypeError('Tekken tokenizer accepts strings only.');
        const normalized = Buffer.from(text, 'utf8').toString('utf8');
        if (normalized.length === 0) return [];
        const pieces = splitPreservingMatches(normalized, this.#preTokenizer);
        if (pieces.join('') !== normalized) {
            throw new Error('Tekken pre-tokenizer did not preserve the input text.');
        }
        return pieces.flatMap(piece => this.#encodePiece(piece));
    }

    encodeRenderedText(text) {
        if (typeof text !== 'string') throw new TypeError('Rendered text must be a string.');
        const normalized = Buffer.from(text, 'utf8').toString('utf8');
        const output = [];
        let offset = 0;
        while (offset < normalized.length) {
            let nextIndex = -1;
            let nextToken = null;
            for (const spelling of this.#specialSpellings) {
                const index = normalized.indexOf(spelling, offset);
                if (index >= 0 && (nextIndex < 0 || index < nextIndex)) {
                    nextIndex = index;
                    nextToken = spelling;
                }
            }
            if (nextIndex < 0) {
                output.push(...this.encodeText(normalized.slice(offset)));
                offset = normalized.length;
                break;
            }
            if (nextIndex > offset) output.push(...this.encodeText(normalized.slice(offset, nextIndex)));
            const tokenId = this.#specialTokenIds.get(nextToken);
            if (tokenId === undefined) throw new Error('Unknown rendered special token: ' + nextToken);
            output.push(tokenId);
            offset = nextIndex + nextToken.length;
        }
        return output;
    }

    encodeOllamaMinistral3Prompt(messages) {
        if (!Array.isArray(messages) || messages.length === 0) {
            throw new TypeError('A non-empty messages array is required.');
        }
        const collated = [];
        for (const [index, message] of messages.entries()) {
            if (!message || !['system', 'user'].includes(message.role) || typeof message.content !== 'string') {
                throw new TypeError('Only explicit system/user messages are supported by this first prompt-ID harness (index ' + index + ').');
            }
            const previous = collated[collated.length - 1];
            if (previous && previous.role === message.role) previous.content += "\n\n" + message.content;
            else collated.push({ role: message.role, content: message.content });
        }
        if (!collated.some(message => message.role === 'system')) {
            throw new Error('An explicit system message is required; model-level fallback is not guessed.');
        }
        const special = token => {
            const id = this.#specialTokenIds.get(token);
            if (id === undefined) throw new Error('Required Ministral special token is missing: ' + token);
            return id;
        };
        const output = [special('<s>')];
        for (const message of collated) {
            if (message.role === 'system') {
                output.push(special('[SYSTEM_PROMPT]'));
                output.push(...this.encodeRenderedText(message.content));
                output.push(special('[/SYSTEM_PROMPT]'));
            } else {
                output.push(special('[INST]'));
                output.push(...this.encodeRenderedText(message.content));
                output.push(special('[/INST]'));
            }
        }
        // The pinned Ollama template ends with one literal LF.
        output.push(...this.encodeText("\n"));
        return output;
    }

    countText(text) { return this.encodeText(text).length; }
}

module.exports = {
    EXPECTED_TEKKEN_SHA256,
    EXPECTED_MERGES_SHA256,
    EXPECTED_MERGE_COUNT,
    LLAMA_CPP_REVISION,
    TEKKEN_LLAMA_CPP_PATTERN,
    TekkenBpeLab,
    decodeGpt2ByteString,
    pairKey
};
