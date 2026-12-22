Ollama Provider — INFO / справка

## Русский

Файл: src/llm/providers/ollama-provider.js

Назначение:
Адаптер локального Ollama `/api/chat`. Нормализует текстовые ответы и нативные вызовы функций к общему контракту LLMClient.

Основные правила:
- Используется только loopback HTTP endpoint (127.0.0.1 или ::1), по умолчанию http://127.0.0.1:11434.
- Имя модели задаётся доверенной конфигурацией; запрос не может его переопределить.
- `tools` преобразуются в формат Ollama function tools; ответы `message.tool_calls` приводятся к `toolCalls`.
- Если Ollama не возвращает ID вызова, адаптер генерирует локальный ID для проверки общей последовательности вызовов. Общий `toolCallId` проверяется на границе LLMClient; native-ответ инструмента передаётся Ollama через `tool_name` (имя функции), а не через OpenAI-поле `tool_call_id`.
- Поддержка tool calling зависит от конкретной модели и версии/runtime Ollama. Явный отказ API отображается как `LLM_CAPABILITY_UNSUPPORTED`.
- История последующего хода поддерживает assistant tool calls и tool-result messages.
- Адаптер никогда не исполняет действия и не получает ActionRegistry, MemoryStore, разрешения или approval gate.
- AbortSignal передаётся fetch; конструктор не делает сетевых запросов.

Ограничения:
- Streaming, vision и embeddings не входят в контракт. Параметр Thinking пока не является активной настройкой адаптера; возможное добавление требует проверки capabilities модели и версии Ollama.
- Tool calling не гарантирован каждой установленной моделью.
- Адаптер не загружает модели, не запускает Ollama и не скачивает GGUF.
- Реальные вызовы требуют явно включённых конфигураций LLM и provider.

## English

File: src/llm/providers/ollama-provider.js

Purpose:
Local Ollama `/api/chat` adapter. It normalizes text responses and native function calls to the LLMClient contract.

Key rules:
- Only loopback HTTP (127.0.0.1 or ::1) is accepted; default endpoint is http://127.0.0.1:11434.
- The model is selected by trusted configuration and cannot be overridden by request data.
- `tools` are converted to Ollama function-tool format; `message.tool_calls` are normalized to `toolCalls`.
- If Ollama omits a call ID, the adapter creates a local ID for shared sequence validation. LLMClient validates the shared `toolCallId`; the native tool result is sent to Ollama using `tool_name` (the function name), not the OpenAI-only `tool_call_id` field.
- Tool-calling support depends on the selected model and Ollama runtime/version. Explicit API rejection maps to `LLM_CAPABILITY_UNSUPPORTED`.
- Follow-up history supports assistant tool calls and tool-result messages.
- The adapter never executes actions and receives no ActionRegistry, MemoryStore, permissions, or approval gate.
- AbortSignal is passed to fetch; construction makes no network requests.

Limitations:
- Streaming, vision, and embeddings are outside the contract. Thinking is not an active adapter setting; any future support must check model capabilities and Ollama version.
- Tool calling is not guaranteed for every installed model.
- The adapter does not download models, start Ollama, or download GGUF files.
- Real calls require explicit LLM and provider enablement.
