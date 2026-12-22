# Application entry point — справка / file guide

## Русский

### Назначение
Корневой `src/index.js` — точка сборки приложения (composition root). Здесь загружаются конфигурации, создаются зависимости и связываются компоненты ядра, LLM boundary и CLI.

### initializeComponents(options)
Функция:
- загружает конфигурацию помощника;
- создаёт application logger и security logger;
- загружает начальный набор разрешений и создаёт PermissionManager;
- создаёт MemoryStore, WorkingMemoryStore, KnowledgeEngine, KnowledgeContextBuilder и read-only MemoryRecallEngine;
- загружает `config/llm.json` или явно указанный `llmConfigPath`;
- создаёт LLMProviderRegistry и регистрирует Mock, Ollama и OpenAI-compatible adapters;
- создаёт LLMClient, текстовую LLMConversationSession и LLMToolRequestOrchestrator;
- загружает отдельную `config/vision.json`, создаёт VisionProviderRegistry, OllamaVisionProvider, VisionService и permission-gated DesktopCapture;
- создаёт ActionRegistry и регистрирует базовые действия;
- создаёт приватные LLMToolApprovalGate и CLI approval bridge;
- создаёт CommandRegistry и CLI;
- возвращает компоненты для Application и тестов.

### LLM boundary
Штатный `config/llm.json` содержит `enabled: false`. Профиль `config/llm.mock.json` выбирается явно командой `npm run start:mock`; обычный `npm start` оставляет LLM выключенной. Адаптеры реальных провайдеров регистрируются без сетевого обращения; запрос отправляется только при включённой конфигурации и явной команде пользователя. Идентификаторы провайдеров должны быть в нижнем регистре; пользовательские адаптеры по-прежнему поддерживаются.

LLMClient не получает прямых ссылок на MemoryStore, ActionRegistry, PermissionManager, Gate или CLI approval bridge. Текстовая сессия хранит ограниченную историю и не объявляет инструменты. Для обычного диалога composition root передаёт отдельный contextProvider, который получает компактные сведения через permission-checked ActionRegistry actions; сама сессия не получает прямые ссылки на MemoryStore или ActionRegistry. Недоверенный контекст памяти и временный supplementalContext (в том числе визуальное описание) добавляются как user-level сообщения и не сохраняются в истории сессии. Настроенный timeout/AbortSignal охватывает получение контекста и сам запрос к LLM. Оркестратор принимает текст пользователя, добавляет фиксированную системную инструкцию и формирует неизменяемый allowlist: чтение (`memory.recall`, `memory.search`, `memory.list`, `memory.get`, `working-memory.list`, `knowledge.context`) и узкие предложения добавления (`memory.add`, `working-memory.add`). Тот же список используется для запроса и проверки tool calls. Все вызовы становятся предложениями; выполнение требует отдельного CLI-подтверждения. После решения по всей партии результат возвращается модели для следующего хода. Остальные update/confirm/reject/delete/link/unlink действия не объявляются. Gate и authorizer остаются приватными; подтверждение проходит через CLI-мост с одноразовым permit.

### Зрение и просмотр рабочего стола
Vision настроен независимо от активной разговорной LLM. `DesktopCapture` получает одноразовый снимок виртуального рабочего стола Windows только после явной команды `экран посмотреть` и выдачи `desktop.capture`. `VisionService` передаёт изображение локальной Visual-модели Ollama; текстовое описание поступает в активную LLM как временный недоверенный контекст. `экран разрешить` выдаёт право до завершения текущего процесса, `экран запретить` отзывает его, `экран статус` показывает состояние. Снимки временные, не записываются в память или журналы.

### main(argv)
Принимает только явный `--llm-config <path>` или `--llm-config=<path>`. Без этих аргументов используются штатные конфигурации с выключенной LLM. Затем собираются компоненты, инициализируется память, запускаются Application и CLI. Ошибки и завершение приложения обрабатываются на уровне точки входа.

