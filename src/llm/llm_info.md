# LLM subsystem — обзор / Subsystem overview

## Русский

Каталог `src/llm/` реализует независимую от семейства модели границу между ядром Karina и LLM-провайдерами.

Основные части:
- `LLMClient` и `LLMProviderRegistry` — общий контракт запросов и выбор зарегистрированного адаптера;
- provider adapters — Mock, Ollama и OpenAI-compatible;
- `LLMConversationSession` — ограниченная текстовая диалоговая сессия;
- `LLMToolRequestOrchestrator` и approval gate — ограниченный цикл предложений инструментов с отдельным подтверждением пользователя;
- `runtime-context.js` — передача ограниченных доверенных метаданных provider/model tag;
- `ContextManager` — предварительные лимиты сообщений и контекста.

По умолчанию LLM выключена. Регистрация адаптера не выполняет сетевой запрос. Провайдер не получает прямого доступа к MemoryStore, ActionRegistry или PermissionManager. Контекст памяти читается через проверяемые действия с разрешением `memory.read`; он передаётся модели как недоверенные данные. Вызовы инструментов модели являются предложениями и не исполняются без отдельного подтверждения.

Прямая передача изображений через текстовую LLM boundary не поддерживается: отдельная Vision-подсистема возвращает текстовое описание как временный недоверенный контекст. Streaming и embeddings не заявлены как реализованные возможности.

Подробные документы:
- `LLM_PROVIDER_MATRIX_RU_EN.md` — совместимость провайдеров и моделей;
- `TOOL_CALLING_INTEGRATION_RU_EN.md` — цикл вызова инструментов и границы подтверждения;
- `CONTEXT_MANAGER_RU_EN.md` — управление контекстом и лимиты;
- `LLM_READINESS_REPORT.md` и `LLM_READINESS_REPORT.en.md` — состояние готовности и открытые проверки.

## English

The `src/llm/` directory implements a model-family-independent boundary between the Karina core and LLM providers.

Main components:
- `LLMClient` and `LLMProviderRegistry` — the shared request contract and registered-adapter selection;
- provider adapters — Mock, Ollama, and OpenAI-compatible;
- `LLMConversationSession` — a bounded text conversation session;
- `LLMToolRequestOrchestrator` and the approval gate — a restricted tool-proposal cycle requiring separate user approval;
- `runtime-context.js` — bounded trusted provider/model-tag metadata;
- `ContextManager` — preflight message and context limits.

LLM is disabled by default. Registering an adapter makes no network request. A provider receives no direct access to MemoryStore, ActionRegistry, or PermissionManager. Memory context is read through permission-checked actions requiring `memory.read` and is supplied to the model as untrusted data. Model tool calls are proposals and are not executed without separate approval.

The text LLM boundary does not accept images directly: the separate Vision subsystem returns a textual description as ephemeral untrusted context. Streaming and embeddings are not claimed as implemented capabilities.

Detailed references:
- `LLM_PROVIDER_MATRIX_RU_EN.md` — provider and model compatibility;
- `TOOL_CALLING_INTEGRATION_RU_EN.md` — tool-calling cycle and approval boundaries;
- `CONTEXT_MANAGER_RU_EN.md` — context management and limits;
- `LLM_READINESS_REPORT.md` and `LLM_READINESS_REPORT.en.md` — readiness status and open verification gates.
