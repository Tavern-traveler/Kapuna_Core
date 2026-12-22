# config/assistant.json — справка / file guide

## Русский

### Назначение
Файл задаёт метаданные идентичности и отображения помощника Карина Хитори. Он загружается при инициализации приложения через `src/config/assistant-config.js`.

### Поля
- `name` — отображаемое имя помощника.
- `technicalName` — техническое имя проекта.
- `description` — краткое описание.
- `visualFeatures.eyeColor` — цвет глаз как визуальная характеристика.
- `version` — версия конфигурации.

### Проверка и поведение
Конфигурация проверяется функцией `validateAssistantConfig()`. Обязательные строковые поля должны быть корректными и непустыми; `visualFeatures` должен быть обычным объектом с непустым `eyeColor`. Если файл отсутствует, используется `DEFAULT_CONFIG`. Некорректный JSON или невалидные данные приводят к ошибке; приложение не должно молча принимать испорченную конфигурацию.

### Границы
Этот файл не задаёт разрешения, не хранит память и не включает LLM. Изменение метаданных не должно менять права доступа или логику действий.

## English

### Purpose
This file defines the identity and presentation metadata for the assistant Karina Hitori. It is loaded during application initialization by `src/config/assistant-config.js`.

### Fields
- `name` — the assistant's display name.
- `technicalName` — the project's technical name.
- `description` — a short description.
- `visualFeatures.eyeColor` — eye colour as a visual characteristic.
- `version` — configuration version.

### Validation and behaviour
The configuration is checked by `validateAssistantConfig()`. Required string fields must be valid and non-empty; `visualFeatures` must be a plain object with a non-empty `eyeColor`. If the file is missing, `DEFAULT_CONFIG` is used. Invalid JSON or invalid data causes an error; corrupted configuration must not be silently accepted.

### Boundaries
This file does not define permissions, store memory, or enable the LLM. Changing presentation metadata must not change access rights or action logic.
