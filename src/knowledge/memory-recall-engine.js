'use strict';

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const DAY_MS = 24 * 60 * 60 * 1000;

const STOP_WORDS = new Set([
    'а', 'без', 'бы', 'был', 'была', 'были', 'быть', 'в', 'вам', 'вас', 'весь',
    'во', 'вот', 'все', 'всего', 'вы', 'где', 'да', 'для', 'до', 'его', 'ее',
    'если', 'есть', 'еще', 'же', 'за', 'и', 'из', 'или', 'им', 'их', 'к', 'как',
    'ко', 'когда', 'кто', 'мне', 'может', 'мы', 'на', 'над', 'надо', 'наш', 'не',
    'него', 'нее', 'нет', 'ни', 'них', 'но', 'ну', 'о', 'об', 'один', 'она',
    'они', 'оно', 'от', 'по', 'под', 'при', 'про', 'с', 'сам', 'свой', 'себя',
    'со', 'так', 'такой', 'там', 'те', 'тем', 'то', 'того', 'тоже', 'той', 'только',
    'том', 'ты', 'у', 'уже', 'хотя', 'чего', 'чем', 'что', 'чтобы', 'эта', 'эти',
    'это', 'этот', 'я', 'the', 'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by',
    'for', 'from', 'in', 'is', 'it', 'of', 'on', 'or', 'that', 'the', 'to', 'was',
    'were', 'with'
]);

function isPlainObject(value) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
}

function tokenize(value) {
    return [...new Set(
        value.normalize('NFKC').toLocaleLowerCase('ru-RU')
            .match(/[\p{L}\p{N}]{2,}/gu) ?? []
    )].filter(token => !STOP_WORDS.has(token));
}

function validateLimit(limit) {
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
        throw new RangeError(`limit должен быть целым числом от 1 до ${MAX_LIMIT}.`);
    }
    return limit;
}

function validateEntry(entry, label) {
    if (!isPlainObject(entry)) throw new TypeError(`${label} должен быть объектом.`);
    for (const field of ['id', 'content', 'source', 'confidence', 'createdAt', 'updatedAt']) {
        if (typeof entry[field] !== 'string' || entry[field].trim() === '') {
            throw new TypeError(`${label}.${field} должен быть непустой строкой.`);
        }
    }
    if (!['confirmed', 'unverified'].includes(entry.confidence)) {
        throw new TypeError(`${label}.confidence имеет недопустимое значение.`);
    }
    if (Number.isNaN(Date.parse(entry.updatedAt)) || Number.isNaN(Date.parse(entry.createdAt))) {
        throw new TypeError(`${label} содержит некорректную дату.`);
    }
    return Object.freeze({ ...entry });
}

function calculateMatch(entry, queryTokens, normalizedQuery, nowMs) {
    const content = entry.content.normalize('NFKC').toLocaleLowerCase('ru-RU');
    const source = entry.source.normalize('NFKC').toLocaleLowerCase('ru-RU');
    const contentTokens = new Set(tokenize(content));
    const sourceTokens = new Set(tokenize(source));
    const matchedTerms = queryTokens.filter(token => contentTokens.has(token));
    const sourceTerms = queryTokens.filter(token => sourceTokens.has(token));

    if (matchedTerms.length === 0 && sourceTerms.length === 0) return null;

    const phraseMatch = content.includes(normalizedQuery) ? 4 : 0;
    const contentScore = matchedTerms.length * 2;
    const sourceScore = sourceTerms.length * 0.25;
    const ageDays = Math.max(0, (nowMs - Date.parse(entry.updatedAt)) / DAY_MS);
    const recencyScore = Math.max(0, 0.5 * (1 - Math.min(ageDays, 90) / 90));
    const confidenceBonus = entry.confidence === 'confirmed' ? 0.25 : 0;
    const score = phraseMatch + contentScore + sourceScore + recencyScore + confidenceBonus;

    const reasons = [];
    if (phraseMatch > 0) reasons.push('полное совпадение фразы');
    if (matchedTerms.length > 0) reasons.push(`совпали слова: ${matchedTerms.join(', ')}`);
    if (sourceTerms.length > 0) reasons.push(`совпадение в источнике: ${sourceTerms.join(', ')}`);
    if (entry.confidence === 'confirmed') reasons.push('запись подтверждена');

    return Object.freeze({
        entry,
        score: Number(score.toFixed(4)),
        matchedTerms: Object.freeze(matchedTerms),
        sourceTerms: Object.freeze(sourceTerms),
        reason: reasons.join('; '),
        ageDays: Number(ageDays.toFixed(2))
    });
}