### Безопасность и ограничения
- Конфигурация LLM проверяется до создания клиента; некорректный файл останавливает инициализацию.
- Секреты провайдеров не хранятся в JSON-конфигурации.
- Чтение памяти через инструменты требует `memory.read`.
- Подтверждённое выполнение повторно проверяется ActionRegistry и PermissionManager.
- Точка сборки является доверенной границей приложения; не передавайте её внутренние объекты адаптерам модели.

## English

### Purpose
The root `src/index.js` is the application composition root. It loads configuration, creates dependencies, and wires the core, LLM boundary, and CLI components together.

### initializeComponents(options)
The function:
- loads assistant configuration;
- creates the application logger and security logger;
- loads the initial permission set and creates PermissionManager;
- creates MemoryStore, WorkingMemoryStore, KnowledgeEngine, KnowledgeContextBuilder, and read-only MemoryRecallEngine;
- loads `config/llm.json` or an explicitly supplied `llmConfigPath`;
- creates LLMProviderRegistry and registers Mock, Ollama, and OpenAI-compatible adapters;
- creates LLMClient, the text LLMConversationSession, and LLMToolRequestOrchestrator;
- loads independent `config/vision.json` and creates VisionProviderRegistry, OllamaVisionProvider, VisionService, and permission-gated DesktopCapture;
- creates ActionRegistry and registers core actions;
- creates private LLMToolApprovalGate and CLI approval bridge instances;
- creates CommandRegistry and the CLI;
- returns components for Application and tests.

### LLM boundary
The standard `config/llm.json` has `enabled: false`. The `config/llm.mock.json` profile is selected explicitly with `npm run start:mock`; ordinary `npm start` leaves LLM disabled. Real adapters are registered without a network request; a request is sent only when an enabled configuration and an explicit user command are both present. Provider identifiers must be lower-case; custom adapters remain supported.

LLMClient receives no direct references to MemoryStore, ActionRegistry, PermissionManager, the Gate, or the CLI approval bridge. The text session keeps bounded history and declares no tools. For ordinary dialogue, the composition root injects a contextProvider that retrieves compact information through permission-checked ActionRegistry actions; the session itself receives no direct MemoryStore or ActionRegistry references. Untrusted memory context and ephemeral supplementalContext (including visual descriptions) are added as user-level messages and are not stored in session history. The configured timeout/AbortSignal covers both context retrieval and the LLM request. The orchestrator accepts user text, adds a fixed system instruction, and builds an immutable allowlist: read actions (`memory.recall`, `memory.search`, `memory.list`, `memory.get`, `working-memory.list`, `knowledge.context`) plus narrow add proposals (`memory.add`, `working-memory.add`). The same list is used for the request and tool-call validation. Every call becomes a proposal and requires separate CLI approval. After all proposals in a batch are resolved, results return to the model for a follow-up turn. Other update/confirm/reject/delete/link/unlink actions are not advertised. The Gate and authorizer remain private; approval goes through the CLI bridge using a one-use permit.

### Vision and desktop capture
Vision is configured independently from the active chat LLM. `DesktopCapture` obtains a one-shot Windows virtual-screen screenshot only after the explicit `экран посмотреть` command and a granted `desktop.capture` permission. `VisionService` sends the image to the configured local Ollama vision model; its textual result is passed as ephemeral untrusted context to the active chat LLM. `экран разрешить` grants permission for the current process, `экран запретить` revokes it, and `экран статус` reports state. Screenshots are temporary and are not logged or stored in memory.

### main(argv)
Accepts only an explicit `--llm-config <path>` or `--llm-config=<path>`. Without either option, the standard configuration is used and LLM remains disabled. The entry point then assembles components, initializes memory, and starts Application and the CLI. Errors and shutdown are handled at the entry-point level.

### Security and limitations
- LLM configuration is validated before the client is created; invalid configuration stops initialization.
- Provider secrets are not stored in JSON configuration.
- Desktop capture permission is not granted by default; the screenshot is one-shot and no mouse/keyboard control is exposed.
- Memory reads through tools require `memory.read`.
- Approved execution is revalidated by ActionRegistry and PermissionManager.
- The composition root is a trusted application boundary; do not expose its internal objects to model adapters.
