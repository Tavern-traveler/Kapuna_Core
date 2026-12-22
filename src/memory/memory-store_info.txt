# MemoryStore — постоянное хранилище памяти / Long-term memory store

Implementation / Файл реализации: `src/memory/memory-store.js`.

## Русский

### Назначение
MemoryStore хранит записи и связи, ведёт современную проверяемую историю операций и сохраняет старые исторические данные отдельно. Модуль не зависит от LLM и не определяет достоверность сведений самостоятельно.

### Формат v4
- `version` — номер формата (4).
- `entries` — текущие записи памяти.
- `relations` — текущие связи между записями.
- `history` — события v4 с последовательностью, снимками `before/after` и SHA-256 hash-chain.
- `baseline` — исходные записи и связи, для которых в прежнем формате не было проверяемых современных событий; содержит собственную контрольную сумму.
- `legacyHistory` — старые события, сохранённые в исходной структуре без переименования полей и пересчёта старых хешей.

Запись содержит `id`, `type`, `content`, `source`, `confidence`, `createdAt`, `updatedAt`. Типы: `fact`, `preference`, `project`, `rule`, `note`. Статусы: `confirmed`, `unverified`, `rejected`.

Связь содержит `id`, `fromId`, `toId`, `type`, `source`, `createdAt`. Типы: `related`, `supports`, `contradicts`.

События v4 используют операции `created`, `updated`, `confirmed`, `rejected`, `deleted`, `relation_created`, `relation_deleted`. События отношений имеют `entryId: null`.

### Совместимость и миграция
- Поддерживаются входные форматы v1, v2 и v3.
- История v3 формата `type/payload` переносится в `legacyHistory` как непрозрачные исходные объекты. Она доступна через `getLegacyHistory()`, но не считается проверенной современной hash-chain и не воспроизводится как набор достоверных переходов.
- Современная история v3 сохраняется в `history`. Текущие записи/связи, не представленные в этой истории, попадают в `baseline`; искусственные события для них не создаются.
- Чтение v3 не переписывает файл. Формат v4 записывается при следующей реальной операции изменения.
- Смешанная история v3 (legacy и modern события вместе) отклоняется без автоматического исправления.
- Повреждённая современная hash-chain отклоняется. Резервный или временный файл автоматически не выбирается.

### Основные методы
`initialize()` загружает и проверяет хранилище. `add()`, `get()`, `list()`, `search()` создают и читают записи. `update()`, `confirm()`, `reject()`, `delete()` изменяют состояние записей. `link()`, `getRelations()`, `unlink()` управляют связями. `getHistory()` возвращает современную проверяемую историю, `getLegacyHistory()` — исходные legacy-события, `verifyIntegrity()` проверяет хеш-цепочку и воспроизводит переходы.

### Целостность и конкурентная запись
`verifyIntegrity()` проверяет уникальность ID, последовательность событий, previousHash/hash, допустимые переходы, снимки `before/after`, жизненный цикл связей и соответствие результата текущим данным. Возвращает `isValid`, `errors`, `warnings` и `statistics`.

Записи одного экземпляра сериализуются через очередь. Между процессами используется эксклюзивный lock-файл `store.json.lock` и сравнение SHA-256 ревизии. Если другой экземпляр уже сохранил изменения, операция завершается `MEMORY_CONFLICT`; автоматического слияния нет. Lock после аварии автоматически не удаляется. Временный файл переименовывается в основной; внутреннее состояние обновляется только после успешного сохранения.

### Ограничения
- После конфликта экземпляр нужно создать заново, чтобы прочитать актуальное состояние перед повтором.
- Неизвестная блокировка приводит к тайм-ауту и отказу от записи.
- Ручное редактирование и внешние писатели, игнорирующие lock, не координируются с MemoryStore.
- Перед `rename()` содержимое временного снимка синхронизируется через `FileHandle.sync()`. Каталог после замены отдельно не синхронизируется; это не является полной гарантией сохранности метаданных при внезапном отключении питания. Поведение необходимо проверить на целевой Windows-системе.
- Hash-chain обнаруживает некоторые изменения, но не защищает от злоумышленника, который переписывает весь файл и пересчитывает хеши.
- Baseline checksum не является внешней криптографической подписью.
- Legacy-история намеренно не нормализуется и не доказывает полный жизненный цикл записей.
- Поведение замены существующего файла через `rename()` требует отдельной проверки на Windows.

