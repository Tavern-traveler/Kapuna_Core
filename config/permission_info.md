# config/permissions.json — справка / file guide

## Русский

### Назначение
Файл задаёт начальный набор разрешений, который загружается при запуске приложения и передаётся в `PermissionManager`. Текущая конфигурация содержит четыре выданных разрешения из доверенного каталога `src/security/permission-catalog.js`. Каталог дополнительно разрешает `desktop.capture`, но это право намеренно отсутствует в стандартном `permissions.json`: его нужно выдать явной CLI-командой или отдельным изменением конфигурации:

- `memory.read` — чтение долговременной и рабочей памяти;
- `memory.write` — добавление, изменение и завершение записей;
- `memory.delete` — удаление и отмена записей;
- `memory.confirm` — подтверждение или отклонение достоверности записей памяти.
- `desktop.capture` — разовый просмотр виртуального рабочего стола; не выдан по умолчанию.

### Проверка и ограничения
Загрузчик проверяет структуру JSON, обязательный массив, тип и формат идентификаторов, отсутствие дубликатов и принадлежность каждого разрешения доверенному каталогу. `PermissionManager` использует тот же каталог по умолчанию и отклоняет неизвестные разрешения при начальной загрузке, `grant()`, `revoke()` и проверке доступа. Внутренний набор разрешений, каталог и audit logger хранятся в приватных полях.

Если подключён синхронный `SecurityLogger`, событие аудита записывается до изменения прав; ошибка аудита блокирует выдачу или отзыв. Асинхронный audit logger не допускается. Не добавляйте права только ради обхода отказа: изменение каталога требует анализа модели безопасности и тестов.

## English

### Purpose
This file defines the initial permission set loaded at application startup and passed to `PermissionManager`. The current configuration grants four permissions from the trusted catalogue in `src/security/permission-catalog.js`. The catalogue also allows `desktop.capture`, but this permission is intentionally absent from the default `permissions.json`; it must be granted through an explicit CLI command or a separate configuration change:

- `memory.read` — read long-term and working memory;
- `memory.write` — add, update, and complete records;
- `memory.delete` — delete or cancel records;
- `memory.confirm` — confirm or reject the confidence status of memory records.
- `desktop.capture` — one-shot viewing of the virtual desktop; not granted by default.

### Validation and limitations
The loader validates the JSON structure, required array, identifier type and format, duplicate entries, and membership in the trusted catalogue. `PermissionManager` uses the same catalogue by default and rejects unknown permissions during initial loading, `grant()`, `revoke()`, and access checks. The permission set, catalogue, and audit logger are held in private fields.

When a synchronous `SecurityLogger` is connected, the audit event is written before permissions change; an audit failure blocks a grant or revocation. Asynchronous audit loggers are rejected. Do not add permissions merely to bypass a denial: changing the catalogue requires a security-model review and tests.
