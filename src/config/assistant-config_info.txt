# Assistant configuration — справка / file guide

## Русский

### Назначение
Файл реализации: `src/config/assistant-config.js`. Модуль загружает и проверяет идентичность и визуальные метаданные помощника. Он не управляет разрешениями, памятью, действиями или подключением LLM.

### Экспортируемые функции
- `loadAssistantConfig(configPath = null)` — синхронно читает указанный JSON-файл или стандартный `config/assistant.json`. Если файл отсутствует, возвращает проверенную копию конфигурации по умолчанию.
- `validateAssistantConfig(config)` — проверяет структуру и обязательные поля, затем возвращает нормализованную конфигурацию.
- `DEFAULT_CONFIG` — резервная конфигурация идентичности.

### Поля конфигурации
- `name` — отображаемое имя помощника;
- `technicalName` — техническое имя проекта;
- `description` — описание;
- `visualFeatures.eyeColor` — цвет глаз;
- `version` — версия конфигурации.

Поля идентичности и версии должны быть непустыми строками. `visualFeatures` должен быть обычным объектом с непустым `eyeColor`. Некорректный JSON или невалидные данные приводят к ошибке; отсутствующий файл использует DEFAULT_CONFIG.

### Пример
```js
const { loadAssistantConfig } = require('./config/assistant-config');

const config = loadAssistantConfig();
console.log(config.name);
```

Конфигурация отделена от логики приложения: имя и описание можно менять без правки исходного кода. Это не место для секретов или политики безопасности.

## English

### Purpose
Implementation: `src/config/assistant-config.js`. The module loads and validates the assistant's identity and visual metadata. It does not manage permissions, memory, actions, or LLM connectivity.

### Exports
- `loadAssistantConfig(configPath = null)` — synchronously reads the specified JSON file or the default `config/assistant.json`. If the file is missing, it returns a validated copy of the default configuration.
- `validateAssistantConfig(config)` — validates the object shape and required fields, then returns a normalized configuration.
- `DEFAULT_CONFIG` — fallback identity configuration.

### Configuration fields
- `name` — display name;
- `technicalName` — technical project name;
- `description` — description;
- `visualFeatures.eyeColor` — eye colour;
- `version` — configuration version.

Identity and version fields must be non-empty strings. `visualFeatures` must be a plain object with a non-empty `eyeColor`. Invalid JSON or invalid data raises an error; a missing file uses DEFAULT_CONFIG.

### Example
```js
const { loadAssistantConfig } = require('./config/assistant-config');

const config = loadAssistantConfig();
console.log(config.name);
```

Configuration is separated from application logic: the name and description can be changed without editing source code. This file is not a place for secrets or security policy.
