# Configuration / Конфигурация

## English

This directory contains non-secret application configuration:

- `assistant.json` — assistant identity and presentation metadata.
- `permissions.json` — the initial permission set loaded at startup: `memory.read`, `memory.write`, `memory.delete`, and `memory.confirm`. The `desktop.capture` permission is not included by default and requires an explicit user action.
- `llm.json` — safe default LLM configuration; global LLM activation is disabled, Mock is the selected local default, and Ollama/OpenAI-compatible adapters are configured but disabled.
- `llm.mock.json` — opt-in local mock profile for development and tests.
- `llm.ollama.template.json` — opt-in local Ollama profile template; `providers.ollama.contextWindowTokens` is optional and must match the actually allocated runtime window, not the model-card maximum.
- `vision.json` — independent local image-analysis configuration; the default visual model is `ministral-3:3b` on loopback Ollama. It is separate from the active chat LLM.

Do not place API keys, passwords, access tokens, private certificates, or other credentials in tracked JSON files. When a real provider is added, credentials must be supplied through a dedicated secret mechanism (for example, environment variables or an OS-backed secret store) and documented without publishing their values. Local secret files must remain ignored by Git.

## Русский

В этой директории находятся конфигурационные файлы приложения, не содержащие секретов:

- `assistant.json` — идентичность помощника и метаданные его отображения.
- `permissions.json` — начальный набор разрешений, загружаемый при запуске: `memory.read`, `memory.write`, `memory.delete` и `memory.confirm`. Разрешение `desktop.capture` в стандартный список не включено и должно выдаваться отдельным явным действием пользователя.
- `llm.json` — безопасная конфигурация LLM по умолчанию: общий флаг интеграции выключен, Mock выбран как локальный провайдер по умолчанию, а адаптеры Ollama и OpenAI-compatible настроены, но отключены.
- `llm.mock.json` — отдельный профиль локального mock-провайдера, включаемый явно для разработки и тестирования.
- `llm.ollama.template.json` — шаблон отдельного локального профиля Ollama; необязательное `providers.ollama.contextWindowTokens` должно соответствовать фактически выделенному окну runtime, а не максимуму из карточки модели.
- `vision.json` — отдельная конфигурация локального анализа изображений; по умолчанию используется `ministral-3:3b` через локальный Ollama. Она не зависит от активной разговорной LLM.

Не помещайте API-ключи, пароли, токены доступа, закрытые сертификаты и другие учётные данные в отслеживаемые Git JSON-файлы. После добавления реального провайдера его учётные данные должны поступать через отдельный безопасный механизм (например, переменные окружения или хранилище секретов операционной системы). В документации следует описывать способ их передачи, но не публиковать сами значения. Локальные файлы с секретами должны оставаться исключёнными из Git.
