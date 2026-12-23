'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const os = require('node:os');

const VERSION = 1;
const GENESIS_HASH = '0'.repeat(64);
const LOCK_TIMEOUT_MS = 10000;
const LOCK_RETRY_MS = 25;
const MAX_ITEMS = 1000;
const MAX_HISTORY_EVENTS = 5000;
const MAX_CONTENT_CHARS = 5000;
const MAX_SOURCE_CHARS = 256;
const MAX_REASON_CHARS = 1000;
const KINDS = new Set(['task', 'promise', 'reminder', 'responsibility', 'context']);
const STATUSES = new Set(['active', 'completed', 'cancelled']);
const ACTORS = new Set(['user', 'system']);
const OPERATIONS = new Set(['created', 'updated', 'completed', 'cancelled']);

function isPlainObject(value) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
}

function rejectUnknownFields(value, allowed, label) {
    if (!isPlainObject(value)) throw new TypeError(`${label} должен быть обычным объектом.`);
    for (const key of Object.keys(value)) {
        if (!allowed.has(key)) throw new TypeError(`Неизвестное поле "${key}" в ${label}.`);
    }
}

function requireString(value, label, max = MAX_CONTENT_CHARS) {
    if (typeof value !== 'string' || value.trim() === '' || value.length > max) {
        throw new TypeError(`${label} должен быть непустой строкой не длиннее ${max} символов.`);
    }
    return value.trim();
}

function validateDate(value, label, nullable = false) {
    if (nullable && value === null) return null;
    if (typeof value !== 'string' || value.trim() === '' || Number.isNaN(Date.parse(value))) {
        throw new TypeError(`${label} содержит некорректную дату.`);
    }
    return value;
}

function canonicalize(value) {
    if (value === null || typeof value !== 'object') return value;
    if (Array.isArray(value)) return value.map(canonicalize);
    const result = {};
    for (const key of Object.keys(value).sort()) result[key] = canonicalize(value[key]);
    return result;
}

function canonicalStringify(value) {
    return JSON.stringify(canonicalize(value));
}

function hashEvent(event) {
    const { hash, ...withoutHash } = event;
    return crypto.createHash('sha256').update(canonicalStringify(withoutHash), 'utf8').digest('hex');
}

function cloneItem(item) {
    return item === null ? null : { ...item };
}

function validateItem(item, label = 'working-memory item') {
    rejectUnknownFields(item, new Set([
        'id', 'kind', 'content', 'source', 'status', 'createdAt', 'updatedAt', 'expiresAt'
    ]), label);
    const normalized = {
        id: requireString(item.id, `${label}.id`, 128),
        kind: item.kind,
        content: requireString(item.content, `${label}.content`),
        source: requireString(item.source, `${label}.source`, MAX_SOURCE_CHARS),
        status: item.status,
        createdAt: validateDate(item.createdAt, `${label}.createdAt`),
        updatedAt: validateDate(item.updatedAt, `${label}.updatedAt`),
        expiresAt: validateDate(item.expiresAt, `${label}.expiresAt`, true)
    };
    if (!KINDS.has(normalized.kind)) throw new TypeError(`${label}.kind имеет недопустимое значение.`);
    if (!STATUSES.has(normalized.status)) throw new TypeError(`${label}.status имеет недопустимое значение.`);
    if (Date.parse(normalized.updatedAt) < Date.parse(normalized.createdAt)) {
        throw new TypeError(`${label}.updatedAt не может быть раньше createdAt.`);
    }
    if (normalized.expiresAt !== null && Date.parse(normalized.expiresAt) <= Date.parse(normalized.createdAt)) {
        throw new TypeError(`${label}.expiresAt должен быть позже createdAt.`);
    }
    return normalized;
}

function validateActorMetadata(metadata) {
    rejectUnknownFields(metadata, new Set(['actor', 'reason']), 'метаданных working memory');
    if (!ACTORS.has(metadata.actor)) throw new TypeError('actor должен быть user или system.');
    return {
        actor: metadata.actor,
        reason: requireString(metadata.reason, 'reason', MAX_REASON_CHARS)
    };
}

