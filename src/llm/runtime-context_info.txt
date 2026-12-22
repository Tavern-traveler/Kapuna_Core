Runtime Context — INFO / справка

## Русский

Файл: `src/llm/runtime-context.js`.

Назначение:
Формирует системное сообщение с доверенными метаданными конфигурации LLM для обычной диалоговой сессии и tool-request orchestrator.

Передаваемые сведения:
- идентификатор provider adapter;
- настроенный model identifier/tag;
- capability tool calling на уровне адаптера и отметка, что поддержка конкретной моделью ещё не проверена;
- разработчик модели и архитектура обозначаются неизвестными, если эти сведения явно не поступили из доверенной конфигурации.

Безопасность:
- Не включает base URL, API-ключи, имена переменных секретов, локальные пути или другие данные конфигурации.
- Не делает сетевых запросов.
- Не определяет разработчика по имени провайдера или тегу модели.
- Не гарантирует, что модель последует системной инструкции; это контекст доверенной конфигурации, а не техническая аттестация весов модели.

## English

File: `src/llm/runtime-context.js`.

Purpose:
Builds a system message with trusted LLM configuration metadata for the ordinary conversation session and tool-request orchestrator.

Included metadata:
- provider-adapter identifier;
- configured model identifier/tag;
- adapter-level tool-calling capability and an explicit marker that support by the selected model has not yet been verified;
- model developer and architecture are marked unknown unless explicitly supplied by trusted configuration.

Security:
- Does not include base URLs, API keys, secret-variable names, local paths, or other configuration data.
- Makes no network request.
- Does not infer a developer from the provider name or model tag.
- Does not guarantee model compliance; it is trusted configuration context, not technical attestation of model weights.
