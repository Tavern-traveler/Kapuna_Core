# WorkingMemoryStore — краткосрочная рабочая память / Short-term working memory

Implementation / Файл реализации: `src/memory/working-memory-store.js`.

## Русский

### Назначение и формат
WorkingMemoryStore — отдельное локальное хранилище краткосрочных задач, обещаний, напоминаний, обязанностей и временного контекста. Оно не заменяет долгосрочный MemoryStore и не определяет истинность сведений.

Файл данных: `memory/working-memory.json` (рабочие данные, исключённые из Git).

Запись содержит:
- `id` — уникальный идентификатор;
- `kind` — `task`, `promise`, `reminder`, `responsibility` или `context`;
- `content` и `source` — содержание и происхождение;
- `status` — `active`, `completed` или `cancelled`;
- `createdAt`, `updatedAt`, `expiresAt`.

Если `expiresAt` не указан, срок по умолчанию составляет 3 дня. `expiresAt: null` означает отсутствие автоматического срока. Истёкшие записи скрываются из стандартного списка, но не удаляются; их можно запросить через `includeExpired: true`.

### История и целостность
Создание, обновление, завершение и отмена записываются в hash-chain истории с `before/after` снимками. `verifyIntegrity()` проверяет последовательность событий, хеши и совпадение восстановленного состояния с текущими записями.

Запись защищена lock-файлом и сравнением SHA-256 ревизии. Содержимое временного файла пока не синхронизируется отдельным `FileHandle.sync()` перед `rename()`; это остаётся отдельным пунктом проверки надёжности. Устаревший экземпляр получает `WORKING_MEMORY_CONFLICT`. Если создание lock-файла прошло, но запись/синхронизация его метаданных завершилась ошибкой, экземпляр закрывает handle и пытается удалить только созданный им lock; исходная ошибка сохраняется. Lock, оставшийся после внезапного завершения уже работающего процесса, автоматически не удаляется, чтобы не снять чужую активную блокировку. Истёкшие и завершённые элементы автоматически не удаляются и сохраняются для аудита.

### Разрешения и граница модели
- Чтение требует `memory.read`.
- Добавление, обновление и завершение требуют `memory.write`.
- Отмена требует `memory.delete`.
- Записывающие операции требуют actor `user` или `system` и непустую причину; actor `assistant` запрещён.
- Модель может получить `working-memory.list` и предложить `working-memory.add`; добавление не выполняется без отдельного подтверждения CLI и `memory.write`. Редактирование, завершение и отмена модели не объявляются.

### Ограничения
Максимум 1000 элементов и 5000 событий истории; стандартный список возвращает до 100 активных элементов. Максимальная длина содержимого — 5000 символов. GitHub Actions #440 для коммита `2a467d153438abd1e57c24bb381c592cce99b542` прошёл 662/662 на Windows и Ubuntu, 0 ошибок и 0 пропусков. Этот общий CI подтверждает прохождение тестов, но не означает, что отдельные Windows power-loss сценарии уже проверены. Хранилище независимо от схемы и истории MemoryStore v4.

### Примеры CLI
Добавить напоминание:
```text
выполнить working-memory.add {"kind":"reminder","content":"Подготовить отчёт","source":"Пользователь","reason":"Пользователь попросил напомнить"}
```

Посмотреть активные записи:
```text
выполнить working-memory.list {}
```

Завершить запись:
```text
выполнить working-memory.complete {"id":"<ID из списка>","reason":"Задача выполнена"}
```

Команды выполняются с actor `user` и требуют соответствующие разрешения. Модель не может вызывать операции изменения.

## English

### Purpose and format
WorkingMemoryStore is a separate local store for short-lived tasks, promises, reminders, duties, and temporary context. It does not replace long-term MemoryStore and does not determine whether information is true.

Data file: `memory/working-memory.json` (runtime data excluded from Git).

A record contains:
- `id` — unique identifier;
- `kind` — `task`, `promise`, `reminder`, `responsibility`, or `context`;
- `content` and `source` — content and provenance;
- `status` — `active`, `completed`, or `cancelled`;
- `createdAt`, `updatedAt`, and `expiresAt`.

If `expiresAt` is omitted, the default expiry is 3 days. `expiresAt: null` means no automatic expiry. Expired records are hidden from the standard list but are not deleted; they can be requested with `includeExpired: true`.

### History and integrity
Creation, update, completion, and cancellation are recorded in a hash-chain history with `before/after` snapshots. `verifyIntegrity()` checks event ordering, hashes, and consistency between replayed state and current records.

Writes use a lock file and SHA-256 revision comparison. The temporary data file is not yet flushed with a separate `FileHandle.sync()` before `rename()`; this remains a separate durability-review item. A stale instance receives `WORKING_MEMORY_CONFLICT`. If lock-file creation succeeds but writing or syncing its metadata fails, the instance closes the handle and attempts to remove only the lock it created, preserving the original error. A lock left by a process that crashes after successful acquisition is not removed automatically, so an active lock is not accidentally stolen. Expired and completed items are not automatically deleted and remain available for audit.

### Permissions and model boundary
- Reading requires `memory.read`.
- Adding, updating, and completing require `memory.write`.
- Cancelling requires `memory.delete`.
- Write operations require actor `user` or `system` and a non-empty reason; actor `assistant` is rejected.
- The model may receive `working-memory.list` and propose `working-memory.add`; additions require separate CLI approval and `memory.write`. Update, complete, and cancel actions are not advertised to the model.

### Limitations
The store supports at most 1,000 items and 5,000 history events; the standard list returns up to 100 active items. Maximum content length is 5,000 characters. GitHub Actions #440 for commit `2a467d153438abd1e57c24bb381c592cce99b542` passed 662/662 tests on Windows and Ubuntu, with 0 failures and 0 skips. This full CI confirms the test suite but does not mean dedicated Windows power-loss scenarios have been verified. This store is independent of MemoryStore v4's schema and history.

### CLI examples
Add a reminder:
```text
выполнить working-memory.add {"kind":"reminder","content":"Prepare a report","source":"User","reason":"The user requested a reminder"}
```

List active records:
```text
выполнить working-memory.list {}
```

Complete a record:
```text
выполнить working-memory.complete {"id":"<ID from the list>","reason":"Task completed"}
```

These commands run with actor `user` and require the corresponding permissions. The model cannot execute mutation operations directly; only the narrow add proposal is exposed and remains approval-gated.
