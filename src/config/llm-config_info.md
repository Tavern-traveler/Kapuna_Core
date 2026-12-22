LLM Config — INFO / справка

## Русский

Файл: src/config/llm-config.js

Назначение:
Строгая загрузка и проверка конфигурации provider-independent LLM boundary.

Основная функция:
loadLLMConfig(configPath = null)

- По умолчанию читает config/llm.json.
- При отсутствии файла использует безопасные значения: enabled=false, defaultProvider=mock.
- Повреждённый JSON, неизвестные поля и некорректные лимиты отклоняются.
- Проверяет имена и конфигурацию провайдеров mock, ollama и openai-compatible, а также допускает конфигурации пользовательских адаптеров.
- Ollama разрешает только loopback HTTP.
- OpenAI-compatible разрешает loopback HTTP или HTTPS, имя переменной apiKeyEnv и maxTokensField.
- Секреты API в JSON запрещены.
- Если LLM включена, выбранный provider должен быть объявлен и включён.

Конфигурация по умолчанию оставляет общий LLM выключенным, а реальные сетевые провайдеры выключенными.

## English

File: src/config/llm-config.js

Purpose:
Strict loading and validation for the provider-independent LLM boundary configuration.

Main function:
loadLLMConfig(configPath = null)

- Reads config/llm.json by default.
- Uses safe defaults when the file is absent: enabled=false, defaultProvider=mock.
- Rejects malformed JSON, unknown fields, and invalid limits.
- Validates mock, ollama, and openai-compatible provider settings while allowing configuration entries for custom adapters.
- Ollama accepts loopback HTTP only.
- OpenAI-compatible accepts loopback HTTP or HTTPS, an environment-variable name in apiKeyEnv, and a supported maxTokensField.
- API secrets are forbidden in JSON.
- When LLM is enabled, the selected provider must be declared and enabled.

The default configuration keeps the overall LLM integration disabled and all real network providers disabled.
