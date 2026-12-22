# Security components — справка / file guide

## Русский

### Permission configuration
Файл `src/security/permission-config.js` загружает `config/permissions.json`. Он проверяет структуру JSON, массив `permissions`, формат идентификаторов, отсутствие дубликатов и принадлежность каждого права доверенному каталогу `permission-catalog.js`. Неизвестные разрешения отклоняются.

### PermissionManager
Файл: `src/security/permission-manager.js`.

Менеджер хранит активные разрешения в приватном Set и предоставляет:
- `grant(permission)` — выдача разрешения;
- `revoke(permission)` — отзыв разрешения;
- `isAllowed(permission)` и `has(permission)` — проверка;
- `require(permission)` — отказ с ошибкой, если разрешение отсутствует;
- `getAll()`, `size`, `isEmpty` — безопасное чтение состояния.

Названия разрешений нормализуются в нижний регистр. Менеджер хранит доверенный каталог и активные права в приватных полях; неизвестные права отклоняются при загрузке, выдаче, отзыве и проверке. Начальный набор из JSON загружается при инициализации приложения. `desktop.capture` входит в каталог, но не выдан в стандартной конфигурации.

Если передан auditLogger, события выдачи и отзыва записываются синхронно до изменения состояния. Если запись аудита завершается ошибкой, операция блокируется. Promise/асинхронный auditLogger не поддерживается и приводит к отказу.

### SecurityLogger
Файл: `src/security/security-logger.js`.

`writeSecurityLog(event, details, logFile)` синхронно добавляет JSONL-запись в `logs/security.log` (или в явно переданный путь). Каталог создаётся при необходимости. Проверяются непустое имя события и путь к файлу.

Поле `details` не проходит глубокую очистку или редактирование секретов. Вызывающий код обязан не передавать пароли, API-ключи, токены, личные данные и содержимое памяти. Журнал может содержать чувствительные операционные сведения и исключён из Git.

### Границы и оставшаяся работа
- PermissionManager не является системой ролей и не связывает разрешения с отдельными пользователями.
- `desktop.capture` открывает только одноразовый захват экрана по явной CLI-команде; это не даёт права управлять мышью или клавиатурой.
- Строковый actor context не является криптографической аутентификацией.
- Эти компоненты не заменяют изоляцию процессов и учётных записей операционной системы.

## English

### Permission configuration
`src/security/permission-config.js` loads `config/permissions.json`. It validates the JSON structure, `permissions` array, identifier format, duplicates, and membership in the trusted `permission-catalog.js`. Unknown permissions are rejected.

### PermissionManager
File: `src/security/permission-manager.js`.

The manager stores active permissions in a private Set and provides:
- `grant(permission)` — grant a permission;
- `revoke(permission)` — revoke a permission;
- `isAllowed(permission)` and `has(permission)` — check a permission;
- `require(permission)` — throw when a permission is missing;
- `getAll()`, `size`, and `isEmpty` — read state safely.

Permission names are normalized to lowercase. The manager stores the trusted catalogue and active grants in private fields; unknown permissions are rejected during loading, grant, revoke, and checks. The initial JSON set is loaded during application initialization. `desktop.capture` is in the catalogue but is not granted by the default configuration.

When an auditLogger is supplied, grant/revoke events are written synchronously before state changes. If audit writing fails, the operation is blocked. Promise-based/asynchronous auditLogger implementations are unsupported and cause the operation to fail.

### SecurityLogger
File: `src/security/security-logger.js`.

`writeSecurityLog(event, details, logFile)` synchronously appends a JSONL record to `logs/security.log` (or an explicitly supplied path). The directory is created when necessary. The event name and file path must be non-empty strings.

The `details` field is not deeply sanitized or redacted for secrets. Calling code must never pass passwords, API keys, tokens, personal information, or memory contents. Logs may contain sensitive operational information and are excluded from Git.

### Boundaries and remaining work
- PermissionManager is not a role-based access-control system and does not bind permissions to individual users.
- `desktop.capture` permits only one-shot capture through an explicit CLI command; it does not grant mouse or keyboard control.
- A string actor context is not cryptographic authentication.
- These components do not replace operating-system process and account isolation.