class MemoryRecallEngine {
    #memory;
    #clock;

    constructor({ memory, clock = () => new Date() } = {}) {
        if (!memory || typeof memory.list !== 'function') {
            throw new TypeError('MemoryRecallEngine требует MemoryStore с методом list().');
        }
        if (typeof clock !== 'function') throw new TypeError('clock должен быть функцией.');
        this.#memory = memory;
        this.#clock = clock;
    }

    async recall(query, options = {}) {
        if (typeof query !== 'string' || query.trim() === '') {
            throw new TypeError('Поисковый запрос должен быть непустой строкой.');
        }
        if (!isPlainObject(options)) throw new TypeError('Параметры recall должны быть объектом.');
        for (const key of Object.keys(options)) {
            if (key !== 'limit') throw new TypeError(`Неизвестный параметр recall: "${key}".`);
        }

        const limit = options.limit === undefined ? DEFAULT_LIMIT : validateLimit(options.limit);
        const normalizedQuery = query.normalize('NFKC').toLocaleLowerCase('ru-RU').trim().replace(/\s+/gu, ' ');
        const queryTokens = tokenize(query);
        if (queryTokens.length === 0) {
            return Object.freeze({
                query,
                matches: Object.freeze([]),
                summary: Object.freeze({ total: 0, confirmed: 0, unverified: 0 }),
                metadata: Object.freeze({ strategy: 'lexical', semanticSearch: false, reason: 'Запрос не содержит поисковых слов.' })
            });
        }

        const now = this.#clock();
        const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();
        if (!Number.isFinite(nowMs)) throw new TypeError('clock вернул некорректное время.');

        // Rejected records are deliberately never loaded into the recall candidate set.
        const [confirmed, unverified] = await Promise.all([
            this.#memory.list({ confidence: 'confirmed' }),
            this.#memory.list({ confidence: 'unverified' })
        ]);
        if (!Array.isArray(confirmed) || !Array.isArray(unverified)) {
            throw new TypeError('MemoryStore.list() должен возвращать массивы.');
        }

        const candidates = [
            ...confirmed.map((entry, index) => validateEntry(entry, `confirmed[${index}]`)),
            ...unverified.map((entry, index) => validateEntry(entry, `unverified[${index}]`))
        ];
        const ids = new Set();
        for (const entry of candidates) {
            if (ids.has(entry.id)) throw new Error(`Повторяющийся ID записи в памяти: ${entry.id}.`);
            ids.add(entry.id);
        }

        const matches = candidates
            .map(entry => calculateMatch(entry, queryTokens, normalizedQuery, nowMs))
            .filter(Boolean)
            .sort((left, right) => {
                const scoreDifference = right.score - left.score;
                if (scoreDifference !== 0) return scoreDifference;
                if (left.entry.confidence !== right.entry.confidence) {
                    return left.entry.confidence === 'confirmed' ? -1 : 1;
                }
                return Date.parse(right.entry.updatedAt) - Date.parse(left.entry.updatedAt);
            });
        const selected = matches.slice(0, limit);
        const selectedConfirmed = selected.filter(match => match.entry.confidence === 'confirmed').length;

        return Object.freeze({
            query,
            matches: Object.freeze(selected),
            summary: Object.freeze({
                total: selected.length,
                confirmed: selectedConfirmed,
                unverified: selected.length - selectedConfirmed
            }),
            metadata: Object.freeze({
                strategy: 'lexical',
                semanticSearch: false,
                candidateCount: candidates.length,
                omitted: Math.max(0, matches.length - selected.length),
                note: 'Результаты являются кандидатами для контекста, а не новыми подтверждёнными фактами.'
            })
        });
    }
}

module.exports = MemoryRecallEngine;
