Permission Catalog — INFO / справка

## Русский

Файл: src/security/permission-catalog.js

Назначение:
Доверенный список идентификаторов разрешений, которые поддерживает ядро.

Список по умолчанию:
- memory.read
- memory.write
- memory.delete
- memory.confirm
- desktop.capture (not granted by default)

Каталог намеренно отделён от config/permissions.json: конфигурация выдаёт конкретные права, но не может самостоятельно объявить новый тип права. PermissionManager использует каталог при выдаче и проверке разрешений; загрузчик конфигурации применяет ту же проверку.

Чтобы добавить новое разрешение, требуется изменение кода, тестов и документации. Модель и входной текст пользователя не могут расширить каталог.

## English

File: src/security/permission-catalog.js

Purpose:
The trusted list of permission identifiers supported by the core.

Default entries:
- memory.read
- memory.write
- memory.delete
- memory.confirm
- desktop.capture (not granted by default)

The catalogue is intentionally separate from config/permissions.json: configuration grants specific permissions but cannot declare a new permission type by itself. PermissionManager uses the catalogue during grants and checks; the configuration loader applies the same validation.

Adding a permission requires an explicit code, test, and documentation change. Model output and user-supplied text cannot expand the catalogue.
