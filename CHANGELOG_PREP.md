# Изменения в подготовительном пакете

## Подготовительный этап 1

- CLI prompt теперь использует имя помощника из конфигурации.
- `CommandRegistry` скрывает внутренний каталог и менеджер разрешений в приватных полях.
- Добавлена проверка имени команды перед поиском и выполнением.
- Добавлены четыре регрессионных теста.
- Добавлены `.gitignore`, `AUDIT_REPORT.md` и `PROJECT_ROADMAP.md`.
- Исправлен статус `LLM_READINESS_REPORT.md`: подключение LLM отложено до устранения блокеров.

## Данные

Файлы в `memory/` и `logs/` сохранены без изменений относительно предоставленного архива. В частности, проблема истории MemoryStore намеренно не исправлялась автоматически.

## Этап 2 — промежуточный инкремент

- Каскадное удаление связанных отношений теперь отражается в истории отдельными событиями `relation_deleted`.
- Исправлено построение последовательности и хеш-цепочки для нескольких событий в рамках одной операции удаления.
- Добавлены два регрессионных теста.
- Полный набор тестов: 359/359.
- Пользовательские файлы `memory/store.json*` не изменялись; совместимость legacy-истории остаётся отдельной задачей.

## 2026-12-19 — Stage 2 MemoryStore increment 2

- Advanced the persisted memory format to v4.
- Added separate `legacyHistory` preservation and a checksummed `baseline` for pre-existing state not represented in modern history.
- Added safe v3 read behavior: no rewrite on read; conversion to v4 occurs on the next actual write.
- Reworked `verifyIntegrity()` to replay entry/relation transitions and compare the replayed state with the current state.
- Added `getLegacyHistory()` and integrity warnings for unverified legacy history/baseline state.
- Added tests for legacy compatibility, invalid transitions, restart lifecycle, and simulated rename failure.
- Full suite: 368/368 passed; source syntax checks: 18/18.
- The three archived memory files remained byte-for-byte unchanged during the analysis.
