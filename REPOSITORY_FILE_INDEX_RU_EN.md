# Repository File Index / Каталог файлов репозитория

**Current main branch / Текущая ветка main:** [main](https://github.com/Tavern-traveler/Kapuna_Core/tree/main) (2026-12-22). The last completed exact-head CI before this documentation-only follow-up was [Tests #424](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51110069418) on main commit `922b9caad7090689affc649bf0f3e1d0438c8ff3`: 657/657 on Windows and Ubuntu, 0 failures and 0 skips. The runtime/source/test baseline remains `ff718147f4c3ed909dc1562c19133a7e0d12c94c`. Последний завершённый CI точного HEAD перед этим документационным обновлением — [Tests #424](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51110069418) для коммита main `922b9caad7090689affc649bf0f3e1d0438c8ff3`: 657/657 на Windows и Ubuntu, 0 ошибок и 0 пропусков. База runtime/исходников/тестов остаётся `ff718147f4c3ed909dc1562c19133a7e0d12c94c`. Verified runtime/source/test baseline / Проверенная база runtime/исходников/тестов: `ff718147f4c3ed909dc1562c19133a7e0d12c94c`; later changes in this reconciliation are documentation-only. / Последующие изменения этой сверки затрагивают только документацию.

This index explains what each tracked file is for. It describes file purpose, not the commit that last changed it. Runtime data, local model files, and private archives are intentionally not listed.

Этот каталог объясняет назначение отслеживаемых файлов. Здесь описано содержание файлов, а не сообщение коммита, которым они были изменены. Рабочие данные, локальные модели и приватные архивы намеренно не включены.

## GitHub project configuration / Настройки GitHub

- `.github/ISSUE_TEMPLATE/bug_report.yml` — RU: форма для сообщения об ошибке с нужными диагностическими сведениями. EN: Issue form for bug reports and required diagnostic details.
- `.github/ISSUE_TEMPLATE/config.yml` — RU: настройки отображения шаблонов обращений и ссылок для пользователей. EN: Configuration for issue-template selection and user-facing links.
- `.github/ISSUE_TEMPLATE/feature_request.yml` — RU: форма предложения новой функции или улучшения. EN: Issue form for proposing a feature or improvement.
- `.github/dependabot.yml` — RU: расписание автоматических проверок обновлений зависимостей. EN: Schedule for automated dependency update checks.
- `.github/pull_request_template.md` — RU: структура описания изменений при создании pull request. EN: Checklist and structure for pull request descriptions.
- `.github/workflows/tests.yml` — RU: CI-процесс установки Node.js-зависимостей и запуска тестов на поддерживаемых ОС. EN: CI workflow that installs Node.js dependencies and runs tests on supported operating systems.

## Root files and project policies / Корневые документы и правила проекта

- `PROJECT_STATUS_RU_EN.md` — RU/EN: единый актуальный обзор архитектуры, проверок, ограничений и ближайших контрольных точек. / Consolidated bilingual overview of architecture, verification, limitations, and next gates.
- `REPOSITORY_AUDIT_RU_EN.md` — RU/EN: remote GitHub audit snapshot, current commit/CI/branch inventory, evidence boundaries, and outstanding repository-level checks. / Снимок удалённого аудита GitHub, текущий commit/CI/список веток, границы подтверждений и оставшиеся проверки уровня репозитория.
- `CONTEXT_MANAGER_RU_EN.md` — RU/EN: архитектура ContextManager, бюджетирование контекста и ограничения безопасности. / ContextManager architecture, context budgeting, and safety boundaries.
- `TOOL_CALLING_INTEGRATION_RU_EN.md` — RU/EN: native tool-call transport, allowlist, approval gate и CLI round-trip. / Native tool-call transport, allowlist, approval gate, and CLI round trip.
- `Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md` — RU/EN: объединённый журнал калибровки, включая подтверждённый LF шаблона и результаты анализа BPE. / Consolidated calibration log, including confirmed template LF and BPE source findings.
- `Tokenizer_Lab/STAGE2_SOURCE_FINDINGS_RU_EN.md` — RU/EN: анализ исходников Ollama v0.32.6 и llama.cpp b10242, merge-таблицы GGUF и конкретных расхождений JS-токенизатора. / Source-level analysis of Ollama v0.32.6, llama.cpp b10242, the GGUF merge table, and concrete JS tokenizer mismatches.
- `Tokenizer_Lab/MERGE_TABLE_PROVENANCE.md` — RU/EN: происхождение, контрольная сумма, лицензия и инструкция восстановления экспортированной GGUF merge-таблицы. / Provenance, checksum, license context, and restoration instructions for the exported GGUF merge table.
- `Tokenizer_Lab/merge-table-parts/` — ordered byte-exact parts of the exported merge-table JSON; use `assemble-merge-table.cjs` to reconstruct and verify the original file.
- `Tokenizer_Lab/assemble-merge-table.cjs` — restores the merge-table export from ordered parts and verifies its SHA-256 and record count.

- `.gitignore` — RU: исключает локальные данные, журналы, секреты и другие файлы, которые нельзя добавлять в Git. EN: Excludes local data, logs, secrets, and other files that must not be committed.
- `.gitattributes` — RU/EN: фиксирует байтовую целостность Tekken tokenizer asset, запрещая преобразование окончаний строк для `Tokenizer_Lab/tekken.json`. / Preserves the Tekken tokenizer asset byte-for-byte by disabling line-ending conversion for `Tokenizer_Lab/tekken.json`.
- `02_COMMUNITY_CHARTER_RU_EN.md` — RU: двуязычная хартия ценностей и принципов сообщества. EN: Bilingual charter describing community values and principles.
- `03_NAME_BRAND_POLICY_RU_EN.md` — RU: правила использования названий, бренда и идентичности проекта. EN: Policy for project names, branding, and identity use.
- `ACCESSIBILITY_AND_ASSISTIVE_USE.md` — RU: рекомендации по доступности и корректному использованию помощника с ассистивными технологиями. EN: Accessibility guidance for using the assistant with assistive technologies.
- `ASSISTANT_BEHAVIOUR_GUIDELINES.md` — RU: ожидаемые нормы общения помощника, включая честность, ясность и бережный юмор. EN: Expected assistant communication principles, including honesty, clarity, and gentle humour.
- `AUDIT_REPORT.md` — RU: результаты технического аудита, найденные риски и замечания по состоянию проекта. EN: Technical audit findings, risks, and project-state observations.
- `CHANGELOG_PREP.md` — RU: журнал подготовительных изменений на русском языке. EN: Russian-language record of preparation-stage changes.
- `CHANGELOG_PREP.en.md` — RU: английская версия журнала подготовительных изменений. EN: English version of the preparation-stage change log.
- `CHECKPOINT_MANIFEST.md` — RU: контрольная точка Git, CI, тестов и текущей границы LLM-интеграции. EN: Checkpoint record for Git state, CI, tests, and the current LLM integration boundary.
- `CODE_OF_CONDUCT.md` — RU: правила уважительного и безопасного поведения участников. EN: Rules for respectful and safe participant conduct.
- `CONTRIBUTING.md` — RU: порядок подготовки изменений, проверок и предложений кода. EN: Instructions for preparing, testing, and proposing code changes.
- `CONTRIBUTOR_DCO_RU_EN.md` — RU: двуязычная процедура подтверждения происхождения вклада без передачи авторских прав. EN: Bilingual Developer Certificate of Origin process; it does not transfer copyright.
- `DOCUMENTATION_STANDARD.md` — RU: требования к структуре, языкам и сопровождению документации. EN: Standards for documentation structure, language parity, and maintenance.
- `FOC_THHO_OVERVIEW_RU_EN.md` — RU: описание инициатив FOC и THHO, их назначения и философии. EN: Overview of the FOC and THHO initiatives, their purpose, and philosophy.
- `GETTING_STARTED.md` — RU: начальное руководство по подготовке и запуску проекта. EN: Beginner guide to preparing and starting the project.
- `LICENSE.txt` — RU: основной текст лицензии, применяемой к программному коду репозитория. EN: Main license text governing the repository's software code.
- `LICENSE_GUIDE.md` — RU: пояснение состава лицензии и правил работы с внешними материалами. EN: Guide to the repository license and third-party material handling.
- `LICENSING_POLICY_RU_EN.md` — RU: двуязычная политика лицензирования кода, документации и вкладов. EN: Bilingual licensing policy for code, documentation, and contributions.
- `LLM_PROVIDER_GUIDE.md` — RU: английское руководство по архитектуре и подключению LLM-провайдеров. EN: English guide to the LLM provider architecture and integration process.
- `LLM_PROVIDER_GUIDE.ru.md` — RU: русское руководство по архитектуре и подключению LLM-провайдеров. EN: Russian guide to the LLM provider architecture and integration process.
- `LLM_OLLAMA_SETUP_RU_EN.md` — RU: двуязычное руководство по импорту GGUF в Ollama и безопасной подготовке локального провайдера. EN: Bilingual guide to importing GGUF into Ollama and safely preparing the local provider.
- `LLM_PROVIDER_MATRIX_RU_EN.md` — RU: матрица совместимости моделей и адаптеров Ollama/OpenAI-compatible. EN: Compatibility matrix for models and Ollama/OpenAI-compatible adapters.
- `PREPARATION_STATUS_UPDATE_RU_EN.md` — RU: актуальный статус этапов разрешений и подготовки локального LLM-провайдера; уточняет более ранние отчёты. EN: Current status of permission hardening and local LLM-provider preparation; supersedes older status notes.
- `LLM_READINESS_REPORT.md` — RU: отчёт о готовности ядра к подключению языковой модели и оставшихся ограничениях. EN: Russian readiness report for language-model integration and remaining limitations.
- `LLM_READINESS_REPORT.en.md` — RU: английская версия отчёта о готовности к LLM-интеграции. EN: English version of the LLM integration readiness report.
- `MINOR_CONTRIBUTORS_POLICY_RU_EN.md` — RU: двуязычные меры безопасности для несовершеннолетних участников. EN: Bilingual safeguards for contributors who are minors.
- `NOTICE.md` — RU: сведения об авторстве и сторонних материалах, требующих уведомления. EN: Attribution and third-party material notices.
- `PROJECT_ROADMAP.md` — RU: этапы развития проекта, завершённые задачи и будущие контрольные точки. EN: Project development stages, completed work, and future milestones.
- `PUBLIC_PROJECT_POLICY.md` — RU: условия и ограничения подготовки репозитория к публичному открытию. EN: Conditions and restrictions for preparing the repository for public release.
- `PUBLIC_RELEASE_CHECKLIST.md` — RU: проверочный список перед публикацией проекта. EN: Checklist to complete before publishing the project.
- `README.md` — RU: основное описание проекта, его назначения, возможностей и текущего статуса. EN: Main project overview, purpose, capabilities, and current status.
- `README.en.md` — RU: английская версия основного описания проекта. EN: English version of the main project overview.
- `RELEASE_AND_SECURITY_PROCESS_RU_EN.md` — RU: двуязычное описание выпуска версий и обработки сообщений о безопасности. EN: Bilingual release and security-report handling process.
- `RELEASING.md` — RU: техническая процедура подготовки и выпуска версии. EN: Technical procedure for preparing and publishing a release.
- `SAFETY.md` — RU: общие правила безопасного использования и ограничения проекта. EN: General safe-use guidance and project limitations.
- `SECURITY.md` — RU: политика сообщения об уязвимостях и безопасной работы с репозиторием. EN: Vulnerability reporting policy and secure repository practices.
- `STAGE2_MEMORY_PROGRESS.md` — RU: отчёт о развитии памяти и связанных функций второго этапа. EN: Progress report on memory and related features in stage two.
- `THIRD_PARTY_MATERIALS_POLICY_RU_EN.md` — RU: двуязычные правила проверки лицензий, происхождения и безопасности сторонних материалов. EN: Bilingual policy for reviewing third-party material licences, provenance, and safety.
- `THIRD_PARTY_NOTICES.md` — RU: перечень уведомлений о сторонних компонентах и материалах. EN: Notices for third-party components and materials.
- `index_info.txt` — RU: краткое назначение корневой точки входа и сборки компонентов приложения. EN: Short guide to the application's root entry point and component composition.
- `package.json` — RU: имя и версия пакета, описание, команды npm и зависимости проекта. EN: Package name and version, description, npm scripts, and project dependencies.
- `package-lock.json` — RU: фиксирует точные версии npm-зависимостей для воспроизводимой установки. EN: Locks exact npm dependency versions for reproducible installation.

## Configuration and runtime folders / Конфигурация и рабочие каталоги

- `config/README.md` — RU: назначение каталога конфигурации и правила обращения с его файлами. EN: Purpose of the configuration directory and guidance for its files.
- `config/assistant.json` — RU: имя, техническое имя, описание и визуальные параметры Карины. EN: Karina's display name, technical name, description, and visual settings.
- `config/assistant_info.txt` — RU: поясняет структуру и назначение конфигурации помощника. EN: Explains the assistant configuration structure and purpose.
- `config/llm.json` — RU: безопасная конфигурация LLM, выключенная по умолчанию. EN: Safe LLM configuration, disabled by default.
- `config/llm.mock.json` — RU: отдельный профиль явного запуска локального mock-провайдера для тестов. EN: Separate opt-in profile for running the local mock provider in tests.
- `config/llm_info.txt` — RU: описывает параметры и безопасное состояние LLM-конфигурации. EN: Describes LLM configuration settings and its safe default state.
- `config/vision.json` — RU: независимая конфигурация локальной Visual-модели. EN: Independent configuration for the local visual model.
- `config/llm.ollama.template.json` — RU: выключенный шаблон конфигурации для будущего явного включения Ollama. EN: Disabled configuration template for future explicit Ollama activation.
- `config/llm.openai-compatible.template.json` — RU: выключенный шаблон совместимого chat-completions endpoint. EN: Disabled template for a compatible chat-completions endpoint.
- `config/permission_info.txt` — RU: объясняет различие между каталогом допустимых прав и выданными разрешениями. EN: Explains the difference between the permission catalogue and granted permissions.
- `config/permissions.json` — RU: список разрешений, фактически выданных экземпляру приложения. EN: List of permissions actually granted to the application instance.
- `logs/.gitkeep` — RU: сохраняет пустой каталог журналов в Git без самих журналов. EN: Keeps the empty log directory in Git without committing log data.
- `logs/README.md` — RU: объясняет назначение локальных журналов и запрет на публикацию их содержимого. EN: Explains local log storage and why log contents must not be published.
- `memory/.gitkeep` — RU: сохраняет пустой каталог памяти в Git без пользовательских данных. EN: Keeps the empty memory directory in Git without user data.
- `memory/README.md` — RU: описывает локальное хранение данных памяти и правила их исключения из Git. EN: Describes local memory storage and its exclusion from Git.
- `memory/store_info.txt` — RU: справка о формате постоянного хранилища памяти. EN: Guide to the persistent memory-store format.

## Application source / Исходный код приложения

### Actions / Действия
- `src/actions/action-registry.js` — RU: регистрирует действия, проверяет входные схемы и контролирует выполнение через разрешения. EN: Registers actions, validates input schemas, and gates execution through permissions.
- `src/actions/action_core_info.txt` — RU: описывает архитектуру реестра действий и системные правила выполнения. EN: Documents the action registry architecture and execution rules.
- `src/actions/core-actions.js` — RU: содержит встроенные действия памяти, знаний и приложения. EN: Implements built-in memory, knowledge, and application actions.

### Commands / Команды
- `src/commands/command-registry.js` — RU: регистрирует команды CLI и проверяет доступ к ним. EN: Registers CLI commands and checks access to them.
- `src/commands/commandREG_corecomm_info.txt` — RU: справка по реестру команд и встроенным CLI-командам. EN: Guide to the command registry and built-in CLI commands.
- `src/commands/core-commands.js` — RU: определяет системные команды, включая управление памятью и LLM-сессией. EN: Defines system commands, including memory operations and LLM-session commands.

### Configuration loaders / Загрузчики конфигурации
- `src/config/assistant-config.js` — RU: загружает и проверяет конфигурацию идентичности помощника. EN: Loads and validates the assistant identity configuration.
- `src/config/assistant-config_info.txt` — RU: описывает загрузчик конфигурации помощника и его проверки. EN: Documents the assistant configuration loader and its validation.
- `src/config/llm-config.js` — RU: проверяет настройки LLM и параметры зарегистрированных провайдеров. EN: Validates LLM settings and registered provider configuration.
- `src/config/llm-config_info.txt` — RU: справка по безопасной загрузке и проверке LLM-конфигурации. EN: Guide to safe LLM configuration loading and validation.
- `src/config/vision-config.js` — RU: проверяет и загружает отдельную конфигурацию Vision. EN: Validates and loads the independent Vision configuration.

### Core / Ядро
- `src/core/app,line,pars,hand,log,res_info.txt` — RU: общий справочник по жизненному циклу приложения, CLI, парсеру, логгеру и результатам. EN: Combined guide to application lifecycle, CLI, parser, logger, and result handling.
- `src/core/application.js` — RU: управляет запуском, остановкой и состоянием приложения. EN: Manages application startup, shutdown, and lifecycle state.
- `src/core/command-line.js` — RU: реализует интерактивную командную строку помощника. EN: Implements the assistant's interactive command-line interface.
- `src/core/command-parser.js` — RU: разбирает текстовую строку пользователя в команду и аргументы. EN: Parses user input into a command and its arguments.
- `src/core/error-handler.js` — RU: нормализует и обрабатывает ошибки компонентов приложения. EN: Normalizes and handles application component errors.
- `src/core/logger.js` — RU: создаёт журнал приложения и управляет записью логов. EN: Creates the application logger and manages log output.
- `src/core/result.js` — RU: предоставляет единый формат успешных результатов и ошибок. EN: Provides a consistent structure for successful results and failures.

### Entry point / Точка входа
- `src/index.js` — RU: собирает компоненты, связывает зависимости, регистрирует действия и команды, запускает приложение. EN: Composes components, wires dependencies, registers actions and commands, and starts the application.
- `src/index_info.txt` — RU: подробная справка по порядку инициализации и связям компонентов. EN: Detailed guide to initialization order and component relationships.

### Knowledge / Знания
- `src/knowledge/Knowled_info.txt` — RU: справка по движку знаний и формированию контекста. EN: Guide to the knowledge engine and context construction.
- `src/knowledge/MemoryRecall_info.txt` — RU: описывает поиск и извлечение релевантных воспоминаний. EN: Documents retrieval of relevant memories.
- `src/knowledge/knowledge-context-builder.js` — RU: собирает ограниченный контекст из знаний и памяти для дальнейшей обработки. EN: Builds bounded context from knowledge and memory for downstream processing.
- `src/knowledge/knowledge-engine.js` — RU: анализирует записи памяти и связи между ними. EN: Analyzes memory entries and their relationships.
- `src/knowledge/memory-recall-engine.js` — RU: ищет и ранжирует подходящие воспоминания. EN: Searches and ranks relevant memories.

### LLM / Языковая модель
- `TOOL_CALLING_INTEGRATION_RU_EN.md` — RU: описание нативного tool calling, ограниченного allowlist и CLI-подтверждений. EN: Guide to native tool calling, the restricted allowlist, and CLI approvals.
- `src/llm/LLMToolRequestOrchestrator_info.txt` — RU: описывает ограниченный многоходовый цикл tool calling и CLI-подтверждений. EN: Documents the bounded multi-turn tool-calling and CLI approval cycle.
- `src/llm/cli-approval-bridge.js` — RU: связывает явное подтверждение пользователя в CLI с безопасным шлюзом действий. EN: Connects explicit CLI user approval to the trusted action-approval gate.
- `CONTEXT_MANAGER_RU_EN.md` — RU/EN: архитектура, ограничения, бюджет и границы безопасности ContextManager. / Bilingual guide to ContextManager architecture, limits, budgeting, and safety boundaries.
- `src/llm/context-manager.js` — RU/EN: координирует проверку размера сообщений, истории и доступного бюджета контекста. / Coordinates validation of message size, history, and available context budget.
- `Tokenizer_Lab/tekken.json` — RU/EN: vocabulary ranks и special tokens Tekken v13 для Ministral 3; runtime использует этот файл без Python `.venv`. / Tekken v13 vocabulary ranks and special tokens for Ministral 3; runtime reads it without the Python `.venv`.
- `src/llm/tokenizers/tekken-v13.js` — RU/EN: проверяет Tekken v13 vocabulary asset и выполняет диагностический подсчёт токенов для prompt preflight; точное совпадение pre-tokenizer/template с runtime Ollama ещё исследуется. / Validates the Tekken v13 vocabulary asset and provides diagnostic token counting for prompt preflight; exact pre-tokenizer/template parity with Ollama runtime remains under investigation.
- `src/llm/conversation-session.js` — RU: управляет текстовой сессией, ограниченной историей и временным дополнительным контекстом. EN: Manages the text session, bounded history, and ephemeral supplemental context.
- `src/llm/index.js` — RU: экспортирует публичные классы и интерфейсы LLM-слоя. EN: Exports the public classes and interfaces of the LLM layer.
- `src/llm/llm-client.js` — RU: проверяет запросы, ограничивает бюджеты ввода/вывода, выбирает провайдера и нормализует ответы и ошибки. EN: Validates requests, selects a provider, and normalizes responses and errors.
- `src/llm/llm_info.txt` — RU: обзор архитектуры, границы доверия и ограничения LLM-слоя. EN: Overview of LLM architecture, trust boundaries, and limitations.
- `src/llm/runtime-context.js` — RU: передаёт модели доверенные сведения о настроенном провайдере и model tag, не раскрывая секреты. EN: supplies trusted configured provider/model-tag metadata without exposing secrets.
- `src/llm/runtime-context_info.txt` — RU: описывает доверенные метаданные идентичности runtime и границы их достоверности. EN: documents trusted runtime identity metadata and its limits.
- `src/llm/provider-error.js` — RU: определяет типизированные ошибки LLM-провайдеров. EN: Defines typed LLM provider errors.
- `src/llm/provider-registry.js` — RU: хранит зарегистрированные адаптеры и проверяет их возможности. EN: Stores registered adapters and validates their capabilities.
- `src/llm/providers/mock-provider.js` — RU: имитирует ответы модели для повторяемых тестов без сети. EN: Simulates model responses for deterministic tests without network access.
- `src/llm/providers/ollama-provider.js` — RU: локальный адаптер Ollama chat/tool calling с loopback-only endpoint, отменой и нормализацией вызовов. EN: Local Ollama chat/tool-call adapter with a loopback-only endpoint, cancellation, and normalized tool results.
- `src/llm/providers/ollama-provider_info.txt` — RU: справка по ограничениям и настройке Ollama adapter. EN: Guide to the Ollama adapter configuration and limitations.
- `src/llm/providers/openai-compatible-provider.js` — RU: адаптер для совместимых chat-completions API с безопасной обработкой endpoint и ключей. EN: Adapter for compatible chat-completions APIs with safe endpoint and key handling.
- `src/llm/providers/openai-compatible-provider_info.txt` — RU: описание настроек и ограничений OpenAI-compatible adapter. EN: OpenAI-compatible adapter configuration and limitations.
- `src/llm/providers/http-utils.js` — RU: ограниченное потоковое чтение HTTP-ответов. EN: Bounded streaming reads for HTTP responses.
- `src/llm/tool-approval-gate.js` — RU: хранит предложения действий и требует явного доверенного подтверждения перед выполнением. EN: Holds action proposals and requires explicit trusted approval before execution.
- `src/llm/tool-proposal-validator.js` — RU: проверяет предложения модели по списку разрешённых инструментов и схемам действий. EN: Validates model proposals against the allowed-tool list and action schemas.
- `src/llm/tool-request-orchestrator.js` — RU: выполняет ограниченные циклы tool calling с фиксированным allowlist и обязательным подтверждением. EN: Runs bounded approval-gated tool-call rounds using a fixed allowlist.


### Tokenizer laboratory / Лаборатория токенизатора

- `Tokenizer_Lab/tekken.json` — RU/EN: официальный vocabulary asset Tekken v13 для Ministral 3; SHA-256 зафиксирован в журнале калибровки. / Official Tekken v13 vocabulary asset for Ministral 3; SHA-256 is recorded in the calibration log.
- `Tokenizer_Lab/diagnose_pretokenizer_paths.py` — RU/EN: диагностически сравнивает варианты pre-tokenizer paths; исследовательский скрипт, не production runtime. / Compares candidate pre-tokenizer paths for diagnosis; research script, not production runtime.
- `Tokenizer_Lab/diagnose_prompt_parity.py` — RU/EN: помогает сопоставлять rendered prompts и tokenizer counts между путями диагностики. / Helps compare rendered prompts and tokenizer counts across diagnostic paths.
- `Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md` — RU/EN: журнал проверок и нерешённых расхождений tokenizer/template parity. / Log of checks and unresolved tokenizer/template parity differences.

### Vision / Зрение
- `VISION_DESKTOP_GUIDE_RU.md` — RU: руководство по независимому Vision-сервису и безопасному просмотру рабочего стола. EN: Guide to the independent Vision service and safe desktop viewing.
- `src/vision/desktop-capture.js` — RU: выполняет разовый разрешённый захват рабочего стола Windows с временной очисткой. EN: Performs permission-gated one-shot Windows desktop capture with temporary cleanup.
- `src/vision/index.js` — RU: экспортирует публичные компоненты подсистемы Vision. EN: Exports the public Vision subsystem components.
- `src/vision/ollama-vision-provider.js` — RU: передаёт изображение локальной Visual-модели через Ollama. EN: Sends images to a local visual model through Ollama.
- `src/vision/vision-provider-registry.js` — RU: регистрирует независимые адаптеры анализа изображений. EN: Registers independent image-analysis adapters.
- `src/vision/vision-service.js` — RU: общий сервис Vision с лимитами, отменой и нормализацией результатов. EN: Shared Vision service with limits, cancellation, and normalized results.
- `src/vision/vision_info.txt` — RU: описывает архитектуру, команды и безопасность подсистемы зрения. EN: Documents the Vision subsystem architecture, commands, and security.

### Memory / Память
- `src/memory/WorkingMemoryStore_info.txt` — RU: справка о временной рабочей памяти и её жизненном цикле. EN: Guide to temporary working memory and its lifecycle.
- `src/memory/memory-store.js` — RU: реализует постоянное хранилище записей, отношений и истории. EN: Implements persistent storage for entries, relations, and history.
- `src/memory/memory-store_info.txt` — RU: описывает формат и гарантии постоянного хранилища памяти. EN: Documents the persistent memory-store format and guarantees.
- `src/memory/working-memory-store.js` — RU: хранит временные задачи и состояния с контролем целостности. EN: Stores temporary tasks and states with integrity controls.

### Security / Безопасность
- `src/security/permcon, man, logg_info.txt` — RU: общий справочник загрузчика разрешений, PermissionManager и журнала безопасности. EN: Combined guide to permission loading, PermissionManager, and security logging.
- `src/security/permission-config.js` — RU: загружает конфигурацию выданных разрешений и проверяет её структуру. EN: Loads the granted-permissions configuration and validates its structure.
- `src/security/permission-catalog.js` — RU: доверенный перечень идентификаторов разрешений, допустимых в ядре. EN: Trusted list of permission identifiers accepted by the core.
- `src/security/permission-catalog_info.txt` — RU: объясняет назначение каталога и порядок расширения списка разрешений. EN: Explains the permission catalogue and how to extend it safely.
- `src/security/permission-manager.js` — RU: выдаёт, отзывает и проверяет разрешения с обязательным аудитом изменений. EN: Grants, revokes, and checks permissions with mandatory change auditing.
- `src/security/security-logger.js` — RU: записывает события безопасности в отдельный журнал. EN: Writes security events to a dedicated log.

## Tests / Тесты

- `testes/action-registry.test.js` — RU: проверяет регистрацию действий, схемы, разрешения и выполнение. EN: Tests action registration, schemas, permissions, and execution.
- `testes/application.test.js` — RU: проверяет жизненный цикл и состояние приложения. EN: Tests application lifecycle and state.
- `testes/assistant-config.test.js` — RU: проверяет загрузку и валидацию конфигурации помощника. EN: Tests assistant configuration loading and validation.
- `testes/cli-approval-bridge.test.js` — RU: проверяет одноразовое явное подтверждение действий через CLI. EN: Tests one-use explicit action approval through the CLI.
- `testes/command-line.test.js` — RU: проверяет интерактивную командную строку. EN: Tests the interactive command-line interface.
- `testes/command-parser.test.js` — RU: проверяет разбор команд и аргументов. EN: Tests command and argument parsing.
- `testes/command-registry.test.js` — RU: проверяет регистрацию и выполнение CLI-команд с разрешениями. EN: Tests CLI command registration and permission-gated execution.
- `testes/core-actions.test.js` — RU: проверяет встроенные действия приложения. EN: Tests built-in application actions.
- `testes/core-commands.test.js` — RU: проверяет встроенные команды CLI. EN: Tests built-in CLI commands.
- `testes/documentation-bilingual.test.js` — RU: проверяет наличие русского и английского разделов в файлах `_info.txt`. EN: Checks Russian and English sections in `_info.txt` guides.
- `testes/error-handler.test.js` — RU: проверяет обработку и нормализацию ошибок. EN: Tests error handling and normalization.
- `testes/fixtures/permissions-read-only.json` — RU: тестовая конфигурация только с разрешениями чтения. EN: Test fixture containing read-only permissions.
- `testes/integration.test.js` — RU: проверяет совместную работу и изоляцию компонентов ядра. EN: Tests integrated component behaviour and isolation.
- `testes/knowledge-actions.test.js` — RU: проверяет действия, связанные с анализом знаний. EN: Tests knowledge-analysis actions.
- `testes/knowledge-context-actions.test.js` — RU: проверяет действия формирования контекста знаний. EN: Tests knowledge-context actions.
- `testes/knowledge-context-builder.test.js` — RU: проверяет сборку и ограничения контекста. EN: Tests context construction and bounds.
- `testes/knowledge-engine.test.js` — RU: проверяет анализ знаний и отношений. EN: Tests knowledge and relationship analysis.
- `testes/llm-client.test.js` — RU: проверяет контракты LLMClient, ограничения, тайм-ауты и ошибки. EN: Tests LLMClient contracts, limits, timeouts, and errors.
- `testes/llm-config.test.js` — RU: проверяет безопасные значения и валидацию конфигурации LLM. EN: Tests safe defaults and LLM configuration validation.
- `testes/llm-conversation-session.test.js` — RU: проверяет историю и поведение текстовой LLM-сессии. EN: Tests text LLM session history and behaviour.
- `testes/llm-integration.test.js` — RU: проверяет сборку LLM-компонентов и отключённое состояние по умолчанию. EN: Tests LLM component wiring and the default-disabled state.
- `testes/tekken-v13-tokenizer.test.js` — RU/EN: проверяет целостность Tekken v13, контрольные подсчёты и Ollama prompt rendering. / Tests Tekken v13 integrity, golden counts, and Ollama prompt rendering.
- `testes/desktop-capture.test.js` — RU: проверяет разрешения, проверку PNG, временную очистку и аудит захвата. EN: Tests capture permissions, PNG validation, temporary cleanup, and audit metadata.
- `testes/ollama-vision-provider.test.js` — RU: проверяет передачу изображений локальной Ollama Vision-модели. EN: Tests image transport to a local Ollama Vision model.
- `testes/vision-config.test.js` — RU: проверяет независимую конфигурацию Vision. EN: Tests the independent Vision configuration.
- `testes/vision-cross-provider.test.js` — RU: подтверждает использование Visual-описания другой разговорной LLM. EN: Verifies that a different chat LLM can consume visual descriptions.
- `testes/vision-service.test.js` — RU: проверяет лимиты, отмену и тайм-аут Vision-сервиса. EN: Tests Vision service limits, cancellation, and timeout.
- `testes/llm-provider-registry.test.js` — RU: проверяет регистрацию и проверку возможностей провайдеров. EN: Tests provider registration and capability validation.
- `testes/ollama-provider.test.js` — RU: проверяет локальный Ollama adapter, HTTP-контракт, отмену, ошибки и отключённое состояние. EN: Tests the local Ollama adapter, HTTP contract, cancellation, errors, and disabled state.
- `testes/openai-compatible-provider.test.js` — RU: проверяет совместимый chat API, endpoint, ключи окружения, ошибки и запрет инструментов. EN: Tests the compatible chat API, endpoints, environment keys, errors, and tool-call rejection.
- `testes/llm-tool-approval-gate.test.js` — RU: проверяет срок действия, аудит и одноразовое подтверждение предложений. EN: Tests expiry, auditing, and one-time approval of proposals.
- `testes/llm-tool-proposal-validator.test.js` — RU: проверяет валидацию предложений модели без их исполнения. EN: Tests model-proposal validation without execution.
- `testes/llm-tool-request-orchestrator.test.js` — RU: проверяет ограниченный список инструментов и подготовку запросов. EN: Tests the restricted tool list and request preparation.
- `testes/logger.test.js` — RU: проверяет запись, изоляцию и сброс журналов. EN: Tests log writing, isolation, and flushing.
- `testes/memory-actions.test.js` — RU: проверяет действия чтения, записи, подтверждения и удаления памяти. EN: Tests memory read, write, confirmation, and delete actions.
- `testes/memory-commands.test.js` — RU: проверяет команды управления памятью. EN: Tests memory-management commands.
- `testes/memory-history-replay.test.js` — RU: проверяет воспроизведение истории изменений памяти. EN: Tests replay of memory change history.
- `testes/memory-integrity-enhanced.test.js` — RU: проверяет расширенные гарантии целостности памяти. EN: Tests enhanced memory integrity guarantees.
- `testes/memory-integrity.test.js` — RU: проверяет базовые механизмы проверки целостности памяти. EN: Tests core memory integrity mechanisms.
- `testes/memory-legacy-compatibility.test.js` — RU: проверяет совместимость со старыми форматами памяти. EN: Tests compatibility with legacy memory formats.
- `testes/memory-multi-instance.test.js` — RU: проверяет безопасную работу нескольких экземпляров хранилища. EN: Tests safe operation of multiple store instances.
- `testes/memory-persistence-lifecycle.test.js` — RU: проверяет сохранение, загрузку и жизненный цикл памяти. EN: Tests memory persistence, loading, and lifecycle.
- `testes/memory-recall-engine.test.js` — RU: проверяет поиск и ранжирование воспоминаний. EN: Tests memory retrieval and ranking.
- `testes/memory-recall-integration.test.js` — RU: проверяет интеграцию механизма извлечения воспоминаний. EN: Tests memory-recall integration.
- `testes/memory-store-cascade.test.js` — RU: проверяет каскадные изменения в хранилище памяти. EN: Tests cascading changes in the memory store.
- `testes/memory-store-deleted-relations.test.js` — RU: проверяет обработку удалённых связей. EN: Tests handling of deleted relations.
- `testes/memory-store-migration-relations.test.js` — RU: проверяет миграцию структуры отношений памяти. EN: Tests migration of memory relationship structures.
- `testes/memory-store-problem-entry.test.js` — RU: проверяет обработку проблемных записей памяти. EN: Tests handling of problematic memory entries.
- `testes/memory-store.test.js` — RU: проверяет базовые операции хранилища памяти. EN: Tests core memory-store operations.
- `testes/memory-v3-baseline.test.js` — RU: фиксирует базовые требования к версии MemoryStore v3. EN: Defines baseline requirements for MemoryStore v3.
- `testes/permission-config.test.js` — RU: проверяет загрузку, структуру и допустимость конфигурации разрешений. EN: Tests permission configuration loading, structure, and validity.
- `testes/permission-manager.test.js` — RU: проверяет выдачу, отзыв, проверку и аудит разрешений. EN: Tests permission grants, revocation, checks, and auditing.
- `testes/result.test.js` — RU: проверяет единый формат результатов и ошибок. EN: Tests the shared result and error format.
- `testes/security-logger.test.js` — RU: проверяет запись событий безопасности. EN: Tests security-event logging.
- `testes/working-memory-actions.test.js` — RU: проверяет действия над рабочей памятью. EN: Tests working-memory actions.
- `testes/working-memory-store.test.js` — RU: проверяет хранение, переходы состояния и целостность рабочей памяти. EN: Tests working-memory storage, state transitions, and integrity.

---

**Maintenance rule / Правило сопровождения:** update this index whenever a tracked file is added, removed, or changes its responsibility. Keep descriptions short, factual, and equivalent in Russian and English. / Обновляйте каталог при добавлении, удалении файла или изменении его назначения. Описания должны быть краткими, фактическими и равнозначными на русском и английском языках.


## Current verification note / Примечание о текущей проверке

GitHub Actions [Tests #421](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51108178925) for the unchanged runtime/source/test baseline `ff718147f4c3ed909dc1562c19133a7e0d12c94c` passed 657/657 tests on Windows and 657/657 on Ubuntu, with zero failures and skips. The later main commits in this documentation reconciliation do not change that tested tree. The separate user-run lab comparison against the active Ollama runner passed 343/343; production prompt-count calibration remains open. See `REPOSITORY_AUDIT_RU_EN.md` for exact scope and limitations. / GitHub Actions #421 для неизменённой базы runtime/исходников/тестов `ff718147f4c3ed909dc1562c19133a7e0d12c94c` прошёл 657/657 на Windows и 657/657 на Ubuntu, ошибок и пропусков нет. Последующие коммиты main в этой сверке не меняют проверенное дерево. Отдельная пользовательская проверка лабораторной реализации против активного Ollama runner прошла 343/343; калибровка production prompt counter остаётся открытой. Точные границы проверки описаны в `REPOSITORY_AUDIT_RU_EN.md`.
## 2026-12-22 calibration documentation / Документация калибровки

The Tokenizer Lab records the confirmed final-LF differential, Ollama's effective Mistral 3 Tekken selection, GGUF merge-pair priority semantics, merge-table validation, and 343/343 exact token-ID matches against the active Ollama runner for the tested corpus. Production prompt-count calibration remains open (+2/+7); universal prompt/template parity is not claimed.

## 2026-12-22 — Tokenizer Lab Stage 2 parity update / Обновление parity Stage 2

- Tokenizer_Lab/diagnose_ollama_token_id_parity.py — RU/EN: compares exact prompt token IDs with the active Ollama runner for four calibrated explicit-System fixtures. / Сравнивает точные prompt token ID с активным Ollama runner для четырёх калиброванных fixtures с явным System.
- Tokenizer_Lab/diagnose_llama_runner_343_parity.py — RU/EN: compares all 343 diagnostic corpus cases against the active llama.cpp runner /tokenize endpoint using the native compatibility splitter. / Сравнивает все 343 случая диагностического корпуса с endpoint /tokenize активного llama.cpp runner через нативный compatibility splitter.
- Tokenizer_Lab/STAGE2_SOURCE_FINDINGS_RU_EN.md — RU/EN: pinned Ollama/llama.cpp source audit and live 343-case runtime parity evidence. / Аудит закреплённых исходников Ollama/llama.cpp и результаты live runtime parity для 343 случаев.

**Latest verification / Последняя проверка:** 2026-12-22 — four prompt fixtures exact; full corpus 343/343 exact token-ID matches, 0 mismatches against the active Ollama 0.32.6 runner. This closes the Stage 2 tokenization parity gate only for the tested corpus/runtime. Production tokenizer remains unchanged; full chat-template and Kapuna_Core application-path integration remain separate gates. / Четыре prompt fixtures совпали точно; полный корпус — 343/343 exact token-ID matches, 0 расхождений против активного runner Ollama 0.32.6. Это закрывает только рубеж tokenization parity Stage 2 для проверенного корпуса/runtime. Production-токенизатор не изменён; полная parity chat template и интеграция через приложение Kapuna_Core остаются отдельными рубежами.


## 2026-12-22 — Prompt-count calibration status / Статус калибровки prompt count

The latest user-run diagnostic `Tokenizer_Lab/diagnose_prompt_parity.py` compares Mistral Common, Karina JS, and live Ollama `prompt_eval_count` for five cases. Two short explicit-System fixtures match JS and Ollama exactly (29 and 25). The long-System case differs (JS 206, Ollama 204); the multi-line-User case differs (JS 120, Ollama 113). User-only fallback returns 563 from Ollama while the production counter fails closed without explicit System.

The lab runner comparison remains 343/343 exact token-ID matches for its diagnostic corpus. These are separate verification gates. Production prompt counting is still under calibration; do not mark it complete.

No new production code files were added or changed by this documentation update. The existing diagnostic scripts remain the source of reproducible checks. Next step: exact rendered-template bytes and token-ID comparison for the two divergent explicit-System cases.

