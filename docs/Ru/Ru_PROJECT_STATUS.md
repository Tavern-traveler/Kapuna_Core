## 2026-12-26 — Web UI manual browser smoke test completed

Локальная ручная проверка выполнена пользователем в Windows/PowerShell и браузере против Host на `127.0.0.1:3210` после fast-forward sync до HEAD `3fd8427f6ee784d51960fb8e9081f5fd2bf0bd88`.

- Открытие статической страницы и bootstrap новой временной сессии: PASS; интерфейс показал подключение к локальному Host и сроки session/conversation.
- Ручное обновление статуса: PASS.
- UTF-8 counter: тестовая строка `Привет, Карина! ❄️` отображалась как 26 байт.
- Ограничение отправки: при 27048/16384 байт кнопка «Отправить» была отключена. Поле ввода само по себе не обрезает текст; ограничивается именно отправка.
- Отправка обычного сообщения при отключённой committed LLM-конфигурации: Host вернул ожидаемое `LLM_DISABLED`; реальная модель не вызывалась.
- Закрытие сессии: PASS; UI показал «Сессия закрыта на Host», а действия, требующие активной сессии, стали недоступны.
- Повторное подключение: PASS; активная кнопка «Повторить подключение» создала новую временную сессию, интерфейс снова показал «Подключено к локальному Host».
- Обновление списка предложений после reconnect: PASS; список корректно показал «Ожидающих предложений нет». Искусственные proposals не создавались.

Ручной smoke scope завершён для перечисленного локального сценария. Это не проверка реального LLM, approve/reject с живым proposal, всех ошибок/границ HTTP или полного Client API. Проверка не расширяет endpoints и не закрывает Runtime Host / Client API Implementation Gate. Electron и Client API следующий этап не начинались в рамках этого smoke test; Implementation Gate остаётся **NOT PASSED**.

## 2026-12-26 — CI exact-head confirmation #1044