function validateEvent(event, expectedSequence, previousHash, state) {
    rejectUnknownFields(event, new Set([
        'sequence', 'itemId', 'operation', 'timestamp', 'actor', 'source', 'reason',
        'before', 'after', 'previousHash', 'hash'
    ]), 'события working memory');
    if (event.sequence !== expectedSequence) throw new Error('Нарушена последовательность истории working memory.');
    if (!OPERATIONS.has(event.operation)) throw new Error('Неизвестная операция working memory.');
    if (!ACTORS.has(event.actor)) throw new Error('Некорректный actor в истории working memory.');
    validateDate(event.timestamp, 'event.timestamp');
    requireString(event.itemId, 'event.itemId', 128);
    requireString(event.source, 'event.source', MAX_SOURCE_CHARS);
    requireString(event.reason, 'event.reason', MAX_REASON_CHARS);
    if (event.previousHash !== previousHash) throw new Error('Нарушена hash-chain working memory (previousHash).');
    if (event.hash !== hashEvent(event)) throw new Error('Нарушена hash-chain working memory (hash).');

    const before = event.before === null ? null : validateItem(event.before, 'event.before');
    const after = event.after === null ? null : validateItem(event.after, 'event.after');
    if (after && event.operation !== 'completed' && event.operation !== 'cancelled' && event.source !== after.source) {
        throw new Error(`Источник события ${event.sequence} не совпадает с записью.`);
    }
    if (before && (event.operation === 'completed' || event.operation === 'cancelled') && event.source !== before.source) {
        throw new Error(`Источник события ${event.sequence} не совпадает с исходной записью.`);
    }
    if (before && after && Date.parse(after.updatedAt) < Date.parse(before.updatedAt)) {
        throw new Error(`updatedAt события ${event.sequence} не может уменьшаться.`);
    }
    const current = state.get(event.itemId) ?? null;

    if (event.operation === 'created') {
        if (before !== null || after === null || current !== null || after.id !== event.itemId || after.status !== 'active') {
            throw new Error('Некорректный переход created в истории working memory.');
        }
    } else {
        if (before === null || after === null || current === null ||
            canonicalStringify(before) !== canonicalStringify(current) || after.id !== event.itemId) {
            throw new Error(`Некорректные снимки before/after в событии ${event.sequence}.`);
        }
        if (event.operation === 'updated' && after.status !== before.status) {
            throw new Error('Операция updated не должна менять status.');
        }
        if (event.operation === 'completed' && after.status !== 'completed') {
            throw new Error('Операция completed должна устанавливать status=completed.');
        }
        if (event.operation === 'cancelled' && after.status !== 'cancelled') {
            throw new Error('Операция cancelled должна устанавливать status=cancelled.');
        }
    }

    state.set(event.itemId, after);
    return event.hash;
}

function validateDocument(document) {
    rejectUnknownFields(document, new Set(['version', 'items', 'history']), 'документа working memory');
    if (document.version !== VERSION || !Array.isArray(document.items) || !Array.isArray(document.history)) {
        throw new Error('Некорректная версия или структура working-memory.json.');
    }
    if (document.items.length > MAX_ITEMS || document.history.length > MAX_HISTORY_EVENTS) {
        throw new Error('working-memory.json превышает допустимые лимиты записей или истории.');
    }
    const state = new Map();
    let previousHash = GENESIS_HASH;
    for (let index = 0; index < document.history.length; index += 1) {
        previousHash = validateEvent(document.history[index], index + 1, previousHash, state);
    }
    const items = document.items.map((item, index) => validateItem(item, `items[${index}]`));
    const ids = new Set();
    for (const item of items) {
        if (ids.has(item.id)) throw new Error(`Повторяющийся ID working memory: ${item.id}.`);
        ids.add(item.id);
    }
    const replayed = [...state.values()].sort((a, b) => a.id.localeCompare(b.id));
    const current = [...items].sort((a, b) => a.id.localeCompare(b.id));
    if (canonicalStringify(replayed) !== canonicalStringify(current)) {
        throw new Error('Текущее состояние working memory не совпадает с историей.');
    }
    return { version: VERSION, items, history: document.history.map(event => structuredClone(event)) };
}

function createEmptyDocument() {
    return { version: VERSION, items: [], history: [] };
}

class WorkingMemoryStore {
    #filePath;
    #clock;
    #idGenerator;
    #items = [];
    #history = [];
    #initialized = false;
    #initializationPromise = null;
    #writeQueue = Promise.resolve();
    #fileRevision = null;

