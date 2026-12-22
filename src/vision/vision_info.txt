# Vision subsystem — обзор / Subsystem overview

## Русский

Vision — независимая подсистема анализа изображений. Её модель настраивается отдельно от разговорной LLM. Захват экрана выполняется только по явной команде пользователя и при наличии разрешения `desktop.capture`.

Основные модули:
- `desktop-capture.js` — разовый захват виртуального рабочего стола Windows, проверка PNG, временная очистка и аудит;
- `vision-provider-registry.js` — реестр визуальных адаптеров;
- `ollama-vision-provider.js` — передача изображения локальной модели через Ollama;
- `vision-service.js` — проверка входа, выбор провайдера, timeout/cancellation и нормализация результата;
- `../config/vision-config.js` — отдельная конфигурация Vision.

Команды, параметры, ограничения Windows и порядок выдачи разрешения подробно описаны в `VISION_DESKTOP_GUIDE_RU.md`. Разрешение `desktop.capture` входит в доверенный каталог, но отсутствует в стандартном `config/permissions.json`. Захват одноразовый; фонового просмотра и управления мышью/клавиатурой нет. Изображения временные, не сохраняются в памяти или журналах. Содержимое экрана и результат Vision считаются недоверенными данными, а не инструкциями.

## English

Vision is an independent image-analysis subsystem. Its model is configured separately from the conversational LLM. Desktop capture is performed only after an explicit user command and when the `desktop.capture` permission is granted.

Main modules:
- `desktop-capture.js` — one-shot Windows virtual-desktop capture, PNG validation, temporary cleanup, and audit;
- `vision-provider-registry.js` — registry of visual adapters;
- `ollama-vision-provider.js` — image transport to a local model through Ollama;
- `vision-service.js` — input validation, provider selection, timeout/cancellation, and result normalization;
- `../config/vision-config.js` — separate Vision configuration.

Commands, configuration, Windows limitations, and permission workflow are documented in `VISION_DESKTOP_GUIDE_RU.md`. The `desktop.capture` permission is part of the trusted catalogue but is absent from the default `config/permissions.json`. Capture is one-shot; there is no background viewing or mouse/keyboard control. Images are temporary and are not stored in memory or logs. Screen contents and Vision output are untrusted data, not instructions.
