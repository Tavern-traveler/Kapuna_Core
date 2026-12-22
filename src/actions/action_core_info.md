# ActionRegistry and core actions — справка / file guide

## Русский

### Назначение
`src/actions/action-registry.js` — приватный реестр и диспетчер системных действий. `src/actions/core-actions.js` регистрирует конкретные операции приложения. Пользовательский интерфейс команд находится отдельно в CommandRegistry и CLI.

### ActionRegistry
- `register()` — регистрирует действие и его схему;
- `validate()` — проверяет входные данные без запуска обработчика и без выдачи разрешения;
- `execute()` — повторно проверяет входные данные, проверяет разрешение и только затем запускает обработчик;
- `getAll()` — возвращает безопасные сведения о зарегистрированных действиях без раскрытия обработчиков.

Внутренние реестры действий, PermissionManager и сервисы хранятся в приватных полях. Схемы входных данных проверяются и копируются. Список сервисов заморожен поверхностно: вложенные сервисы не становятся автоматически неизменяемыми.

Контекст выполнения отделён от аргументов действия. Допустимые actor: `user` и `unknown`; `assistant` и `system` отклоняются. Строковая метка actor — структурная проверка, а не криптографическая аутентификация. Доверенная точка входа приложения отвечает за назначение actor.

### Разрешения и граница LLM
Текущие имена действий и их разрешения поддерживаются в едином пользовательском справочнике `COMMANDS_REFERENCE_RU_EN.md`; не копируйте таблицу команд и разрешений в этот файл. Каталог разрешений задаётся в `src/security/permission-catalog.js`, а начальная выдача — в `config/permissions.json`.

Модели разрешается объявлять только фиксированный allowlist для конкретного запроса: ограниченные операции чтения и два узких действия добавления (`memory.add`, `working-memory.add`). Все вызовы модели являются предложениями, а не командами. Проверка предложения не выдаёт разрешение и не запускает действие. Выполнение требует отдельного доверенного подтверждения; ActionRegistry повторно проверяет схему и разрешение.

### Ограничения
ActionRegistry не является полноценной песочницей. Безопасность зависит также от обработчиков, внедрённых сервисов и доверенной композиции приложения. Не раскрывайте внутренние реестры, gate подтверждения или приватные callback-контракты провайдерам.

## English

### Purpose
`src/actions/action-registry.js` is the private registry and dispatcher for system actions. `src/actions/core-actions.js` registers the application's concrete operations. The user-facing command interface is separate and is implemented by CommandRegistry and the CLI.

### ActionRegistry
- `register()` — registers an action and its schema;
- `validate()` — validates input without running a handler or granting permission;
- `execute()` — revalidates input, checks permission, and only then invokes the handler;
- `getAll()` — returns safe metadata about registered actions without exposing handlers.

The action registry, PermissionManager, and services are held in private fields. Input schemas are validated and copied. The services object is only shallow-frozen; nested services are not automatically immutable.

Execution context is separate from action arguments. Allowed actors are `user` and `unknown`; `assistant` and `system` are rejected. An actor string is structural validation, not cryptographic authentication. The trusted application entry point is responsible for assigning the actor.

### Permissions and LLM boundary
The current action names and required permissions are maintained in the single user-facing reference `COMMANDS_REFERENCE_RU_EN.md`; do not duplicate its command/permission table here. The permission catalogue is defined in `src/security/permission-catalog.js`, while the initial grants are configured in `config/permissions.json`.

The model may be offered only a fixed allowlist for a specific request: bounded read operations and two narrowly scoped add actions (`memory.add`, `working-memory.add`). All model calls are proposals, not commands. Proposal validation does not grant permission or execute an action. Execution requires separate trusted approval; ActionRegistry checks the schema and permission again.

### Limitations
ActionRegistry is not a complete sandbox. Safety also depends on handlers, injected services, and trusted application composition. Do not expose private registries, the approval gate, or private callback contracts to provider adapters.