    constructor({ filePath, clock = () => new Date(), idGenerator = () => crypto.randomUUID() } = {}) {
        if (typeof filePath !== 'string' || filePath.trim() === '') throw new TypeError('Необходимо указать filePath.');
        if (typeof clock !== 'function' || typeof idGenerator !== 'function') throw new TypeError('clock и idGenerator должны быть функциями.');
        this.#filePath = path.resolve(filePath);
        this.#clock = clock;
        this.#idGenerator = idGenerator;
    }

    async initialize() {
        if (this.#initialized) return;
        if (this.#initializationPromise) return this.#initializationPromise;
        this.#initializationPromise = this.#load();
        try {
            await this.#initializationPromise;
            this.#initialized = true;
        } catch (error) {
            this.#initializationPromise = null;
            throw error;
        }
    }

    #now() {
        const value = this.#clock();
        const date = value instanceof Date ? value : new Date(value);
        if (Number.isNaN(date.getTime())) throw new TypeError('clock вернул некорректное время.');
        return date;
    }

    #assertInitialized() {
        if (!this.#initialized) throw new Error('WorkingMemoryStore не инициализирован.');
    }

    async #load() {
        await fs.mkdir(path.dirname(this.#filePath), { recursive: true });
        let raw;
        try {
            raw = await fs.readFile(this.#filePath, 'utf8');
        } catch (error) {
            if (error.code !== 'ENOENT') throw error;
            const empty = createEmptyDocument();
            await this.#persist(empty);
            this.#items = [];
            this.#history = [];
            return;
        }
        this.#fileRevision = crypto.createHash('sha256').update(raw, 'utf8').digest('hex');
        let parsed;
        try {
            parsed = JSON.parse(raw);
        } catch (error) {
            throw new Error('working-memory.json содержит некорректный JSON.', { cause: error });
        }
        const validated = validateDocument(parsed);
        this.#items = validated.items;
        this.#history = validated.history;
    }

    async #acquireLock() {
        const lockPath = `${this.#filePath}.lock`;
        const token = crypto.randomUUID();
        const startedAt = Date.now();
        while (true) {
            let handle;
            try {
                handle = await fs.open(lockPath, 'wx');
            } catch (error) {
                if (error.code !== 'EEXIST') throw error;
                if (Date.now() - startedAt >= LOCK_TIMEOUT_MS) {
                    const timeout = new Error(`Истекло ожидание блокировки working memory: ${lockPath}`);
                    timeout.code = 'WORKING_MEMORY_LOCK_TIMEOUT';
                    throw timeout;
                }
                await new Promise(resolve => setTimeout(resolve, LOCK_RETRY_MS));
                continue;
            }

            // После успешного open('wx') файл принадлежит этому экземпляру.
            // Если запись метаданных или sync завершится ошибкой, не оставляем
            // собственную пустую/повреждённую блокировку до тайм-аута.
            try {
                await handle.writeFile(JSON.stringify({
                    token,
                    pid: process.pid,
                    hostname: os.hostname(),
                    createdAt: this.#now().toISOString()
                }), 'utf8');
                await handle.sync();
                await handle.close();
                return { lockPath, token };
            } catch (error) {
                await handle.close().catch(() => {});
                try {
                    await fs.unlink(lockPath);
                } catch (cleanupError) {
                    if (cleanupError.code !== 'ENOENT') {
                        error.cleanupError = cleanupError;
                    }
                }
                throw error;
            }
        }
    }

    async #releaseLock(lock) {
        try {
            const raw = await fs.readFile(lock.lockPath, 'utf8');
            const owner = JSON.parse(raw);
            if (owner.token === lock.token) await fs.unlink(lock.lockPath);
        } catch (error) {
            if (error.code !== 'ENOENT') throw error;
        }
    }

    async #persist(document) {
        const lock = await this.#acquireLock();
        let tempPath = null;
        try {
            let currentRaw = null;
            try {
                currentRaw = await fs.readFile(this.#filePath, 'utf8');
            } catch (error) {
                if (error.code !== 'ENOENT') throw error;
            }
            const currentRevision = currentRaw === null
                ? null
                : crypto.createHash('sha256').update(currentRaw, 'utf8').digest('hex');
            if (currentRevision !== this.#fileRevision) {
                const conflict = new Error('working-memory.json изменён другим экземпляром. Перезагрузите WorkingMemoryStore перед повтором.');
                conflict.code = 'WORKING_MEMORY_CONFLICT';
                throw conflict;
            }
            const raw = JSON.stringify(document, null, 2);
            tempPath = `${this.#filePath}.${process.pid}.${lock.token}.tmp`;
            await fs.writeFile(tempPath, raw, { encoding: 'utf8', flag: 'wx' });

            // Flush the complete temporary snapshot before publishing it.
            // Close the handle before rename for Windows compatibility.
            const temporaryHandle = await fs.open(tempPath, 'r+');
            try {
                await temporaryHandle.sync();
            } finally {
                await temporaryHandle.close();
            }

            await fs.rename(tempPath, this.#filePath);
            tempPath = null;
            this.#fileRevision = crypto.createHash('sha256').update(raw, 'utf8').digest('hex');
        } finally {
            if (tempPath) await fs.unlink(tempPath).catch(() => {});
            await this.#releaseLock(lock);
        }
    }

    #createEvent({ itemId, operation, before, after, metadata, source }) {
        if (this.#history.length >= MAX_HISTORY_EVENTS) {
            throw new Error(`Превышен лимит ${MAX_HISTORY_EVENTS} событий истории working memory.`);
        }
        const previousHash = this.#history.length > 0 ? this.#history[this.#history.length - 1].hash : GENESIS_HASH;
        const event = {
            sequence: this.#history.length + 1,
            itemId,
            operation,
            timestamp: this.#now().toISOString(),
            actor: metadata.actor,
            source,
            reason: metadata.reason,
            before: cloneItem(before),
            after: cloneItem(after),
            previousHash,
            hash: ''
        };
        event.hash = hashEvent(event);
        return event;
    }

    #enqueue(operation) {
        const result = this.#writeQueue.then(operation, operation);
        this.#writeQueue = result.catch(() => {});
        return result;
    }

