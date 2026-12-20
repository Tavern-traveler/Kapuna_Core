# Configuration / Конфигурация

## English

This directory contains non-secret application configuration:

- `assistant.json` — assistant identity and presentation metadata.
- `permissions.json` — the initial permission set loaded at startup: `memory.read`, `memory.write`, `memory.delete`, and `memory.confirm`.
- `llm.json` — safe default LLM configuration; global LLM activation is disabled, Mock is the selected local default, and Ollama/OpenAI-compatible adapters are configured but disabled.
- `llm.mock.json` — opt-in local mock profile for development and tests.

Do not place API keys, passwords, access tokens, private certificates, or other credentials in tracked JSON files. When a real provider is added, credentials must be supplied through a dedicated secret mechanism (for example, environment variables or an OS-backed secret store) and documented without publishing their values. Local secret files must remain ignored by Git.

## Русский

В этой директории находятся конфигурационные файлы приложения, не содержащие секретов:

- `assistant.json` — идентичность помощника и метаданные его отображения.
- `permissions.json` — начальный набор разрешений, загружаемый при запуске: `memory.read`, `memory.write`, `memory.delete` и `memory.confirm`.
- `llm.json` — безопасная конфигурация LLM по умолчанию: общий флаг интеграции выключен, Mock выбран как локальный провайдер по умолчанию, а адаптеры Ollama и OpenAI-compatible настроены, но отключены.
- `llm.mock.json` — отдельный профиль локального mock-провайдера, включаемый явно для разработки и тестирования.

Не помещайте API-ключи, пароли, токены доступа, закрытые сертификаты и другие учётные данные в отслеживаемые Git JSON-файлы. После добавления реального провайдера его учётные данные должны поступать через отдельный безопасный механизм (например, переменные окружения или хранилище секретов операционной системы). В документации следует описывать способ их передачи, но не публиковать сами значения. Локальные файлы с секретами должны оставаться исключёнными из Git.
