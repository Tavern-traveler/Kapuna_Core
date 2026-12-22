
'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const os = require('node:os');

const VERSION = 4;
const LEGACY_VERSIONS = new Set([1, 2, 3]);

const ENTRY_TYPES = new Set([
    'fact',
    'preference',
    'project',
    'rule',
    'note'
]);

const CONFIDENCE_LEVELS = new Set([
    'confirmed',
    'unverified',
    'rejected'
]);

const RELATION_TYPES = new Set([
    'related',
    'supports',
    'contradicts'
]);

const HISTORY_OPERATIONS = new Set([
    'created',
    'updated',
    'confirmed',
    'rejected',
    'deleted',
    'relation_created',
    'relation_deleted'
]);

const ACTORS = new Set([
    'user',
    'assistant',
    'system',
    'unknown'
]);

const GENESIS_HASH = '0'.repeat(64);
const FILE_LOCK_TIMEOUT_MS = 10000;
const FILE_LOCK_RETRY_MS = 25;

function isPlainObject(value) {
    if (value === null || typeof value !== 'object') {
        return false;
    }

    const prototype = Object.getPrototypeOf(value);

    return prototype === Object.prototype || prototype === null;
}

function rejectUnknownFields(value, allowedFields, label) {
    if (!isPlainObject(value)) {
        throw new TypeError(`${label} должен быть обычным объектом.`);
    }

    for (const field of Object.keys(value)) {
        if (!allowedFields.has(field)) {
            throw new TypeError(
                `Неизвестное поле "${field}" в ${label}.`
            );
        }
    }
}

function requireNonEmptyString(value, label) {
    if (typeof value !== 'string' || value.trim().length === 0) {
        throw new TypeError(`${label} должен быть непустой строкой.`);
    }

    return value.trim();
}

function generateUniqueId(idGenerator, existingIds, label) {
    const id = requireNonEmptyString(
        idGenerator(),
        `Сгенерированный ID ${label}`
    );

    if (existingIds.has(id)) {
        throw new Error(
            `Генератор создал повторяющийся ID ${label}: ${id}.`
        );
    }

    return id;
}

function validateDate(value, label) {
    if (
        typeof value !== 'string' ||
        value.trim().length === 0 ||
        Number.isNaN(Date.parse(value))
    ) {
        throw new TypeError(`${label} содержит некорректную дату.`);
    }

    return value;
}

function validateEntry(entry) {
    rejectUnknownFields(
        entry,
        new Set([
            'id',
            'type',
            'content',
            'source',
            'confidence',
            'createdAt',
            'updatedAt'
        ]),
        'записи памяти'
    );

    const id = requireNonEmptyString(entry.id, 'ID записи');
    const content = requireNonEmptyString(
        entry.content,
        'Содержимое записи'
    );
    const source = requireNonEmptyString(
        entry.source,
        'Источник записи'
    );

    if (!ENTRY_TYPES.has(entry.type)) {
        throw new TypeError('Некорректный тип записи памяти.');
    }

    if (!CONFIDENCE_LEVELS.has(entry.confidence)) {
        throw new TypeError('Некорректный уровень достоверности.');
    }

    const createdAt = validateDate(entry.createdAt, 'createdAt');
    const updatedAt = validateDate(entry.updatedAt, 'updatedAt');

    return {
        id,
        type: entry.type,
        content,
        source,
        confidence: entry.confidence,
        createdAt,
        updatedAt
    };
}

function validateRelation(relation) {
    rejectUnknownFields(
        relation,
        new Set([
            'id',
            'fromId',
            'toId',
            'type',
            'source',
            'createdAt'
        ]),
        'связи памяти'
    );

    const id = requireNonEmptyString(relation.id, 'ID связи');
    const fromId = requireNonEmptyString(
        relation.fromId,
        'fromId'
    );
    const toId = requireNonEmptyString(
        relation.toId,
        'toId'
    );
    const source = requireNonEmptyString(
        relation.source,
        'Источник связи'
    );

    if (fromId === toId) {
        throw new TypeError('Связь записи с самой собой запрещена.');
    }

    if (!RELATION_TYPES.has(relation.type)) {
        throw new TypeError('Некорректный тип связи.');
    }

    return {
        id,
        fromId,
        toId,
        type: relation.type,
        source,
        createdAt: validateDate(relation.createdAt, 'createdAt')
    };
}

function canonicalize(value) {
    if (value === null || typeof value !== 'object') {
        return value;
    }

    if (Array.isArray(value)) {
        return value.map(canonicalize);
    }

    const result = {};

    for (const key of Object.keys(value).sort()) {
        result[key] = canonicalize(value[key]);
    }

    return result;
}

function canonicalStringify(value) {
    return JSON.stringify(canonicalize(value));
}

function calculateEventHash(event) {
    const { hash, ...eventWithoutHash } = event;

    return crypto
        .createHash('sha256')
        .update(canonicalStringify(eventWithoutHash), 'utf8')
        .digest('hex');
}

