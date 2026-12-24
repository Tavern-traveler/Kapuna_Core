# Справочник команд CLI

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
| инструменты <сообщение> | Отправляет запрос через ограниченный набор чтения и добавления. Read-only действия из включённой человеком политики могут выполняться без отдельного подтверждения; остальные предложения ждут явного решения. | Для чтения — memory.read; для добавления — memory.write; write/delete/external требуют явного подтверждения. | src/commands/core-commands.js; src/index.js; src/llm/cli-approval-bridge.js; src/llm/tool-approval-gate.js |
| предложения | Показывает нумерованный список ожидающих решения предложений (индексы начинаются с 1): для каждого отображаются короткий индекс, полный UUID, действие, аргументы, разрешение и срок действия. | Нет отдельного permission для просмотра списка. | src/commands/core-commands.js; src/llm/cli-approval-bridge.js |
| подтвердить <index> | Подтверждает не покрытое read-only политикой предложение по 1-based индексу из последнего списка; это короткий псевдоним `подтвердить <ID>` и разрешается в точный UUID ожидающего предложения. | Отдельного CLI-permission нет; при выполнении повторно проверяется разрешение целевого действия. Для добавления записи это memory.write. | src/commands/core-commands.js; src/llm/cli-approval-bridge.js; src/actions/action-registry.js |
| отклонить <index> | Отклоняет предложение по 1-based индексу из последнего списка; это короткий псевдоним `отклонить <ID>` и разрешается в точный UUID ожидающего предложения без выполнения действия. | Нет. | src/commands/core-commands.js; src/llm/cli-approval-bridge.js |
| подтвердить <ID> | Подтверждает ровно одно не покрытое read-only политикой предложение с указанным полным UUID. Это явное согласие на выполнение конкретного предложения; форма с полным UUID продолжает работать без изменений. | Отдельного CLI-permission нет; при выполнении повторно проверяется разрешение целевого действия. Для добавления записи это memory.write. | src/commands/core-commands.js; src/llm/cli-approval-bridge.js; src/actions/action-registry.js |
| отклонить <ID> | Отклоняет предложение с указанным полным UUID без выполнения действия; форма с полным UUID продолжает работать без изменений. | Нет. | src/commands/core-commands.js; src/llm/cli-approval-bridge.js |

Неверный, неизвестный или истёкший индекс завершается отказом (fail closed): действие не выполняется. Полный UUID можно использовать напрямую в командах «подтвердить <ID>» и «отклонить <ID>».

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
