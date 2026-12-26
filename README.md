# Kapuna_Core

[🇷🇺 Русский](README.md) | [🇬🇧 English](En_README.md)

## О проекте

Цель проекта — модульная основа персонального помощника с контролируемым выполнением действий, проверяемой памятью, системой знаний и возможностью подключения разных LLM-провайдеров через единый интерфейс.

Ядро должно сохранять работоспособность независимо от выбранной языковой модели. Провайдер не получает прямого доступа к памяти, разрешениям или внутренним действиям.

## Последние изменения

### 2026-12-26 — минимальная локальная Web UI

Добавлен статический браузерный интерфейс поверх начального Client API. Запуск: `npm start`; адрес на том же компьютере: [http://127.0.0.1:3210/](http://127.0.0.1:3210/). UI и `/session/...` API обслуживаются на одном loopback origin. Session token и CSRF token хранятся только в памяти вкладки; подтверждение предложений использует существующий approval gate.

Ручная проверка в локальном браузере пройдена: загрузка и создание сессии, обновление статуса, UTF-8-счётчик и блокировка отправки свыше 16 КиБ, отправка при отключённой LLM, закрытие и повторное подключение сессии, обновление пустого списка предложений. Реальная LLM при этой проверке не вызывалась.

CI [#1045](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51932412437) проверил точный HEAD `e90e4ef00118111a1d0b22eef79ce80f6291420f`: Windows и Ubuntu — по 793/793 теста, 0 ошибок; Lab token-ID parity — 343/343 на обеих платформах.

### Текущие границы

Реализован только начальный Client API `/session/...` и минимальная локальная Web UI. Полный `/api/v1/conversations/...` protocol, SSE, idempotency и standalone Runtime Host ещё не реализованы. Runtime Host / Client API Implementation Gate остаётся **NOT PASSED**.

Закоммиченная `config/llm.json` остаётся отключённой (`enabled: false`). Web UI не включает удалённый или multi-user доступ. Подробные архитектурные решения, ограничения и результаты проверок приведены в [Web Surface ADR](docs/Ru/Technical/Architecture/Ru_WEB_SURFACE_DESIGN.md) и [статусе проекта](docs/Ru/Ru_PROJECT_STATUS.md).

Kapuna_Core развивается отдельно от [Mukku_Core](https://github.com/Tavern-traveler/Mukku_Core): код, настройки, память, документация и история изменений этих проектов не смешиваются.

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

Проект пока экспериментальный и **не предназначен для самостоятельного использования детьми**. Детский режим не реализован и не прошёл отдельную проверку безопасности. Это ограничение относится к использованию помощника, а не к ценности вклада молодых участников: участие несовершеннолетних в разработке регулируется отдельной [политикой участия](docs/Ru/Ru_MINOR_CONTRIBUTORS_POLICY.md) и правилами платформы. Пожилые люди и ветераны входят в предполагаемую аудиторию будущих доступных режимов, но специальные интерфейсы пока не реализованы и не оценены с пользователями. Помощник не заменяет медицинскую, юридическую, финансовую или экстренную профессиональную поддержку.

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
