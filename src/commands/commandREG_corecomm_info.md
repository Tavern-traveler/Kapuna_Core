# CommandRegistry and core commands — справка / file guide

## Русский

### Назначение
`src/commands/command-registry.js` управляет регистрацией и запуском пользовательских команд. `src/commands/core-commands.js` регистрирует конкретные команды CLI. Команды являются интерфейсом пользователя; системные операции выполняются через ActionRegistry и сервисы.

### CommandRegistry
Конструктор принимает необязательный PermissionManager и объект параметров с необязательным `handleError`.

Основные методы:
- `register(name, description, handler, options)` — проверяет непустое строковое имя, функцию-обработчик, отсутствие дубликата и корректность необязательного permission; имя нормализуется в нижний регистр.
- `execute(name, context)` — проверяет имя, находит команду, проверяет требуемое разрешение до запуска обработчика и возвращает общий результат `success/failure`.
- `getAll()` — возвращает имя, описание и разрешение команды без раскрытия обработчика.

Внутренний Map, PermissionManager и обработчик ошибок хранятся в приватных полях. Контекст передаётся обработчику напрямую; CommandRegistry не замораживает его и не проверяет его структуру. Аргументы CLI разбираются выше по стеку — в парсере и конкретных обработчиках, а не в самом реестре.

### Список команд
Единственный актуальный пользовательский список команд, их назначение, разрешения и пути реализации находится в `COMMANDS_REFERENCE_RU_EN.md`. Этот файл описывает реализацию реестра, а не дублирует справочник CLI.

### Границы и ограничения
CommandRegistry не является песочницей. Обработчики и вызывающий код должны оставаться внутри доверенной границы приложения. Не передавайте недоверенному коду прямой доступ к реестру, менеджеру разрешений или внутренним обработчикам. Командный интерфейс не заменяет проверки схем и разрешений в ActionRegistry.

## English

### Purpose
`src/commands/command-registry.js` manages registration and execution of user-facing commands. `src/commands/core-commands.js` registers the concrete CLI commands. Commands are the user interface; system operations are performed through ActionRegistry and services.

### CommandRegistry
The constructor accepts an optional PermissionManager and an options object with an optional `handleError` function.

Main methods:
- `register(name, description, handler, options)` — validates a non-empty string name, a function handler, uniqueness, and an optional valid permission; the name is normalized to lowercase.
- `execute(name, context)` — validates the name, finds the command, checks its required permission before invoking the handler, and returns the common `success/failure` result.
- `getAll()` — returns command name, description, and permission without exposing the handler.

The internal Map, PermissionManager, and error handler are held in private fields. Context is passed directly to the handler; CommandRegistry does not freeze it or validate its structure. CLI arguments are parsed higher in the call stack by the parser and individual handlers, not by the registry itself.

### Command list
The single current user-facing list of commands, their purposes, permissions, and implementation paths is maintained in `COMMANDS_REFERENCE_RU_EN.md`. This file documents the registry implementation and does not duplicate the CLI reference.

### Boundaries and limitations
CommandRegistry is not a sandbox. Handlers and callers must remain inside the trusted application boundary. Do not give untrusted code direct access to the registry, permission manager, or internal handlers. The command interface does not replace schema and permission checks in ActionRegistry.
