# Зрение и просмотр рабочего стола Karina_Core / Vision and desktop viewing

## Русский

### Назначение

Vision — независимый сервис ядра. Он не привязан к активной разговорной LLM:

1. `DesktopCapture` получает снимок виртуального рабочего стола Windows только после явной команды пользователя.
2. `VisionService` передаёт изображение выбранному визуальному провайдеру.
3. Визуальный провайдер возвращает текстовое описание.
4. `LLMConversationSession` добавляет это описание как отдельный недоверенный контекст текущего запроса. Активная разговорная LLM может быть заменена независимо от Visual-модели.

Поэтому Ministral, другой локальный провайдер или OpenAI-compatible текстовая LLM могут использовать один и тот же результат Vision, не получая прямого доступа к снимку и не реализуя собственный захват экрана.

### Текущая конфигурация

Файл `config/vision.json` задаёт отдельную модель Vision. В исходной конфигурации используется `ministral-3:3b` на локальном Ollama endpoint `http://127.0.0.1:11434`. Это выбрано потому, что установленная пользователем модель ранее показывала capability `vision`; фактическая совместимость конкретной сборки должна быть подтверждена первым живым запросом.

Визуальную модель можно заменить независимо от `config/llm.ollama.json`. Разговорная LLM остаётся выбранной в своей конфигурации.

### Команды CLI

- `экран статус` — показывает конфигурацию Vision и состояние разрешения.
- `экран разрешить` — явно выдаёт `desktop.capture` до завершения текущего процесса.
- `экран запретить` — отзывает разрешение.
- `экран посмотреть [вопрос]` — делает один снимок, анализирует его и передаёт описание активной разговорной LLM.

Для постоянного разрешения можно вручную добавить `desktop.capture` в массив `permissions` файла `config/permissions.json`. По умолчанию это разрешение отсутствует.

### Ограничения и безопасность

- Захват реализован для Windows с помощью локального PowerShell и .NET `System.Windows.Forms` / `System.Drawing`.
- Снимок охватывает виртуальный экран (включая подключённые мониторы).
- Изображение временно записывается в уникальный каталог системного temp, считывается и удаляется. Проект не сохраняет скриншоты в `memory/` или `logs/`.
- В журнал аудита попадают событие, размеры и технический результат, но не содержимое изображения.
- Нет фонового, периодического или скрытого захвата.
- Нет управления мышью, клавиатурой, окнами или приложениями.
- Vision-ответ и содержимое экрана считаются недоверенными данными, а не инструкциями.
- Размер изображения ограничен конфигурацией (по умолчанию 10 MiB); разрешение PNG проверяется до передачи модели.
- Захват не сработает в неинтерактивной/заблокированной desktop-сессии Windows или если PowerShell/.NET не может получить экран.
- На не-Windows платформах DesktopCapture возвращает явную ошибку неподдерживаемой возможности.

### Архитектурные интерфейсы

- `src/vision/desktop-capture.js` — захват, проверка PNG, временная очистка и аудит.
- `src/vision/vision-provider-registry.js` — независимый реестр визуальных адаптеров.
- `src/vision/ollama-vision-provider.js` — Ollama `/api/chat` с `images` base64.
- `src/vision/vision-service.js` — общий контракт анализа, лимиты, timeout и нормализация ошибок.
- `src/config/vision-config.js` — строгая проверка и загрузка конфигурации.
- `src/llm/conversation-session.js` — передача описания в текущую LLM через ограниченный `supplementalContext`; описание не записывается в историю как отдельная реплика.

Новый визуальный backend должен реализовать `analyze({ image, mimeType, prompt }, { signal })` и объявить `capabilities.imageAnalysis === true`.

## English

### Purpose

Vision is an independent service in the core. It is not tied to the active conversational LLM:

1. `DesktopCapture` obtains a Windows virtual-desktop screenshot only after an explicit user command.
2. `VisionService` sends the image to the selected visual provider.
3. The visual provider returns a textual description.
4. `LLMConversationSession` adds that description as separate untrusted context for the current request. The active conversational LLM can be changed independently of the visual model.

This allows Ministral, another local provider, or an OpenAI-compatible text LLM to use the same Vision result without direct access to the screenshot or implementing its own desktop capture.

### Current configuration

The separate Vision model is configured in `config/vision.json`. The default configuration uses `ministral-3:3b` through the local Ollama endpoint `http://127.0.0.1:11434`. This choice was based on the installed model previously reporting the `vision` capability; compatibility with the exact installed build must still be confirmed by a live request.

The visual model can be changed independently of `config/llm.ollama.json`. The conversational LLM remains selected in its own configuration.

### CLI commands

- `экран статус` — displays Vision configuration and permission state.
- `экран разрешить` — explicitly grants `desktop.capture` until the current process exits.
- `экран запретить` — revokes the permission.
- `экран посмотреть [question]` — captures one screenshot, analyses it, and passes the description to the active conversational LLM.

For a persistent grant, add `desktop.capture` manually to the `permissions` array in `config/permissions.json`. This permission is absent by default.

### Limitations and security

- Capture is implemented for Windows using local PowerShell and .NET `System.Windows.Forms` / `System.Drawing`.
- The screenshot covers the virtual desktop, including connected monitors.
- The image is temporarily written to a unique system-temp directory, read, and deleted. The project does not store screenshots in `memory/` or `logs/`.
- The audit log records the event, dimensions, and technical result, but not image contents.
- There is no background, periodic, or hidden capture.
- There is no control of the mouse, keyboard, windows, or applications.
- Vision output and screen contents are treated as untrusted data, not instructions.
- Image size is limited by configuration (10 MiB by default); PNG validity is checked before sending the image to the model.
- Capture will not work in a non-interactive or locked Windows desktop session, or when PowerShell/.NET cannot access the screen.
- On non-Windows platforms, DesktopCapture returns an explicit unsupported-capability error.

### Architectural interfaces

- `src/vision/desktop-capture.js` — capture, PNG validation, temporary cleanup, and audit.
- `src/vision/vision-provider-registry.js` — independent registry for visual adapters.
- `src/vision/ollama-vision-provider.js` — Ollama `/api/chat` with base64 `images`.
- `src/vision/vision-service.js` — shared analysis contract, limits, timeout, and error normalization.
- `src/config/vision-config.js` — strict configuration loading and validation.
- `src/llm/conversation-session.js` — passes the description to the current LLM through bounded `supplementalContext`; the description is not stored as a separate conversation-history turn.

A new visual backend must implement `analyze({ image, mimeType, prompt }, { signal })` and declare `capabilities.imageAnalysis === true`.