function validateHistoryEvent(event, expectedSequence, previousHash) {
    rejectUnknownFields(
        event,
        new Set([
            'id',
            'entryId',
            'operation',
            'timestamp',
            'actor',
            'source',
            'reason',
            'before',
            'after',
            'sequence',
            'previousHash',
            'hash'
        ]),
        'события истории'
    );

    const id = requireNonEmptyString(event.id, 'ID события');
    
    let entryId = event.entryId;
    // Для событий связей entryId может быть null
    if (entryId !== null && entryId !== undefined) {
        entryId = requireNonEmptyString(
            event.entryId,
            'ID записи в истории'
        );
    }
    
    const actor = requireNonEmptyString(event.actor, 'Автор события');
    const source = requireNonEmptyString(
        event.source,
        'Источник события'
    );
    const reason = requireNonEmptyString(
        event.reason,
        'Причина события'
    );

    if (!HISTORY_OPERATIONS.has(event.operation)) {
        throw new TypeError('Некорректная операция в истории.');
    }

    if (!ACTORS.has(actor)) {
        throw new TypeError('Некорректный автор события.');
    }

    const timestamp = validateDate(event.timestamp, 'timestamp');

    if (
        !Number.isSafeInteger(event.sequence) ||
        event.sequence !== expectedSequence
    ) {
        throw new Error(
            `Нарушена последовательность истории: ожидалось событие ${expectedSequence}.`
        );
    }

    if (
        typeof event.previousHash !== 'string' ||
        !/^[a-f0-9]{64}$/.test(event.previousHash) ||
        event.previousHash !== previousHash
    ) {
        throw new Error(
            `Нарушена цепочка истории перед событием ${event.sequence}.`
        );
    }

    if (
        typeof event.hash !== 'string' ||
        !/^[a-f0-9]{64}$/.test(event.hash)
    ) {
        throw new Error(
            `Некорректный хеш события ${event.sequence}.`
        );
    }

    let before = null;
    let after = null;

    // Для событий связей проверяем before/after как связи
    const isRelationOperation = event.operation === 'relation_created' || 
                                event.operation === 'relation_deleted';
    
    if (event.before !== null) {
        if (isRelationOperation) {
            before = validateRelation(event.before);
        } else {
            before = validateEntry(event.before);
        }
    }

    if (event.after !== null) {
        if (isRelationOperation) {
            after = validateRelation(event.after);
        } else {
            after = validateEntry(event.after);
        }
    }

    // Связи не принадлежат одной записи; для событий записей entryId обязателен.
    if (isRelationOperation && entryId !== null) {
        throw new Error(
            `Событие связи ${event.sequence} должно иметь entryId: null.`
        );
    }

    if (
        !isRelationOperation &&
        (typeof entryId !== 'string' || entryId.trim().length === 0)
    ) {
        throw new Error(
            `Событие записи ${event.sequence} должно содержать корректный entryId.`
        );
    }

    // Для событий записей проверяем соответствие entryId
    if (!isRelationOperation) {
        if (before && before.id !== entryId) {
            throw new Error(
                `ID записи before не совпадает в событии ${event.sequence}.`
            );
        }

        if (after && after.id !== entryId) {
            throw new Error(
                `ID записи after не совпадает в событии ${event.sequence}.`
            );
        }
    }

    // Для событий связей проверяем связь ID
    if (isRelationOperation && before && after) {
        if (before.id !== after.id) {
            throw new Error(
                `ID связи before/after не совпадает в событии ${event.sequence}.`
            );
        }
    }

    if (event.operation === 'created' && (before !== null || after === null)) {
        throw new Error('Некорректные снимки события created.');
    }

    if (event.operation === 'deleted' && (before === null || after !== null)) {
        throw new Error('Некорректные снимки события deleted.');
    }

    if (event.operation === 'relation_created' && (before !== null || after === null)) {
        throw new Error('Некорректные снимки события relation_created.');
    }

    if (event.operation === 'relation_deleted' && (before === null || after !== null)) {
        throw new Error('Некорректные снимки события relation_deleted.');
    }

    if (
        ['updated', 'confirmed', 'rejected'].includes(event.operation) &&
        (before === null || after === null)
    ) {
        throw new Error(
            `Некорректные снимки события ${event.operation}.`
        );
    }

    const normalized = {
        id,
        entryId,
        operation: event.operation,
        timestamp,
        actor,
        source,
        reason,
        before,
        after,
        sequence: event.sequence,
        previousHash: event.previousHash,
        hash: event.hash
    };

    const expectedHash = calculateEventHash(normalized);

    if (expectedHash !== event.hash) {
        throw new Error(
            `Проверка хеша истории не пройдена: событие ${event.sequence}.`
        );
    }

    return normalized;
}

function validateHistory(history) {
    if (!Array.isArray(history)) {
        throw new TypeError('history должен быть массивом.');
    }

    const ids = new Set();
    const result = [];
    let previousHash = GENESIS_HASH;

    for (let index = 0; index < history.length; index += 1) {
        const event = validateHistoryEvent(
            history[index],
            index + 1,
            previousHash
        );

        if (ids.has(event.id)) {
            throw new Error(
                `Обнаружен повторяющийся ID события: ${event.id}.`
            );
        }

        ids.add(event.id);
        result.push(event);
        previousHash = event.hash;
    }

    return result;
}

function validateEntries(entries) {
    if (!Array.isArray(entries)) {
        throw new TypeError('entries должен быть массивом.');
    }

    const ids = new Set();

    return entries.map(entry => {
        const normalized = validateEntry(entry);

        if (ids.has(normalized.id)) {
            throw new Error(
                `Повторяющийся ID записи: ${normalized.id}.`
            );
        }

        ids.add(normalized.id);

        return normalized;
    });
}

function validateRelations(relations, entries) {
    if (!Array.isArray(relations)) {
        throw new TypeError('relations должен быть массивом.');
    }

    const entryIds = new Set(entries.map(entry => entry.id));
    const relationIds = new Set();

    return relations.map(relation => {
        const normalized = validateRelation(relation);

        if (relationIds.has(normalized.id)) {
            throw new Error(
                `Обнаружен повторяющийся ID связи: ${normalized.id}.`
            );
        }

        if (
            !entryIds.has(normalized.fromId) ||
            !entryIds.has(normalized.toId)
        ) {
            throw new Error(
                `Связь ${normalized.id} ссылается на отсутствующую запись.`
            );
        }

        relationIds.add(normalized.id);

        return normalized;
    });
}

function validateLegacyHistory(history) {
    if (!Array.isArray(history)) {
        throw new TypeError('legacyHistory должен быть массивом.');
    }

    return history.map((event, index) => {
        if (!isPlainObject(event)) {
            throw new TypeError(`Элемент legacyHistory ${index + 1} должен быть объектом.`);
        }
        // Legacy-события сохраняются как исходные данные: не переименовываем
        // поля, не пересчитываем старые хеши и не превращаем их в события v4.
        return structuredClone(event);
    });
}

function calculateBaselineHash(entries, relations) {
    return crypto
        .createHash('sha256')
        .update(canonicalStringify({ entries, relations }), 'utf8')
        .digest('hex');
}

function createBaseline(entries = [], relations = []) {
    const normalizedEntries = entries.map(cloneEntry);
    const normalizedRelations = relations.map(cloneRelation);
    return {
        entries: normalizedEntries,
        relations: normalizedRelations,
        hash: calculateBaselineHash(normalizedEntries, normalizedRelations)
    };
}