LLM, внешние API и автоматическая миграция пользовательских файлов в рамках этого этапа не подключаются.

## English

### Purpose
MemoryStore stores entries and relations, maintains a verifiable modern operation history, and preserves older historical data separately. The module is independent of the LLM and does not determine truth by itself.

### Format v4
- `version` — format version (4).
- `entries` — current memory records.
- `relations` — current links between records.
- `history` — v4 events with ordering, `before/after` snapshots, and a SHA-256 hash chain.
- `baseline` — starting entries and relations that had no verifiable modern events in the previous format; includes its own checksum.
- `legacyHistory` — older events preserved in their original structure without renaming fields or recalculating old hashes.

An entry contains `id`, `type`, `content`, `source`, `confidence`, `createdAt`, and `updatedAt`. Types are `fact`, `preference`, `project`, `rule`, and `note`. Confidence values are `confirmed`, `unverified`, and `rejected`.

A relation contains `id`, `fromId`, `toId`, `type`, `source`, and `createdAt`. Relation types are `related`, `supports`, and `contradicts`.

v4 events use `created`, `updated`, `confirmed`, `rejected`, `deleted`, `relation_created`, and `relation_deleted` operations. Relation events use `entryId: null`.

### Compatibility and migration
- Input formats v1, v2, and v3 are supported.
- v3 `type/payload` history is moved to `legacyHistory` as opaque original objects. It is available through `getLegacyHistory()`, but is not treated as a verified modern hash chain or replayed as a set of trusted state transitions.
- Modern v3 history remains in `history`. Current entries/relations not represented in that history are placed in `baseline`; synthetic events are not created for them.
- Reading v3 does not rewrite the file. v4 is written on the next actual mutation.
- Mixed v3 histories (legacy and modern events together) are rejected without automatic repair.
- A damaged modern hash chain is rejected. Backup or temporary files are never selected automatically.

### Main methods
`initialize()` loads and validates the store. `add()`, `get()`, `list()`, and `search()` create and read entries. `update()`, `confirm()`, `reject()`, and `delete()` change entry state. `link()`, `getRelations()`, and `unlink()` manage relations. `getHistory()` returns the verified modern history, `getLegacyHistory()` returns original legacy events, and `verifyIntegrity()` checks the hash chain and replays transitions.

### Integrity and concurrent writes
`verifyIntegrity()` checks unique IDs, event ordering, previousHash/hash, allowed transitions, `before/after` snapshots, relation lifecycle, and consistency with current data. It returns `isValid`, `errors`, `warnings`, and `statistics`.

Writes within one instance are serialized through a queue. Across processes, an exclusive `store.json.lock` file and SHA-256 revision comparison are used. If another instance has already saved changes, the operation returns `MEMORY_CONFLICT`; automatic merging is not implemented. A lock left after a crash is not removed automatically. A temporary file is renamed into place, and in-memory state is updated only after successful persistence.

### Limitations
- After a conflict, recreate the instance to load the latest state before retrying.
- An unknown lock causes a timeout and blocks the write.
- Manual edits and external writers that ignore the lock are not coordinated with MemoryStore.
- The temporary snapshot contents are flushed with `FileHandle.sync()` before `rename()`. The containing directory is not separately synced after replacement; this is not a full guarantee that directory metadata survives sudden power loss. The behaviour still requires validation on the target Windows system.
- A hash chain detects certain changes but does not protect against an attacker who rewrites the entire file and recalculates hashes.
- The baseline checksum is not an external cryptographic signature.
- Legacy history is intentionally not normalized and does not prove a complete record lifecycle.
- Replacement of an existing file through `rename()` requires separate Windows verification.

No LLM, external API, or automatic migration of user files is connected at this stage.
