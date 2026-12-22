# memory/store.json — справка о пользовательских данных / User data guide

## Русский

`memory/store.json` — локальный файл долговременной памяти, которым управляет `src/memory/memory-store.js`. Это пользовательские рабочие данные, а не конфигурация и не исходный код.

Формат, поля записей и связей, история v4, hash-chain, совместимость и миграция описаны в технической справке `src/memory/memory-store_info.txt`. Общие правила работы с локальной памятью и её конфиденциальности находятся в `memory/README.md`.

Основные правила обращения:
- не редактируйте JSON, события истории или хеши вручную во время работы приложения;
- перед копированием или восстановлением остановите приложение и сохраните отдельную резервную копию;
- не удаляйте lock-файлы автоматически: сначала требуется проверить владельца и состояние процесса;
- при ошибке целостности не выбирайте backup или временный файл автоматически;
- не публикуйте реальные файлы памяти и не добавляйте их в Git.

Наличие записи не означает, что сведения подтверждены. Статус достоверности хранится отдельно от самого факта наличия записи.

## English

`memory/store.json` is the local long-term memory file managed by `src/memory/memory-store.js`. It contains user runtime data, not configuration or source code.

The storage format, entry and relation fields, v4 history, hash chain, compatibility, and migration are documented in the implementation guide `src/memory/memory-store_info.txt`. General handling and privacy rules for local memory are in `memory/README.md`.

Key handling rules:
- do not manually edit the JSON, history events, or hashes while the application is running;
- stop the application and create a separate backup before copying or restoring the file;
- do not automatically delete lock files: verify the owner and process state first;
- if integrity validation fails, do not automatically select a backup or temporary file;
- never publish real memory files or commit them to Git.

The presence of a record does not mean that its information is confirmed. Confidence is stored separately from record existence.
