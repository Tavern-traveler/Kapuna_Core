LLM Configuration — INFO / справка

## Русский

Назначение:
Безопасная конфигурация независимого LLM-слоя Kapuna_Core.

Состояние по умолчанию:
- enabled=false: реальные LLM-вызовы отключены.
- defaultProvider=mock: выбран детерминированный тестовый адаптер.
- mock доступен без сети; ollama и openai-compatible зарегистрированы, но отключены.
- Имена реальных моделей не заданы.
- API-ключи и секреты в JSON не хранятся.

Адаптеры:
- mock — локальные повторяемые тесты.
- ollama — любой установленный совместимый тег текстовой модели Ollama, loopback HTTP; native tool-call transport доступен при поддержке выбранной моделью.
- openai-compatible — совместимый /v1/chat/completions endpoint, loopback HTTP или HTTPS.

Ограничения:
- Реальные адаптеры не отправляют запросы при регистрации или запуске.
- Прямой приём изображений в LLMClient и текстовых chat adapters не поддерживается. Отдельный Vision-сервис в `config/vision.json` анализирует изображения и передаёт ограниченное текстовое описание любой активной разговорной LLM. Streaming и embeddings не поддерживаются. Ollama и OpenAI-compatible adapters передают native tool calls, если выбранная модель/сервер поддерживает эту возможность; все вызовы требуют отдельного approval gate.
- Секреты должны поступать из переменных окружения или защищённого хранилища.

## English

Purpose:
Safe configuration for the provider-independent Kapuna_Core LLM layer.

Default state:
- enabled=false: real LLM calls are disabled.
- defaultProvider=mock: the deterministic test adapter is selected.
- mock is local and network-free; ollama and openai-compatible are registered but disabled.
- No real model names are selected.
- API keys and secrets are never stored in JSON.

Adapters:
- mock — deterministic local tests.
- ollama — any installed compatible Ollama text-model tag, loopback HTTP only; native tool-call transport is available when the selected model supports it.
- openai-compatible — compatible /v1/chat/completions endpoint, loopback HTTP or HTTPS.

Limitations:
- Real adapters make no requests during registration or startup.
- Direct image input in LLMClient and text chat adapters is not supported. A separate Vision service in `config/vision.json` analyzes images and supplies bounded textual descriptions to any active conversational LLM. Streaming and embeddings are unsupported. Ollama and OpenAI-compatible adapters transport native tool calls when the selected model/server supports them; every call remains approval-gated.
- Secrets must come from environment variables or a secure secret store.