GitHub Actions [Tests #1044](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51926012647), Run ID `51926012647`, verified exact HEAD `3fd8427f6ee784d51960fb8e9081f5fd2bf0bd88`: success. Windows and Ubuntu: **793/793**, 0 failures, 0 skipped on each platform; Lab token-ID parity **343/343** on both. Windows memory-storage replacement passed; the corresponding Windows-only step was skipped on Ubuntu as expected. This CI verifies the preceding documentation HEAD, not the subsequent documentation-only update.

# Статус проекта

## 2026-12-26 — Web UI base-scope CI checkpoint

Базовые улучшения loopback Web UI находятся в `src/client-api/web/` и ограничены существующим `/session/...` subset. Точный HEAD `0e9370d6cf7f3f10df1ea705df83a9c19c7de7be` прошёл GitHub Actions [Tests #1043](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51925737795), Run ID `51925737795`: Windows **793/793**, Ubuntu **793/793**, ошибок 0 и пропусков 0 на каждой платформе; Lab token-ID parity **343/343** на обеих. Проверка Memory Storage прошла на Windows; Windows-only шаг на Ubuntu пропущен ожидаемо.

UI включает ручное повторное подключение и обновление статуса, UTF-8 лимит 16 KiB, защиту от повторного решения proposal, same-origin запросы и безопасную обработку ошибок. Ручная smoke-проверка в реальном браузере ещё не выполнена. Полный `/api/v1/conversations/...`, SSE, idempotency, history pagination, request resources/cancellation, standalone Runtime Host, Electron и Android не входят в этот этап. После приёмки Web UI следующим этапом будет Client API; Implementation Gate остаётся NOT PASSED.


## 2026-12-26 — контрольная точка после аудита остальной документации

Точная CI-контрольная точка документации: HEAD f66f3a572897a4b0a0f6b682f6a1f9656fb5584d, GitHub Actions Tests #1037 (Run ID 51919767822) — success. Windows и Ubuntu jobs завершились успешно; тестовые шаги и Lab token-ID diagnostic 343-case прошли на обеих платформах. Windows memory-storage replacement check прошёл; Ubuntu пропустила Windows-only шаг. Агрегированное количество отдельных тест-кейсов не заявляется.

Проверенная исходная база runtime для live Client API: 0571dec20b6d7ae96f14f09a3e9facadaee67de1; GitHub Actions #1023 на этой базе также прошёл на Windows и Ubuntu. Локально на source HEAD пользователь подтвердил 791/791 npm tests и 15/15 Client API tests.

Stage 7 закрыт только в согласованном local Ollama/application-adapter scope. Начальный Client API /session/... subset реализован внутри существующего процесса приложения и проверен на реальном Ollama ministral-3:3b; полный /api/v1, SSE, idempotency, standalone Runtime Host, Web и Electron остаются не реализованы. Полный Runtime Host / Client API Implementation Gate остаётся NOT PASSED.

Текущее дерево содержит 194 Markdown-файла: 93 RU и 93 EN, все 93 пары совпадают по относительному пути, плюс 8 корневых файлов. Изменения этого sync — документационные; source, tests, config и workflows не менялись.


## 2026-12-26 — актуальная контрольная точка после локальной проверки Client API

Source baseline для локальных runtime-проверок: 0571dec20b6d7ae96f14f09a3e9facadaee67de1; последующие изменения в этой синхронизации документационные. Дерево содержит 194 Markdown-файла: 93 в docs/Ru, 93 в docs/En (все 93 пары совпадают по относительному пути) и 8 в корне репозитория.

Точная проверка исходников: source HEAD 0571dec20b6d7ae96f14f09a3e9facadaee67de1; GitHub Actions Tests #1023, Run ID 51914654538, завершился успешно: Windows и Ubuntu jobs, тестовые шаги и Lab token-ID diagnostic 343-case прошли. Это CI исходного HEAD, а не полного Client API acceptance. Локально на этом source HEAD пользователь подтвердил npm test 791/791 и testes/client-api.test.js 15/15.

Stage 7 закрыт только в согласованном local Ollama/application-adapter scope. Это не означает remote-provider, GUI, production token-ID или universal prompt parity.

Client API: начальный loopback /session/... subset реализован в существующем процессе приложения. Проверены реальный message path через Ollama ministral-3:3b, proposal memory.recall, approve через общий gate, reject, session isolation, закрытие/отзыв сессии, Host/Origin checks, body/content-type/JSON validation, query-token rejection, read rate limit и session capacity. Набор не доказывает готовность полного протокола.

Открыты: message rate 10/min; header/URL/JSON-depth/response-byte limits; raw capture для необъяснённого HTTP 502; continuation, возвращающий новые proposals (пока только source-review candidate); полный /api/v1/conversations/..., SSE/reconnect, idempotency, полный LIF/CAP/LCK acceptance, самостоятельный Runtime Host, Web и Electron. Implementation Gate остаётся NOT PASSED.

CI #1032 для текущего документационного HEAD 4c6c34e... был pending на момент этой записи. Закоммиченный config/llm.json не менялся и остаётся enabled:false; рабочий Ollama profile находился вне репозитория. Исторические контрольные точки ниже сохранены.

## 2026-12-25 — поправка инвентаризации Markdown

Уточнение подсчёта: в `docs/Ru` и `docs/En` находится 164 Markdown-файла — 82 RU и 82 EN; все 82 пары совпадают по относительному пути и имени после снятия языкового префикса. В корне репозитория обнаружено 7 Markdown-файлов, поэтому общий проверенный объём — **171 Markdown-файл**, а не 172. Предыдущая запись с числом 8 корневых файлов содержала арифметическую ошибку; исторические контрольные точки и результаты CI не меняются.

## 2026-12-25 — новая контрольная точка документации и архитектуры

**Текущий проверенный HEAD:** `f1fb6c81541ab4f434e1086483dd232606a56572`, ветка `main`. GitHub Actions [Tests #925](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51779551171), Run ID `51779551171`, завершился успешно на точном HEAD. Jobs Node.js 22 на Windows и Ubuntu успешны; шаги тестов и лабораторной проверки token ID 343-case прошли на обеих платформах. Windows memory-storage replacement check прошёл; Ubuntu пропустила Windows-only проверку. Агрегированное количество отдельных тест-кейсов не заявляется. Информационная native compatibility-regex диагностика не является production token-ID parity.

Парные ADR жизненного цикла Runtime Host и спецификация Client API v1 теперь дополняют ранее принятые решения о host boundary, Web и Electron. Это design-only документы: Runtime Host, Conversation Service/session registry, Client API server, SSE transport, Web UI и Electron app не реализованы. Целевой порядок остаётся таким: безопасный запуск единого Host → Conversation Service и Client API → локальная Web UI → Electron-клиент через тот же API.

Дерево `docs/Ru` и `docs/En` содержит 164 Markdown-файла: 82 RU и 82 EN, образующие 82 пары по относительным путям. Вместе с 8 корневыми Markdown-файлами проверенное дерево содержит 172 Markdown-файла.

Статусы этапов не переопределяются этой записью: Stage 4 закрыт только в согласованном scope hardening; Stage 5 завершён в согласованном начальном объёме; Stage 7 остаётся открытым; Stage 10 не завершён; Stage 13 продолжается. Закоммиченная конфигурация LLM остаётся выключенной; approval policy и audio template остаются выключенными.

*Эта запись является новой контрольной точкой и не переписывает исторические результаты и старые контрольные точки ниже.*


**Контрольная точка документации:** 25.12.2026. Ветка — GitHub `main`. **Последняя проверенная CI-контрольная точка:** `ac4becf23d2e7d762839fc7e4f7fec61a4336c39`, GitHub Actions [Tests #924](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51778977749), Run ID `51778977749` — success на точном HEAD. Jobs Node.js 22 на Windows и Ubuntu завершились успешно. Доступная сводка не даёт оснований заявлять агрегированное количество отдельных тест-кейсов. Это GitHub-hosted CI, не локальный запуск PowerShell.

### Архитектура поверхностей — только design-only ADR

Записаны парные ADR UI-agnostic runtime, границы Client API, локальной web-поверхности и Electron. Архитектурный пакет дополнен отдельными проектными документами [Runtime Host](Technical/Architecture/Ru_RUNTIME_HOST_LIFECYCLE_DESIGN.md) и [протокола Client API v1](Technical/Architecture/Ru_CLIENT_API_PROTOCOL_SPEC.md). Они определяют единый процесс Host, API на HTTP/JSON, события SSE, жизненный цикл запросов, безопасные проекции предложений и общий путь подтверждения. Runtime Host, сервис диалогов и реестр сессий, сервер и конечные точки Client API, Web server/UI, Electron app/renderer/preload/IPC и средство запуска Host не реализованы. Порядок реализации: жизненный цикл Host и безопасное подключение → сервис диалогов и адаптер Client API → минимальный Web-интерфейс → клиент Electron. Все поверхности остаются клиентами одного runtime и одного approval gate; actor — структурная метка, не аутентификация.

STT/TTS остаются отдельными локальными сервисами по Stage 10 ADR. Сейчас есть только placeholder-контракты/skeleton; реальные STT/TTS, захват микрофона, voice UI и голосовое подтверждение не реализованы. Always-on microphone не предусматривается. OS-level authentication, secret vault и TLS не реализованы; remote/multi-user доступ отложен.

### Stage 13 — статус аудита публичной подготовки

Read-only аудит F-01–F-06 записан как закрытый с принятыми рисками, но это не разрешение на публичный выпуск. Сохраняются оговорки: исторические абсолютные пути в Git-истории; отсутствие тегов на момент сканирования (повторить проверку при создании тегов); pattern scan не доказывает отсутствие неизвестных форматов секретов; top-30 blob review был выборкой, а не побайтной проверкой всей истории.

### Stage 7 — локальный smoke test пройден; полный этап остаётся открытым

Контролируемый локальный smoke test через CLI/application adapter прошёл на Ollama 0.32.6 с `ministral-3:3b`: проверены запуск, обычный диалог, read-only `memory.recall` с явным подтверждением, отклонение предложения и timeout с восстановлением CLI. Это ограниченный локальный smoke test, не benchmark и не подтверждение полной интеграции. Stage 7 остаётся открытым: remote provider и GUI confirmation не тестировались; отмена in-flight запроса через AbortSignal и отмена HTTP на стороне provider не доказаны; полный цикл write-proposal с реальным provider не проверен. Lab token-ID parity `343/343` — отдельный результат; production token-ID parity и универсальная prompt parity не заявляются. `config/llm.json` остаётся `enabled: false`; approval policy и audio template остаются выключенными.

### Stage 4 — результат hardening в согласованном объёме

Согласованный объём hardening Stage 4 закрыт: опубликованы парные ADR о границе доверия и approval policy, инвентаризация точек входа и восемь bypass regression-тестов. Исторические CI #770 и #771 прошли на точных HEAD; последняя документационная контрольная точка до текущей синхронизации подтверждена CI #913; Electron ADR добавляет только проектирование будущей desktop-поверхности, GUI confirmation ещё не реализовано. Проверка кода и восемь новых тестов не выявили реального обхода permission/approval gate. Отложенные компоненты ниже остаются нереализованными и не входят в закрытый scope.

Остаются будущими задачами: GUI-подтверждение значимых действий, OS-level authentication и доверенный principal, аутентификация/авторизация будущих plugin/service entry points, secret vault. `actor`/`context` — структурная метка, а не аутентификация. На четырёх фиксированных prompt fixtures production prompt counts совпали с Ollama (29/25/204/113); универсальная prompt parity не заявляется. Production token-ID parity не заявляется. `config/llm.json` остаётся `enabled: false`.

### 1. Идентичность и назначение проекта

Kapuna_Core — независимое экспериментальное ядро персонального помощника Карины Хитори. Оно развивается отдельно от Mukku_Core: исходный код, конфигурация, память, документация и история изменений не должны смешиваться. Проект создаётся на JavaScript/Node.js. Текущая цель — завершить основу без реальной LLM и обеспечить безопасные границы до её подключения.

### 2. Проверки и подтверждённые результаты

- Проверенная база runtime/исходников/тестов ff718147f4c3ed909dc1562c19133a7e0d12c94c прошла GitHub Actions Tests #421: 657/657 тестов на Windows и Ubuntu, без ошибок и пропусков. Это историческая проверка указанной базы.
- Более поздняя проверка Stage 1 — Tests #438 — прошла на обеих ОС с результатом 660/660.
- CI использует Node.js 22, устанавливает зависимости через npm ci, компилирует нативный C++ regex-harness, проверяет синтаксис выбранных Python-диагностик, запускает полный набор Node.js-тестов и сравнение 343 случаев исходного Tekken pattern с Mistral Common.
- Проверка 343 случаев в CI использует Mistral Common. Отдельный локальный запуск пользователя сравнил лабораторную реализацию непосредственно с активным llama.cpp runner Ollama 0.32.6 и дал 343/343 точных совпадений. Это локальный результат, а не тест Ollama внутри CI.
- SHA-256 Tekken asset: 600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843.
- SHA-256 merge-таблицы: 7663c1c25db059ed473ab21d85ba53f3df50c48747296737990f0cfabe58ae30.
- Production prompt counter совпадает с Ollama на двух коротких сценариях с явным System: 29 и 25 токенов. На длинном System JS выдаёт 206 против 204 у Ollama (+2); на многострочном User — 120 против 113 (+7). Для User-only fallback production counter безопасно отказывает в подсчёте, а Ollama сообщает 563.
- Проверенная локальная среда: Ollama 0.32.6, ministral-3:3b, num_ctx=4096. Размер контекста менять нельзя в рамках текущей калибровки.
- Нативное сравнение compatibility-regex настроено как информационный шаг continue-on-error. Его результат 308/343 не отменяет успешный статус CI и не должен называться полным совпадением.
- Ранее выполненные проверки передачи файлов и хешей относятся к исторической копии и не подтверждают целостность каждого файла текущего дерева.

### 3. Реализованные основы

**Ядро, память, знания и безопасность**
- Реализованы жизненный цикл приложения, реестры команд и действий, проверки разрешений и инфраструктура аудита безопасности.
- MemoryStore, WorkingMemoryStore, KnowledgeEngine, KnowledgeContextBuilder и безопасное чтение воспоминаний остаются отдельными компонентами.
- Операции, предложенные моделью, считаются предложениями. Вывод модели не получает прямого доступа к внутренним действиям или неограниченным изменениям памяти.

**Stage 3 — provenance и курируемые знания**
- Проектирование provenance завершено как инфраструктурный этап: текущая строка `source`, семантика `confidence`, временные метки записей и пробелы в проверке внешних источников описаны в парном ADR; схема MemoryStore v4 не менялась.
- Добавлен отдельный read-only скелет `src/knowledge/vetted/` с локальным loader и лексическим retrieval. Он не подключён к runtime-контексту, не использует сеть/embeddings и не связан с MemoryStore.
- Набор данных содержит только PLACEHOLDER; реального медицинского текста, проверенных источников или одобренных лицензий нет. Это не работающий помощник по первой помощи.

**Граница LLM и вызов инструментов**
- Есть независимый от провайдера `LLMClient` и реестр провайдеров. Выбор провайдера и модели остаётся решением host-кода через доверенную конфигурацию, а не содержимым ответа модели. Калибровка на `ministral-3:3b` — диагностическая контрольная точка, а не привязка ядра к одной модели; поддерживаемый провайдер/модель выбирается конфигурацией.
- Реализованы адаптеры Mock, Ollama и OpenAI-compatible.
- Поддерживается передача нативных tool calls для Ollama /api/chat и OpenAI-compatible /v1/chat/completions.
- Предложения инструментов проверяются по фиксированному allowlist и схемам действий, затем проходят проверку разрешений и требуют отдельного одноразового подтверждения в CLI. Автоматического выполнения нет.
- Стандартная конфигурация сохраняет глобальное включение LLM выключенным.

**Управление контекстом**
- ContextManager подключён к обычному диалогу и пути запросов инструментов.
- Контекст наступивших напоминаний формируется host-кодом через permission-checked `working-memory.list` с доверенным `actor: user`; при отказе/ошибке чтения напоминания опускаются, диалог продолжается.
- Выбираются только активные напоминания/обещания с `expiresAt <= now`; любые будущие сроки исключаются. Результат сортируется по `expiresAt`, ограничивается 10 элементами и 500 символами на элемент; завершённые и отменённые записи исключены. Напоминания отделены от active working memory и ограничены общим контекстным лимитом 12 000 символов.
- Карина только сообщает о наступившем напоминании. Создание, изменение и завершение остаются предложениями с отдельным явным подтверждением; автоматического выполнения нет.
- runtime-context.js передаёт ограниченные доверенные сведения о провайдере и метке модели, не раскрывая секреты.
- providers.ollama.contextWindowTokens остаётся необязательным и по умолчанию не задан; активное окно runtime не выводится автоматически из метаданных модели.

**Зрение**
- Есть независимые VisionService, реестр провайдеров и адаптер анализа изображений Ollama.
- Однократный захват рабочего стола Windows требует разрешения desktop.capture, является временным и не разрешён по умолчанию.
- Визуальные описания передаются активной чат-модели как недоверенный временный контекст. Фоновый захват, управление мышью и клавиатурой не реализованы.
- Интерактивный захват Windows и реальный Vision inference ещё требуют отдельной проверки.

### 4. Калибровка токенизатора

Рубеж Stage 2 для token-ID parity пройден на проверенном корпусе и конкретной конфигурации runtime. 22.12.2026 пользователь запустил диагностики против активного llama.cpp runner Ollama 0.32.6 для ministral-3:3b:
- четыре контролируемых prompt с явным System: 4/4 точных совпадения ID (29, 25, 204, 113);
- полный диагностический корпус: 343/343 точных совпадения, 0 расхождений;
- прямой endpoint runner: POST /tokenize; для полного корпуса использовались add_special=false и parse_special=true;
- нативный compatibility splitter собран MSVC cl 19.52.37032;
- контекст оставался 4096; num_ctx Ollama не менялся;
- хеши Tekken asset и merge-таблицы приведены выше.

Это подтверждает лабораторную реализацию для указанного корпуса и runtime, но не универсальное совпадение для любых входов, fallback system prompt, tool payloads, изображений, произвольных многоходовых историй или полного пути приложения Kapuna_Core.

Production JavaScript tokenizer не изменялся. Успех лабораторной реализации не разрешает автоматически переносить её в production без отдельной интеграционной проверки и регрессионных тестов. Реальная LLM-интеграция остаётся отложенной. Полные доказательства и выводы находятся в Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md и Tokenizer_Lab/STAGE2_SOURCE_FINDINGS_RU_EN.md.

### 5. Отложенные задачи

- Включение реальной LLM и live-проверка адаптера провайдера через приложение Kapuna_Core.
- Мультиагентная оркестрация (отдельная будущая задача; Stage 5 planner уже реализован в согласованном объёме).
- Нативные адаптеры Anthropic/Gemini, streaming, embeddings и автоматические повторы.
- Более широкая проверка Vision-моделей и интерактивного рабочего стола.
- Проверка остальных форм prompt: fallback system prompt, payloads инструментов и изображений, многоходовые истории; фактическое выделение runtime context нужно проверять отдельно.

Прямые тесты ministral-3:3b через Ollama полезны для проверки модели и API, но не равны запуску модели через приложение Kapuna_Core.

### 6. Граница безопасной публикации

Локальная синхронизация проверена для контрольной точки `77c4a435a442bebb17a4251770cb2edad907edd0`: GitPublish находится на `main` с тем же HEAD, отслеживаемый worktree и staged diff чистые; единственный untracked элемент — локальный `.vs/`. GitUpload проверен по 303 файлам GitHub ZIP: отсутствующих файлов нет, 291 совпали побайтно, остальные 12 совпали после нормализации CRLF/LF. Локальный `npm test` в GitUpload прошёл **700/700**; для запуска `Tokenizer_Lab/.venv` временно находился вне дерева репозитория и затем был восстановлен. Исключённые локальные каталоги (`.vs`, `node_modules`, `logs`, `memory`, `.venv`) не заявляются как побайтно сверенные. Финальная публикация должна сохранять уникальные документы сообщества, доступности, политик и релиза, находящиеся в GitHub `main`. Force-push и массовые удаления запрещены.

Не публиковать node_modules, Python .venv, __pycache__, runtime logs, хранилища памяти, локальные веса моделей, архивы, секреты, credentials и приватные профили Ollama.

### 7. Следующие рубежи

1. Stage 5 — многозадачное планирование и последовательное исполнение — завершён в согласованном начальном объёме. Кооперативная AbortSignal cancellation для уже выполняющегося handler остаётся будущим улучшением; подробности и CI checkpoint указаны в `PROJECT_ROADMAP.md` и Planner ADR.
2. Сохранять оставшиеся задачи Stage 4: GUI confirmation, OS-level authentication, проверку аутентификации/авторизации будущих plugin/service entry points и secret vault.
3. Локализовать production prompt counter deltas +2/+7; лабораторные 343/343 не закрывают эту задачу.
4. Сохранять `config/llm.json` с `enabled: false` до закрытия prompt calibration и остальных подготовительных security/provider gates.
5. Реальную LLM-интеграцию запускать только после явного закрытия соответствующих рубежей Roadmap.

### 8. Дополнительные исторические проверки

- Commit 01fd5978af7dad838a0832c35684bba9ec1a5d60 прошёл Tests #257: 649/649 на Windows и Ubuntu после добавления точечного правила .gitattributes для Tokenizer_Lab/tekken.json. Это подтвердило, что прежнее расхождение хеша на Windows было связано с преобразованием окончаний строк.
- Commit 02df573375b834d70cdc5c8e6fc21ef432fe2da3 прошёл Tests #258: 649/649 на обеих ОС. В проверенный commit вошли части merge-таблицы, скрипт восстановления, provenance note и обновления документации.
- Для лабораторного tokenizer Stage 2 подтверждены 343/343 точных ID на активном runner. Production prompt counter при этом остаётся некалиброванным на длинном System (+2) и многострочном User (+7).
- Рендеринг шаблона: ветка с явным System завершается LF; ветка fallback без System не имеет завершающего LF. Это различие нельзя превращать в универсальную поправку.

### 9. Текущая проверенная база кода и тестов — 24.12.2026

- Проверенный code/test checkpoint для завершения Stage 5: `23f0efd6ad98a23fe22d4696c088014224a34fdc`; последующая синхронизация документации выполняется отдельным docs-only commit непосредственно в `main`.
- GitHub Actions [Tests #894](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51581515301), Run ID `51581515301`, exact code/test HEAD: **757/757 на Windows и 757/757 на Ubuntu**, 0 ошибок и 0 пропусков; Lab token-ID parity **343/343** на обеих платформах.
- Stage 5 завершён в согласованном начальном объёме: sequential executor, per-step CLI approval, fail-closed lifecycle, pending-step cancellation и bounded arguments/results. Stage 4 hardening закрыт только в согласованном объёме: GUI confirmation, OS-level auth, plugin/service auth и secret vault остаются будущими задачами.
- `actor`/`context` — структурная метка, не аутентификация. На четырёх фиксированных prompt fixtures production prompt counts совпали с Ollama (29/25/204/113); универсальная prompt parity и production token-ID parity не заявляются. Lab 343/343 не является production token-ID parity.
- Stage 3 остаётся закрытым как инфраструктурный этап provenance. Read-only пилот `vetted` содержит только PLACEHOLDER и не подключён к runtime; реального медицинского контента и одобренных источников нет.