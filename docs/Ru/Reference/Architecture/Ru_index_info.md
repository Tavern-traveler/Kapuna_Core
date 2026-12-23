# file guide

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