function validateBaseline(baseline) {
    rejectUnknownFields(
        baseline,
        new Set(['entries', 'relations', 'hash']),
        'базового состояния памяти'
    );

    const entries = validateEntries(baseline.entries);
    const relations = validateRelations(baseline.relations, entries);
    const hash = calculateBaselineHash(entries, relations);

    if (baseline.hash !== hash) {
        throw new Error('Контрольная сумма базового состояния памяти не совпадает.');
    }

    return { entries, relations, hash };
}

function validateDocument(document) {
    rejectUnknownFields(
        document,
        new Set(['version', 'entries', 'relations', 'history', 'baseline', 'legacyHistory']),
        'документа памяти'
    );

    if (!isPlainObject(document) || document.version !== VERSION) {
        throw new Error('Неподдерживаемая версия хранилища памяти.');
    }

    const entries = validateEntries(document.entries);
    const relations = validateRelations(document.relations, entries);
    const history = validateHistory(document.history);
    const baseline = validateBaseline(document.baseline);
    const legacyHistory = validateLegacyHistory(document.legacyHistory);

    return {
        version: VERSION,
        entries,
        relations,
        history,
        baseline,
        legacyHistory
    };
}

function normalizeContent(content) {
    return content
        .normalize('NFKC')
        .toLocaleLowerCase('ru-RU')
        .trim()
        .replace(/\s+/gu, ' ');
}

function cloneEntry(entry) {
    return entry === null ? null : { ...entry };
}

function cloneRelation(relation) {
    return relation === null ? null : { ...relation };
}

function cloneHistoryEvent(event) {
    const isRelationOperation = event.operation === 'relation_created' || 
                                event.operation === 'relation_deleted';
    
    return {
        ...event,
        before: isRelationOperation 
            ? cloneRelation(event.before)
            : cloneEntry(event.before),
        after: isRelationOperation 
            ? cloneRelation(event.after)
            : cloneEntry(event.after)
    };
}

function validateLimit(limit) {
    if (
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 100
    ) {
        throw new RangeError('Лимит должен быть целым числом от 1 до 100.');
    }

    return limit;
}

function validateMetadata(metadata = {}) {
    rejectUnknownFields(
        metadata,
        new Set(['actor', 'source', 'reason']),
        'метаданных события'
    );

    if (
        metadata.source === undefined ||
        metadata.reason === undefined
    ) {
        throw new TypeError(
            'Не заполнены обязательные поля метаданных события: source и reason.'
        );
    }

    const actor = metadata.actor ?? 'unknown';

    if (!ACTORS.has(actor)) {
        throw new TypeError('Некорректный actor.');
    }

    return {
        actor,
        source: requireNonEmptyString(
            metadata.source,
            'Источник события'
        ),
        reason: requireNonEmptyString(
            metadata.reason,
            'Причина события'
        )
    };
}

class MemoryStore {
    #filePath;
    #clock;
    #idGenerator;
    #entries = [];
    #relations = [];
    #history = [];
    #baseline = createBaseline();
    #legacyHistory = [];
    #initialized = false;
    #initializationPromise = null;
    #writeQueue = Promise.resolve();
    #fileRevision = null;

    constructor({
        filePath,
        clock = () => new Date(),
        idGenerator = () => crypto.randomUUID()
    } = {}) {
        if (typeof filePath !== 'string' || filePath.trim() === '') {
            throw new TypeError('Необходимо указать filePath.');
        }

        if (typeof clock !== 'function') {
            throw new TypeError('clock должен быть функцией.');
        }

        if (typeof idGenerator !== 'function') {
            throw new TypeError('idGenerator должен быть функцией.');
        }

        this.#filePath = path.resolve(filePath);
        this.#clock = clock;
        this.#idGenerator = idGenerator;
    }

    async initialize() {
        if (this.#initialized) {
            return;
        }

        if (this.#initializationPromise) {
            return this.#initializationPromise;
        }

        this.#initializationPromise = this.#load();

        try {
            await this.#initializationPromise;
            this.#initialized = true;
        } catch (error) {
            this.#initializationPromise = null;
            throw error;
        }
    }

    async #load() {
        await fs.mkdir(path.dirname(this.#filePath), {
            recursive: true
        });

        let raw;

