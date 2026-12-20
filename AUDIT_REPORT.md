# Karina Core — отчёт первичного аудита

## Объём

Проверен архив `Kapuna_Core(2).zip`, включая `src`, `testes`, `config`, `memory` and logs. Это статический аудит плюс запуск тестов; проект не запускался в интерактивном режиме, внешние API и устройства не проверялись.

## Исходная проверка

- Node.js: 22.16.0
- npm: 10.9.2
- Исходные тесты: 353/353 пройдены.
- После безопасных изменений: 357/357 пройдены.
- Это количество тестов, а не процент code coverage.
- Архив не содержит `.git`.

## Исправления этого пакета

1. `src/core/command-line.js`: приглашение CLI формируется из `application.config.name`; добавлен безопасный fallback `Помощник`.
2. `src/commands/command-registry.js`: внутренний Map команд и ссылка на PermissionManager переведены в приватные поля; добавлена проверка имени команды перед выполнением.
3. Добавлены тесты для имени CLI, приватности реестра и некорректного имени команды.

## Найденные проблемы и ограничения

### Память — блокирующая проблема

- `memory/store.json`: 20 записей и 20 событий, но события имеют старую форму (`type`, `payload`, `createdAt`) и не принимаются текущим валидатором v3 (`operation`, `timestamp`, `before`, `after`, `actor`, `source`, `reason`). `MemoryStore.initialize()` на копии файла завершился ошибкой `Неизвестное поле "type" в событиях истории`.
- `memory/store.json.backup`: 20 записей, 22 события; файл загружается, но `verifyIntegrity()` сообщает, что запись `66e6e50a-ab3f-4114-b40a-364b70c86593` есть в состоянии, но отсутствует в истории.
- `memory/store.json.temp`: 20 записей, 23 события; загрузка завершается ошибкой проверки хеша события 23.
- `memory/temp_analysis_main.json` повторяет основную структуру с 20 событиями; `memory/temp_analysis_backup.json` повторяет backup с 22 событиями.
- Ни один файл памяти не исправлялся, не заменялся и не перезаписывался.

### Документация готовности

`LLM_READINESS_REPORT.md` содержал вывод «готов к подключению LLM» и ошибочное обозначение 349/349 тестов как 100% покрытия. Эти утверждения не подтверждаются текущей проверкой. Отчёт будет заменён на статус «LLM не готова; требуется закрыть этапы памяти, безопасности, контекста и контрактов».

### Командный интерфейс

- До изменения CLI жёстко показывал `Микки>`.
- До изменения `CommandRegistry` имел публичные `commands` и `permissionManager`, что позволяло внешнему коду напрямую менять внутреннее состояние реестра или подменять менеджер разрешений.
- Эти два пункта исправлены и покрыты новыми тестами.

### Журналы и репозиторий

- В архиве присутствуют крупные runtime-журналы: `application.log` около 2.55 MB и `security.log` около 64 KB.
- `.gitignore` отсутствовал.
- Автоматический поиск распространённых шаблонов API-ключей в текстовых файлах не выявил совпадений; это не является полной гарантией отсутствия секретов.

## Итоговый статус

Базовое ядро проходит тесты. Часть безопасных улучшений уже внесена. Главный блокер — несовместимая история в пользовательском файле памяти. Проект не следует считать готовым к подключению LLM до отдельного решения проблемы памяти и завершения следующих этапов плана.

---

## Addendum — 2026-12-20: provider configuration and concurrent memory writers

### Provider identifier validation

The LLM configuration validator now rejects the JavaScript prototype-sensitive provider identifiers `__proto__`, `prototype`, and `constructor`. Negative tests cover all three names. This is a defensive input-validation measure; it does not add provider support or enable LLM integration.

### Concurrent MemoryStore instances

A two-process diagnostic reproduced a lost-update condition when two MemoryStore instances loaded the same file revision and independently attempted to persist different changes. The implementation now:

- acquires an exclusive adjacent lock file using exclusive file creation;
- checks the current file SHA-256 against the revision loaded by the instance while holding the lock;
- rejects stale writers with `MEMORY_CONFLICT` instead of overwriting newer state;
- removes a lock only when its ownership token matches the current writer;
- fails closed on an unknown/stale lock instead of deleting it automatically.

A dedicated integration test starts two independent Node.js processes, verifies that one write succeeds and the stale writer receives `MEMORY_CONFLICT`, then reloads the file and verifies its integrity. The test passed 10 consecutive standalone repetitions.

This does not implement automatic merging. After a conflict, the stale MemoryStore instance must be replaced with a fresh instance before a deliberate retry. A lock left by a crashed process requires manual inspection. Windows lock/rename behavior remains to be confirmed by CI.

### Latest verification

- Node.js 22.16.0, Linux container.
- `npm test`: **447 passed, 0 failed, 0 skipped**.
- `node --check` across all JavaScript files under `src/`: passed.
- Protected user files (`memory/store.json*`, analysis copies, logs, `package-lock.json`, and `config/permissions.json`) remained byte-for-byte unchanged compared with the supplied archive.
- Original `Kapuna_Core(3).zip` and `AI_Donors.zip` remained unchanged.

### LLM tool proposal and approval boundary

The LLM boundary now has two separate safety modules:

- `LLMToolProposalValidator` checks model-provided tool calls against the trusted request allowlist and ActionRegistry input schemas. It returns immutable proposals and does not execute or authorize them.
- `LLMToolApprovalGate` stages short-lived in-memory proposals, requires an explicit trusted-host approval call, writes a synchronous audit event before execution, assigns `actor: 'user'` internally, and executes through ActionRegistry, which rechecks input and permission. It prevents concurrent/replayed approvals, expires pending proposals, and applies fixed capacity limits.

The gate is not wired into the CLI/UI and is not passed to provider adapters. The future host interface must display the exact action and arguments and call approval only after explicit user confirmation. The former caller-supplied boolean was removed. The gate now requires a host-supplied `approvalAuthorizer` callback, which receives an immutable exact-proposal snapshot and must obtain real user consent. Callback failure or rejection blocks execution. `ActionRegistry` rejects caller-selected `assistant` and `system` actor labels; only `user` and `unknown` are accepted. This remains a process-internal trust boundary, not cryptographic authentication. Pending approvals are discarded on restart; they are not restored as approved.

Latest full test suite after trusted approval and actor-context hardening: **465/465 passed**, 0 failures, 0 skipped.


## English summary

This report describes an earlier static audit of the Karina core. It covered the application source, tests, configuration, memory handling, logs, and repository hygiene. The audit was not an interactive runtime, external API, or device test.

The report identified memory-integrity and migration concerns, command-interface issues, logging/repository hygiene requirements, and the need to keep LLM integration disabled until the non-LLM foundation was ready. Several findings are historical and may have been addressed by later changes; always verify the current source and automated tests before treating an item as an active defect.

The current preparation milestone adds a provider-independent LLM boundary with a local Mock adapter only. No real provider, API key, or live network integration is included. Model tool calls remain untrusted proposals and require a separate trusted approval path. Refer to `CHECKPOINT_MANIFEST.md` for current verification and branch information.
