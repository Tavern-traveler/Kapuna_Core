# Kapuna_Core

[🇷🇺 Русский](README.md) | [🇬🇧 English](En_README.md)

**Kapuna_Core** — независимое экспериментальное ядро персонального ИИ-помощника **Карина Хитори**.

Проект развивается отдельно от [Mukku_Core](https://github.com/Tavern-traveler/Mukku_Core). Код, настройки, память, документация и история изменений двух проектов не смешиваются.

## О проекте

Цель проекта — модульная основа персонального помощника с контролируемым выполнением действий, проверяемой памятью, системой знаний и возможностью подключения разных LLM-провайдеров через единый интерфейс.

Ядро должно сохранять работоспособность независимо от выбранной языковой модели. Провайдер не получает прямого доступа к памяти, разрешениям или внутренним действиям.

## Текущий статус

- Базовые компоненты приложения, команды и действия реализованы.
- MemoryStore v4 поддерживает проверяемую историю, baseline, совместимость с legacy-форматами и защиту от молчаливой перезаписи при конкурирующих процессах. WorkingMemoryStore отдельно хранит краткосрочные задачи, обещания и напоминания.
- KnowledgeEngine и KnowledgeContextBuilder формируют контекст с разделением подтверждённых и неподтверждённых сведений, источниками и противоречиями.
- ActionRegistry и PermissionManager контролируют выполнение действий; каталог разрешений ограничивает допустимые идентификаторы.
- Реализована provider-independent LLM boundary, локальный Mock adapter, Ollama adapter и OpenAI-compatible adapter. Оба сетевых адаптера передают native tool calls, если выбранная модель/сервер поддерживает эту возможность; все вызовы проходят проверку и обязательное CLI-подтверждение.
- В запрос модели добавляются доверенные сведения о настроенном провайдере и model tag; разработчик и архитектура не выдумываются по имени адаптера.
- Все адаптеры регистрируются без сетевого обращения. Стандартная `config/llm.json` оставляет LLM и реальные провайдеры выключенными. Реализованы независимый Vision-сервис с локальным Ollama image adapter и одноразовый захват рабочего стола Windows; визуальное описание может использовать активная разговорная LLM как недоверенный временный контекст. `ContextManager` подключён к обычному диалогу и tool-request пути. Добавлен Tekken v13 tokenizer counter для диагностического preflight. Отдельная лабораторная реализация прошла 343/343 exact token-ID comparison против активного Ollama 0.32.6 runner на проверенном корпусе; production prompt counter всё ещё расходится на +2 для длинного System и +7 для многострочного User. Полная parity произвольных prompt/template путей не заявляется. Streaming и embeddings не реализованы; поддержка tool calling зависит от конкретной модели и сервера.
- Вызовы инструментов модели проходят проверку и остаются предложениями. Для выполнения требуется отдельное явное подтверждение пользователя.
- Этап 1 (идентичность, жизненный цикл приложения и основа безопасности) закрыт в рамках текущего объёма реализации. Его коммит кода и тестов `48cec0783b1769e3581d14b4b9b8a80135c44cd1` прошёл GitHub Actions Tests #438: **660/660 на Windows и 660/660 на Ubuntu**, 0 ошибок и 0 пропусков. Проверены ожидание logger.flush() при остановке приложения и контролируемое восстановление MemoryStore после прерывания до rename. Устаревшие/неизвестные блокировки остаются fail-closed и не удаляются автоматически.
- Последний CI-проверенный документационный HEAD до этого обновления `f5d3fc2f6bc2ab664c3d59814f8f4299a4209fe5` прошёл GitHub Actions [Tests #491](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51258238886): **664/664 на Windows и 664/664 на Ubuntu**, 0 ошибок и 0 пропусков. Это серверный CI, а не локальный запуск PowerShell.

**Локальный Ollama-профиль использовался для пользовательских испытаний.** Для дальнейшей диагностики выбрана `ministral-3:3b`, Qwen3 остаётся резервной; прямые tool-call и ручной round-trip через Ollama проверены пользователем, но live-проверка адаптера внутри Kapuna_Core ещё предстоит. Экспериментальный `config/llm.ollama.json` может включать выбранную модель явно; штатный `config/llm.json` по-прежнему оставляет общий `enabled: false`. Команда `статус` показывает конфигурацию и возможности адаптера, но не проверяет live-соединение и не доказывает поддержку tool calling конкретной моделью.

## Свободный проект и лицензия

Kapuna_Core распространяется по лицензии [Apache License 2.0](LICENSE.txt). Ядро можно бесплатно использовать, развёртывать самостоятельно, изучать, изменять и распространять при соблюдении условий лицензии и сохранении необходимых уведомлений. Для использования проекта не требуются платная подписка, обязательный облачный аккаунт или покупка доступа к функциям.

Сторонние модели, API, хостинг, вычислительные ресурсы и дополнительные сервисы могут иметь собственные лицензии, ограничения и расходы. Они не являются обязательной частью Kapuna_Core. Перед подключением пользователь должен видеть, какие данные передаются и кому.

Авторство и уведомления описаны в [NOTICE.md](NOTICE.md). Подробные правила свободного использования, конфиденциальности и сторонних компонентов: [PUBLIC_PROJECT_POLICY.md](PUBLIC_PROJECT_POLICY.md).

## Начало работы

См. [руководство для начинающих](GETTING_STARTED.md). Оно объясняет требования, установку зависимостей, запуск тестов и безопасный старт.

## Безопасность и сообщество

- [Правила безопасного использования](SAFETY.md)
- [Кодекс сообщества](CODE_OF_CONDUCT.md)
- [Руководство для участников](CONTRIBUTING.md)
- [Политика безопасности и сообщения об уязвимостях](SECURITY.md)
- [Конфигурация и работа с секретами](config/README.md)
- [Порядок внесения вкладов и DCO](CONTRIBUTOR_DCO_RU_EN.md)
- [Политика участия несовершеннолетних](MINOR_CONTRIBUTORS_POLICY_RU_EN.md)

Проект пока экспериментальный и **не предназначен для самостоятельного использования детьми**. Это ограничение относится к использованию самого помощника, а не к ценности вклада молодых участников: участие несовершеннолетних в разработке регулируется отдельной [политикой участия](MINOR_CONTRIBUTORS_POLICY_RU_EN.md) и правилами платформы.

Проект экспериментальный и **не предназначен для самостоятельного использования детьми**. Детский режим не реализован и не прошёл отдельную проверку безопасности. Участие несовершеннолетних в разработке регулируется отдельной политикой. Пожилые люди и ветераны входят в предполагаемую аудиторию будущих доступных режимов, но специальные интерфейсы пока не реализованы и не оценены с пользователями. Помощник не заменяет медицинскую, юридическую, финансовую или экстренную профессиональную поддержку.

## Документация

### Русская версия

- [CHANGELOG PREP](docs/Ru/CHANGELOG_PREP.md)
- [COMMANDS REFERENCE](docs/Ru/COMMANDS_REFERENCE.md)
- [COMMUNITY CHARTER](docs/Ru/COMMUNITY_CHARTER.md)
- [CONTEXT MANAGER](docs/Ru/CONTEXT_MANAGER.md)
- [CONTRIBUTOR DCO](docs/Ru/CONTRIBUTOR_DCO.md)
- [FOC THHO OVERVIEW](docs/Ru/FOC_THHO_OVERVIEW.md)
- [LICENSING POLICY](docs/Ru/LICENSING_POLICY.md)
- [LLM OLLAMA SETUP](docs/Ru/LLM_OLLAMA_SETUP.md)
- [LLM PROVIDER GUIDE](docs/Ru/LLM_PROVIDER_GUIDE.md)
- [LLM PROVIDER MATRIX](docs/Ru/LLM_PROVIDER_MATRIX.md)
- [LLM READINESS REPORT](docs/Ru/LLM_READINESS_REPORT.md)
- [MINOR CONTRIBUTORS POLICY](docs/Ru/MINOR_CONTRIBUTORS_POLICY.md)
- [NAME BRAND POLICY](docs/Ru/NAME_BRAND_POLICY.md)
- [PATCH README](docs/Ru/PATCH_README.md)
- [PREPARATION STATUS UPDATE](docs/Ru/PREPARATION_STATUS_UPDATE.md)
- [PROJECT STATUS](docs/Ru/PROJECT_STATUS.md)
- [RELEASE AND SECURITY PROCESS](docs/Ru/RELEASE_AND_SECURITY_PROCESS.md)
- [REPOSITORY AUDIT](docs/Ru/REPOSITORY_AUDIT.md)
- [REPOSITORY FILE INDEX](docs/Ru/REPOSITORY_FILE_INDEX.md)
- [THIRD PARTY MATERIALS POLICY](docs/Ru/THIRD_PARTY_MATERIALS_POLICY.md)
- [TOOL CALLING INTEGRATION](docs/Ru/TOOL_CALLING_INTEGRATION.md)
- [Tokenizer Lab/STAGE2 SOURCE FINDINGS](docs/Ru/Tokenizer_Lab/Ru_STAGE2_SOURCE_FINDINGS.md)
- [VISION DESKTOP GUIDE](docs/Ru/VISION_DESKTOP_GUIDE.md)

### English version

- [CHANGELOG PREP](docs/En/CHANGELOG_PREP.md)
- [COMMANDS REFERENCE](docs/En/COMMANDS_REFERENCE.md)
- [COMMUNITY CHARTER](docs/En/COMMUNITY_CHARTER.md)
- [CONTEXT MANAGER](docs/En/CONTEXT_MANAGER.md)
- [CONTRIBUTOR DCO](docs/En/CONTRIBUTOR_DCO.md)
- [FOC THHO OVERVIEW](docs/En/FOC_THHO_OVERVIEW.md)
- [LICENSING POLICY](docs/En/LICENSING_POLICY.md)
- [LLM OLLAMA SETUP](docs/En/LLM_OLLAMA_SETUP.md)
- [LLM PROVIDER GUIDE](docs/En/LLM_PROVIDER_GUIDE.md)
- [LLM PROVIDER MATRIX](docs/En/LLM_PROVIDER_MATRIX.md)
- [LLM READINESS REPORT](docs/En/LLM_READINESS_REPORT.md)
- [MINOR CONTRIBUTORS POLICY](docs/En/MINOR_CONTRIBUTORS_POLICY.md)
- [NAME BRAND POLICY](docs/En/NAME_BRAND_POLICY.md)
- [PATCH README](docs/En/PATCH_README.md)
- [PREPARATION STATUS UPDATE](docs/En/PREPARATION_STATUS_UPDATE.md)
- [PROJECT STATUS](docs/En/PROJECT_STATUS.md)
- [RELEASE AND SECURITY PROCESS](docs/En/RELEASE_AND_SECURITY_PROCESS.md)
- [REPOSITORY AUDIT](docs/En/REPOSITORY_AUDIT.md)
- [REPOSITORY FILE INDEX](docs/En/REPOSITORY_FILE_INDEX.md)
- [THIRD PARTY MATERIALS POLICY](docs/En/THIRD_PARTY_MATERIALS_POLICY.md)
- [TOOL CALLING INTEGRATION](docs/En/TOOL_CALLING_INTEGRATION.md)
- [Tokenizer Lab/STAGE2 SOURCE FINDINGS](docs/En/Tokenizer_Lab/STAGE2_SOURCE_FINDINGS.md)
- [VISION DESKTOP GUIDE](docs/En/VISION_DESKTOP_GUIDE.md)

## Связанный проект

[Mukku_Core — ядро Микки Хитори](https://github.com/Tavern-traveler/Mukku_Core)