        try {
            raw = await fs.readFile(this.#filePath, 'utf8');
        } catch (error) {
            if (error.code !== 'ENOENT') {
                throw error;
            }

            await this.#persist([], [], []);
            this.#entries = [];
            this.#relations = [];
            this.#history = [];

            return;
        }

        this.#fileRevision = crypto.createHash('sha256').update(raw, 'utf8').digest('hex');

        let document;

        try {
            document = JSON.parse(raw);
        } catch (error) {
            throw new Error(
                'Хранилище памяти содержит некорректный JSON.',
                { cause: error }
            );
        }

        if (!isPlainObject(document)) {
            throw new Error('Некорректная структура хранилища памяти.');
        }

        if (LEGACY_VERSIONS.has(document.version)) {
            let entries;
            let relations = [];

            try {
                entries = validateEntries(document.entries);
                if (document.version >= 2) {
                    relations = validateRelations(document.relations ?? [], entries);
                }
            } catch (error) {
                throw new Error(
                    `Ошибка чтения хранилища v${document.version}: ${error.message}`,
                    { cause: error }
                );
            }

            if (document.version === 3) {
                if (!Array.isArray(document.history)) {
                    throw new TypeError('history в хранилище v3 должен быть массивом.');
                }

                const hasModernEvents = document.history.some(event =>
                    isPlainObject(event) && Object.hasOwn(event, 'operation')
                );
                const hasLegacyEvents = document.history.some(event =>
                    isPlainObject(event) && Object.hasOwn(event, 'type')
                );

                if (hasModernEvents && hasLegacyEvents) {
                    throw new Error('История v3 содержит смешанные форматы событий; автоматическая миграция запрещена.');
                }

                if (hasModernEvents) {
                    this.#history = validateHistory(document.history);
                    this.#legacyHistory = [];
                    // Восстанавливаем начальное состояние по первому событию
                    // каждой сущности. Первое событие не всегда created:
                    // v3 мог начинать журнал с уже существовавшими объектами.
                    const firstEntryEvents = new Map();
                    const firstRelationEvents = new Map();

                    for (const event of this.#history) {
                        if (
                            event.operation === 'relation_created' ||
                            event.operation === 'relation_deleted'
                        ) {
                            const relation = event.operation === 'relation_created'
                                ? event.after
                                : event.before;

                            if (!firstRelationEvents.has(relation.id)) {
                                firstRelationEvents.set(relation.id, event);
                            }
                        } else if (!firstEntryEvents.has(event.entryId)) {
                            firstEntryEvents.set(event.entryId, event);
                        }
                    }

                    // Объекты без событий уже существовали до начала журнала.
                    const baselineEntries = entries.filter(
                        entry => !firstEntryEvents.has(entry.id)
                    );
                    const baselineRelations = relations.filter(
                        relation => !firstRelationEvents.has(relation.id)
                    );

                    // Если первая операция не создание, before является
                    // единственным достоверным снимком исходного состояния.
                    for (const event of firstEntryEvents.values()) {
                        if (event.operation !== 'created') {
                            baselineEntries.push(event.before);
                        }
                    }

                    for (const event of firstRelationEvents.values()) {
                        if (event.operation === 'relation_deleted') {
                            baselineRelations.push(event.before);
                        }
                    }

                    // Проверяем связи baseline относительно восстановленных
                    // исходных записей до принятия мигрированного состояния.
                    const validatedBaselineEntries = validateEntries(baselineEntries);
                    const validatedBaselineRelations = validateRelations(
                        baselineRelations,
                        validatedBaselineEntries
                    );
                    this.#baseline = createBaseline(
                        validatedBaselineEntries,
                        validatedBaselineRelations
                    );
                } else {
                    // История старого вида type/payload остаётся нетронутой и
                    // не считается проверяемой современной hash-chain.
                    this.#history = [];
                    this.#legacyHistory = validateLegacyHistory(document.history);
                    this.#baseline = createBaseline(entries, relations);
                }
            } else {
                this.#history = [];
                this.#legacyHistory = validateLegacyHistory(document.history ?? []);
                this.#baseline = createBaseline(entries, relations);
            }

            this.#entries = entries;
            this.#relations = relations;

            // Для v3 не записываем миграцию при одном лишь чтении.
            // Следующая реальная операция сохранит документ в формате v4.
            if (document.version !== 3) {
                await this.#persist(entries, relations, this.#history);
            }

            return;
        }

        const validated = validateDocument(document);