    async add(data, metadata) {
        rejectUnknownFields(data, new Set(['kind', 'content', 'source', 'expiresAt']), 'новой записи working memory');
        const kind = data.kind;
        if (!KINDS.has(kind)) throw new TypeError('Некорректный kind working memory.');
        const content = requireString(data.content, 'content');
        const source = requireString(data.source, 'source', MAX_SOURCE_CHARS);
        const eventMetadata = validateActorMetadata(metadata);
        const requestedExpiry = data.expiresAt === undefined
            ? undefined
            : validateDate(data.expiresAt, 'expiresAt', true);

        return this.#enqueue(async () => {
            this.#assertInitialized();
            if (this.#items.length >= MAX_ITEMS) throw new Error(`Превышен лимит ${MAX_ITEMS} записей working memory.`);
            const now = this.#now();
            const expiresAt = requestedExpiry === undefined
                ? new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString()
                : requestedExpiry;
            if (expiresAt !== null && Date.parse(expiresAt) <= now.getTime()) {
                throw new TypeError('expiresAt должен быть в будущем или равняться null.');
            }
            const id = requireString(this.#idGenerator(), 'generated ID', 128);
            if (this.#items.some(item => item.id === id)) throw new Error(`Повторяющийся ID working memory: ${id}.`);
            const item = {
                id, kind, content, source, status: 'active',
                createdAt: now.toISOString(), updatedAt: now.toISOString(), expiresAt
            };
            const event = this.#createEvent({ itemId: id, operation: 'created', before: null, after: item, metadata: eventMetadata, source });
            const nextItems = [...this.#items, item];
            const nextHistory = [...this.#history, event];
            await this.#persist({ version: VERSION, items: nextItems, history: nextHistory });
            this.#items = nextItems;
            this.#history = nextHistory;
            return cloneItem(item);
        });
    }

    async get(id) {
        this.#assertInitialized();
        const normalizedId = requireString(id, 'id', 128);
        const item = this.#items.find(entry => entry.id === normalizedId);
        if (!item) return null;
        return { ...cloneItem(item), isExpired: item.expiresAt !== null && Date.parse(item.expiresAt) <= this.#now().getTime() };
    }

    async list(options = {}) {
        rejectUnknownFields(options, new Set(['status', 'includeExpired', 'limit']), 'параметров list working memory');
        this.#assertInitialized();
        const requestedStatus = options.status ?? 'active';
        if (requestedStatus !== 'all' && !STATUSES.has(requestedStatus)) throw new TypeError('Некорректный status.');
        if (options.includeExpired !== undefined && typeof options.includeExpired !== 'boolean') throw new TypeError('includeExpired должен быть boolean.');
        const limit = options.limit === undefined ? 100 : options.limit;
        if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) throw new RangeError('limit должен быть целым числом от 1 до 100.');
        const nowMs = this.#now().getTime();
        return this.#items
            .filter(item => requestedStatus === 'all' || item.status === requestedStatus)
            .filter(item => options.includeExpired === true || item.expiresAt === null || Date.parse(item.expiresAt) > nowMs)
            .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
            .slice(0, limit)
            .map(item => ({ ...cloneItem(item), isExpired: item.expiresAt !== null && Date.parse(item.expiresAt) <= nowMs }));
    }

    async update(id, changes, metadata) {
        const normalizedId = requireString(id, 'id', 128);
        rejectUnknownFields(changes, new Set(['content', 'source', 'expiresAt']), 'изменений working memory');
        const fields = Object.keys(changes);
        if (fields.length === 0) throw new TypeError('Не указаны изменения working memory.');
        const eventMetadata = validateActorMetadata(metadata);
        return this.#enqueue(async () => {
            this.#assertInitialized();
            const index = this.#items.findIndex(item => item.id === normalizedId);
            if (index < 0) return null;
            const before = this.#items[index];
            if (before.status !== 'active') throw new Error('Можно изменять только активную запись working memory.');
            const after = { ...before, updatedAt: this.#now().toISOString() };
            if (Object.hasOwn(changes, 'content')) after.content = requireString(changes.content, 'content');
            if (Object.hasOwn(changes, 'source')) after.source = requireString(changes.source, 'source', MAX_SOURCE_CHARS);
            if (Object.hasOwn(changes, 'expiresAt')) after.expiresAt = validateDate(changes.expiresAt, 'expiresAt', true);
            if (after.expiresAt !== null && Date.parse(after.expiresAt) <= this.#now().getTime()) throw new TypeError('expiresAt должен быть в будущем или равняться null.');
            const event = this.#createEvent({ itemId: normalizedId, operation: 'updated', before, after, metadata: eventMetadata, source: after.source });
            const nextItems = [...this.#items];
            nextItems[index] = after;
            const nextHistory = [...this.#history, event];
            await this.#persist({ version: VERSION, items: nextItems, history: nextHistory });
            this.#items = nextItems;
            this.#history = nextHistory;
            return cloneItem(after);
        });
    }

    async #changeStatus(id, status, operation, metadata) {
        const normalizedId = requireString(id, 'id', 128);
        const eventMetadata = validateActorMetadata(metadata);
        return this.#enqueue(async () => {
            this.#assertInitialized();
            const index = this.#items.findIndex(item => item.id === normalizedId);
            if (index < 0) return null;
            const before = this.#items[index];
            if (before.status !== 'active') throw new Error('Запись working memory уже закрыта.');
            const after = { ...before, status, updatedAt: this.#now().toISOString() };
            const event = this.#createEvent({ itemId: normalizedId, operation, before, after, metadata: eventMetadata, source: before.source });
            const nextItems = [...this.#items];
            nextItems[index] = after;
            const nextHistory = [...this.#history, event];
            await this.#persist({ version: VERSION, items: nextItems, history: nextHistory });
            this.#items = nextItems;
            this.#history = nextHistory;
            return cloneItem(after);
        });
    }

    complete(id, metadata) {
        return this.#changeStatus(id, 'completed', 'completed', metadata);
    }

    cancel(id, metadata) {
        return this.#changeStatus(id, 'cancelled', 'cancelled', metadata);
    }

    getHistory(id = null) {
        this.#assertInitialized();
        if (id !== null) {
            const normalizedId = requireString(id, 'id', 128);
            return this.#history.filter(event => event.itemId === normalizedId).map(event => structuredClone(event));
        }
        return this.#history.map(event => structuredClone(event));
    }

    verifyIntegrity() {
        this.#assertInitialized();
        try {
            validateDocument({ version: VERSION, items: this.#items, history: this.#history });
            return { isValid: true, errors: [], statistics: { items: this.#items.length, events: this.#history.length } };
        } catch (error) {
            return { isValid: false, errors: [error.message], statistics: { items: this.#items.length, events: this.#history.length } };
        }
    }
}

module.exports = WorkingMemoryStore;
