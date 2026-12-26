## 2026-12-26 — локальная проверка начального Client API subset


## 2026-12-26 — синхронизация индекса с текущим деревом и Client API

Текущее дерево main содержит 194 Markdown-файла: 93 русских и 93 английских документа в docs/Ru и docs/En; все 93 пары совпадают по относительному пути. В корне находится 8 Markdown-файлов.

Начальный Client API /session/... subset реализован в существующем процессе приложения и локально проверен с Ollama ministral-3:3b. Полный /api/v1/conversations/..., SSE, idempotency, standalone Runtime Host, Web UI и Electron остаются не реализованы. Stage 7 закрыт только в согласованном локальном Ollama/application-adapter scope; Runtime Host / Client API Implementation Gate остаётся NOT PASSED.

Актуальные доказательства: Technical/Architecture/Ru_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md, Technical/LLM/Ru_STAGE7_SMOKE_TEST_RESULTS.md и датированные дополнения в Ru_PROJECT_STATUS.md и Ru_LLM_READINESS_REPORT.md. Исторические записи и прежние подсчёты ниже сохранены как снимки своих дат.

Добавлены документы:
- docs/Ru/Technical/Architecture/Ru_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md — ручные loopback проверки bootstrap, proposals/status, close, revoke после close и fail-closed HTTP 503; отдельно указаны непроверенный реальный LLM message path и оставшиеся блокеры.
- docs/En/Technical/Architecture/En_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md — английская версия.

Обновлены:
- RU/EN Client API v1 Protocol Spec — добавлена ссылка на результаты ручной проверки.
- RU/EN Runtime Host / Client API Implementation Gate — добавлена датированная запись о последующей начальной реализации и локальной проверке; NOT PASSED сохранён.
- RU/EN changelogs и PROJECT_ROADMAP.md — отражены результаты без изменения статусов Stage.
- RU/EN checkpoint manifests — provenance и CI для документационного коммита фиксируются отдельной контрольной записью после CI.

## 2026-12-25 — утверждение DEC-01/02 и расширение LIF-плана

Обновлены:
- docs/Ru/Technical/Architecture/Ru_RUNTIME_HOST_ARCHITECTURE_DECISION_REGISTER_V1.md и английская версия — DEC-01/02 утверждены для local-only v1.
- docs/Ru/Technical/Architecture/Ru_HOST_SESSION_CONVERSATION_LIFECYCLE_TEST_PLAN_V1.md и английская версия — 25 LIF-сценариев, включая pending proposals и in-flight expiry.
- docs/Ru/Technical/Architecture/Ru_RUNTIME_HOST_CLIENT_API_IMPLEMENTATION_GATE_V1.md и английская версия — синхронизирован статус утверждённых TTL и сохранён NOT PASSED.

## 2026-12-25 — исправление языкового баланса Decision Register

Обновлён документ:
- docs/Ru/Technical/Architecture/Ru_RUNTIME_HOST_ARCHITECTURE_DECISION_REGISTER_V1.md — добавлено русскоязычное пояснение о назначении реестра, различии продуктовых решений и технических доказательств; английская версия синхронизирована.

## 2026-12-25 — результат CI #952

CI #952 выявил одинаковое падение bilingual documentation check на Windows и Ubuntu: русская версия нового реестра не прошла проверку преобладания русского текста. Исправление ограничено документацией.

## 2026-12-25 — реестр архитектурных решений Runtime Host / Client API v1

Добавлены документы:
- docs/Ru/Technical/Architecture/Ru_RUNTIME_HOST_ARCHITECTURE_DECISION_REGISTER_V1.md — реестр DEC-01—DEC-15 и TEST-01—TEST-10: база дизайна, вопросы владельца проекта и технические доказательства.
- docs/En/Technical/Architecture/En_RUNTIME_HOST_ARCHITECTURE_DECISION_REGISTER_V1.md — английская версия.

## 2026-12-25 — контрольная точка CI #951

