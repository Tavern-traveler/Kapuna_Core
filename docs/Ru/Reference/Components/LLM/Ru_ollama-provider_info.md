# Документация: src/llm/providers/ollama-provider_info.md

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