        this.#entries = validated.entries;
        this.#relations = validated.relations;
        this.#history = validated.history;
        this.#baseline = validated.baseline;
        this.#legacyHistory = validated.legacyHistory;
    }

    async #acquireFileLock() {
        const lockPath = `${this.#filePath}.lock`;
        const token = crypto.randomUUID();
        const owner = {
            token,
            pid: process.pid,
            hostname: os.hostname(),
            startedAt: new Date().toISOString()
        };
        const startedAt = Date.now();

        while (true) {
            let handle;

            try {
                handle = await fs.open(lockPath, 'wx', 0o600);

                try {
                    await handle.writeFile(JSON.stringify(owner), 'utf8');
                    await handle.sync();
                } catch (error) {
                    try {
                        await handle.close();
                    } catch {
                        // Preserve the original lock creation error.
                    }
                    try {
                        await fs.unlink(lockPath);
                    } catch {
                        // A leftover lock is safer than hiding the original error.
                    }
                    throw error;
                }

                await handle.close();

                return async () => {
                    try {
                        const currentOwner = JSON.parse(
                            await fs.readFile(lockPath, 'utf8')
                        );
                        if (currentOwner.token === token) {
                            await fs.unlink(lockPath);
                        }
                    } catch (error) {
                        if (error.code !== 'ENOENT') {
                            // Do not remove a lock that cannot be proven to be ours.
                            throw error;
                        }
                    }
                };
            } catch (error) {
                if (error.code !== 'EEXIST') {
                    throw error;
                }
            }

            if (Date.now() - startedAt >= FILE_LOCK_TIMEOUT_MS) {
                let ownerDescription = 'владелец блокировки неизвестен';
                try {
                    const currentOwner = JSON.parse(
                        await fs.readFile(lockPath, 'utf8')
                    );
                    ownerDescription = `PID ${currentOwner.pid ?? 'неизвестен'}, ` +
                        `host ${currentOwner.hostname ?? 'неизвестен'}, ` +
                        `создана ${currentOwner.startedAt ?? 'в неизвестное время'}`;
                } catch {
                    ownerDescription = 'файл блокировки повреждён или не содержит метаданных';
                }

                const error = new Error(
                    `Не удалось получить блокировку хранилища памяти за ${FILE_LOCK_TIMEOUT_MS} мс (${ownerDescription}). ` +
                    `Проверьте файл блокировки: ${lockPath}. Автоматическое удаление неизвестной блокировки запрещено.`
                );
                error.code = 'MEMORY_LOCK_TIMEOUT';
                throw error;
            }

            await new Promise(resolve => setTimeout(resolve, FILE_LOCK_RETRY_MS));
        }
    }

    async #persist(entries, relations, history) {
        const document = {
            version: VERSION,
            entries,
            relations,
            history,
            baseline: this.#baseline,
            legacyHistory: this.#legacyHistory
        };
        const serialized = JSON.stringify(document, null, 2);
        const nextRevision = crypto.createHash('sha256')
            .update(serialized, 'utf8')
            .digest('hex');
        const releaseLock = await this.#acquireFileLock();

        try {
            let currentRevision = null;
            try {
                const current = await fs.readFile(this.#filePath, 'utf8');
                currentRevision = crypto.createHash('sha256')
                    .update(current, 'utf8')
                    .digest('hex');
            } catch (error) {
                if (error.code !== 'ENOENT') {
                    throw error;
                }
            }

            if (currentRevision !== this.#fileRevision) {
                const error = new Error(
                    'Хранилище памяти изменилось другим экземпляром после загрузки. ' +
                    'Запись остановлена, чтобы не перезаписать более новые данные. ' +
                    'Создайте новый экземпляр MemoryStore, повторно загрузите хранилище и повторите операцию осознанно.'
                );
                error.code = 'MEMORY_CONFLICT';
                throw error;
            }

            const temporaryPath =
                `${this.#filePath}.${crypto.randomUUID()}.tmp`;

            try {
                await fs.writeFile(
                    temporaryPath,
                    serialized,
                    {
                        encoding: 'utf8',
                        flag: 'wx'
                    }
                );

                // Flush the complete temporary snapshot before publishing it.
                // The handle must be closed before rename for Windows compatibility.
                const temporaryHandle = await fs.open(temporaryPath, 'r+');
                try {
                    await temporaryHandle.sync();
                } finally {
                    await temporaryHandle.close();
                }

                await fs.rename(temporaryPath, this.#filePath);
                this.#fileRevision = nextRevision;
            } catch (error) {
                try {
                    await fs.unlink(temporaryPath);
                } catch (cleanupError) {
                    if (cleanupError.code !== 'ENOENT') {
                        error.cleanupError = cleanupError;
                    }
                }

                throw error;
            }
        } finally {
            await releaseLock();
        }
    }

    #ensureInitialized() {
        if (!this.#initialized) {
            throw new Error(
                'MemoryStore не инициализирован. Сначала вызовите initialize().'
            );
        }
    }

    #enqueue(operation) {
        this.#ensureInitialized();

        const result = this.#writeQueue.then(operation);

        this.#writeQueue = result.catch(() => {});

        return result;
    }

    async #readSnapshot() {
        this.#ensureInitialized();
        await this.#writeQueue;

        return {
            entries: this.#entries.map(cloneEntry),
            relations: this.#relations.map(cloneRelation),
            history: this.#history.map(cloneHistoryEvent)
        };
    }

    #timestamp() {
        const value = this.#clock();

        const date = value instanceof Date
            ? value
            : new Date(value);

        if (Number.isNaN(date.getTime())) {
            throw new Error('clock вернул некорректную дату.');
        }

        return date.toISOString();
    }

    #createHistoryEvent({
        entryId,
        operation,
        timestamp,
        metadata,
        before,
        after,
        history = this.#history
    }) {
        const sequence = history.length + 1;
        const previousHash = history.length === 0
            ? GENESIS_HASH
            : history[history.length - 1].hash;

        const eventId = generateUniqueId(
            this.#idGenerator,
            new Set(history.map(item => item.id)),
            'события истории'
        );

        // Определяем тип операции
        const isRelationOperation = operation === 'relation_created' || 
                                   operation === 'relation_deleted';

        const event = {
            id: eventId,
            entryId,
            operation,
            timestamp,
            actor: metadata.actor,
            source: metadata.source,
            reason: metadata.reason,
            before: isRelationOperation 
                ? cloneRelation(before)
                : cloneEntry(before),
            after: isRelationOperation 
                ? cloneRelation(after)
                : cloneEntry(after),
            sequence,
            previousHash,
            hash: ''
        };

        event.hash = calculateEventHash(event);

        return event;
    }

    async add(data, metadata) {
        rejectUnknownFields(
            data,
            new Set(['type', 'content', 'source']),
            'новой записи памяти'
        );

        const type = data.type;
        const content = requireNonEmptyString(
            data.content,
            'Содержимое записи'
        );
        const source = requireNonEmptyString(
            data.source,
            'Источник записи'
        );

        if (!ENTRY_TYPES.has(type)) {
            throw new TypeError('Некорректный тип записи памяти.');
        }

        const eventMetadata = validateMetadata(metadata);

        return this.#enqueue(async () => {
            const timestamp = this.#timestamp();

            const entryId = generateUniqueId(
                this.#idGenerator,
                new Set(this.#entries.map(item => item.id)),
                'записи'
            );

            const entry = {
                id: entryId,
                type,
                content,
                source,
                confidence: 'unverified',
                createdAt: timestamp,
                updatedAt: timestamp
            };

            const nextEntries = [...this.#entries, entry];

            const event = this.#createHistoryEvent({
                entryId: entry.id,
                operation: 'created',
                timestamp,
                metadata: eventMetadata,
                before: null,
                after: entry
            });

            const nextHistory = [...this.#history, event];

            await this.#persist(
                nextEntries,
                this.#relations,
                nextHistory
            );

            this.#entries = nextEntries;
            this.#history = nextHistory;

            return cloneEntry(entry);
        });
    }

    async get(id) {
    const normalizedId = requireNonEmptyString(id, 'ID записи');

    const { entries } = await this.#readSnapshot();

    const entry = entries.find(item => item.id === normalizedId);

    return entry ? cloneEntry(entry) : null;
}

    async list(options = {}) {
        rejectUnknownFields(
            options,
            new Set(['type', 'confidence', 'limit']),
            'параметров list'
        );

        const { entries } = await this.#readSnapshot();

        let result = entries;

        if (options.type !== undefined) {
            if (!ENTRY_TYPES.has(options.type)) {
                throw new TypeError('Некорректный тип фильтра.');
            }

            result = result.filter(
                entry => entry.type === options.type
            );
        }

        if (options.confidence !== undefined) {
            if (!CONFIDENCE_LEVELS.has(options.confidence)) {
                throw new TypeError('Некорректный фильтр confidence.');
            }

            result = result.filter(
                entry => entry.confidence === options.confidence
            );
        }

        if (options.limit !== undefined) {
            result = result.slice(0, validateLimit(options.limit));
        }

        return result.map(cloneEntry);
    }

    async search(options = {}) {
        rejectUnknownFields(
            options,
            new Set(['query', 'type', 'confidence', 'limit']),
            'параметров search'
        );

        const query = requireNonEmptyString(
            options.query,
            'Поисковый запрос'
        );

        const { entries } = await this.#readSnapshot();

        const normalizedQuery = normalizeContent(query);

        let result = entries.filter(entry => {
            const content = normalizeContent(entry.content);
            const source = normalizeContent(entry.source);

            return (
                content.includes(normalizedQuery) ||
                source.includes(normalizedQuery)
            );
        });

        if (options.type !== undefined) {
            if (!ENTRY_TYPES.has(options.type)) {
                throw new TypeError('Некорректный тип фильтра.');
            }

            result = result.filter(
                entry => entry.type === options.type
            );
        }

        if (options.confidence !== undefined) {
            if (!CONFIDENCE_LEVELS.has(options.confidence)) {
                throw new TypeError('Некорректный фильтр confidence.');
            }

            result = result.filter(
                entry => entry.confidence === options.confidence
            );
        }

        if (options.limit !== undefined) {
            result = result.slice(0, validateLimit(options.limit));
        }

        return result.map(cloneEntry);
    }

    async findDuplicates() {
        const { entries } = await this.#readSnapshot();
        const groups = new Map();

        for (const entry of entries) {
            const key = `${entry.type}\u0000${normalizeContent(entry.content)}`;

            if (!groups.has(key)) {
                groups.set(key, []);
            }

            groups.get(key).push(entry);
        }

        return [...groups.values()]
            .filter(group => group.length > 1)
            .map(group => group.map(cloneEntry));
    }

    
