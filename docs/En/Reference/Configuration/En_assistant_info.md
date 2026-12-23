# config/assistant.json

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
