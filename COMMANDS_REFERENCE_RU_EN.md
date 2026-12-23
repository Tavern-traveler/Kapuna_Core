# Справочник команд CLI / CLI commands reference

[🇷🇺 Русский](#русский) | [🇬🇧 English](#english)

Документ описывает зарегистрированные команды пользовательского CLI и разрешения, проверяемые фактическими обработчиками.

## Русский

### Общие команды

| Команда | Что делает | Нужное разрешение | Где реализована |
|---|---|---|---|
| помощь | Показывает список зарегистрированных CLI-команд. | Нет отдельного разрешения команды. | src/commands/core-commands.js; src/commands/command-registry.js |
| статус | Показывает состояние приложения и конфигурацию LLM. Не выполняет сетевую проверку провайдера. | Нет. | src/commands/core-commands.js |
| system.status | Получает состояние приложения через реестр системных действий. | memory.read | src/commands/core-commands.js; src/actions/core-actions.js |
| действия | Показывает зарегистрированные действия и требуемые ими разрешения. | Нет. | src/commands/core-commands.js; src/actions/action-registry.js |
| разрешения | Показывает разрешения, выданные в текущем процессе. | Нет. | src/commands/core-commands.js; src/security/permission-manager.js |
| выход | Завершает работу приложения. | Нет. | src/commands/core-commands.js; src/core/application.js |

### Диалог и предложения инструментов

| Команда | Что делает | Нужное разрешение | Где реализована |
|---|---|---|---|
| диалог <сообщение> | Отправляет обычное текстовое сообщение в ограниченную сессию без объявления инструментов. Доверенный контекст дополняется результатами чтения памяти и знаний. LLM должна быть включена; по умолчанию она выключена. | Для чтения контекста — memory.read; требуется включённая и настроенная LLM. | src/commands/core-commands.js; src/llm/conversation-session.js |
| диалог очистить | Очищает историю текущей сессии диалога в памяти процесса. | Нет. | src/commands/core-commands.js; src/llm/conversation-session.js |
| инструменты <сообщение> | Отправляет запрос через ограниченный набор чтения и добавления. Вызовы модели становятся предложениями и сами по себе не выполняются. | Для чтения — memory.read; для предложенного добавления — memory.write; выполнение требует отдельного подтверждения человека. | src/commands/core-commands.js; src/index.js; src/llm/cli-approval-bridge.js |
| предложения | Показывает ожидающие решения предложения модели, включая действие, аргументы, разрешение и срок действия. | Нет отдельного permission для просмотра списка. | src/commands/core-commands.js; src/llm/cli-approval-bridge.js |
| подтвердить <ID> | Подтверждает ровно одно предложение с указанным ID. Это явное согласие на выполнение конкретного предложения. | Отдельного CLI-permission нет; при выполнении повторно проверяется разрешение целевого действия. Для добавления записи это memory.write. | src/commands/core-commands.js; src/llm/cli-approval-bridge.js; src/actions/action-registry.js |
| отклонить <ID> | Отклоняет предложение без выполнения действия. | Нет. | src/commands/core-commands.js; src/llm/cli-approval-bridge.js |

Важно: команда «подтвердить <ID>» одобряет предложение модели. Она не равна операции «память подтвердить», которая меняет уровень доверия к записи и требует memory.confirm.

### Просмотр рабочего стола

| Команда | Что делает | Нужное разрешение | Где реализована |
|---|---|---|---|
| экран статус | Показывает конфигурацию Vision и текущее состояние разрешения захвата. | Нет. | src/commands/core-commands.js; src/vision/desktop-capture.js |
| экран разрешить | Выдаёт desktop.capture до завершения текущего процесса. Это временное разрешение, а не постоянная настройка. | Явная команда пользователя; дополнительное разрешение для самой выдачи не требуется. | src/commands/core-commands.js; src/security/permission-manager.js |
| экран запретить | Отзывает desktop.capture. | Нет. | src/commands/core-commands.js; src/security/permission-manager.js |
| экран посмотреть [вопрос] | Делает один снимок рабочего стола, отправляет его в Vision для анализа и передаёт описание активной разговорной LLM. | desktop.capture. По умолчанию это разрешение не выдано. | src/commands/core-commands.js; src/vision/desktop-capture.js; src/vision/vision-service.js |

Захват одноразовый и инициируется пользователем. Фоновый просмотр, управление мышью и клавиатурой этими командами не реализованы.

### Долговременная память: команда память

Формат аргументов операций — JSON. Для операций изменения указывайте предусмотренные схемой поля причины и источника.

| Подкоманда | Действие | Нужное разрешение | Где реализована |
|---|---|---|---|
| память список [JSON] | Выводит список записей. | memory.read | src/commands/core-commands.js; src/actions/core-actions.js |
| память поиск {JSON} | Ищет записи по запросу. | memory.read | src/commands/core-commands.js; src/actions/core-actions.js |
| память добавить {JSON} | Добавляет запись. | memory.write | src/commands/core-commands.js; src/actions/core-actions.js |
| память получить {JSON} | Получает одну запись по ID. | memory.read | src/commands/core-commands.js; src/actions/core-actions.js |
| память история {JSON} | Показывает историю изменений записи. | memory.read | src/commands/core-commands.js; src/actions/core-actions.js |
| память изменить {JSON} | Изменяет существующую запись. | memory.write | src/commands/core-commands.js; src/actions/core-actions.js |
| память подтвердить {JSON} | Отмечает запись как подтверждённую. | memory.confirm | src/commands/core-commands.js; src/actions/core-actions.js |
| память отклонить {JSON} | Отмечает запись как отклонённую. | memory.confirm | src/commands/core-commands.js; src/actions/core-actions.js |
| память удалить {JSON} | Удаляет запись. | memory.delete | src/commands/core-commands.js; src/actions/core-actions.js |
| память дубликаты | Ищет возможные дубликаты. | memory.read | src/commands/core-commands.js; src/actions/core-actions.js |
| память связать {JSON} | Создаёт связь между двумя записями. | memory.write | src/commands/core-commands.js; src/actions/core-actions.js |
| память связи {JSON} | Показывает связи записи. | memory.read | src/commands/core-commands.js; src/actions/core-actions.js |
| память отвязать {JSON} | Удаляет связь. | memory.delete | src/commands/core-commands.js; src/actions/core-actions.js |

### Универсальный запуск системного действия

Команда «выполнить <имя-действия> <JSON>» запускает зарегистрированное действие через ActionRegistry. У команды нет одного общего разрешения: ActionRegistry проверяет разрешение конкретного действия перед запуском. Например, чтение контекста знаний требует memory.read, а добавление записи — memory.write.

Пример: выполнить knowledge.context {"query":"тема","limit":8}

### Сводка разрешений системных действий

| Действия | Нужное разрешение |
|---|---|
| system.status; memory.list; memory.search; memory.recall; memory.get; memory.history; memory.duplicates; memory.relations | memory.read |
| knowledge.analyze; knowledge.context | memory.read |
| working-memory.list; working-memory.history | memory.read |
| memory.add; memory.update; memory.link | memory.write |
| working-memory.add; working-memory.update; working-memory.complete | memory.write |
| memory.confirm; memory.reject | memory.confirm |
| memory.delete; memory.unlink | memory.delete |
| working-memory.cancel | memory.delete |

Операции WorkingMemoryStore и KnowledgeEngine не имеют отдельных верхнеуровневых CLI-команд. Ограниченный контекст чтения из них также автоматически передаётся обычному диалогу через доверенные read-действия; прямой запуск операций доступен через «выполнить» и через ограниченный набор инструментов там, где он объявлен для запроса.

## Примечания о разрешениях

- В `config/permissions.json` заданы разрешения памяти по умолчанию: `memory.read`, `memory.write`, `memory.delete` и `memory.confirm`. Разрешение `desktop.capture` намеренно не выдаётся по умолчанию.
- `CommandRegistry` проверяет разрешение уровня команды, если оно зарегистрировано. `ActionRegistry` независимо проверяет входные данные и разрешение конкретного действия непосредственно перед выполнением.
- Allowlist инструментов LLM уже полного каталога действий. Текущий путь запроса предоставляет ограниченные операции чтения, а также `memory.add` и `working-memory.add`; каждый предложенный вызов всё равно требует явного подтверждения через CLI.

## English

This document describes the registered user-facing CLI commands and the permissions checked by their actual handlers.

### General commands

| Command | What it does | Required permission | Implementation |
|---|---|---|---|
| помощь | Lists the registered CLI commands. | No command-specific permission. | src/commands/core-commands.js; src/commands/command-registry.js |
| статус | Shows application state and LLM configuration. It does not probe the provider over the network. | None. | src/commands/core-commands.js |
| system.status | Reads application status through the system action registry. | memory.read | src/commands/core-commands.js; src/actions/core-actions.js |
| действия | Lists registered actions and their required permissions. | None. | src/commands/core-commands.js; src/actions/action-registry.js |
| разрешения | Lists permissions granted in the current process. | None. | src/commands/core-commands.js; src/security/permission-manager.js |
| выход | Stops the application. | None. | src/commands/core-commands.js; src/core/application.js |

### Dialogue and tool proposals

| Command | What it does | Required permission | Implementation |
|---|---|---|---|
| диалог <message> | Sends ordinary text to a restricted session that declares no tools. Trusted context is supplemented with memory and knowledge reads. LLM must be enabled; it is disabled by default. | memory.read for context retrieval; an enabled and configured LLM is required. | src/commands/core-commands.js; src/llm/conversation-session.js |
| диалог очистить | Clears the current in-process dialogue history. | None. | src/commands/core-commands.js; src/llm/conversation-session.js |
| инструменты <message> | Sends a request through a restricted set of read and add actions. Model calls become proposals and are not executed automatically. | memory.read for reads; memory.write for proposed additions; execution also requires explicit human approval. | src/commands/core-commands.js; src/index.js; src/llm/cli-approval-bridge.js |
| предложения | Lists model proposals awaiting a human decision, including action, arguments, permission, and expiry. | No separate permission to list pending proposals. | src/commands/core-commands.js; src/llm/cli-approval-bridge.js |
| подтвердить <ID> | Approves exactly one proposal with the specified ID. This is explicit consent to execute that proposal. | No separate CLI permission; the target action's permission is checked again at execution. For an add action, this is memory.write. | src/commands/core-commands.js; src/llm/cli-approval-bridge.js; src/actions/action-registry.js |
| отклонить <ID> | Rejects a proposal without executing the action. | None. | src/commands/core-commands.js; src/llm/cli-approval-bridge.js |

Important: «подтвердить <ID>» approves a model proposal. It is not the same as «память подтвердить», which changes a memory entry's confidence and requires memory.confirm.

### Desktop viewing

| Command | What it does | Required permission | Implementation |
|---|---|---|---|
| экран статус | Shows Vision configuration and the current capture-permission state. | None. | src/commands/core-commands.js; src/vision/desktop-capture.js |
| экран разрешить | Grants desktop.capture until the current process exits. This is temporary, not a persistent setting. | Explicit user command; no additional permission is required to issue the grant. | src/commands/core-commands.js; src/security/permission-manager.js |
| экран запретить | Revokes desktop.capture. | None. | src/commands/core-commands.js; src/security/permission-manager.js |
| экран посмотреть [question] | Takes one desktop screenshot, sends it to Vision for analysis, and passes the description to the active chat LLM. | desktop.capture. It is not granted by default. | src/commands/core-commands.js; src/vision/desktop-capture.js; src/vision/vision-service.js |

Capture is one-shot and user initiated. Background viewing and mouse/keyboard control are not implemented by these commands.

### Persistent memory: память command

Operation arguments use JSON. For mutations, provide the reason and source fields required by the action schema.

| Subcommand | Action | Required permission | Implementation |
|---|---|---|---|
| память список [JSON] | Lists memory entries. | memory.read | src/commands/core-commands.js; src/actions/core-actions.js |
| память поиск {JSON} | Searches memory entries. | memory.read | src/commands/core-commands.js; src/actions/core-actions.js |
| память добавить {JSON} | Adds an entry. | memory.write | src/commands/core-commands.js; src/actions/core-actions.js |
| память получить {JSON} | Retrieves one entry by ID. | memory.read | src/commands/core-commands.js; src/actions/core-actions.js |
| память история {JSON} | Shows an entry's change history. | memory.read | src/commands/core-commands.js; src/actions/core-actions.js |
| память изменить {JSON} | Updates an existing entry. | memory.write | src/commands/core-commands.js; src/actions/core-actions.js |
| память подтвердить {JSON} | Marks an entry as confirmed. | memory.confirm | src/commands/core-commands.js; src/actions/core-actions.js |
| память отклонить {JSON} | Marks an entry as rejected. | memory.confirm | src/commands/core-commands.js; src/actions/core-actions.js |
| память удалить {JSON} | Deletes an entry. | memory.delete | src/commands/core-commands.js; src/actions/core-actions.js |
| память дубликаты | Finds possible duplicates. | memory.read | src/commands/core-commands.js; src/actions/core-actions.js |
| память связать {JSON} | Creates a relation between two entries. | memory.write | src/commands/core-commands.js; src/actions/core-actions.js |
| память связи {JSON} | Lists relations for an entry. | memory.read | src/commands/core-commands.js; src/actions/core-actions.js |
| память отвязать {JSON} | Deletes a relation. | memory.delete | src/commands/core-commands.js; src/actions/core-actions.js |

### Generic system-action execution

«выполнить <action-name> <JSON>» executes a registered action through ActionRegistry. The command has no single global permission: ActionRegistry checks the permission required by the specific action before invoking it. For example, reading knowledge context requires memory.read, while adding a record requires memory.write.

Example: выполнить knowledge.context {"query":"topic","limit":8}

### System-action permission summary

| Actions | Required permission |
|---|---|
| system.status; memory.list; memory.search; memory.recall; memory.get; memory.history; memory.duplicates; memory.relations | memory.read |
| knowledge.analyze; knowledge.context | memory.read |
| working-memory.list; working-memory.history | memory.read |
| memory.add; memory.update; memory.link | memory.write |
| working-memory.add; working-memory.update; working-memory.complete | memory.write |
| memory.confirm; memory.reject | memory.confirm |
| memory.delete; memory.unlink | memory.delete |
| working-memory.cancel | memory.delete |

WorkingMemoryStore and KnowledgeEngine do not have separate top-level CLI commands. Their bounded read context is also supplied automatically to ordinary dialogue through trusted read actions; direct action execution is available through «выполнить» and through the restricted tool set when declared for a request.

## Permission notes

- config/permissions.json contains the default memory permissions: memory.read, memory.write, memory.delete, and memory.confirm. desktop.capture is intentionally not granted by default.
- CommandRegistry checks a command-level permission when one is registered. ActionRegistry independently validates inputs and checks the action's permission at execution time.
- The LLM tool allowlist is narrower than the complete action catalogue. The current request path offers bounded reads plus memory.add and working-memory.add; all proposed calls still require explicit CLI approval.
