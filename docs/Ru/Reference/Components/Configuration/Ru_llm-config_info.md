# Документация: src/config/llm-config_info.md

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