async update(id, changes, metadata) {
    const normalizedId = requireNonEmptyString(id, 'ID записи');

    rejectUnknownFields(
        changes,
        new Set(['type', 'content', 'source']),
        'изменений записи'
    );

    const fields = Object.keys(changes);

    if (fields.length === 0) {
        throw new TypeError('Не указаны изменения записи.');
    }

    const normalizedChanges = {};

    if (changes.type !== undefined) {
        if (!ENTRY_TYPES.has(changes.type)) {
            throw new TypeError('Некорректный тип записи.');
        }

        normalizedChanges.type = changes.type;
    }

    if (changes.content !== undefined) {
        normalizedChanges.content = requireNonEmptyString(
            changes.content,
            'Содержимое записи'
        );
    }

    if (changes.source !== undefined) {
        normalizedChanges.source = requireNonEmptyString(
            changes.source,
            'Источник записи'
        );
    }

    const eventMetadata = validateMetadata(metadata);

    return this.#enqueue(async () => {
        const index = this.#entries.findIndex(
            entry => entry.id === normalizedId
        );

        if (index === -1) {
            throw new Error(`Запись "${normalizedId}" не найдена.`);
        }

        const before = cloneEntry(this.#entries[index]);

        const after = {
            ...before,
            ...normalizedChanges,
            updatedAt: this.#timestamp()
        };

        const nextEntries = [...this.#entries];
        nextEntries[index] = after;

        const event = this.#createHistoryEvent({
            entryId: normalizedId,
            operation: 'updated',
            timestamp: after.updatedAt,
            metadata: eventMetadata,
            before,
            after
        });

        const nextHistory = [...this.#history, event];

        await this.#persist(
            nextEntries,
            this.#relations,
            nextHistory
        );

        this.#entries = nextEntries;
        this.#history = nextHistory;

        return cloneEntry(after);
    });
}


    async confirm(id, metadata) {
        return this.#changeConfidence(
            id,
            'confirmed',
            'confirmed',
            metadata
        );
    }

    async reject(id, metadata) {
        return this.#changeConfidence(
            id,
            'rejected',
            'rejected',
            metadata
        );
    }

    async #changeConfidence(id, confidence, operation, metadata) {
    const normalizedId = requireNonEmptyString(id, 'ID записи');

    const eventMetadata = validateMetadata(metadata);

    return this.#enqueue(async () => {
        const index = this.#entries.findIndex(
            entry => entry.id === normalizedId
        );

        if (index === -1) {
            throw new Error(`Запись "${normalizedId}" не найдена.`);
        }

        const before = cloneEntry(this.#entries[index]);

        if (before.confidence !== 'unverified') {
            throw new Error(
                `Нельзя выполнить ${operation}: текущий статус записи — "${before.confidence}".`
            );
        }

        const timestamp = this.#timestamp();

        const after = {
            ...before,
            confidence,
            updatedAt: timestamp
        };

        const nextEntries = [...this.#entries];
        nextEntries[index] = after;

        const event = this.#createHistoryEvent({
            entryId: normalizedId,
            operation,
            timestamp,
            metadata: eventMetadata,
            before,
            after
        });

        const nextHistory = [...this.#history, event];

        await this.#persist(
            nextEntries,
            this.#relations,
            nextHistory
        );

        this.#entries = nextEntries;
        this.#history = nextHistory;

        return cloneEntry(after);
    });
}

    async delete(id, metadata) {
    const normalizedId = requireNonEmptyString(id, 'ID записи');

    const eventMetadata = validateMetadata(metadata);

    return this.#enqueue(async () => {
        const index = this.#entries.findIndex(
            entry => entry.id === normalizedId
        );

        if (index === -1) {
            throw new Error(`Запись "${normalizedId}" не найдена.`);
        }

        const before = cloneEntry(this.#entries[index]);

        const nextEntries = this.#entries.filter(
            entry => entry.id !== normalizedId
        );

        const removedRelations = this.#relations.filter(
            relation =>
                relation.fromId === normalizedId ||
                relation.toId === normalizedId
        );
        const nextRelations = this.#relations.filter(
            relation =>
                relation.fromId !== normalizedId &&
                relation.toId !== normalizedId
        );

        const timestamp = this.#timestamp();
        const nextHistory = [...this.#history];

        // Каскадное удаление связей фиксируется отдельными событиями.
        // Все события сохраняются одним атомарным документом.
        for (const relation of removedRelations) {
            const relationEvent = this.#createHistoryEvent({
                entryId: null,
                operation: 'relation_deleted',
                timestamp,
                metadata: eventMetadata,
                before: relation,
                after: null,
                history: nextHistory
            });
            nextHistory.push(relationEvent);
        }

        const event = this.#createHistoryEvent({
            entryId: normalizedId,
            operation: 'deleted',
            timestamp,
            metadata: eventMetadata,
            before,
            after: null,
            history: nextHistory
        });
        nextHistory.push(event);

        await this.#persist(
            nextEntries,
            nextRelations,
            nextHistory
        );

        this.#entries = nextEntries;
        this.#relations = nextRelations;
        this.#history = nextHistory;

        return cloneEntry(before);
    });
}

    async getLegacyHistory() {
        this.#ensureInitialized();
        await this.#writeQueue;
        return this.#legacyHistory.map(event => structuredClone(event));
    }

    async getHistory(entryId, options = {}) {
    let normalizedEntryId;

    if (entryId !== undefined && entryId !== null) {
        normalizedEntryId = requireNonEmptyString(
            entryId,
            'ID записи'
        );
    }

    rejectUnknownFields(
        options,
        new Set(['limit']),
        'параметров getHistory'
    );

    const { history } = await this.#readSnapshot();

    let result = history;

    if (normalizedEntryId !== undefined) {
        result = result.filter(
            event => event.entryId === normalizedEntryId
        );
    }

    // В хранилище события идут по возрастанию sequence.
    // Для просмотра возвращаем новые события первыми.
    result = result.reverse();

    if (options.limit !== undefined) {
        result = result.slice(0, validateLimit(options.limit));
    }

    return result.map(cloneHistoryEvent);
}

    async link(fromId, toId, type, source, metadata = {}) {
    const normalizedFromId = requireNonEmptyString(
        fromId,
        'fromId'
    );

    const normalizedToId = requireNonEmptyString(
        toId,
        'toId'
    );

    if (normalizedFromId === normalizedToId) {
        throw new Error('Нельзя связать запись с самой собой.');
    }

    if (!RELATION_TYPES.has(type)) {
        throw new TypeError('Некорректный тип связи.');
    }

    const normalizedSource = requireNonEmptyString(
        source,
        'Источник связи'
    );

    const eventMetadata = validateMetadata(metadata);

    return this.#enqueue(async () => {
        const entryIds = new Set(
            this.#entries.map(entry => entry.id)
        );

        if (
            !entryIds.has(normalizedFromId) ||
            !entryIds.has(normalizedToId)
        ) {
            throw new Error(
                'Одна или обе записи для связи не найдены.'
            );
        }

        const duplicate = this.#relations.some(
            relation =>
                relation.fromId === normalizedFromId &&
                relation.toId === normalizedToId &&
                relation.type === type
        );

        if (duplicate) {
            throw new Error('Такая связь уже существует.');
        }

        const relationId = generateUniqueId(
            this.#idGenerator,
            new Set(this.#relations.map(item => item.id)),
            'связи'
        );

        const timestamp = this.#timestamp();

        const relation = {
            id: relationId,
            fromId: normalizedFromId,
            toId: normalizedToId,
            type,
            source: normalizedSource,
            createdAt: timestamp
        };

        const nextRelations = [
            ...this.#relations,
            relation
        ];

        // Создаём событие истории для связи с использованием #createHistoryEvent
        const historyEvent = this.#createHistoryEvent({
            entryId: null,
            operation: 'relation_created',
            timestamp,
            metadata: eventMetadata,
            before: null,
            after: relation
        });

        const nextHistory = [...this.#history, historyEvent];

        await this.#persist(
            this.#entries,
            nextRelations,
            nextHistory
        );

        this.#relations = nextRelations;
        this.#history = nextHistory;

        return cloneRelation(relation);
    });
}

    async getRelations(entryId) {
    const normalizedEntryId = requireNonEmptyString(
        entryId,
        'ID записи'
    );

    const { entries, relations } = await this.#readSnapshot();

    if (!entries.some(entry => entry.id === normalizedEntryId)) {
        return null;
    }

    return relations
        .filter(
            relation =>
                relation.fromId === normalizedEntryId ||
                relation.toId === normalizedEntryId
        )
        .map(cloneRelation);
}

    async unlink(relationId, metadata = {}) {
        const normalizedRelationId = requireNonEmptyString(
            relationId,
            'ID связи'
        );

        const eventMetadata = validateMetadata(metadata);

        return this.#enqueue(async () => {
            const relationIndex = this.#relations.findIndex(
                relation => relation.id === normalizedRelationId
            );

            if (relationIndex === -1) {
                throw new Error(`Связь "${normalizedRelationId}" не найдена.`);
            }

            const relation = this.#relations[relationIndex];
            
            const nextRelations = this.#relations.filter(
                rel => rel.id !== normalizedRelationId
            );

            const timestamp = this.#timestamp();

            // Создаём событие истории для удаления связи с использованием #createHistoryEvent
            const historyEvent = this.#createHistoryEvent({
                entryId: null,
                operation: 'relation_deleted',
                timestamp,
                metadata: eventMetadata,
                before: relation,
                after: null
            });

            const nextHistory = [...this.#history, historyEvent];

            await this.#persist(
                this.#entries,
                nextRelations,
                nextHistory
            );

            this.#relations = nextRelations;
            this.#history = nextHistory;

            return cloneRelation(relation);
        });
    }

    async verifyIntegrity() {
        this.#ensureInitialized();

        return this.#enqueue(async () => {
            const errors = [];
            const addError = message => errors.push(message);
            const currentEntries = new Map();
            const currentRelations = new Map();

            for (const entry of this.#entries) {
                if (currentEntries.has(entry.id)) {
                    addError(`Дублирующийся ID записи: ${entry.id}`);
                }
                currentEntries.set(entry.id, entry);
            }

            for (const relation of this.#relations) {
                if (currentRelations.has(relation.id)) {
                    addError(`Дублирующийся ID связи: ${relation.id}`);
                }
                currentRelations.set(relation.id, relation);

                if (!currentEntries.has(relation.fromId)) {
                    addError(
                        `Связь ${relation.id} ссылается на отсутствующую запись fromId: ${relation.fromId}`
                    );
                }
                if (!currentEntries.has(relation.toId)) {
                    addError(
                        `Связь ${relation.id} ссылается на отсутствующую запись toId: ${relation.toId}`
                    );
                }
            }

            // Проверяем цепочку и одновременно воспроизводим историю как журнал событий.
            // Это выявляет корректно захешированные, но логически невозможные переходы.
            const replayedEntries = new Map(
                this.#baseline.entries.map(entry => [entry.id, entry])
            );
            const replayedRelations = new Map(
                this.#baseline.relations.map(relation => [relation.id, relation])
            );
            const eventIds = new Set();

            for (const relation of replayedRelations.values()) {
                if (!replayedEntries.has(relation.fromId) || !replayedEntries.has(relation.toId)) {
                    addError(`Базовая связь ${relation.id} ссылается на отсутствующую запись`);
                }
            }
            let previousHash = GENESIS_HASH;

            for (let index = 0; index < this.#history.length; index += 1) {
                const event = this.#history[index];
                const expectedSequence = index + 1;

                if (eventIds.has(event.id)) {
                    addError(`Повторяющийся ID события: ${event.id}`);
                }
                eventIds.add(event.id);

                if (event.sequence !== expectedSequence) {
                    addError(
                        `Нарушена последовательность истории: событие ${event.id} имеет sequence ${event.sequence}, ожидалось ${expectedSequence}`
                    );
                }

                if (event.previousHash !== previousHash) {
                    addError(
                        `Нарушена хеш-цепь перед событием ${event.id}: ожидался ${previousHash}`
                    );
                }

                const expectedHash = calculateEventHash(event);
                if (event.hash !== expectedHash) {
                    addError(`Некорректный хеш события ${event.id}`);
                }
                previousHash = event.hash;

                const isRelationEvent =
                    event.operation === 'relation_created' ||
                    event.operation === 'relation_deleted';

                if (isRelationEvent) {
                    if (event.entryId !== null) {
                        addError(`Событие связи ${event.id} содержит entryId вместо null`);
                    }

                    if (event.operation === 'relation_created') {
                        const relation = event.after;
                        if (!relation) {
                            addError(`Событие ${event.id}: relation_created не содержит after`);
                            continue;
                        }
                        if (replayedRelations.has(relation.id)) {
                            addError(`Связь ${relation.id} создана повторно без удаления`);
                            continue;
                        }
                        if (!replayedEntries.has(relation.fromId) || !replayedEntries.has(relation.toId)) {
                            addError(`Связь ${relation.id} создана до появления одной из записей`);
                            continue;
                        }
                        replayedRelations.set(relation.id, relation);
                        continue;
                    }

                    const before = event.before;
                    if (!before) {
                        addError(`Событие ${event.id}: relation_deleted не содержит before`);
                        continue;
                    }
                    const existing = replayedRelations.get(before.id);
                    if (!existing) {
                        addError(`Связь ${before.id} удаляется, хотя ранее не была создана`);
                        continue;
                    }
                    if (canonicalStringify(existing) !== canonicalStringify(before)) {
                        addError(`Снимок before связи ${before.id} не совпадает с её предыдущим состоянием`);
                        continue;
                    }
                    replayedRelations.delete(before.id);
                    continue;
                }

                if (!event.entryId) {
                    addError(`Событие записи ${event.id} не содержит entryId`);
                }

                if (event.operation === 'created') {
                    const after = event.after;
                    if (!after) {
                        addError(`Событие ${event.id}: created не содержит after`);
                        continue;
                    }
                    if (after.id !== event.entryId) {
                        addError(`ID снимка after не совпадает с entryId в событии ${event.id}`);
                        continue;
                    }
                    if (replayedEntries.has(event.entryId)) {
                        addError(`Запись ${event.entryId} создана повторно без удаления`);
                        continue;
                    }
                    replayedEntries.set(event.entryId, after);
                    continue;
                }

                const before = event.before;
                const existing = replayedEntries.get(event.entryId);
                if (!before || !existing) {
                    addError(`Событие ${event.id} ссылается на запись, которой ещё нет в истории`);
                    continue;
                }
                if (canonicalStringify(existing) !== canonicalStringify(before)) {
                    addError(`Снимок before записи ${event.entryId} не совпадает с предыдущим состоянием`);
                    continue;
                }

                if (event.operation === 'deleted') {
                    if (event.after !== null) {
                        addError(`Событие deleted ${event.id} должно иметь after: null`);
                    }
                    const attachedRelations = [...replayedRelations.values()].filter(
                        relation => relation.fromId === event.entryId || relation.toId === event.entryId
                    );
                    if (attachedRelations.length > 0) {
                        addError(`Запись ${event.entryId} удаляется до удаления связанных отношений`);
                    }
                    replayedEntries.delete(event.entryId);
                    continue;
                }

                const after = event.after;
                if (!after || after.id !== event.entryId) {
                    addError(`Событие ${event.id} содержит некорректный снимок after`);
                    continue;
                }

                if (event.operation === 'updated' && after.confidence !== before.confidence) {
                    addError(`Событие updated ${event.id} не должно менять confidence`);
                }
                if (event.operation === 'confirmed' &&
                    (before.confidence !== 'unverified' || after.confidence !== 'confirmed')) {
                    addError(`Некорректный переход confidence в событии ${event.id}`);
                }
                if (event.operation === 'rejected' &&
                    (before.confidence !== 'unverified' || after.confidence !== 'rejected')) {
                    addError(`Некорректный переход confidence в событии ${event.id}`);
                }

                replayedEntries.set(event.entryId, after);
            }

            const compareFinalState = (label, replayed, current) => {
                if (replayed.size !== current.size) {
                    addError(
                        `Количество ${label} в истории (${replayed.size}) не совпадает с текущим состоянием (${current.size})`
                    );
                }

                for (const [id, state] of replayed) {
                    const actual = current.get(id);
                    if (!actual) {
                        addError(`${label} ${id} есть в истории, но отсутствует в текущем состоянии`);
                        continue;
                    }
                    if (canonicalStringify(state) !== canonicalStringify(actual)) {
                        addError(`${label} ${id} не совпадает с итоговым состоянием истории`);
                    }
                }

                for (const id of current.keys()) {
                    if (!replayed.has(id)) {
                        addError(`${label} ${id} присутствует в текущем состоянии, но отсутствует в истории`);
                    }
                }
            };

            compareFinalState('Запись', replayedEntries, currentEntries);
            compareFinalState('Связь', replayedRelations, currentRelations);

            const warnings = [];
            if (this.#legacyHistory.length > 0) {
                warnings.push(
                    `Сохранено ${this.#legacyHistory.length} legacy-событий; их исходный формат не проверяется современной hash-chain.`
                );
            }
            if (this.#baseline.entries.length > 0 || this.#baseline.relations.length > 0) {
                warnings.push(
                    `В базовом состоянии сохранено ${this.#baseline.entries.length} записей и ${this.#baseline.relations.length} связей без искусственного создания исторических событий.`
                );
            }

            return {
                isValid: errors.length === 0,
                errors,
                warnings,
                statistics: {
                    entries: this.#entries.length,
                    relations: this.#relations.length,
                    historyEvents: this.#history.length,
                    legacyHistoryEvents: this.#legacyHistory.length,
                    baselineEntries: this.#baseline.entries.length,
                    baselineRelations: this.#baseline.relations.length,
                    uniqueEntryIds: currentEntries.size,
                    uniqueRelationIds: currentRelations.size
                }
            };
        });
    }
}

module.exports = MemoryStore;
module.exports.MemoryStore = MemoryStore;
module.exports.VERSION = VERSION;
module.exports.GENESIS_HASH = GENESIS_HASH;






