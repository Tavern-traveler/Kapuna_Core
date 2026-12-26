# Kapuna_Core

[🇷🇺 Русский](README.md) | [🇬🇧 English](En_README.md)

## О проекте

Цель проекта — модульная основа персонального помощника с контролируемым выполнением действий, проверяемой памятью, системой знаний и возможностью подключения разных LLM-провайдеров через единый интерфейс.

Ядро должно сохранять работоспособность независимо от выбранной языковой модели. Провайдер не получает прямого доступа к памяти, разрешениям или внутренним действиям.

## Текущий статус

## 2026-12-26 — минимальная локальная Web UI

Добавлен минимальный статический браузерный интерфейс поверх начального Client API. После запуска приложения командой `npm start` откройте на том же компьютере [http://127.0.0.1:3210/](http://127.0.0.1:3210/). Сервер обслуживает UI и `/session/...` API на одном loopback origin. Session token и CSRF token хранятся только в памяти вкладки; решения по предложениям проходят через существующий approval gate. При закоммиченной конфигурации `LLM_DISABLED` сообщение не вызывает provider. Подробности и ручные проверки — в [Web Surface ADR](docs/Ru/Technical/Architecture/Ru_WEB_SURFACE_DESIGN.md). Полный API protocol и Implementation Gate остаются незавершёнными.




## 2026-12-26 — current implementation and verification checkpoint

Stage 7 is closed only within the agreed local Ollama/application-adapter scope. This does not establish remote-provider readiness, GUI readiness, production token-ID parity, or universal prompt parity.

The initial Client API /session/... subset is implemented inside the existing application process and bound to IPv4 loopback 127.0.0.1. The user locally verified real message handling through Ollama ministral-3:3b, a memory.recall proposal, approval through the existing gate, session isolation, and selected HTTP boundary checks. The full /api/v1/conversations/... protocol, SSE, idempotency, standalone Runtime Host, Web UI, and Electron client remain unimplemented. The Runtime Host / Client API Implementation Gate remains NOT PASSED.

On source HEAD 0571dec20b6d7ae96f14f09a3e9facadaee67de1, local npm test passed 791/791 and the Client API suite passed 15/15. GitHub Actions #1023 passed the Windows and Ubuntu jobs on that exact source HEAD, including test and 343-case Lab token-ID diagnostic steps. CI #1032 for the later documentation HEAD 4c6c34ebbbd669065d457703072af0f70b708387 was pending when this addendum was prepared.

The committed config/llm.json remains disabled; the working Ollama profile was temporary and stored outside the repository. See the paired Client API local verification report and Stage 7 results for evidence and limitations.

**Kapuna_Core** — независимое экспериментальное ядро персонального ИИ-помощника **Карина Хитори**.

Проект развивается отдельно от [Mukku_Core](https://github.com/Tavern-traveler/Mukku_Core). Код, настройки, память, документация и история изменений двух проектов не смешиваются.



**Обновление 2026-12-25 — CI #925:** текущая проверенная вершина `main` — `f1fb6c81541ab4f434e1086483dd232606a56572`; GitHub Actions [Tests #925](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51779551171) завершился успешно на точном HEAD. Windows и Ubuntu jobs успешны; агрегированное количество тест-кейсов не заявляется. Новые парные спецификации Runtime Host lifecycle и Client API v1 опубликованы как design-only; standalone Host, Web UI и Electron app не реализованы; initial /session API subset реализован внутри существующего приложения. Более ранняя ссылка на #924 ниже сохранена как историческая контрольная точка.



**Проверенная основа:** ядро, CLI, память, знания, LLM boundary и последовательный planner развиваются в рамках зафиксированных этапов. Stage 4 закрыт только в согласованном объёме hardening; Stage 5 завершён в согласованном начальном объёме. Stage 7 закрыт только в согласованном local Ollama/application-adapter scope, Stage 10 не завершён, подготовка Stage 13 продолжается.

**Реализация интерфейсов:**
- Записаны парные ADR для UI-agnostic runtime и ограниченного Client API. Начальный Client API /session/... subset реализован; полный /api/v1 protocol, standalone Runtime Host и клиентские adapters ещё не реализованы.
- Минимальная статическая Web UI для PC browser реализована и обслуживается Client API на том же loopback origin; Android local host остаётся будущей работой.
- Для desktop выбран Electron вместо Tauri. Electron — будущий клиент runtime через Client API, а не второй runtime. Electron app, renderer, preload и IPC не реализованы.
- Все будущие поверхности используют один runtime и тот же approval gate. Actor остаётся структурной меткой аудита/маршрутизации, а не аутентификацией.
- STT/TTS остаются отдельными будущими локальными сервисами Stage 10. Реальные речевые сервисы, захват микрофона, voice UI и голосовое подтверждение не реализованы; always-on microphone не предусматривается.

**Безопасное состояние по умолчанию:** `config/llm.json` остаётся `enabled: false`; `approvalPolicy.readOnlyAutoApprove` — `enabled: false`, `actions: []`; audio template и STT/TTS выключены. Удалённый и multi-user доступ не разрешается до отдельной реализации и проверки OS-level authentication, secret vault, TLS и rate limiting.

**Последняя проверенная CI-контрольная точка:** `ac4becf23d2e7d762839fc7e4f7fec61a4336c39`, GitHub Actions [Tests #924](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51778977749), Run ID `51778977749` — success на точном HEAD. Jobs Node.js 22 на Windows и Ubuntu завершились успешно. Доступная сводка не даёт оснований заявлять агрегированное количество отдельных тест-кейсов. Это GitHub-hosted CI, не локальный запуск PowerShell.

### Stage 13 — аудит публичной подготовки

Read-only аудит F-01–F-06 документально закрыт с принятыми рисками; это не разрешение на выпуск. Среди явно сохранённых ограничений: исторические абсолютные пути в Git-истории; отсутствие тегов на момент сканирования (при появлении тегов требуется повторная проверка); pattern scan не доказывает отсутствие неизвестных форматов секретов; просмотр top-30 blobs был выборкой, а не побайтным аудитом всей истории. Подробности и точный scope отражены в checkpoint manifest и changelog.

## Свободный проект и лицензия

Kapuna_Core распространяется по лицензии [Apache License 2.0](LICENSE.txt). Ядро можно бесплатно использовать, развёртывать самостоятельно, изучать, изменять и распространять при соблюдении условий лицензии и сохранении необходимых уведомлений. Для использования проекта не требуются платная подписка, обязательный облачный аккаунт или покупка доступа к функциям.

Сторонние модели, API, хостинг, вычислительные ресурсы и дополнительные сервисы могут иметь собственные лицензии, ограничения и расходы. Они не являются обязательной частью Kapuna_Core. Перед подключением пользователь должен видеть, какие данные передаются и кому.

Авторство и уведомления описаны в [NOTICE.md](NOTICE.md). Подробные правила свободного использования, конфиденциальности и сторонних компонентов: [PUBLIC_PROJECT_POLICY.md](docs/Ru/Policies/Ru_PUBLIC_PROJECT_POLICY.md).

## Начало работы

См. [руководство для начинающих](docs/Ru/Guides/Ru_GETTING_STARTED.md). Оно объясняет требования, установку зависимостей, запуск тестов и безопасный старт.

## Безопасность и сообщество

- [Правила безопасного использования](SAFETY.md)
- [Кодекс сообщества](docs/Ru/Policies/Ru_CODE_OF_CONDUCT.md)
- [Руководство для участников](docs/Ru/Policies/Ru_CONTRIBUTING.md)
- [Политика безопасности и сообщения об уязвимостях](SECURITY.md)
- [Конфигурация и работа с секретами](docs/Ru/Reference/Configuration/Ru_README.md)
- [Порядок внесения вкладов и DCO](docs/Ru/Ru_CONTRIBUTOR_DCO.md)
- [Политика участия несовершеннолетних](docs/Ru/Ru_MINOR_CONTRIBUTORS_POLICY.md)

Проект пока экспериментальный и **не предназначен для самостоятельного использования детьми**. Это ограничение относится к использованию самого помощника, а не к ценности вклада молодых участников: участие несовершеннолетних в разработке регулируется отдельной [политикой участия](docs/Ru/Ru_MINOR_CONTRIBUTORS_POLICY.md) и правилами платформы.

Проект экспериментальный и **не предназначен для самостоятельного использования детьми**. Детский режим не реализован и не прошёл отдельную проверку безопасности. Участие несовершеннолетних в разработке регулируется отдельной политикой. Пожилые люди и ветераны входят в предполагаемую аудиторию будущих доступных режимов, но специальные интерфейсы пока не реализованы и не оценены с пользователями. Помощник не заменяет медицинскую, юридическую, финансовую или экстренную профессиональную поддержку.

## Документация

### Русская версия

- [Статус проекта](docs/Ru/Ru_PROJECT_STATUS.md)
- [План развития](PROJECT_ROADMAP.md)
- [Архитектура runtime и поверхностей](docs/Ru/Technical/Architecture/Ru_UI_AGNOSTIC_RUNTIME_DESIGN.md)
- [Client API / host boundary ADR](docs/Ru/Technical/Architecture/Ru_CLIENT_API_HOST_BOUNDARY_DESIGN.md)
- [Client API v1 protocol specification](docs/Ru/Technical/Architecture/Ru_CLIENT_API_PROTOCOL_SPEC.md)
- [Runtime Host lifecycle ADR](docs/Ru/Technical/Architecture/Ru_RUNTIME_HOST_LIFECYCLE_DESIGN.md)
- [Локальная web-поверхность](docs/Ru/Technical/Architecture/Ru_WEB_SURFACE_DESIGN.md)
- [Desktop-поверхность Electron](docs/Ru/Technical/Architecture/Ru_ELECTRON_DESKTOP_SURFACE_DESIGN.md)
- [STT/TTS design ADR](docs/Ru/Technical/Audio/Ru_AUDIO_STT_TTS_DESIGN.md)
- [Trust boundary и approval policy](docs/Ru/Technical/Security/Ru_TRUST_BOUNDARY_DESIGN.md)
- [Полный указатель документации](docs/Ru/Ru_REPOSITORY_FILE_INDEX.md)
- [Руководство по началу работы](docs/Ru/Guides/Ru_GETTING_STARTED.md)
- [Доступность и помощь пользователям](docs/Ru/Guides/Ru_ACCESSIBILITY_AND_ASSISTIVE_USE.md)
- [Политики проекта и правила сообщества](docs/Ru/Policies/Ru_PUBLIC_PROJECT_POLICY.md)
- [Правила поведения помощника](docs/Ru/Policies/Ru_ASSISTANT_BEHAVIOUR_GUIDELINES.md)
- [Стандарт документации](docs/Ru/Policies/Ru_DOCUMENTATION_STANDARD.md)
- [Справочники конфигурации](docs/Ru/Reference/Configuration/Ru_README.md)
- [Архитектура и справочники компонентов](docs/Ru/Reference/Architecture/Ru_index_info.md)
- [Справочник постоянной памяти](docs/Ru/Reference/Components/Memory/Ru_memory-store_info.md)
- [Справочник краткосрочной рабочей памяти](docs/Ru/Reference/Components/Memory/Ru_WorkingMemoryStore_info.md)
- [Резервное копирование, восстановление и миграция памяти](docs/Ru/Guides/Ru_MEMORY_BACKUP_RESTORE.md)
- [Прогресс Stage 2 — MemoryStore](docs/Ru/Technical/Memory/Ru_STAGE2_MEMORY_PROGRESS.md)
- [Журнал калибровки Tokenizer Lab](docs/Ru/Tokenizer_Lab/Ru_CALIBRATION_LOG.md)
- [Исследование исходников Tokenizer Lab](docs/Ru/Tokenizer_Lab/Ru_STAGE2_SOURCE_FINDINGS.md)

### English version

See [the English documentation index](docs/En/En_REPOSITORY_FILE_INDEX.md).

## Связанный проект

[Mukku_Core — ядро Микки Хитори](https://github.com/Tavern-traveler/Mukku_Core)
