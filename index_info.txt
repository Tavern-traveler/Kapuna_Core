# Application entry point — краткая справка / Short file guide

## Русский

Корневой `src/index.js` — точка сборки приложения (composition root). Она загружает конфигурации помощника, разрешений, памяти, LLM и Vision, создаёт сервисы и реестры, связывает approval bridge, CLI и Application.

Этот файл — краткая навигационная справка. Подробный порядок инициализации, связи компонентов, LLM/Vision boundary и ограничения безопасности описаны в `src/index_info.txt`. Справочник пользовательских CLI-команд находится в `COMMANDS_REFERENCE_RU_EN.md`.

Точка сборки связывает компоненты, но не должна становиться местом реализации бизнес-логики отдельных модулей. Не передавайте её внутренние объекты недоверенным адаптерам.

## English

The root `src/index.js` is the application composition root. It loads assistant, permission, memory, LLM, and Vision configuration; creates services and registries; and wires the approval bridge, CLI, and Application together.

This file is a short navigation guide. Detailed initialization order, component relationships, LLM/Vision boundaries, and security limitations are documented in `src/index_info.txt`. The user-facing CLI command reference is `COMMANDS_REFERENCE_RU_EN.md`.

The composition root wires components together; it should not become the place where individual modules implement their business logic. Do not expose its internal objects to untrusted adapters.