GitHub Actions [Tests #951](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51792894381) успешно проверил коммит `94ef035243717d77d26591bea947350c915b1b70` на Windows и Ubuntu. Проверка не исполняла LCK/LIF/CAP сценарии.

## 2026-12-25 — план испытаний ёмкости, backpressure и rate limits Runtime Host v1

Добавлены документы:
- docs/Ru/Technical/Architecture/Ru_HOST_CAPACITY_BACKPRESSURE_TEST_PLAN_V1.md — 25 сценариев для Host/session caps, fairness, replay/history/idempotency, HTTP/JSON limits, rate limits, backpressure и recovery.
- docs/En/Technical/Architecture/En_HOST_CAPACITY_BACKPRESSURE_TEST_PLAN_V1.md — английская версия.

## 2026-12-25 — контрольная точка CI #950

GitHub Actions [Tests #950](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51791856245) успешно проверил коммит `a56b7f2776dc0eb3f37c68a36bcaf869220cd105` на Windows и Ubuntu. Этот результат относится к предыдущему HEAD, а не к новому плану испытаний.

## 2026-12-25 — план испытаний жизненного цикла сессий и разговоров Host v1

Добавлены документы:
- docs/Ru/Technical/Architecture/Ru_HOST_SESSION_CONVERSATION_LIFECYCLE_TEST_PLAN_V1.md — 20 сценариев проверки TTL, продления, истечения во время активных операций, повторного bootstrap, очистки и гонок.
- docs/En/Technical/Architecture/En_HOST_SESSION_CONVERSATION_LIFECYCLE_TEST_PLAN_V1.md — английская версия.

## 2026-12-25 — контрольная точка CI #949

GitHub Actions [Tests #949](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51790559270) успешно проверил коммит `fb744f9f5df3d39806f33d845392261e74e63ff0` на Windows и Ubuntu. Эта запись относится к указанному коммиту, а не к текущему HEAD после добавления данного плана.

## 2026-12-25 — исправление Markdown-ссылок после CI #948

Обновлён документ:
- docs/En/Technical/Architecture/En_HOST_LOCK_RECOVERY_TEST_PLAN_V1.md — исправлены четыре ссылки на связанные документы: теперь они ведут на английские версии.

## 2026-12-25 — план испытаний Single-instance Lock / Recovery v1

Добавлены документы:
- docs/Ru/Technical/Architecture/Ru_HOST_LOCK_RECOVERY_TEST_PLAN_V1.md — матрица проверки владения Host, crash recovery и выбора lock primitive.
- docs/En/Technical/Architecture/En_HOST_LOCK_RECOVERY_TEST_PLAN_V1.md — английская версия.

## 2026-12-25 — сводный Implementation Gate Runtime Host / Client API v1

Добавлены документы:
- docs/Ru/Technical/Architecture/Ru_RUNTIME_HOST_CLIENT_API_IMPLEMENTATION_GATE_V1.md — единый контрольный реестр решений, кандидатов, блокеров и критериев допуска к реализации.
- docs/En/Technical/Architecture/En_RUNTIME_HOST_CLIENT_API_IMPLEMENTATION_GATE_V1.md — английская версия.

## 2026-12-25 — модель угроз Runtime Host и Client API v1

Добавлены документы:
- docs/Ru/Technical/Security/Ru_RUNTIME_HOST_CLIENT_API_THREAT_MODEL_V1.md — модель угроз, остаточные риски и матрица обязательной проверки для Host, Client API, Web и Electron.
- docs/En/Technical/Security/En_RUNTIME_HOST_CLIENT_API_THREAT_MODEL_V1.md — английская версия.

## 2026-12-25 — single-instance lock options analysis

Добавлены документы:
- docs/Ru/Technical/Architecture/Ru_HOST_SINGLE_INSTANCE_LOCK_OPTIONS_V1.md — сравнение вариантов lock и критерии выбора.
- docs/En/Technical/Architecture/En_HOST_SINGLE_INSTANCE_LOCK_OPTIONS_V1.md — английская версия.

## 2026-12-25 — Host/Client API resource limits proposal v1.1

Добавлены документы:
- docs/Ru/Technical/Architecture/Ru_HOST_CLIENT_RESOURCE_LIMITS_PROPOSAL_V1_1.md — русское предложение TTL, ограничений ресурсов и проверочной матрицы.
- docs/En/Technical/Architecture/En_HOST_CLIENT_RESOURCE_LIMITS_PROPOSAL_V1_1.md — английская версия.

## 2026-12-25 — Architecture Decision Review v1

Добавлены парные документы:
- docs/Ru/Technical/Architecture/Ru_ARCHITECTURE_DECISION_REVIEW_HOST_CLIENT_V1.md — реестр решений, кандидатов и блокеров перед реализацией Runtime Host/Client API v1.
- docs/En/Technical/Architecture/En_ARCHITECTURE_DECISION_REVIEW_HOST_CLIENT_V1.md — английская версия обзора.

# Индекс файлов репозитория

## 2026-12-25 — актуальная проверка CI #940

GitHub Actions [Tests #940](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51785427838), Run ID `51785427838`, успешно проверил точный HEAD `a0f9a93796433b53811e126d0b7957871f1c8ca7` на `main`. Node.js 22 jobs Windows и Ubuntu успешны; тестовые шаги и Lab token-ID parity 343/343 прошли на обеих платформах; Windows memory-storage replacement check прошёл. Git tree: 174 Markdown-файла — 83 RU + 83 EN (все 83 пары совпадают) и 8 корневых файлов. Историческая запись #935 ниже сохранена.

## 2026-12-25 — актуальная проверка CI #935

GitHub Actions [Tests #935](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51783136268), Run ID `51783136268`, успешно проверил точный HEAD `678992adf411f556e01ab9549a94275897286aad` на ветке `main`. Jobs Node.js 22 на Windows и Ubuntu успешны; шаги тестов и Lab token-ID parity 343/343 прошли на обеих платформах. Windows memory-storage replacement check прошёл; Ubuntu пропустила Windows-only проверку. В Git tree — 174 Markdown-файла: 83 RU + 83 EN (все 83 пары совпадают) и 8 корневых файлов. Предыдущая запись #925 ниже сохранена как исторический снимок.

## 2026-12-25 — актуальная проверка CI (исторический снимок #925)

GitHub Actions [Tests #925](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51779551171), Run ID `51779551171`, завершился успешно на точном HEAD `f1fb6c81541ab4f434e1086483dd232606a56572` ветки `main`. Jobs Node.js 22 на Windows и Ubuntu успешны; шаги тестов и Lab token-ID parity 343-case прошли на обеих платформах. Windows storage replacement check прошёл; Ubuntu пропустила Windows-only проверку. Агрегированное количество тест-кейсов не заявляется. Предыдущая запись #924 ниже сохраняется как историческая контрольная точка.


# Каталог файлов репозитория

**Текущая ветка:** [main](https://github.com/Tavern-traveler/Kapuna_Core/tree/main). Этот каталог описывает отслеживаемые файлы репозитория и не заявляет о результате текущего CI. Последние проверки смотрите на странице [GitHub Actions](https://github.com/Tavern-traveler/Kapuna_Core/actions).

Этот каталог объясняет назначение отслеживаемых файлов. Здесь описано содержание файлов, а не коммит, которым они были изменены. Рабочие данные, локальные модели и приватные архивы намеренно не перечислены.

## Настройки GitHub

- `.github/ISSUE_TEMPLATE/bug_report.yml` — форма для сообщения об ошибке с нужными диагностическими сведениями.
- `.github/ISSUE_TEMPLATE/config.yml` — настройки отображения шаблонов обращений и ссылок для пользователей.
- `.github/ISSUE_TEMPLATE/feature_request.yml` — форма предложения новой функции или улучшения.
- `.github/dependabot.yml` — расписание автоматических проверок обновлений зависимостей.
- `.github/pull_request_template.md` — структура описания изменений при создании pull request.
- `.github/workflows/tests.yml` — CI-процесс установки Node.js-зависимостей и запуска тестов на поддерживаемых ОС.

## Корневые документы и правила проекта

- [README.md](../../README.md)
- [En_README.md](../../En_README.md)
- [Доступность и помощь пользователям](./Guides/Ru_ACCESSIBILITY_AND_ASSISTIVE_USE.md)
- [Принципы поведения помощника](./Policies/Ru_ASSISTANT_BEHAVIOUR_GUIDELINES.md)
- [Отчёт первичного аудита](../../docs/Ru/Project/History/Ru_AUDIT_REPORT.md)
- [Манифест контрольных точек](../../docs/Ru/Project/Checkpoints/Ru_CHECKPOINT_MANIFEST.md)
- [Правила сообщества](../../docs/Ru/Policies/Ru_CODE_OF_CONDUCT.md)
- [Руководство для участников](../../docs/Ru/Policies/Ru_CONTRIBUTING.md)
- [Стандарт документации](../../docs/Ru/Policies/Ru_DOCUMENTATION_STANDARD.md)
- [Начало работы](./Guides/Ru_GETTING_STARTED.md)
- [LICENSE.txt](../../LICENSE.txt)
- [LICENSE_GUIDE.md](../../LICENSE_GUIDE.md)
- [NOTICE.md](../../NOTICE.md)
- [PROJECT_ROADMAP.md](../../PROJECT_ROADMAP.md)
- [Политика открытого проекта](./Policies/Ru_PUBLIC_PROJECT_POLICY.md)
- [Контрольный список публичного выпуска](./Policies/Releases/Ru_PUBLIC_RELEASE_CHECKLIST.md)
- [Правила выпусков](./Policies/Releases/Ru_RELEASING.md)
- [SAFETY.md](../../SAFETY.md)
- [SECURITY.md](../../SECURITY.md)
- [Прогресс Stage 2 — MemoryStore](./Technical/Memory/Ru_STAGE2_MEMORY_PROGRESS.md)
- [Резервное копирование, восстановление и миграция памяти](./Guides/Ru_MEMORY_BACKUP_RESTORE.md)
- [Справочник краткосрочной рабочей памяти](./Reference/Components/Memory/Ru_WorkingMemoryStore_info.md)
- `scripts/validate-memory-backup.js` — проверяет явно выбранные резервные копии на временных копиях, не изменяя исходные файлы.
- `scripts/verify-windows-memory-storage.js` — проверяет замену и повторное открытие хранилищ в тестовом каталоге на целевом Windows-томе.
- `testes/memory-backup-validation.test.js` — проверяет read-only валидацию и отказ при повреждённой резервной копии.
- [Уведомления о сторонних компонентах](./Policies/Ru_THIRD_PARTY_NOTICES.md)
- [Справка о точке входа приложения](./Reference/Architecture/Ru_root-index_info.md)

## Архитектура и клиентские поверхности

- [UI-agnostic runtime ADR](./Technical/Architecture/Ru_UI_AGNOSTIC_RUNTIME_DESIGN.md) — отделение runtime от пользовательских поверхностей.
- [Client API / host boundary ADR](./Technical/Architecture/Ru_CLIENT_API_HOST_BOUNDARY_DESIGN.md) — ограниченная граница доступа клиентов к runtime.
- [Client API v1 protocol](./Technical/Architecture/Ru_CLIENT_API_PROTOCOL_SPEC.md) — целевые HTTP/JSON routes, SSE events, request/proposal lifecycle; design-only.
- [Client Surface Interaction Contract](./Technical/Architecture/Ru_CLIENT_SURFACE_INTERACTION_CONTRACT.md) — общие состояния и правила взаимодействия Host и клиентских поверхностей; design-only.
- [Runtime Host lifecycle ADR](./Technical/Architecture/Ru_RUNTIME_HOST_LIFECYCLE_DESIGN.md) — единый host process, запуск, readiness и shutdown; design-only.
- [Локальная web-поверхность](./Technical/Architecture/Ru_WEB_SURFACE_DESIGN.md) — будущая browser UI с same-device loopback.
- [Desktop-поверхность Electron](./Technical/Architecture/Ru_ELECTRON_DESKTOP_SURFACE_DESIGN.md) — выбор Electron вместо Tauri; только проектирование.
- [STT/TTS design ADR](./Technical/Audio/Ru_AUDIO_STT_TTS_DESIGN.md) — отдельные будущие локальные речевые сервисы.
- [Trust-boundary ADR](./Technical/Security/Ru_TRUST_BOUNDARY_DESIGN.md) и [approval-policy ADR](./Technical/Security/Ru_APPROVAL_POLICY_DESIGN.md) — единая граница доверия и механизм подтверждения.
- [Entry-point inventory](./Technical/Security/Ru_ENTRY_POINT_INVENTORY.md) — текущие и будущие точки входа и их статус.

## Языковая документация

### Русская версия

- [CHANGELOG_PREP.md](./Ru_CHANGELOG_PREP.md) · [английская версия](../En/En_CHANGELOG_PREP.md)
- [COMMANDS_REFERENCE.md](./Ru_COMMANDS_REFERENCE.md) · [английская версия](../En/En_COMMANDS_REFERENCE.md)
- [COMMUNITY_CHARTER.md](./Ru_COMMUNITY_CHARTER.md) · [английская версия](../En/En_COMMUNITY_CHARTER.md)
- [CONTEXT_MANAGER.md](./Ru_CONTEXT_MANAGER.md) · [английская версия](../En/En_CONTEXT_MANAGER.md)
- [CONTRIBUTOR_DCO.md](./Ru_CONTRIBUTOR_DCO.md) · [английская версия](../En/En_CONTRIBUTOR_DCO.md)
- [FOC_THHO_OVERVIEW.md](./Ru_FOC_THHO_OVERVIEW.md) · [английская версия](../En/En_FOC_THHO_OVERVIEW.md)
- [LICENSING_POLICY.md](./Ru_LICENSING_POLICY.md) · [английская версия](../En/En_LICENSING_POLICY.md)
- [LLM_OLLAMA_SETUP.md](./Ru_LLM_OLLAMA_SETUP.md) · [английская версия](../En/En_LLM_OLLAMA_SETUP.md)
- [LLM_PROVIDER_GUIDE.md](./Ru_LLM_PROVIDER_GUIDE.md) · [английская версия](../En/En_LLM_PROVIDER_GUIDE.md)
- [LLM_PROVIDER_MATRIX.md](./Ru_LLM_PROVIDER_MATRIX.md) · [английская версия](../En/En_LLM_PROVIDER_MATRIX.md)
- [LLM_READINESS_REPORT.md](./Ru_LLM_READINESS_REPORT.md) · [английская версия](../En/En_LLM_READINESS_REPORT.md)
- [MINOR_CONTRIBUTORS_POLICY.md](./Ru_MINOR_CONTRIBUTORS_POLICY.md) · [английская версия](../En/En_MINOR_CONTRIBUTORS_POLICY.md)
- [NAME_BRAND_POLICY.md](./Ru_NAME_BRAND_POLICY.md) · [английская версия](../En/En_NAME_BRAND_POLICY.md)
- [PATCH_README.md](./Ru_PATCH_README.md) · [английская версия](../En/En_PATCH_README.md)
- [PREPARATION_STATUS_UPDATE.md](./Ru_PREPARATION_STATUS_UPDATE.md) · [английская версия](../En/En_PREPARATION_STATUS_UPDATE.md)
- [PROJECT_STATUS.md](./Ru_PROJECT_STATUS.md) · [английская версия](../En/En_PROJECT_STATUS.md)
- [RELEASE_AND_SECURITY_PROCESS.md](./Ru_RELEASE_AND_SECURITY_PROCESS.md) · [английская версия](../En/En_RELEASE_AND_SECURITY_PROCESS.md)
- [REPOSITORY_AUDIT.md](./Ru_REPOSITORY_AUDIT.md) · [английская версия](../En/En_REPOSITORY_AUDIT.md)
- [REPOSITORY_FILE_INDEX.md](./Ru_REPOSITORY_FILE_INDEX.md) · [английская версия](../En/En_REPOSITORY_FILE_INDEX.md)
- [THIRD_PARTY_MATERIALS_POLICY.md](./Ru_THIRD_PARTY_MATERIALS_POLICY.md) · [английская версия](../En/En_THIRD_PARTY_MATERIALS_POLICY.md)
- [TOOL_CALLING_INTEGRATION.md](./Ru_TOOL_CALLING_INTEGRATION.md) · [английская версия](../En/En_TOOL_CALLING_INTEGRATION.md)
- [Tokenizer_Lab/STAGE2_SOURCE_FINDINGS.md](./Tokenizer_Lab/Ru_STAGE2_SOURCE_FINDINGS.md) · [английская версия](../En/Tokenizer_Lab/En_STAGE2_SOURCE_FINDINGS.md)
- [VISION_DESKTOP_GUIDE.md](./Ru_VISION_DESKTOP_GUIDE.md) · [английская версия](../En/En_VISION_DESKTOP_GUIDE.md)

## Материалы Tokenizer Lab

- [Журнал калибровки (RU/EN)](../../docs/Ru/Tokenizer_Lab/Ru_CALIBRATION_LOG.md)
- [Анализ исходников (RU/EN)](./Tokenizer_Lab/Ru_STAGE2_SOURCE_FINDINGS.md)
- [Происхождение merge-таблицы](../../docs/Ru/Tokenizer_Lab/Ru_MERGE_TABLE_PROVENANCE.md)

## Конфигурация и рабочие каталоги

- `docs/Ru/Reference/Configuration/Ru_README.md` — назначение каталога конфигурации и правила обращения с его файлами.
- `config/assistant.json` — имя, техническое имя, описание и визуальные параметры Карины.
- `docs/Ru/Reference/Configuration/Ru_assistant_info.md` — поясняет структуру и назначение конфигурации помощника.
- `config/llm.json` — безопасная конфигурация LLM, выключенная по умолчанию.
- `config/llm.mock.json` — отдельный профиль явного запуска локального mock-провайдера для тестов.
- `docs/Ru/Reference/Configuration/Ru_llm_info.md` — описывает параметры и безопасное состояние LLM-конфигурации.
- `config/vision.json` — независимая конфигурация локальной Visual-модели.
- `config/llm.ollama.template.json` — выключенный шаблон конфигурации для будущего явного включения Ollama.
- `config/llm.openai-compatible.template.json` — выключенный шаблон совместимого chat-completions endpoint.
- `docs/Ru/Reference/Configuration/Ru_permission_info.md` — объясняет различие между каталогом допустимых прав и выданными разрешениями.
- `config/permissions.json` — список разрешений, фактически выданных экземпляру приложения.
- `logs/.gitkeep` — сохраняет пустой каталог журналов в Git без самих журналов.
- `docs/Ru/Reference/Operations/Ru_README.md` — объясняет назначение локальных журналов и запрет на публикацию их содержимого.
- `memory/.gitkeep` — сохраняет пустой каталог памяти в Git без пользовательских данных.
- `docs/Ru/Reference/Memory/Ru_README.md` — описывает локальное хранение данных памяти и правила их исключения из Git.
- `docs/Ru/Reference/Memory/Ru_store_info.md` — справка о формате постоянного хранилища памяти.

## Исходный код приложения

### Действия
- `src/actions/action-registry.js` — регистрирует действия, проверяет входные схемы и контролирует выполнение через разрешения.
- `docs/Ru/Reference/Components/Actions/Ru_action_core_info.md` — описывает архитектуру реестра действий и системные правила выполнения.
- `src/actions/core-actions.js` — содержит встроенные действия памяти, знаний и приложения.

### Команды
- `src/commands/command-registry.js` — регистрирует команды CLI и проверяет доступ к ним.
- `docs/Ru/Reference/Components/Commands/Ru_commandREG_corecomm_info.md` — справка по реестру команд и встроенным CLI-командам.
- `src/commands/core-commands.js` — определяет системные команды, включая управление памятью и LLM-сессией.

### Загрузчики конфигурации
- `src/config/assistant-config.js` — загружает и проверяет конфигурацию идентичности помощника.
- `docs/Ru/Reference/Components/Configuration/Ru_assistant-config_info.md` — описывает загрузчик конфигурации помощника и его проверки.
- `src/config/llm-config.js` — проверяет настройки LLM и параметры зарегистрированных провайдеров.
- `docs/Ru/Reference/Components/Configuration/Ru_llm-config_info.md` — справка по безопасной загрузке и проверке LLM-конфигурации.
- `src/config/vision-config.js` — проверяет и загружает отдельную конфигурацию Vision.

### Ядро
- `docs/Ru/Reference/Components/Core/Ru_app,line,pars,hand,log,res_info.md` — общий справочник по жизненному циклу приложения, CLI, парсеру, логгеру и результатам.
- `src/core/application.js` — управляет запуском, остановкой и состоянием приложения.
- `src/core/command-line.js` — реализует интерактивную командную строку помощника.
- `src/core/command-parser.js` — разбирает текстовую строку пользователя в команду и аргументы.
- `src/core/error-handler.js` — нормализует и обрабатывает ошибки компонентов приложения.
- `src/core/logger.js` — создаёт журнал приложения и управляет записью логов.
- `src/core/result.js` — предоставляет единый формат успешных результатов и ошибок.

### Точка входа
- `src/index.js` — собирает компоненты, связывает зависимости, регистрирует действия и команды, запускает приложение.
- `./Reference/Architecture/Ru_index_info.md` — подробная справка по порядку инициализации и связям компонентов.

### Знания
- `docs/Ru/Reference/Components/Knowledge/Ru_Knowled_info.md` — справка по движку знаний и формированию контекста.
- `docs/Ru/Reference/Components/Knowledge/Ru_MemoryRecall_info.md` — описывает поиск и извлечение релевантных воспоминаний.
- `src/knowledge/knowledge-context-builder.js` — собирает ограниченный контекст из знаний и памяти для дальнейшей обработки.
- `src/knowledge/knowledge-engine.js` — анализирует записи памяти и связи между ними.
- `src/knowledge/memory-recall-engine.js` — ищет и ранжирует подходящие воспоминания.
- `docs/Ru/Technical/Knowledge/Ru_KNOWLEDGE_PROVENANCE_DESIGN.md` — фиксирует текущие границы provenance, temporal validity и trust metadata без изменения схемы.
- `src/knowledge/vetted/loader.js` — загружает локальные JSON и ограниченное YAML-подмножество и проверяет схему записей.
- `src/knowledge/vetted/retrieval.js` — выполняет ограниченный лексический поиск по локальным курируемым записям.
- `src/knowledge/vetted/index.js` — экспортирует API read-only модуля vetted knowledge.
- `src/knowledge/vetted/data/PLACEHOLDER.json` — единственная тестовая заглушка; не медицинская рекомендация и не проверенный источник.
- `docs/Ru/Reference/Components/Knowledge/Ru_VettedKnowledge_info.md` — границы безопасности, структура и обязательная человеческая курация read-only модуля.
- `docs/Ru/Technical/Knowledge/Ru_FIRST_AID_MODULE_DESIGN.md` — ADR пилотного скелета и требований к лицензированию/человеческой проверке.

### Языковая модель
- `TOOL_CALLING_INTEGRATION_RU_EN.md` — описание нативного tool calling, ограниченного allowlist и CLI-подтверждений.
- `docs/Ru/Reference/Components/LLM/Ru_LLMToolRequestOrchestrator_info.md` — описывает ограниченный многоходовый цикл tool calling и CLI-подтверждений.
- `src/llm/cli-approval-bridge.js` — связывает явное подтверждение пользователя в CLI с безопасным шлюзом действий.

- `src/llm/context-manager.js` — координирует проверку размера сообщений, истории и доступного бюджета контекста.
- `Tokenizer_Lab/tekken.json` — официальный словарь Tekken v13 для Ministral 3: ранги токенов и специальные токены; runtime использует файл без Python `.venv`, SHA-256 указан в журнале калибровки.
- `src/llm/tokenizers/tekken-v13.js` — проверяет Tekken v13 vocabulary asset и выполняет диагностический подсчёт токенов для prompt preflight; точное совпадение pre-tokenizer/template с runtime Ollama ещё исследуется.
- `src/llm/conversation-session.js` — управляет текстовой сессией, ограниченной историей и временным дополнительным контекстом.
- `src/llm/index.js` — экспортирует публичные классы и интерфейсы LLM-слоя.
- `src/llm/llm-client.js` — проверяет запросы, ограничивает бюджеты ввода/вывода, выбирает провайдера и нормализует ответы и ошибки.
- `docs/Ru/Reference/Components/LLM/Ru_llm_info.md` — обзор архитектуры, границы доверия и ограничения LLM-слоя.
- `src/llm/runtime-context.js` — передаёт модели доверенные сведения о настроенном провайдере и model tag, не раскрывая секреты.
- `docs/Ru/Reference/Components/LLM/Ru_runtime-context_info.md` — описывает доверенные метаданные идентичности runtime и границы их достоверности.
- `src/llm/provider-error.js` — определяет типизированные ошибки LLM-провайдеров.
- `src/llm/provider-registry.js` — хранит зарегистрированные адаптеры и проверяет их возможности.
- `src/llm/providers/mock-provider.js` — имитирует ответы модели для повторяемых тестов без сети.
- `src/llm/providers/ollama-provider.js` — локальный адаптер Ollama chat/tool calling с loopback-only endpoint, отменой и нормализацией вызовов.
- `docs/Ru/Reference/Components/LLM/Ru_ollama-provider_info.md` — справка по ограничениям и настройке Ollama adapter.
- `src/llm/providers/openai-compatible-provider.js` — адаптер для совместимых chat-completions API с безопасной обработкой endpoint и ключей.
- `docs/Ru/Reference/Components/LLM/Ru_openai-compatible-provider_info.md` — описание настроек и ограничений OpenAI-compatible adapter.
- `src/llm/providers/http-utils.js` — ограниченное потоковое чтение HTTP-ответов.
- `src/llm/tool-approval-gate.js` — хранит предложения действий и требует явного доверенного подтверждения перед выполнением.
- `src/llm/tool-proposal-validator.js` — проверяет предложения модели по списку разрешённых инструментов и схемам действий.
- `src/llm/tool-request-orchestrator.js` — выполняет ограниченные циклы tool calling с фиксированным allowlist и обязательным подтверждением.

### Лаборатория токенизатора

- `Tokenizer_Lab/diagnose_pretokenizer_paths.py` — диагностически сравнивает варианты pre-tokenizer paths; исследовательский скрипт, не production runtime.
- `Tokenizer_Lab/diagnose_prompt_parity.py` — помогает сопоставлять rendered prompts и tokenizer counts между путями диагностики.

### Зрение
- `VISION_DESKTOP_GUIDE_RU_EN.md` — руководство по независимому Vision-сервису и безопасному просмотру рабочего стола.
- `src/vision/desktop-capture.js` — выполняет разовый разрешённый захват рабочего стола Windows с временной очисткой.
- `src/vision/index.js` — экспортирует публичные компоненты подсистемы Vision.
- `src/vision/ollama-vision-provider.js` — передаёт изображение локальной Visual-модели через Ollama.
- `src/vision/vision-provider-registry.js` — регистрирует независимые адаптеры анализа изображений.
- `src/vision/vision-service.js` — общий сервис Vision с лимитами, отменой и нормализацией результатов.
- `docs/Ru/Reference/Components/Vision/Ru_vision_info.md` — описывает архитектуру, команды и безопасность подсистемы зрения.

### Память
- `docs/Ru/Reference/Components/Memory/Ru_WorkingMemoryStore_info.md` — справка о временной рабочей памяти и её жизненном цикле.
- `src/memory/memory-store.js` — реализует постоянное хранилище записей, отношений и истории.
- `docs/Ru/Reference/Components/Memory/Ru_memory-store_info.md` — описывает формат и гарантии постоянного хранилища памяти.
- `src/memory/working-memory-store.js` — хранит временные задачи и состояния с контролем целостности.

### Безопасность
- `docs/Ru/Reference/Components/Security/Ru_permcon, man, logg_info.md` — общий справочник загрузчика разрешений, PermissionManager и журнала безопасности.
- `src/security/permission-config.js` — загружает конфигурацию выданных разрешений и проверяет её структуру.
- `src/security/permission-catalog.js` — доверенный перечень идентификаторов разрешений, допустимых в ядре.
- `docs/Ru/Reference/Components/Security/Ru_permission-catalog_info.md` — объясняет назначение каталога и порядок расширения списка разрешений.
- `src/security/permission-manager.js` — выдаёт, отзывает и проверяет разрешения с обязательным аудитом изменений.
- `src/security/security-logger.js` — записывает события безопасности в отдельный журнал.
- `docs/Ru/Technical/Security/Ru_TRUST_BOUNDARY_DESIGN.md` — ADR о доверенном host, actor/context, проверках разрешений, approval gate и ограничениях текущей аутентификации.
- `docs/Ru/Technical/Security/Ru_APPROVAL_POLICY_DESIGN.md` — ADR о host-owned read-only policy, закрытом allowlist, аудите и явном подтверждении consequential actions.
- `docs/Ru/Technical/Security/Ru_ENTRY_POINT_INVENTORY.md` — инвентаризация точек входа, permission checks, существующих тестов и открытых gaps.

## Тесты

- `testes/action-registry.test.js` — проверяет регистрацию действий, схемы, разрешения и выполнение.
- `testes/trust-boundary-bypass.test.js` — проверяет восемь сценариев отказа при попытках обхода текущих проверок доверия и разрешений.
- `testes/application.test.js` — проверяет жизненный цикл и состояние приложения.
- `testes/assistant-config.test.js` — проверяет загрузку и валидацию конфигурации помощника.
- `testes/cli-approval-bridge.test.js` — проверяет одноразовое явное подтверждение действий через CLI.
- `testes/command-line.test.js` — проверяет интерактивную командную строку.
- `testes/command-parser.test.js` — проверяет разбор команд и аргументов.
- `testes/command-registry.test.js` — проверяет регистрацию и выполнение CLI-команд с разрешениями.
- `testes/core-actions.test.js` — проверяет встроенные действия приложения.
- `testes/core-commands.test.js` — проверяет встроенные команды CLI.
- `testes/documentation-bilingual.test.js` — проверяет соответствие каталогов `docs/Ru` и `docs/En`, парность файлов с префиксами `Ru_` и `En_`, преобладание языка и размещение документации.
- `testes/error-handler.test.js` — проверяет обработку и нормализацию ошибок.
- `testes/fixtures/permissions-read-only.json` — тестовая конфигурация только с разрешениями чтения.
- `testes/integration.test.js` — проверяет совместную работу и изоляцию компонентов ядра.
- `testes/knowledge-actions.test.js` — проверяет действия, связанные с анализом знаний.
- `testes/knowledge-context-actions.test.js` — проверяет действия формирования контекста знаний.
- `testes/knowledge-context-builder.test.js` — проверяет сборку и ограничения контекста.
- `testes/knowledge-engine.test.js` — проверяет анализ знаний и отношений.
- `testes/llm-client.test.js` — проверяет контракты LLMClient, ограничения, тайм-ауты и ошибки.
- `testes/llm-config.test.js` — проверяет безопасные значения и валидацию конфигурации LLM.
- `testes/llm-conversation-session.test.js` — проверяет историю и поведение текстовой LLM-сессии.
- `testes/llm-integration.test.js` — проверяет сборку LLM-компонентов и отключённое состояние по умолчанию.
- `testes/tekken-v13-tokenizer.test.js` — проверяет целостность Tekken v13, контрольные подсчёты и Ollama prompt rendering.
- `testes/desktop-capture.test.js` — проверяет разрешения, проверку PNG, временную очистку и аудит захвата.
- `testes/ollama-vision-provider.test.js` — проверяет передачу изображений локальной Ollama Vision-модели.
- `testes/vision-config.test.js` — проверяет независимую конфигурацию Vision.
- `testes/vision-cross-provider.test.js` — подтверждает использование Visual-описания другой разговорной LLM.
- `testes/vision-service.test.js` — проверяет лимиты, отмену и тайм-аут Vision-сервиса.
- `testes/llm-provider-registry.test.js` — проверяет регистрацию и проверку возможностей провайдеров.
- `testes/ollama-provider.test.js` — проверяет локальный Ollama adapter, HTTP-контракт, отмену, ошибки и отключённое состояние.
- `testes/openai-compatible-provider.test.js` — проверяет совместимый chat API, endpoint, ключи окружения, ошибки и запрет инструментов.
- `testes/llm-tool-approval-gate.test.js` — проверяет срок действия, аудит и одноразовое подтверждение предложений.
- `testes/llm-tool-proposal-validator.test.js` — проверяет валидацию предложений модели без их исполнения.
- `testes/llm-tool-request-orchestrator.test.js` — проверяет ограниченный список инструментов и подготовку запросов.
- `testes/logger.test.js` — проверяет запись, изоляцию и сброс журналов.
- `testes/memory-actions.test.js` — проверяет действия чтения, записи, подтверждения и удаления памяти.
- `testes/memory-commands.test.js` — проверяет команды управления памятью.
- `testes/memory-history-replay.test.js` — проверяет воспроизведение истории изменений памяти.
- `testes/memory-integrity-enhanced.test.js` — проверяет расширенные гарантии целостности памяти.
- `testes/memory-integrity.test.js` — проверяет базовые механизмы проверки целостности памяти.
- `testes/memory-legacy-compatibility.test.js` — проверяет совместимость со старыми форматами памяти.
- `testes/memory-multi-instance.test.js` — проверяет безопасную работу нескольких экземпляров хранилища.
- `testes/memory-persistence-lifecycle.test.js` — проверяет сохранение, загрузку и жизненный цикл памяти.
- `testes/memory-recall-engine.test.js` — проверяет поиск и ранжирование воспоминаний.
- `testes/memory-recall-integration.test.js` — проверяет интеграцию механизма извлечения воспоминаний.
- testes/vetted-knowledge.test.js — проверяет строгую загрузку, placeholder, retrieval, источники, fail-closed и отсутствие сети.
- `testes/memory-store-cascade.test.js` — проверяет каскадные изменения в хранилище памяти.
- `testes/memory-store-deleted-relations.test.js` — проверяет обработку удалённых связей.
- `testes/memory-store-migration-relations.test.js` — проверяет миграцию структуры отношений памяти.
- `testes/memory-store-problem-entry.test.js` — проверяет обработку проблемных записей памяти.
- `testes/memory-store.test.js` — проверяет базовые операции хранилища памяти.
- `testes/memory-v3-baseline.test.js` — фиксирует базовые требования к версии MemoryStore v3.
- `testes/permission-config.test.js` — проверяет загрузку, структуру и допустимость конфигурации разрешений.
- `testes/permission-manager.test.js` — проверяет выдачу, отзыв, проверку и аудит разрешений.
- `testes/result.test.js` — проверяет единый формат результатов и ошибок.
- `testes/security-logger.test.js` — проверяет запись событий безопасности.
- `testes/working-memory-actions.test.js` — проверяет действия над рабочей памятью.
- `testes/working-memory-store.test.js` — проверяет хранение, переходы состояния и целостность рабочей памяти.

---

Обновляйте каталог при добавлении, удалении файла или изменении его назначения. Описания должны быть краткими, фактическими и равнозначными на русском и английском языках.

## Примечание о текущей проверке

GitHub Actions [Tests #924](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51778977749), Run ID `51778977749`, проверил точный HEAD `ac4becf23d2e7d762839fc7e4f7fec61a4336c39` — success. Jobs Node.js 22 на Windows и Ubuntu завершились успешно; агрегированное количество отдельных тест-кейсов по доступной сводке не заявляется. Это hosted CI, а не локальный запуск PowerShell/Ollama. Stage 4 hardening закрыт только в согласованном объёме; GUI confirmation, OS-level auth, plugin/service auth и secret vault остаются будущими задачами. Production prompt counter +2/+7 остаётся открытым. Результат #771 ниже в исторических разделах остаётся исторической контрольной точкой.

## Документация калибровки

В Tokenizer Lab зафиксированы подтверждённое различие завершающего LF, фактический выбор Tekken для Mistral 3 в Ollama, приоритеты merge-пар GGUF, проверка merge-таблицы и точное совпадение token ID в 343/343 случаях с активным runner Ollama на проверенном корпусе. Калибровка production prompt counter остаётся открытой (+2/+7); универсальное совпадение prompt/template не заявляется.

## Обновление проверки совпадения токенизатора — этап 2

Сравнивает точные prompt token ID с активным Ollama runner для четырёх калиброванных fixtures с явным System.
Сравнивает все 343 случая диагностического корпуса с endpoint /tokenize активного llama.cpp runner через нативный compatibility splitter.
Аудит закреплённых исходников Ollama/llama.cpp и результаты live runtime parity для 343 случаев.

Четыре контрольных сценария prompt совпали точно; весь корпус — 343/343 точных совпадений token ID, 0 расхождений с активной средой Ollama 0.32.6. Это закрывает только рубеж совпадения токенизации для проверенного корпуса и runtime. Рабочий токенизатор не изменён; полное совпадение шаблона chat и интеграция через приложение Kapuna_Core остаются отдельными рубежами.

## Статус калибровки prompt count

Последняя диагностика пользователя `Tokenizer_Lab/diagnose_prompt_parity.py` сравнивает Mistral Common, Karina JS и реальный `prompt_eval_count` Ollama в пяти сценариях. Два коротких теста с явным System совпадают между JS и Ollama точно (29 и 25). Для длинного System есть расхождение (JS 206, Ollama 204), для многострочного User — тоже (JS 120, Ollama 113). В fallback-сценарии только с User Ollama возвращает 563 токена, а production counter безопасно отказывает без явного System.

Сравнение с лабораторным runner по-прежнему даёт 343/343 точных совпадений token ID на диагностическом корпусе. Это отдельный рубеж проверки. Подсчёт production prompt всё ещё калибруется; не отмечайте его как завершённый.

В этом обновлении документации новые production-файлы кода не добавлялись и существующие не менялись. Источником воспроизводимых проверок остаются имеющиеся диагностические скрипты. Следующий шаг — сравнить точные байты отрендеренного шаблона и массивы token ID для двух расходящихся сценариев с явным System.


## Audio skeleton

- `src/audio/stt-service.js` — изолированный STT placeholder-сервис; не обрабатывает реальные аудиоданные и не обращается к микрофону или сети.
- `src/audio/tts-service.js` — изолированный TTS placeholder-сервис; возвращает дескриптор без аудио и не синтезирует звук.
- `src/audio/index.js` — экспортирует оба независимых сервиса.
- `docs/Ru/Technical/Audio/Ru_AUDIO_STT_TTS_DESIGN.md` — ADR о раздельных локальных STT/TTS-сервисах, согласии, приватности, лицензиях и границе runtime.
- `config/audio.template.json` — отдельный шаблон с выключенными по умолчанию аудиомодулями; runtime его не загружает.
- `testes/audio-skeleton.test.js` — проверяет placeholder-контракты, fail-closed для реальных аудиобайтов, capabilities, независимые флаги и отсутствие сетевых импортов.

Skeleton не подключён к runtime и не является реализацией STT/TTS.

## Planner

- `src/planner/plan-representation.js` — создаёт неизменяемое data-only представление плана, проверяет зависимости и формирует топологический порядок; не выполняет действия.
- `testes/planner-plan-representation.test.js` — проверяет структуру плана, статусы, зависимости, циклы, JSON-совместимость и отсутствие исполнения.
- `src/planner/plan-preview.js` — проверяет план и создаёт неизменяемый dry-run preview с детерминированным текстовым formatter; не запрашивает approval и не выполняет действия.
- `testes/planner-plan-preview.test.js` — проверяет порядок и отображение preview, неизменность плана, отсутствие исполнения и обработку некорректного ввода.

- `src/planner/plan-executor.js` — выполняет план строго последовательно через существующие ActionRegistry и approval gate; готовит одно предложение за раз, сохраняет bounded in-memory results и fail-closed останавливается при ошибках. Не поддерживает hard cancellation уже выполняющегося handler.
- `testes/planner-plan-executor.test.js` — проверяет отдельные CLI-подтверждения, последовательность, отказ, отмену, audit/permission/action failure, expiry, deadline и лимиты аргументов/результатов.
