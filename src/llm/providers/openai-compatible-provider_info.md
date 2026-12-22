OpenAI-Compatible Provider — INFO / справка

## Русский

Файл: src/llm/providers/openai-compatible-provider.js

Назначение:
Адаптер для `/v1/chat/completions`, совместимых локальных серверов и HTTPS API. Поддерживает текстовый chat и нативный формат function tools.

Основные правила:
- Разрешён HTTPS для удалённых endpoint и HTTP только для loopback (127.0.0.1, [::1]).
- URL не может содержать userinfo, query или fragment; redirects отключены; чтение тела ограничено.
- Модель задаётся доверенной конфигурацией и не может быть переопределена запросом.
- API-ключ не хранится в JSON: `apiKeyEnv` содержит только имя переменной окружения.
- `tools` преобразуются в OpenAI function tools; ответы `message.tool_calls` и tool-result messages нормализуются.
- Tool calling зависит от реализации конкретного сервера и модели. Явный отказ API отображается как `LLM_CAPABILITY_UNSUPPORTED`.
- Адаптер не исполняет действия и не получает внутренние сервисы или approval gate.
- Конструктор не делает сетевых запросов; реальные вызовы требуют явного включения LLM и provider.

Ограничения:
- Streaming, vision и embeddings не входят в контракт.
- Совместимый URL не гарантирует поддержку всех функций; проверяйте конкретный сервер.
- Нативные протоколы Anthropic и Gemini требуют отдельных адаптеров.

## English

File: src/llm/providers/openai-compatible-provider.js

Purpose:
Adapter for `/v1/chat/completions` compatible local servers and HTTPS APIs. It supports text chat and native function-tool transport.

Key rules:
- HTTPS is allowed for remote endpoints; HTTP is restricted to loopback (127.0.0.1, [::1]).
- URLs cannot contain userinfo, query, or fragment; redirects are disabled and response reads are bounded.
- The model is selected by trusted configuration and cannot be overridden by request data.
- API keys are not stored in JSON; `apiKeyEnv` contains only an environment-variable name.
- `tools` are converted to OpenAI function tools; `message.tool_calls` and tool-result messages are normalized.
- Tool calling depends on the specific server implementation and model. Explicit API rejection maps to `LLM_CAPABILITY_UNSUPPORTED`.
- The adapter never executes actions and receives no internal services or approval gate.
- Construction makes no network requests; real calls require explicit LLM and provider enablement.

Limitations:
- Streaming, vision, and embeddings are outside the contract.
- A compatible URL does not guarantee every feature; test each server.
- Native Anthropic and Gemini protocols require dedicated adapters.
