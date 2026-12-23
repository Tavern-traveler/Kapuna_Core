# Документация: src/llm/providers/openai-compatible-provider_info.md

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
