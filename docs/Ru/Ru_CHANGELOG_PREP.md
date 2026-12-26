## 2026-12-26 — LIF-25b source review: session/conversation expiry coupling

Read-only review of exact source HEAD `7271cfff4ac08a9bb99b4c268023f71e6833ad45` found that `ClientApiConversationService.#expire()` invalidates and deletes the whole session when any session or conversation idle/absolute deadline expires. `#invalidate()` closes the session, cancels pending proposals, clears the token hash, and audits session invalidation. The approved policy requires independent session and conversation lifecycles. Existing tests cover session idle expiry, not conversation expiry while the session remains valid; absolute TTL is checked only as a reported deadline. **LIF-25b: BLOCKED / NOT TESTED** — source-review finding only, not runtime PASS/FAIL. Current one-conversation-per-session subset has no independent conversation-management route. The Implementation Gate remains **NOT PASSED**. Documentation only; no source, tests, routes, or committed configuration changed.

## 2026-12-26 — CAP-01/CAP-02: повторная проверка capability и изоляции сессий (Windows)

Локальный Host на `127.0.0.1:3210`, Windows PowerShell, временный профиль `D:\Kapuna_Smoke\llm.client-api.json`. Для CAP-02 подтверждены: close session A — HTTP 200 / `closed:true`; старый token A после close — HTTP 401; новый bootstrap создал session B с отличающимся token (43 символа) и CSRF token; token A при GET status B — HTTP 401; собственный token B — HTTP 200; close session B — HTTP 200 / `closed:true`. Для CAP-01 подтверждены доступ с валидным Bearer и отказ HTTP 401 для запроса без Authorization с фиктивным query token. **CAP-01 и CAP-02 — PASS только для перечисленных локальных Windows-сценариев.** CAP-03/04/05, Ubuntu и полный Client API остаются открытыми; **Implementation Gate — NOT PASSED**. Токены и session IDs не публикуются; Ollama не останавливался/не перезапускался. Код, tests, routes и committed configuration не менялись.

## 2026-12-26 — LIF-21c: validation/auth failures and read-only polling do not renew TTL (Windows)

На свежей локальной session повторный GET status оставил неизменными session idle `13:42:10.174Z`, session absolute `2026-12-27T01:12:10.174Z`, conversation idle `14:12:10.174Z` и conversation absolute `2026-12-27T13:12:10.174Z`. GET status без Authorization вернул HTTP `401`; POST message с валидными Bearer/CSRF headers и пустым `text` вернул HTTP `400`. Итоговый status подтвердил, что все четыре срока не изменились. Source review подтверждает, что пустой текст отклоняется до вызова orchestrator; отдельная instrumentation модели не выполнялась. **LIF-21c — PASS для трёх проверенных случаев на Windows.** Ubuntu, полный TTL wait, остальные LIF/CAP/LCK критерии и общий Implementation Gate остаются открытыми; **Implementation Gate — NOT PASSED**. Код, tests, routes и committed configuration не менялись.

## 2026-12-26 — LIF-24: частичный PASS для истечения proposal TTL (Windows)

Через локальный Client API создано одно предложение `memory.search` / `memory.read` с собственным `expiresAt=13:01:39.568Z`; session idle истекал в `13:30:39.570Z`, conversation idle — в `14:00:39.570Z`, absolute deadlines были ещё позже. После ожидания 21 секунды сверх proposal expiry список proposals стал пустым, `proposalsPending=false`, родительские deadlines не изменились. POST approve вернул HTTP `404`; предложение не исполнялось. Подтверждена только ветка, где собственный proposal TTL наступает первым. Родительские expiry-ветви и race на границе не проверены; LIF-24 остаётся **PARTIAL PASS**, полный Implementation Gate — **NOT PASSED**. Проверка Windows-only. Временный профиль Ollama переключён на IPv6 loopback после timeout IPv4; перезапущен только Kapuna Host, оба процесса Ollama оставлены работающими. Код, тесты, маршруты и committed configuration не менялись; идентификаторы и токены не публикуются. Подробности — в RU/EN Implementation Gate и Lifecycle Test Plan.

## 2026-12-26 — LIF-22: частичный PASS, закрытие session блокирует approve (Windows)

Новая session сформировала два ожидающих предложения `memory.search` с разрешением `memory.read` (POST message HTTP 200). POST закрытия session вернул `ok:true`; последующий approve со старым Bearer token вернул HTTP 401 с пустым телом ответа. Это подтверждает отказ approve после закрытия session, но не отдельный переход внутреннего состояния proposal и не конкретный `error.code`; ветви reject после закрытия и expiry остаются непроверенными. LIF-22 имеет статус **PARTIAL PASS**; общий Client API Implementation Gate остаётся **NOT PASSED**. Обе тестовые session закрыты; ранее попавший в вывод токен отозван и повторно не использовался. Код, тесты, маршруты и committed configuration не менялись. Подробности — в парных дополнениях RU/EN Implementation Gate.

## 2026-12-26 — изолированный PASS для approve TTL (LIF-21b)

Повторный локальный прогон на Windows подтвердил TTL-эффект approve отдельными снимками status непосредственно до и после операции. Для нового предложения `memory.search` с разрешением `memory.read` POST approve вернул `decision:approve`, `success:true`. Session idle deadline изменился с `11:59:51.490Z` на `12:00:08.226Z` (продление на 16 минут 42,736 секунды); conversation idle остался `12:29:51.490Z`, session absolute — `23:27:50.089Z`, conversation absolute — `2026-12-27T11:27:50.089Z`. `proposalsPending` изменился с `true` на `false`. Предыдущая попытка approve вернула `NOT_FOUND` и не изменила deadlines; она не засчитывается как успешная проверка. Вместе с ранее проверенными message/reject результатами подтверждено ожидаемое TTL-поведение проверенных операций. LIF-21b в целом остаётся **PARTIAL PASS**, полный Implementation Gate — **NOT PASSED**. Фактическое действие — `memory.search` / `memory.read`; токены и идентификаторы не публикуются. Код, тесты, routes, DEC-01..DEC-05 и committed configuration не менялись. Подробности — в RU/EN Implementation Gate.

## 2026-12-26 — дополнительные результаты LIF-21b / approve-reject TTL

Локально проверены approve и reject реальных предложений `memory.recall` с разрешением `memory.read`. Оба решения вернули `success:true`. Для reject зафиксировано продление session idle с `11:49:15.187Z` до `11:49:15.194Z` (+7 мс), conversation idle не изменился, absolute deadlines не изменились. Approve выполнен успешно; его TTL effect не изолирован отдельным снимком непосредственно перед approve. LIF-21b остаётся **PARTIAL PASS**, полный Implementation Gate — **NOT PASSED**. Также зафиксирована попытка approve уже исчезнувшего/истёкшего proposal (`NOT_FOUND`), без вывода о дефекте API. Подробности и ограничения — в RU/EN Implementation Gate.

## 2026-12-26 — результаты локальной проверки Client API (Windows)

В Implementation Gate RU/EN добавлено фактическое свидетельство локального прогона на HEAD `1bae638278daf99bebb9eaf652ee11223bbe6e4f`: Node.js `v22.23.4`, временный профиль Ollama вне репозитория, модель `ministral-3:3b`, Host на loopback. Зафиксированы PASS для проверенных частей LIF-21a, LIF-21c, CAP-01 и CAP-02, а также PARTIAL PASS для LIF-21b (успешный message продлил session/conversation idle TTL; approve/reject не проверялись). Read-only status/proposals и отклонённые запросы не продлевали idle deadlines; query token не заменил Bearer; close отозвал token A; новый token B работал только со своей сессией. Точные значения и ограничения приведены в RU/EN Implementation Gate.

Проверка только Windows и локальная; полный Client API, полный TTL expiry, approve/reject, оставшиеся LIF/CAP/LCK критерии и cross-platform сценарии не закрыты. **Implementation Gate остаётся NOT PASSED.** Токены в документацию не включались; production code, tests, routes, DEC-01..DEC-05 и committed configuration не менялись.

## 2026-12-26 — зафиксированы известные ограничения API v1 и уточнён LIF-25a

В RU/EN Implementation Gate добавлен раздел Known v1 API limitations для LIF-25b, LCK-04, LCK-05 и LIF-23: независимый lifecycle conversation и cap 64 conversations недоступны для полной проверки через текущий `/session/...` subset; 33-proposal cap требует контролируемого provider result с 33 tool calls; audit event отброшенного in-flight результата нельзя подтвердить только через API без доступа к локальному audit sink. Все пункты остаются **NOT TESTED**, Implementation Gate — **NOT PASSED**.

Уточнён LIF-25a: разрешённое продлевающее действие выполняется до истечения 30-минутного idle TTL (например, примерно на 25-й минуте), а не после ожидания полных 30 минут. Согласованные ограничения также отражены в Client API Host Boundary ADR RU/EN. Изменения документационные: production code, routes, DEC-01..DEC-05, limits, token behavior и configuration не менялись.

## 2026-12-26 — добавлен локальный чек-лист Implementation Gate (LIF/CAP/LCK)

В RU/EN Implementation Gate добавлен план локальной проверки жизненного цикла (LIF), capability token (CAP), блокировок и лимитов (LCK): команды/HTTP-запросы, ожидаемые результаты и отдельный статус каждого пункта. План предназначен для ручного выполнения владельцем проекта на Windows с временным профилем Ollama; результаты будут внесены после фактического прогона.

Все сценарии нового чек-листа имеют статус **NOT TESTED**; Implementation Gate остаётся **NOT PASSED**. Отмечены ограничения текущего /session/... subset: независимый conversation lifecycle и cap 64 conversations недоступны через существующие маршруты; 33-proposal сценарий требует контролируемого результата модели. Производственный код, DEC-01..DEC-05, routes, лимиты, token behavior и конфигурация не менялись. Закоммиченный config/llm.json остаётся enabled: false; policy и audio template остаются disabled. Никаких утверждений об OS auth, vault, TLS, remote/multi-user или GUI acceptance не добавлено.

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

## 2026-12-26 — Web UI base-scope completion

Расширен loopback Web UI над существующим `/session/...` subset: retry подключения, ручное обновление статуса, UTF-8 лимит 16 KiB, защита от повторных proposal decisions, уточнённая обработка безопасных HTTP-ошибок и same-origin запросы. Добавлены проверки UI assets в Node tests. Полный Client API не расширялся. CI точного коммита и ручная браузерная smoke-проверка ожидаются.

## 2026-12-26 — corrective fix: template literal over-escaping

- Исправлено лишнее экранирование template literals в `src/client-api/server.js` (Host и Origin) и `testes/client-api.test.js` (loopback test origin). Обратные слеши перед backtick и `${...}` удалены; значения и поведение сохранены.
- `src/client-api/web/app.js` не содержит template literals; `src/client-api/web/index.html` не содержит inline JavaScript. В других изменённых JS/HTML файлах аналогичного over-escaping не обнаружено.
- Поведение Web UI, endpoints, token model, CSRF, лимиты и DEC-01..DEC-05 не менялись. CI #1039 упал на SyntaxError при загрузке `server.js`; шесть упавших тестовых файлов были следствием одной синтаксической ошибки, а не шестью независимыми дефектами.
- Локальные `npm ci` / `npm test` недоступны в среде публикации; исправление ожидает проверки CI точного коммита.

## 2026-12-26 — минимальная Web UI поверх Client API

- Добавлена статическая Web UI без framework и новых зависимостей; HTML/JS/CSS обслуживаются существующим Client API server на `127.0.0.1:3210`.
- Интерфейс использует начальный `/session/...` subset: bootstrap, message, proposals, status, approve/reject и close. Решения по предложениям идут через существующий approval gate.
- Session bearer capability и отдельный CSRF token хранятся только в памяти вкладки; токены передаются заголовками, CORS и внешние origins не включены. Добавлены CSP и browser Origin/CSRF checks.
- Добавлены встроенные Node tests для static serving, security headers, foreign-Origin rejection, CSRF и loopback bind. Новых зависимостей нет.
- Локальные `npm ci` / `npm test` недоступны в среде публикации; проверка ожидает CI точного COMMIT 1. Ручные шаги описаны в Web ADR и README.
- Реальная LLM не включается; закоммиченная `config/llm.json` остаётся `enabled: false`, approval policy и audio template остаются выключенными. При `LLM_DISABLED` UI показывает ясное сообщение без provider call.
- Не заявляются OS auth, vault, TLS, remote/multi-user, Electron, Android, voice, policy UI или полный `/api/v1/conversations/...` protocol. Stage 4/5/7/10 не меняются; Implementation Gate остаётся **NOT PASSED**.

## 2026-12-26 — повторный source review Client API и CI #1023


## 2026-12-26 — локальная проверка Client API с реальной LLM и HTTP boundary

- Подтверждён реальный message path через начальный loopback Client API и Ollama ministral-3:3b; модель вернула proposal memory.recall, решение approve прошло через существующий approval gate, последующий ответ модели был получен. Отдельно проверен reject без исполнения.
- Проверены session isolation и владение proposal; Host/Origin rejection (403), body limit (413), Content-Type (415), malformed JSON (400), query-token rejection (401), отсутствие прямого memory-write route (404), read rate limit (61-й запрос из 61 получил 429), session cap (9-я сессия получила 429) и user text limit (16 385 байт получил 413).
- Локально: npm test — 791/791; Client API suite — 15/15. GitHub Actions #1023 прошёл на source HEAD 0571dec20b6d7ae96f14f09a3e9facadaee67de1 на Windows и Ubuntu; это не полное acceptance Client API.
- Stage 7 закрыт только в согласованном local Ollama/application-adapter scope. Runtime Host / Client API Implementation Gate остаётся NOT PASSED. Полный protocol, SSE/reconnect, idempotency, standalone Host, Web и Electron не реализованы; 10/min message rate и ряд HTTP limits не проверены; один HTTP 502 остаётся необъяснённым.
- Закоммиченный config/llm.json не менялся и остаётся выключенным. Исторические записи не удалялись и не переписывались.

- Проверен точный source HEAD `0571dec20b6d7ae96f14f09a3e9facadaee67de1`; Client API path и CLI `диалог` path документально разграничены.
- В просмотренной цепочке не найдена программная подстановка проблемной фразы; raw Ollama response не захвачен, происхождение не установлено.
- Зафиксирован неподтверждённый candidate: continuation после approve/reject может вернуть новые proposals, не добавляемые в коллекцию proposals сессии. Тестового покрытия нет; нужны regression test и controlled probe.
- CI #1023 / Run ID `51914654538` для точного HEAD `0571dec...`: Windows и Ubuntu success; тесты и Tekken 343-case прошли; Windows storage replacement прошла.
- Implementation Gate остаётся **NOT PASSED**. Изменялись только документы; предыдущие записи сохранены.

## 2026-12-26 — CI точного документационного checkpoint #1014

- GitHub Actions [Tests #1014](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51914258111), Run ID `51914258111`, проверил точный HEAD `8e80d6f47ceadb41be9d92f99c46d220272cc698` и завершился success.
- Node.js 22 jobs Windows и Ubuntu, шаг Run tests и Tekken token-ID diagnostic 343-case прошли на обеих платформах; Windows memory-storage replacement verification прошла, Windows-only шаг пропущен на Ubuntu.
- CI подтверждает репозиторные проверки этого документационного checkpoint; он не является отдельной приёмкой Client API и не меняет статус Implementation Gate (**NOT PASSED**).

## 2026-12-26 — полный локальный тест и Client API

- Локальный npm test: **791/791 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo**, 60.966 s; отдельный Client API suite — **15/15 PASS**.
- CI #1005, Run ID 51911803708, exact HEAD 39f3c776a205787db1790c8137b04005ba0768c6: Windows и Ubuntu по 791/791; Lab token-ID 343/343 на обеих платформах. CI предшествует этому документационному обновлению.
- Дополнены ручные результаты: реальный Ministral message/proposal/approve/reject; межсессионная изоляция; HTTP Host/Origin, body, Content-Type, JSON и query-token checks; read-rate, session-capacity, user-text limits; TTL deadlines.
- Live message rate 10/min, header/URL/JSON-depth/response-byte limits и реальное ожидание TTL не проверялись. Полный Client API v1 и Implementation Gate — **NOT PASSED**.
- Обновлены только парные RU/EN отчёты, Gate, changelog, manifests и roadmap. Source/tests/config/permissions/workflows/secrets/Ollama settings не менялись.

## 2026-12-26 — реальный Ministral через Client API и проверка approval

- Временный профиль `D:\Kapuna_Smoke\llm.client-api.json` вне репозитория включал Ollama и `ministral-3:3b`; read-only auto-approval был выключен. Постоянный `config/llm.json` не менялся.
- Прямой Ollama запрос и Client API message path прошли после явной UTF-8 передачи JSON как byte array. Client API вернул осмысленный русский ответ.
- Модель сформировала proposal `memory.recall` с permission `memory.read`; HTTP approve через штатный Gate вернул `success: true`.
- Последующий ответ модели сообщил, что записи не найдены. Raw tool payload не был отдельно сохранён; точный результат инструмента не считается независимо проверенным. Write action не запрашивался.
- Один предыдущий Client API запрос завершился HTTP 502 `REQUEST_FAILED`; причина не установлена. Позднейшие корректно закодированные сценарии прошли.
- Implementation Gate остаётся NOT PASSED; полный Client API v1 и LIF/CAP/LCK не подтверждены. Код, тесты и постоянная конфигурация не менялись. Подробности: [RU](Technical/Architecture/Ru_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md) / [EN](../En/Technical/Architecture/En_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md).

## 2026-12-26 — ручная локальная проверка Client API (loopback subset)

- На Windows PowerShell запущено приложение через `npm start`; bootstrap подтвердил доступность Client API на `127.0.0.1:3210`.
- PASS: создание сессии; GET proposals и status; close; HTTP 401 при повторном обращении к закрытой сессии; повторный bootstrap.
- При постоянной конфигурации `enabled: false`, `defaultProvider: "mock"`, `providers.ollama.enabled: false` отправка сообщения вернула HTTP 503. Это ожидаемый fail-closed путь `LLM_DISABLED`; тело ответа в PowerShell отдельно не сохранено.
- Выбранная модель проекта — `ministral-3:3b`. Ollama daemon был запущен, но реальный запрос к модели через Client API в этом тесте не выполнялся. Временный профиль через `--llm-config` ещё не создавался и не запускался.
- Ручная проверка покрывает только базовый loopback/session subset. HTTP approve/reject с реальными proposals, LLM message path, LIF/CAP/LCK, negative Host/Origin и полный target protocol остаются непроверенными. Implementation Gate остаётся NOT PASSED.
- Постоянный config, source, tests, permissions, workflows и Ollama settings не менялись. Подробности: [RU](Technical/Architecture/Ru_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md) / [EN](../En/Technical/Architecture/En_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md).

## 2026-12-26 — закрытие Stage 7 в согласованном локальном scope

- Stage 7 закрыт только для локальной loopback-интеграции Ollama через CLI/application adapter и описанного набора автоматизированных проверок.
- Закрытые сценарии: локальный startup и диалог; read-only `memory.recall` proposal с явным подтверждением и отклонением; неизменность файлов памяти в интервале recall; timeout/recovery; штатное завершение; автоматизированная Ctrl+C cancellation через AbortSignal; HTTP provider abort handling; lifecycle предложения записи `memory.add` и `working-memory.add` с контролируемыми providers (без записи до approval, ровно одна запись после approval, без записи после rejection).
- CI #921 прошёл на Windows и Ubuntu; #988/#989 — 776/776 тестов на обеих платформах и Lab token-ID diagnostics 343/343. Lab 343/343 не является production token-ID parity.
- Оговорки: production token-ID parity не доказана; counts 29/25/204/113 относятся только к четырём fixtures; universal prompt parity не заявляется; remote provider и GUI confirmation не тестировались; secret vault, OS authentication и plugin/service authentication не реализованы; actor не является authentication; server-side прекращение provider вычислений после abort не доказано. Реальная Ollama-модель не сформировала write proposal; write lifecycle проверен контролируемыми providers.
- Закоммиченный `config/llm.json` остаётся `enabled: false`; approval policy и audio template выключены. Изменений production code/configuration/tests/workflows нет. Статусы Stage 4/5/10 не менялись.

## 2026-12-26 — исправление двух тестов Client API после CI #990

- Исправлен тест передачи bounded history: mock orchestrator теперь сохраняет `structuredClone()` истории в момент вызова. Ранее тест удерживал ссылку на принадлежащий Conversation Service массив и проверял её после добавления текущих user/assistant turns; это была ошибка тестового наблюдения, не мутация caller-owned массива сервисом.
- Исправлен DEC-05 message-count test: тестовые часы продвигаются на 60 001 мс между сообщениями, чтобы проверять лимит 40 сообщений истории независимо от rate limit 10 сообщений/минуту. Существующая отдельная проверка `429` для превышения rate limit сохранена. Продвижение времени остаётся в пределах session/conversation TTL.
- Windows и Ubuntu в CI #990 показали одинаковые два сбоя. Исправления ограничены тестами; реализация не менялась. DEC-01—DEC-05, лимиты, маршруты и token behavior не менялись.
- Локальные `npm ci` и `npm test` недоступны; CI на точном SHA остаётся verification gate.

## 2026-12-25 — начальная реализация Client API (loopback only)

- Добавлен Host-owned Client API server, привязанный только к `127.0.0.1`, и ограниченный набор `/session/...`: bootstrap, message, proposals, approve/reject, status, close.
- Реализованы session/conversation lifetime DEC-01/02, лимиты DEC-03/04, history bounds DEC-05 и capability `sessionToken` (randomBytes, SHA-256 hash в Host, constant-time comparison, header-only).
- Approve/reject проходят через существующий CLI approval bridge и единый approval gate. Прямых endpoints для изменения памяти или исполнения действий нет.
- Закоммиченная конфигурация LLM остаётся выключенной; при выключенном LLM запрос fail-closed, provider не вызывается.
- `/session/...` — начальный subset; полный `/api/v1/conversations/...` protocol не заявляется. Не реализованы OS auth/vault/TLS, remote/multi-user, Web/Electron/Android, SSE, history GET/pagination и policy UI. Stage 4/5/7/10 не объявляются завершёнными.
- Локальные `npm ci` и `npm test` в среде выполнения не запускались; CI на точном SHA является verification gate. Результат CI будет записан после завершения workflow.

## 2026-12-25 — принятое отклонение процесса коммитов и CI #988

- Содержательная работа по утверждению DEC-01/DEC-02 для local-only v1 и расширению плана до LIF-21—LIF-25 была корректной; CI #988 успешно проверил исходный итоговый HEAD серии `843f197e92d7ba1ab5abcb584aed949a7715aacb`.
- Планировалась последовательность из двух коммитов, однако фактически в серии получилось 35 коммитов, из которых 23 были созданы пофайлово через GitHub Contents API. Требование о двухкоммитной последовательности не было выполнено.
- Это отклонение принято и документируется без переписывания истории: существующие коммиты сохранены, force-push не выполнялся. Данный факт не меняет содержание DEC-01/DEC-02, LIF-сценариев или статусы реализации.
- На будущее атомарный многофайловый коммит обязателен через Git Data API (blobs → tree → commit) либо GraphQL `createCommitOnBranch`. Contents API с отдельным коммитом на файл допустим только тогда, когда намеренно требуется отдельный однофайловый коммит.
- CI #988 / Run ID `51822989775` относится именно к исходному HEAD `843f197e92d7ba1ab5abcb584aed949a7715aacb`, а не к текущему коммиту с этой записью. Его результаты: Windows — 776 passed, 0 failed, 0 skipped; Ubuntu — 776 passed, 0 failed, 0 skipped; Lab token-ID parity — 343/343 на обеих платформах. LIF-21—LIF-25 остаются планом проверок и не считаются выполненными.

## 2026-12-25 — утверждение DEC-01/02 и расширение LIF-плана

- DEC-01/02 утверждены для local-only loopback v1: session 30 мин idle / 12 ч absolute; conversation 60 мин idle / 24 ч absolute.
- Зафиксированы события продления idle, немедленная инвалидация pending proposals при expiry родителя, 60-секундный TTL proposal как отдельный максимум и отбрасывание результата in-flight request после expiry с audit-событием.
- LIF-план расширен до 25 сценариев; обязательная проверка Windows и Ubuntu. Ни один LIF-сценарий ещё не выполнен.
- Implementation Gate остаётся NOT PASSED; реализация не разрешена. Код и конфигурация не менялись.

## 2026-12-25 — CI #952 и исправление языкового баланса

## 2026-12-25 — Нормализация путей в документации

- В примерах локального checkout используется `E:\Project_AI\...`, когда абсолютный путь необходим; в остальных случаях пути рабочего окружения опущены. История Git не переписывается, поэтому в более ранних ревизиях могут сохраняться прежние строки локальных путей.


- CI #952 для коммита `3968d6c0f31174e80daf56ed0818509435bb9b33` завершился ошибкой на Windows и Ubuntu в одном и том же bilingual documentation check: в новом русском реестре преобладали латинские технические обозначения.
- В русскую версию добавлено подробное пояснение на русском языке; английская версия дополнена соответствующим разделом. Смысл решений и кандидатные значения не менялись.

## 2026-12-25 — CI #951 verification

- GitHub Actions [Tests #951](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51792894381) completed successfully for commit `94ef035243717d77d26591bea947350c915b1b70`.
- Both Node.js 22 jobs passed on Windows and Ubuntu. This verifies repository checks for the capacity/backpressure test-plan commit; it does not execute LCK, LIF, or CAP scenarios.

## 2026-12-25 — реестр архитектурных решений Runtime Host / Client API v1

- Добавлен парный RU/EN Decision Register: отделены база дизайна, решения владельца проекта и вопросы, требующие прототипов/измерений.
- Пронумерованы DEC-01—DEC-15 и TEST-01—TEST-10. Численные параметры остаются кандидатами, Implementation Gate — NOT PASSED; реализация не разрешена.

## 2026-12-25 — CI #950 verification

- GitHub Actions [Tests #950](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51791856245), Run ID `51791856245`, completed successfully for commit `a56b7f2776dc0eb3f37c68a36bcaf869220cd105`.
- Both Node.js 22 jobs passed on Windows and Ubuntu. This validates that commit's repository checks; it does not execute the 20 LIF scenarios or the capacity tests added in a later commit.

## 2026-12-25 — план испытаний ёмкости, backpressure и rate limits Runtime Host v1

- Добавлен парный RU/EN test plan с 25 CAP-сценариями: concurrency/caps, fairness, replay/history/idempotency bytes, HTTP/JSON boundaries, rate limits, recovery и shutdown.
- Все числа из Resource Limits Proposal v1.1 остаются кандидатами. Нагрузочные испытания не выполнялись; реализация и тестирование на пользовательской среде не разрешены.

## 2026-12-25 — CI #949 verification

- GitHub Actions [Tests #949](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51790559270), Run ID `51790559270`, completed successfully for commit `fb744f9f5df3d39806f33d845392261e74e63ff0`.
- Windows and Ubuntu Node.js 22 jobs passed, including the test step and Lab token-ID parity 343/343. Windows memory-storage replacement verification passed; the Linux-specific C++ harness passed on Ubuntu and the Windows-specific harness passed on Windows.
- This verifies the documentation-link correction commit, not the new documents in this commit.

## 2026-12-25 — план испытаний жизненного цикла сессий и разговоров Host v1

- Добавлен парный RU/EN план из 20 сценариев для idle/absolute TTL, продления, expiry во время активного request, bootstrap/revoke, SSE/idempotency, очистки, рестарта и гонок.
- Все TTL остаются кандидатами из Resource Limits Proposal v1.1; значения не приняты. План — design-only, испытания не выполнялись, реализация не разрешена.

## 2026-12-25 — исправление Markdown-ссылок после CI #948

- Исправлены четыре ссылки на связанные документы в английском Host Lock Recovery Test Plan: теперь каждая ведёт на английскую версию, а не на русскоязычный файл.
- CI #948 обнаружил одинаковую ошибку проверки ссылок на Windows и Ubuntu. Исправление только документационное; runtime, source, tests, configuration и архитектурные решения не менялись.

## 2026-12-25 — план испытаний Single-instance Lock / Recovery v1

- Добавлен парный RU/EN test plan для сравнения OS advisory lock, atomic mkdir, exclusive file create и cross-platform library.
- Зафиксированы инварианты exclusive ownership/fail-closed, 18 сценариев, Windows/Ubuntu matrix, crash/concurrency/stale-state/path-substitution/ACL/packaging проверки и требования к доказательствам.
- Lock primitive не выбран; испытания не запускались; реализация и dependency changes не разрешены.

## 2026-12-25 — сводный Implementation Gate Runtime Host / Client API v1

- Добавлен парный контрольный документ, который сводит зафиксированную архитектурную базу, обязательные security policies, неутверждённые кандидаты, открытые блокеры, последовательность допуска и критерии прохождения gate.
- Статус явно оставлен NOT PASSED: реализация Host/Client API/Web/Electron не разрешена этим документом; Stage 7 остаётся открытым.
- Численные лимиты и механизм lock не утверждены. Успешный документационный CI сам по себе не закрывает реализационные проверки.
- Только документация; source, tests, config, scripts, workflows, releases/tags и settings не менялись.

## 2026-12-25 — модель угроз Runtime Host и Client API v1

- Добавлен парный документ модели угроз для локального Runtime Host, Client API, Web и Electron: доверенные границы, активы, нарушители, CSRF/DNS rebinding, кража и replay сессий, гонки approval, утечки DTO/IPC/logs, локальные процессы, DoS и подмена Host discovery.
- Определены остаточные риски и матрица обязательных проверок; все проверки будущих Host/Web/Electron интеграций помечены как невыполненные.
- Кандидатные лимиты и механизм single-instance lock не утверждены; implementation gate остаётся не пройденным.
- Только документация; реализация, source, tests, config, scripts, workflows, releases/tags и settings не менялись.

## 2026-12-25 — анализ вариантов single-instance lock

- Добавлен парный анализ OS advisory lock, atomic mkdir, exclusive file create и cross-platform library.
- Конкретный механизм не выбран; определены критерии и прототипная матрица Windows/Ubuntu, включая crash, PID reuse, stale recovery, ACL и параллельный запуск.
- Зависимости не добавлялись, реализация не выполнялась.

## 2026-12-25 — предложение Host/Client API resource limits v1.1

- Добавлен парный документ с предлагаемыми TTL, Host-wide resource caps, HTTP/JSON/SSE limits, pagination, rate limits и распределением shutdown budget.
- Все численные значения помечены кандидатами; это не принятые настройки и не разрешение на реализацию. Lock primitive остаётся открытым до Windows/Ubuntu prototype tests.
- Добавлена проверочная матрица expiry, overflow, replay, pagination, lock/discovery, rate limiting и shutdown. Код и конфигурация не менялись.

## 2026-12-25 — исправление языкового контроля Architecture Review v1

- После CI #942 выявлено единственное падение: новый RU обзор не проходил существующую проверку доминирования русского текста из-за чрезмерного количества англоязычных технических формулировок.
- Добавлено русскоязычное пояснение к реестру решений; архитектурный смысл и открытый статус блокеров не менялись.
- Исходный CI #942 не считается успешным; повторная проверка запускается на новом HEAD.

## 2026-12-25 — Architecture Decision Review v1: реестр пробелов Host/Client API

- Добавлен парный обзор архитектурных решений Runtime Host/Client API v1: зафиксированная база, кандидаты и открытые блокеры Web/Electron.
- Явно перечислены незакрытые решения: lock primitive/recovery, session/conversation TTL, Host-wide memory/concurrency caps, pagination, SSE byte/event bounds, HTTP header/URL/response limits, proposal caps, rate-limit algorithm и shutdown stage budgets.
- Кандидаты (15 s shutdown, 10 min idempotency retention, 64 KiB body, 16 KiB text, 256 SSE events) не объявлены принятыми настройками. Implementation gate не пройден.
- Обновлены парные Checkpoint Manifest и Repository File Index; исторические записи сохранены.
- Только документация; source, tests, config, scripts, workflows, releases/tags и settings не менялись. Stage 7 остаётся открытым; Host/API/Web/Electron не реализованы.

## 2026-12-25 — уточнение lifecycle Host и синхронизация микрофонной границы; CI #940

- Уточнено различие между остановкой Runtime Host и явной пользовательской отменой request. Shutdown Host — отдельная операция lifecycle; она не означает `cancelled`, не является согласием на proposal, не создаёт фиктивное подтверждение и не приводит к replay незавершённых операций после нового bootstrap.
- Синхронизированы парные RU/EN документы Runtime Host Lifecycle, Client API v1, Client Surface Interaction Contract и Electron Desktop Surface. Основной уточняющий пакет зафиксирован коммитом `d3e49d2aa01ba4c86fdb811f6ff60aa924d65a5c`; коммит `5abb62707ab486a93b2d336c76bcdf9836e535d2` упорядочил новые разделы и заголовки без изменения смысла.
- В Electron Desktop ADR добавлен отсутствовавший английский counterpart уточнения о микрофоне; RU формулировка также исправлена. Коммит: `a0f9a93796433b53811e126d0b7957871f1c8ca7`.
- Проведена структурная сверка семи архитектурных RU/EN пар: заголовки совпадают по количеству во всех 7/7 парах; все проверенные относительные Markdown-ссылки ведут на существующие файлы.
- GitHub Actions [Tests #940](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51785427838), Run ID `51785427838`, успешно проверил точный HEAD `a0f9a93796433b53811e126d0b7957871f1c8ca7` на `main`. Node.js 22 jobs на Windows и Ubuntu завершились успешно; тестовые шаги и Lab token-ID parity 343/343 прошли на обеих платформах; Windows memory-storage replacement check прошёл.
- Git tree: 174 Markdown-файла — 83 RU + 83 EN, все 83 пары совпадают по относительному пути и имени, плюс 8 корневых файлов.
- Только документация. Исходники, тесты, конфигурация, scripts и workflows не менялись. Stage 7 остаётся открытым; Runtime Host, Client API, Web и Electron не реализованы.

## 2026-12-25 — общий контракт взаимодействия Client Surface и CI #935

- Добавлен парный design-only документ `CLIENT_SURFACE_INTERACTION_CONTRACT` (RU/EN), определяющий общие состояния Host, conversation, request и proposal, отправку и идемпотентность, отмену, approve/reject, reconnect, временную историю и требования доступности для CLI/TUI и будущих Web/Electron поверхностей.
- Контракт не является реализацией: Host, Client API server, Web UI, Electron app, IPC и новые клиентские адаптеры не добавлены. CLI/TUI остаётся текущей поверхностью; Web и Electron — design-only; Discord и Voice остаются вне v1.
- Взаимные ссылки добавлены в парные UI-agnostic runtime, Web Surface и Electron Desktop ADR. Всего в этом пакете изменено 8 Markdown-файлов: два новых документа и шесть существующих RU/EN ADR.
- GitHub Actions [Tests #935](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51783136268), Run ID `51783136268`, проверил точный HEAD `678992adf411f556e01ab9549a94275897286aad` ветки `main` — **success**. Jobs Node.js 22 на Windows и Ubuntu завершились успешно; шаги тестов и Lab token-ID parity **343/343** прошли на обеих платформах. Windows memory-storage replacement check прошёл; Ubuntu пропустила Windows-only проверку. Агрегированное количество отдельных тест-кейсов не заявляется.
- Повторная проверка Git tree на этом HEAD: **174 Markdown-файла** — 83 RU + 83 EN в парных каталогах (все 83 пары совпадают по пути и имени) и 8 корневых файлов.
- Изменения этого пакета — только документация. Исходники, тесты, конфигурация, скрипты и workflows не менялись; безопасные настройки LLM, approval policy и audio template не изменялись. Stage 7 остаётся отдельным открытым этапом; этот ADR не закрывает его и не объявляет готовность клиентских поверхностей.

## 2026-12-25 — расширена архитектурная спецификация Runtime Host и Client API v1

## 2026-12-25 — поправка числа Markdown-файлов

Повторная проверка Git tree подтвердила 164 Markdown-файла в парных каталогах RU/EN (82 + 82, все 82 пары совпадают) и 7 Markdown-файлов в корне. Правильный общий итог — **171**, а не 172. Число 8 корневых файлов в непосредственно следующей записи было ошибочным подсчётом; оно исправляется этой новой записью без переписывания прежнего текста.


## 2026-12-25 — контрольная точка документации #925 и уточнение инвентаризации

- GitHub Actions [Tests #925](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51779551171), Run ID `51779551171`, успешно проверил точный HEAD `f1fb6c81541ab4f434e1086483dd232606a56572` на ветке `main`. Windows и Ubuntu jobs успешны; шаги тестов и Lab token-ID parity 343-case прошли на обеих платформах. Windows storage replacement check прошёл; Ubuntu пропустила Windows-only проверку. Агрегированное количество тест-кейсов не заявляется.
- Уточнена инвентаризация: каталоги `docs/Ru` и `docs/En` содержат 164 Markdown-файла — 82 RU и 82 EN, образующие 82 пары. Вместе с 8 корневыми Markdown-файлами проверенное дерево содержит 172 Markdown-файла. Число 160/80 в следующей исторической записи относилось к более раннему снимку и не описывает дерево после добавления четырёх новых парных документов.
- Новые Runtime Host lifecycle ADR и Client API v1 protocol specification зафиксированы как design-only; сервер, Host, Conversation Service, Web UI и Electron app не реализованы.
- Обновлены текущие контрольные точки README, Roadmap, Project Status, LLM Readiness и Repository File Index. Результаты ручного тестирования, не уточнённые пользователем, в эту запись не включены.
- Этот пакет изменяет только документацию. Исторические записи ниже не переписывались.


- Проведена сверка Markdown-дерева: 168 файлов, включая 160 документов в парных каталогах RU/EN и 8 корневых Markdown-файлов. Все 80 русских документов имеют соответствующие английские пути; проверка парности не считается доказательством полного смыслового равенства переводов.
- Добавлены парные проектные ADR жизненного цикла Runtime Host и спецификация Client API v1: маршруты HTTP/JSON, жизненный цикл диалоговых сессий, запросов и предложений, события SSE, ошибки, идемпотентность, отмена и безопасные границы.
- Уточнено, что текущие LLMConversationSession и LLMToolRequestOrchestrator имеют отдельные модели истории; до подключения нескольких интерфейсов нужен сервис диалогов и реестр сессий под управлением Host. Web и Electron не должны обращаться к внутренним объектам runtime напрямую.
- Уточнены зависимости Web/Electron от единого Host и API, порядок будущей реализации и ограничения первой локальной версии. Обновлены README, Roadmap, Project Status, LLM Readiness и Repository File Index на контрольную точку CI #924.
- Изменения этого пакета ограничены документацией. Исходный код, тесты, конфигурация, скрипты и CI workflows не изменялись. GitHub Actions [Tests #924](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51778977749), Run ID `51778977749`, проверил точный HEAD `ac4becf23d2e7d762839fc7e4f7fec61a4336c39` — success на Windows и Ubuntu. Доступная сводка не даёт оснований заявлять агрегированное количество отдельных тест-кейсов.

## 2026-12-25 — Stage 7: CLI cancellation и approval lifecycle regression coverage

- После первоначального локального Ollama smoke test реализована request-scoped отмена активной CLI-команды по Ctrl+C. Сигнал проходит через dialogue/tools и screen/vision flow; Ctrl+C в idle-состоянии сохраняет штатное завершение CLI.
- Оба HTTP-адаптера проверяются на передачу активного AbortSignal в `fetch` и нормализацию in-flight abort в `ABORTED`. Это не доказывает остановку серверных вычислений.
- Lifecycle-тесты `working-memory.add` с контролируемым test provider подтверждают отсутствие записи до approval, ровно одну запись после явного CLI-подтверждения и отсутствие записи/изменения history после rejection.
- GitHub Actions [Tests #921](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51749817495), Run ID `51749817495`, проверил точный HEAD `99fbb979c32b72cd2c52f034a1814786049d5f1a` — success на Windows и Ubuntu; Lab token-ID parity **343/343** на обеих платформах. Windows memory-storage replacement check прошёл; Ubuntu пропустила Windows-only проверку.
- Обновлены парные Stage 7 smoke-test plan/results, Roadmap и LLM Readiness reports. Локальный Ollama retest интерактивного Ctrl+C и real-provider write proposal остаются открытыми; Stage 7 не закрыт. Закоммиченная конфигурация LLM выключена.
- Этот пакет — только документация; production code, tests, configuration, scripts и workflows не менялись.

## 2026-12-25 — общая синхронизация документации проекта

- Обновлены оба корневых README, контрольная дата Roadmap, парные Project Status и LLM Readiness Report, а также парные Repository File Index.
- Сводки приведены в соответствие с решениями по UI-agnostic runtime, Client API, локальной web-поверхности и Electron. Все эти поверхности остаются design-only; серверы, приложения и адаптеры не заявляются как реализованные.
- Уточнены статусы: Stage 4 закрыт только в согласованном объёме hardening; Stage 5 завершён в согласованном начальном scope; Stage 7 остаётся открытым; Stage 10 не завершён; Stage 13 продолжает подготовку, несмотря на документальное закрытие F-01–F-06 read-only аудита с принятыми рисками.
- Точная проверка COMMIT 1 синхронизации: GitHub Actions [Tests #913](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51740050944), Run ID `51740050944`, exact HEAD `62c021a86e81eacb1a4d3b36489922b673f45e65` — success; Windows и Ubuntu **767/767**, 0 ошибок, 0 пропусков; Lab token-ID parity **343/343** на обеих платформах. Windows storage replacement прошёл; Ubuntu пропустила Windows-only проверку. Информационная C++ `std::regex` диагностика — 35 расхождений, `continue-on-error`.
- Сохранены безопасные значения конфигурации: LLM выключена, read-only auto-approval policy выключена с пустым allowlist, audio template и STT/TTS выключены.
- Исторические снимки подготовки и аудита от 22.12.2026 не переписывались задним числом; их явно исторический статус сохранён. Изменения этого пакета — только документация.

## 2026-12-25 — ADR настольной поверхности Electron

- Добавлен парный RU/EN ADR выбора Electron вместо Tauri для первой desktop-поверхности. Зафиксированы причины выбора: поставляемая Chromium-среда и более предсказуемая основа для будущих Web Speech API / `getUserMedia`; Tauri остаётся более лёгкой альтернативой и может быть пересмотрен отдельным ADR.
- Electron определён только как клиентская оболочка существующего runtime. В целевой архитектуре он использует ограниченный Client API и тот же approval gate; отдельный runtime или механизм подтверждения запрещён.
- Записаны будущие требования к явному микрофонному действию без always-on, раздельным локальным STT/TTS, голосовому подтверждению, IPC и безопасности renderer: `contextIsolation`, sandbox, `nodeIntegration: false`, узкий preload bridge, валидация и лимиты.
- Roadmap и RU/EN entry-point inventory обновлены. Electron app, renderer, preload, IPC, Client API integration, voice UI, STT/TTS, OS authentication и vault не реализованы. Stage 10 остаётся незавершённым; этот ADR не закрывает Stage 4/5/7.
- Документационная работа: production code, tests, configuration, scripts и workflows не менялись. `config/llm.json` остаётся выключенным; approval policy и audio template остаются выключенными.

## 2026-12-25 — ADR локальной web-поверхности (loopback only)

- Добавлен парный ADR локальной web-поверхности как первой общей browser UI для PC и Android. Она использует только ограниченный Client API и работает через `127.0.0.1` на том же устройстве, где работает runtime; PC loopback не открывает сетевой доступ отдельному Android-устройству.
- Зафиксировано использование того же approval gate, что у CLI/TUI: web показывает безопасную проекцию pending proposals и передаёт явный approve/reject по точному proposal ID. Actor остаётся структурной меткой, не аутентификацией.
- Read-only действия из закрытого allowlist могут выполняться без per-action confirmation только по заранее установленной человеком host policy; web показывает policy-approved notice/audit marker. Write, delete и внешние/side-effecting действия всегда требуют явного подтверждения.
- Зафиксированы request-size limits, отсутствие секретов в URL/logs/browser, строгие CORS/origin/CSRF/session controls, отсутствие remote origins и provider credentials в браузере, а также требования доступности.
- Web server/UI, Client API server, Android browser integration/local host, OS authentication, secret vault и TLS не реализованы. Child-facing mode не объявляется безопасным для самостоятельного использования. Stage 4/5/7/10 не переопределяются; Stage 7 остаётся открытым, Stage 10 не завершён.
- Только документационный дизайн: production code, tests, configuration, scripts и workflows не изменялись. `config/llm.json` остаётся `enabled: false`; approval policy и audio template выключены.

## 2026-12-25 — ADR Client API: зафиксирована граница host и поверхностей

- Записан парный ADR `Ru_CLIENT_API_HOST_BOUNDARY_DESIGN.md` / `En_CLIENT_API_HOST_BOUNDARY_DESIGN.md`: TUI, web, Electron и будущий Android в целевой архитектуре взаимодействуют с runtime только через ограниченный Client API.
- Зафиксированы обязанности API (пользовательский ввод и вывод runtime, просмотр ожидающих proposals, явное approve/reject через тот же approval gate, policy-approved notifications, безопасный несекретный status/config) и запреты на прямой доступ к памяти, исполнению actions, permissions, gate internals, секретам и provider credentials.
- Первая целевая транспортная модель — HTTP только на loopback. Remote/multi-user доступ отложен до OS-level authentication, secret vault, TLS и rate limiting. Actor остаётся структурной меткой, не аутентификацией.
- Entry-point inventory и roadmap обновлены: Client API и будущие API-backed поверхности записаны как future / not implemented. Существующий CLI/TUI ещё не переведён на Client API.
- Только документационный дизайн: Client API server, web, Electron и Android не реализованы; production code, tests, config и workflows не менялись. Stage 4/5/7/10 не переопределяются; Stage 7 остаётся открытым, Stage 10 не завершён.

## 2026-12-25 — корректировка F-03: удалён адрес DCO из текста changelog

- Удалено последнее упоминание адреса автора из пояснительного текста RU changelog; формулировка теперь нейтрально описывает совпадение author email и `Signed-off-by` без повторения адреса.
- F-03 завершён этим корректирующим изменением: адрес отсутствует в документационной прозе; существующие commit trailers и история Git не изменялись.
- Изменение только документационное; production code, тесты, конфигурация и workflow не менялись.

## 2026-12-25 — Stage 13 follow-up: результаты публичного аудита и принятые риски

- F-01 закрыт с зафиксированными остаточными рисками на основании предоставленного пользователем локального mirror scan. Проверка перечисленных текстовых шаблонов и имён файлов не выявила совпадений; top-30 blobs проверялись только как выборка по размеру, а не побайтно целиком. Исторические локальные абсолютные пути остаются в публичной Git-истории; точные пути рабочего окружения намеренно не повторяются в актуальной документации. Переписывание истории не выполняется. На момент проверки тегов нет; при создании тегов или новых refs требуется повторная проверка. Проверка известных текстовых шаблонов не гарантирует отсутствия неизвестных форматов секретов.
- Применены документальные исправления F-02–F-06 в 13 файлах: локальные пути заменены нейтральными формулировками; адреса автора убраны из пояснительного текста без изменения commit trailers; в THIRD_PARTY_NOTICES добавлены Tekken v13 и merge-table с происхождением, лицензией Apache 2.0, SHA-256 и ссылками; Roadmap уточняет существующие placeholder/skeleton-контракты и отсутствие реальных речевых сервисов; RU/EN Project Status синхронизированы с HEAD `e129782db98abce384f6a9ac1a80866be1cc43ae` и Tests #903.
- COMMIT 1 охватывает ровно 15 файлов: 13 файлов F-02–F-06 и два RU/EN release checklist для записи F-01. Эта запись changelog находится в двух файлах F-03 и не добавляет файлов сверх указанного набора.
- Изменения только документационные: production code, тесты, конфигурация и workflow не менялись. `config/llm.json` остаётся `enabled: false`; approval policy и audio template остаются выключенными. Локальный Stage 7 smoke test через application adapter пройден, но Stage 7 остаётся открытым; Stage 10 не завершён. Stage 13 не объявляется закрытым до успешного CI точного COMMIT 1 и обновления RU/EN checkpoint manifests.

## 2026-12-24 — Stage 10: добавлен начальный STT/TTS skeleton

- Добавлены изолированные placeholder-сервисы STT и TTS с независимыми флагами включения, по умолчанию выключенными; реальный аудиоввод и синтез не реализованы.
- STT принимает только placeholder-дескрипторы и fail-closed отклоняет реальные аудиобайты с явным сообщением о состоянии skeleton. TTS возвращает placeholder-дескриптор с `audio: null`.
- Добавлен отдельный `config/audio.template.json` с выключенными по умолчанию STT/TTS; шаблон не загружается автоматически. Добавлены тесты контрактов заглушек, capabilities, независимости модулей и отсутствия сетевых импортов.
- Нет доступа к микрофону, захвата/обработки реального аудио, сетевых вызовов, удалённых сервисов, генерации звука, voice confirmation или production integration. Skeleton не означает, что STT/TTS реализованы или работают.
- Production behavior не менялся: модули не подключены к runtime; `config/llm.json` остаётся `enabled: false`, `approvalPolicy.readOnlyAutoApprove` — `enabled: false`, `actions: []`. Stage 10 не завершён; локальная интеграция отложена до выбора моделей/сервисов и проверки лицензий.

## 2026-12-24 — полный документационный аудит Stage 4 после закрытия согласованного объёма Stage 5 и проверки Stage 7

- Проведена полная сверка Stage 4: Roadmap, trust-boundary ADR, entry-point inventory, approval-policy ADR, UI-agnostic runtime ADR, команды, статусы проекта, LLM readiness и результаты Stage 7.
- Найдены и исправлены устаревшие статусы: approval policy ошибочно называлась нереализованной; Stage 5 оставался обозначен как deferred; Stage 4 описывался как продолжающийся hardening; локальный live smoke test application adapter не отражался в inventory/readiness; текущие CI checkpoint и LLM readiness summary были устаревшими.
- Подтверждено, что CLI/TUI UX (нумерованный список, индексный псевдоним, полный UUID и fail-closed), закрытый read-only allowlist, аудит policy-approved действий и лимит 8 раундов отражены как реализованные. Write/delete/external действия по-прежнему требуют явного подтверждения.
- GUI confirmation, OS-level authentication, secret vault и plugin/service authentication остаются отложенными; actor остаётся структурной меткой, не аутентификацией. Stage 5 закрыт только в согласованном начальном объёме; in-flight handler cancellation остаётся отложенной. Stage 7 остаётся открытым с записанными оговорками; production token-ID parity и universal prompt parity не заявляются.
- Уточнено для прозрачности истории: поле author email и адрес в trailer `Signed-off-by` совпадают в документационных коммитах аудита; сам адрес в пояснительном тексте не дублируется. Добавление trailer через GitHub API является веб-операцией, а не локальным `git commit -s`.
- Только документация; production code, tests, configuration, workflows и поведение приложения не менялись. `config/llm.json` остаётся `enabled: false`; `approvalPolicy.readOnlyAutoApprove` остаётся `enabled: false`, `actions: []`.

## 2026-12-24 — Stage 7: контролируемый локальный smoke test через application adapter пройден

- Через CLI/application adapter выполнен локальный smoke test Ollama 0.32.6 с `ministral-3:3b`. Пройдены запуск CLI и обычный диалог (реальный ответ модели, без model tool calls и без наблюдавшихся записей в память); ровно одно read-only предложение `memory.recall`; явное подтверждение с однократным исполнением и возвратом результата модели; отклонение предложения по ID без исполнения с передачей отказа модели; неизменность SHA-256 всех трёх файлов памяти в интервале recall; timeout `timeoutMs=1` с `LLM_TIMEOUT` и восстановлением CLI; команда `выход`, остановка ядра и отсутствие процессов Node.
- Baseline хешей был снят после обычного диалога, поэтому hash-проверка подтверждает неизменность памяти в интервале recall, но не отдельное сравнение до/после обычного диалога. Модель не создала write proposal, поэтому отклонение write-действия не тестировалось.
- Оставшиеся пункты: production token-ID parity не доказана; Ctrl+C не отменяет активный запрос через AbortSignal; отмена HTTP на стороне provider не доказана; remote provider не тестировался; защищённое хранилище секретов для remote provider не реализовано; GUI confirmation не тестировалось; универсальная prompt parity не заявляется. Также остаётся непроверенным полный цикл write proposals с реальным провайдером.
- Lab token-ID parity `343/343` — отдельный лабораторный результат, не production token-ID parity. Совпадение production prompt counts на четырёх fixtures `29/25/204/113` ограничено этими fixtures.
- Изменения только документационные; production code, тесты, конфигурация и workflow не менялись. Закоммиченный `config/llm.json` остаётся `enabled: false`; `approvalPolicy.readOnlyAutoApprove` — `enabled: false`, `actions: []`. Production token-ID parity не заявляется; универсальная prompt parity не заявляется. Stage 7 остаётся открытым.

## 2026-12-24 — переведены шесть оставшихся англоязычных заголовков

- Переведены ровно шесть оставшихся англоязычных прозаических заголовков в `docs/Ru/Project/Checkpoints/Ru_CHECKPOINT_MANIFEST.md`, `docs/Ru/Ru_CHANGELOG_PREP.md` и `docs/Ru/Tokenizer_Lab/Ru_CALIBRATION_LOG.md`.
- Изменения только документационные; поведение production не менялось. Исходный код, тесты, конфигурация и workflow не изменялись. **Stage 4 не завершён; Stage 5 остаётся отложенным.**

## 2026-12-24 — переведены англоязычные абзацы в русских документах и задокументирован лимит раундов

- По результатам аудита латинских абзацев переведены все полноценные англоязычные прозаические фрагменты в `docs/Ru/Project/Checkpoints/Ru_CHECKPOINT_MANIFEST.md`, `docs/Ru/Ru_CHANGELOG_PREP.md` и `docs/Ru/Tokenizer_Lab/Ru_CALIBRATION_LOG.md`. Технические идентификаторы, таблицы, ссылки и кодовые фрагменты сохранены.
- В парные RU/EN ADR о политике подтверждения добавлено реализованное ограничение orchestrator: не более 8 последовательных автоматических раундов политики (`MAX_AUTOMATIC_POLICY_ROUNDS = 8`); после достижения лимита предложения возвращаются на явное подтверждение человека.
- Изменения только документационные; production code, тесты, конфигурация и workflow не менялись. **Stage 4 не завершён; Stage 5 остаётся отложенным.**

## 2026-12-24 — добавлен скрипт аудита латиницы в русских абзацах

- Добавлен read-only скрипт `scripts/audit-ru-latin-paragraphs.js`: он обходит `docs/Ru/**/*.md` и отмечает абзацы, где латинских букв больше, чем кириллических.
- Из подсчёта исключаются ограждённые блоки кода и фрагменты inline code в обратных кавычках; технические примеры и идентификаторы не оцениваются как обычный текст.
- Скрипт только читает файлы и выводит путь, номер абзаца, оба счётчика и короткий фрагмент. Локальный запуск аудита пока не выполнен; результаты не заявляются.
- Проверка документации ограничения максимум в 8 последовательных автоматических раундов проведена: в проверенных RU/EN ADR и датированных записях RU/EN changelog это ограничение не найдено. Документы в рамках этого изменения не исправлялись.
- Изменение не меняет производственное поведение и не затрагивает production code, тесты, конфигурацию или workflow.

## 2026-12-24 — реализована политика автоматического допуска read-only действий

- Реализован доверенный ключ конфигурации `approvalPolicy.readOnlyAutoApprove`; в закоммиченном `config/llm.json` он выключен: `enabled: false`, `actions: []`.
- Закрытый allowlist: `memory.recall`, `memory.search`, `memory.list`, `memory.get`, `knowledge.context`, `working-memory.list`. Только явно перечисленное человеком read-only действие может выполняться без отдельного подтверждения.
- Запись, удаление, подтверждение/отклонение, изменение состояния, неизвестные действия и любые внешние/побочные действия не покрываются политикой и продолжают требовать явного подтверждения.
- Gate записывает отдельное синхронное событие `llm.tool.proposal_policy_approved` с правилом, действием, аргументами и timestamp до исполнения. Ошибка аудита блокирует исполнение.
- Гарантии approval gate для остальных предложений, actor как структурная метка, а также проверки разрешений ActionRegistry не изменены. Модель не может читать, задавать или менять политику.
- GUI, OS-level authentication, secret vault, plugin/service authentication, policy UI, per-surface и time-bounded policy остаются незавершёнными. Stage 4 не завершён; Stage 5 отложен.
- `config/llm.json` остаётся `enabled: false`; production token-ID parity не доказана; universal prompt parity не заявляется.
- Локальные `npm ci` / `npm test` в рамках удалённой операции не запускались; результаты будут зафиксированы по GitHub Actions для точного коммита.

## 2026-12-24 — записан ADR о политике подтверждения read-only действий

- Добавлен парный RU/EN ADR о будущей политике, которую задаёт человек в доверенной конфигурации; по умолчанию она выключена и может охватывать только явно утверждённые read-only действия.
- Запись, удаление и внешние/побочные действия всегда требуют явного подтверждения человека. Модель не может задавать политику или одобрять собственное предложение.
- Описаны enforcement в доверенном host-коде, fail-closed, обязательный аудит источника policy-approved, сохранение permission checks и гарантий существующего approval gate.
- Обновлены Roadmap Stage 4 и RU/EN inventory точек входа. Политика, auto-approve, UI политики и per-surface policy не реализованы; Stage 4 не завершён, Stage 5 остаётся отложенным.
- Только документация: production code, тесты, конфигурация и workflow не менялись. Закоммиченный `config/llm.json` остаётся `enabled: false`; production token-ID parity не доказана.

## 2026-12-24 — документационная сверка после улучшения CLI approval UX

- Обновлены парные справочники команд, статусы проекта и отчёты готовности LLM; также синхронизированы PROJECT_ROADMAP, инвентаризация точек входа, UI-agnostic ADR и контрольные формулировки текущего CI.
- Документация описывает минимальный CLI/TUI-интерфейс: нумерованный список, индексные псевдонимы и сохранённую адресацию по полному UUID. GUI/window confirmation остаётся будущей работой.
- Изменения документационные; production code, тесты, конфигурация и approval gate не менялись.

## 2026-12-24 — системно исправлено лишнее экранирование в тестах CLI-подтверждения

- Проверен весь раздел тестов нумерованного списка предложений. Исправлено оставшееся лишнее экранирование точки в проверках разрешения `memory.read` и точной метки времени истечения.
- Проверки по-прежнему требуют точное имя разрешения и точную дату со временем; проверки индексов, имени действия и JSON-аргументов также сохраняют точные ожидаемые значения.
- Изменены только регулярные выражения тестов и эта запись документации. Поведение production CLI и путь подтверждения не менялись.

## 2026-12-24 — исправлено лишнее экранирование аргументов в тесте CLI-подтверждения

- Исправлено лишнее экранирование фигурных скобок в проверке строки аргументов предложения `memory.recall`. Регулярное выражение по-прежнему проверяет точный JSON `{"query":"status"}`, а не произвольное содержимое строки.
- Изменены только тестовое выражение и эта запись документации; поведение production CLI не менялось.

## 2026-12-24 — исправлено лишнее экранирование в тесте CLI-подтверждения

- В новом тесте нумерованного списка предложений исправлено лишнее экранирование точки в регулярном выражении для действия `memory.recall`. Проверка по-прежнему требует точного имени действия.
- Изменён только тест и эта запись документации; поведение production CLI не менялось.

## 2026-12-24 — улучшен CLI UX подтверждения предложений

- Команда «предложения» теперь показывает нумерованный список ожидающих предложений с индексом от 1 и полным ID; действие, аргументы, разрешение и срок действия сохранены в выводе.
- Команды «подтвердить <индекс>» и «отклонить <индекс>» принимают индекс как короткий псевдоним для точного ID из последнего показанного списка. Перед передачей в CLI approval bridge ID повторно сверяется с текущим списком ожидающих предложений; отсутствующий, истёкший или уже обработанный индекс завершается отказом. Полный UUID остаётся поддержан.
- Индекс не является ID и не меняет путь подтверждения: bridge по-прежнему выдаёт одноразовый permit только для точного proposal ID; approval gate сохраняет одноразовость, expiry, audit, повторную проверку разрешений, actor: user и защиту от replay. Код approval gate, bridge, permission manager и action registry не менялся.
- Добавлены тесты нумерации, точного approve/reject по индексу, отказа для неизвестного/устаревшего индекса и сохранения полного UUID. Существующие тесты gate по replay, expiry, audit failure и execution-time permission recheck остаются частью полного набора.
- Реальная LLM остаётся выключенной в закоммиченной конфигурации (config/llm.json: enabled: false).

## 2026-12-24 — доступность и подтверждение в UI-agnostic runtime

- В UI-agnostic runtime ADR добавлен раздел о доступности и явном подтверждении: точное предложение, голосовые риски, будущие тактильные поверхности, Брайль, планируемая мобильная платформа Android и ограничения для детского использования.
- В руководство доступности добавлено примечание о будущих голосовых и тактильных поверхностях, модели подтверждения без обязательного CLI ID, Android и границах поддержки iOS.
- В инвентаризацию точек входа добавлены будущие голосовые и тактильные entry points; реализация и тестовое покрытие не заявляются.
- Изменения только документальные. Никакая поверхность, approval policy или подтверждение голосом/тактильно не реализованы. Stage 4 не завершён; Stage 5 остаётся deferred. Реальная LLM выключена в закоммиченной конфигурации (`config/llm.json`: `enabled: false`). Production token-ID parity не доказана.

## 2026-12-24 — исправлено преобладание русского языка в манифесте контрольных точек

- Переформулированы русскоязычные описания в `docs/Ru/Project/Checkpoints/Ru_CHECKPOINT_MANIFEST.md`, чтобы кириллические буквы преобладали над латинскими по правилу `documentation-bilingual.test.js`. Технические идентификаторы, числа, перечни коммитов, результаты CI и выводы сохранены. Английский манифест не изменялся. Производственный код не менялся.

## 2026-12-24 — исправлены относительные ссылки в UI-agnostic runtime ADR

- Исправлены относительные ссылки на документы доступности в RU/EN ADR после проверки фактической структуры `docs/Ru/Guides/` и `docs/En/Guides/`. Содержание ADR не менялось; production-код не изменялся.

## 2026-12-24 — записано архитектурное решение об UI-agnostic runtime и подключаемых поверхностях

- Добавлен парный ADR: runtime Kapuna_Core отделён от пользовательских поверхностей; CLI остаётся первой реализованной terminal surface, а Electron, web, Discord и voice определены как будущие клиенты одного runtime.
- Зафиксирована граница: поверхности передают ввод, отображают ответы/предложения и пересылают явные approve/reject через общий runtime approval path; они не дублируют core logic, не принимают решения о permissions, не назначают actor и не обходят approval gate. Внутренние stores/registries/gate не должны передаваться клиентам.
- Описаны ограничения текущей композиции, будущий ограниченный client-facing adapter/API, локальные STT/TTS как отдельные сервисы, accessibility и требования безопасного age-appropriate/assistive use. Electron, web, Discord, voice services и универсальный surface API не реализованы.
- Только документация: код, тесты, конфигурация и workflow не изменялись. Закоммиченный `config/llm.json` остаётся `enabled: false`; production token-ID parity не доказана; universal prompt parity не заявляется. Stage 4 не завершён, Stage 5 остаётся deferred.

## 2026-12-24 — зафиксировано решение о границе доверия для local loopback

- В парном trust-boundary ADR принято явное решение: для локального однопользовательского сценария Ollama на `127.0.0.1` с CLI-подтверждением достаточно структурной actor-метки, явного подтверждения и существующих гарантий approval gate. Actor остаётся меткой, не аутентификацией; CLI не проверяет OS-личность.
- OS-level authentication отложена до remote/multi-user сценариев: remote provider, несколько человеческих principals и будущие plugin/service entry points. Будущий GUI будет использовать ту же модель, что CLI (структурная метка + явное подтверждение через approval gate), без заявления более сильной проверки личности.
- Решение фиксирует модель доверия для проектирования GUI и планировщика, но ничего не реализует. GUI, OS-level authentication, secret vault, plugin/service authentication и включение remote provider не реализованы. Перед реальным использованием remote provider по-прежнему требуются secret vault и OS-level-authentication review.
- Stage 4 не завершён; Stage 5 остаётся deferred и не завершён. Закоммиченный `config/llm.json` остаётся `enabled: false`. Production token-ID parity не доказана; Lab token-ID parity 343/343 не является доказательством production parity; универсальная prompt parity не заявляется.
- Только документация: production code, тесты, конфигурация и workflow не изменялись.

## 2026-12-24 — добавлен design-only ADR для планировщика нескольких задач

- Добавлен парный ADR `docs/Ru/Technical/Planner/Ru_MULTI_TASK_PLANNER_DESIGN.md` / `docs/En/Technical/Planner/En_MULTI_TASK_PLANNER_DESIGN.md`: назначение, требования Stage 5, dry-run preview, зависимости, объединение результатов, проверка противоречий, отмена, тайм-ауты, лимиты ресурсов, аудит и явное подтверждение значимых операций.
- Планы определены как недоверенные предложения, а не исполнение. Модель не получает автономного доступа; auto-confirmation запрещён; каждое значимое действие должно пройти approval gate и execution-time permission check.
- Описаны ContextManager, tool request orchestrator, approval gate, audit, permissions и working memory; рассмотрены partial failure, retry/idempotency, независимость задач, противоречия, in-flight cancellation и хранение состояния без скрытой записи в память.
- Roadmap Stage 5 фиксирует design ADR, но оставляет реализацию deferred и Stage 5 незавершённым. Устаревший статус Stage 7 сверён с локальным smoke test и его ограничениями.
- Реализация не добавлялась: нет planner, parallel execution, multi-agent, auto-retry или GUI plan preview; новые actions, commands, config keys и env vars не добавлялись.
- Закоммиченный `config/llm.json` остаётся `enabled: false` (default provider `mock`, Ollama disabled). Production token-ID parity не доказана; Lab token-ID parity 343/343 не является production parity; универсальная prompt parity не заявляется.
- Только документация: `src/**`, `testes/**`, `config/**` и `.github/workflows/**` не изменялись. Реализация требует отдельного согласования и решения оставшихся вопросов Stage 4 либо их явного документированного deferred/accepted-risk решения.

## 2026-12-24 — локально выполнена контролируемая проверка Stage 7; результаты записаны

- Добавлены парные RU/EN результаты проверки Stage 7 для контролируемого пути локального адаптера приложения с Ollama **0.32.6** и моделью `ministral-3:3b`; значение `num_ctx=4096` не менялось.
- Зафиксированы результаты **PASS** для запуска CLI, обычного диалога с моделью, подготовленного read-only `memory.recall`, явного подтверждения, отклонения read-only предложения, проверки хешей файлов памяти, timeout (`timeoutMs=1`) и корректного завершения. В документе также отмечено, что попытка запроса на запись не создала предложения, для обычного диалога не было точного сравнения хешей памяти до и после, а JSON профиля timeout первоначально потребовал удаления UTF-8 BOM.
- Явно сохранены ограничения: нет отмены активного запроса через Ctrl+C с привязкой к запросу CLI, нет доказательства отмены HTTP-запроса на стороне провайдера, нет production token-ID parity, нет универсальной prompt parity, не проверялись удалённый провайдер и GUI-подтверждение. Lab token-ID parity **343/343** не является production parity.
- Только документация. Производственный код, тесты, конфигурация, tokenizer assets, разрешения, схема памяти и workflow не менялись. Включённые профили оставались вне репозитория; закоммиченный `config/llm.json` остаётся `enabled: false`.

## 2026-12-24 — подготовлен план Stage 7 smoke test для Ollama adapter

- Добавлены парные документы `docs/Ru/Technical/LLM/Ru_STAGE7_SMOKE_TEST_PLAN.md` и `docs/En/Technical/LLM/En_STAGE7_SMOKE_TEST_PLAN.md`: границы application-path теста, preconditions, временный профиль, PowerShell-инструкция, dialogue/tool proposal/approval/rejection/no-approval/timeout сценарии, pass/fail, откат и evidence.
- Временный профиль создаётся вне репозитория из `config/llm.ollama.template.json` и запускается через поддерживаемый `--llm-config`. Закоммиченный `config/llm.json` не изменялся и остаётся `enabled: false`; включённый профиль нельзя добавлять в Git.
- Зафиксировано ограничение CLI: Ctrl+C закрывает readline, но не отменяет активный запрос через AbortSignal. План проверяет timeout; request-scoped cancellation через CLI не заявляется как поддерживаемая функция.
- Smoke test не запускался; live-результаты и успешное прохождение не заявляются. Production code, tokenizer, permissions, memory schema, Ollama settings, `num_ctx` и workflow не менялись.

## 2026-12-23 — добавлена Lab-only диагностика span-by-span diff

- Добавлен `Tokenizer_Lab/experiment_span_diff.cjs`: для пяти прежних фрагментов сопоставляет по индексам spans композиции экспортированных production helpers с Lab spans из compatibility pattern + category collapse; показывает размеры списков и первый отличающийся индекс с предыдущим, текущим и следующим элементами.
- Production-side список является диагностической композицией экспортированных `splitPreservingMatches()` и `splitGpt2Custom()` с source-verified private regex stages. Это не публичный production spans API и не прямое извлечение spans из полного production pipeline. Lab spans также не являются production spans или token IDs.
- Скрипт опубликован, локальный запуск пользователем ожидается. Числа и конкретное правило различия не записываются до анализа фактического локального вывода; причина на уровне конкретного правила пока не локализована.
- Скрипт не вызывает Ollama, не выполняет generation, не собирает prompt и не меняет `num_ctx` или настройки Ollama. Production tokenizer и поведение не изменялись; исправление не применялось. Production prompt counter остаётся открытым; `config/llm.json` остаётся `enabled: false`.

## 2026-12-23 — добавлен Lab-only эксперимент источника приоритета BPE

- Добавлен `Tokenizer_Lab/experiment_bpe_priority.cjs`: сравнивает `merge-index` и `vocab-rank` на одинаковых Lab-фрагментах с неизменными pre-tokenization, whole-fragment lookup и набором допустимых merge-пар.
- Скрипт опубликован, локальный запуск пользователем ещё не выполнен. Экспериментальные числа не записаны, выводы о причине расхождения не сделаны.
- Production tokenizer и его стандартное поведение не изменялись; workflow и настройки Ollama не менялись; `config/llm.json` остаётся `enabled: false`. Prompt counter +2/+7 остаётся открытым.

## 2026-12-23 — анализ доступа к production pre-tokenization spans

- Проверен публичный интерфейс `tekken-v13.js`: экспортированы две вспомогательные функции разделения, но полного публичного метода, возвращающего spans всего production pipeline, нет; массив шаблонов и BPE-подсчёт одной части приватны.
- По условию задачи диагностический скрипт сравнения spans не создавался. Вместо него дополнен парный RU/EN анализ: описаны доступные экспорты, ограничение интерфейса и причина, по которой нельзя выдавать внешнюю копию pipeline за настоящие production spans.
- Зафиксированы результаты chunk localization: длинный System +3 на первой строке; многострочный User +1/+1/+1/+1/+2/0/0 по строкам, сумма +5 против +7 для целого тела; лексические фрагменты — delta 0.
- Причина +2/+7 остаётся недоказанной. Production tokenizer, конфигурация, тесты и workflow не менялись; `config/llm.json` остаётся `enabled: false`.

## 2026-12-23 — исправлена адресация Ollama API и диагностика runner

- Локальная диагностика теперь берёт API base из `OLLAMA_URL` существующего prompt-parity скрипта. Это сохраняет префикс `/api` и направляет проверки на `/api/version` и `/api/show`; прежняя корневая адресация `/version` и `/show` вызывала HTTP 404.
- Проверки разделены по этапам: версия Ollama и SHA-256 шаблона проверяются до обнаружения runner. Ошибки version, show, runner discovery и health теперь указывают конкретный этап и URL. Обнаружение runner проверяет командные строки Ollama независимо от точного имени executable и принимает `--port N` и `--port=N`.
- Изменения ограничены локальным диагностическим скриптом и документацией. Production tokenizer, prompt rendering/counting, workflow, настройки Ollama и `config/llm.json` не менялись; реальная LLM остаётся выключенной, а +2/+7 остаются открытыми.

## 2026-12-23 — косметическое исправление отображения terminal LF в диагностике

- Исправлена только строка описания template framing в `Tokenizer_Lab/diagnose_production_prompt_delta.py`: конечный LF теперь явно обозначен как байт `0x0A`, без двусмысленного буквального `\\n`.
- Изменено только отображение. Prompt rendering, prompt bytes, token-ID arrays, production/lab counts и вся логика сравнений не менялись. Production prompt counter +2/+7 остаётся открытым; `config/llm.json` остаётся `enabled: false`.

## 2026-12-23 — добавлена диагностика production prompt counter +2/+7

- Добавлен локальный `Tokenizer_Lab/diagnose_production_prompt_delta.py`: сравнивает runner `/tokenize` и лабораторные token-ID arrays для двух проблемных fixtures, выводит точные prompt bytes, первый diff и разбивку System/User/LF против production counts.
- Лабораторные ID используются как проверенный proxy для Ollama, не как production IDs; production Tekken API по-прежнему возвращает только counts. Parity 343/343 не является доказательством production prompt parity.
- Production tokenizer и runtime logic не менялись. Скрипт предназначен для локального запуска; CI workflow не менялся. Реальная LLM остаётся выключенной (`config/llm.json: enabled=false`), а +2/+7 остаются открытыми до локального запуска и анализа результата.

## 2026-12-23 — сверка PROJECT_STATUS с актуальной main

- Обновлены только парные `Ru_PROJECT_STATUS.md` и `En_PROJECT_STATUS.md` с текущей контрольной точкой GitHub `main`: HEAD `77c4a435a442bebb17a4251770cb2edad907edd0`, GitHub Actions Tests #773, Run ID `51352201709`; Windows и Ubuntu — **700/700**, 0 ошибок и 0 пропусков, token-ID parity **343/343** на обеих платформах.
- Уточнены границы Stage 4: согласованный объём hardening закрыт, но GUI confirmation, OS-level authentication, аутентификация будущих plugin/service entry points и secret vault остаются отложенными задачами.
- Явно отражено, что `config/llm.json` остаётся `enabled: false`; production prompt counter +2/+7 не закрыт лабораторным результатом 343/343.
- Уточнена provider-independent boundary: выбор провайдера/модели остаётся в доверенной host-конфигурации; калибровка на `ministral-3:3b` не привязывает ядро к одной модели.
- Изменения документационные; runtime, исходники, тесты, конфигурация, tokenizer и workflow не изменялись.

## 2026-12-23 — Stage 4 hardening: согласованный объём закрыт

- COMMIT 1: `8c2456c13327a9a69c1d1cd2bcf0974a2ea800cc`; CI #770, Run ID `51345099277`, точный HEAD — success: Windows **700/700**, Ubuntu **700/700**, 0 ошибок и 0 пропусков; token-ID parity **343/343** на обеих платформах.
- COMMIT 2: `869ca613b1d06e101c02c04cdb180c4e43b8caf6`; CI #771, Run ID `51345804758`, точный HEAD — success: Windows **700/700**, Ubuntu **700/700**, 0 ошибок и 0 пропусков; token-ID parity **343/343** на обеих платформах.
- В согласованный объём вошли парные ADR о trust boundary, парная inventory точек входа и восемь bypass regression-тестов. Проверка не выявила реального обхода permission/approval gate; runtime enforcement не менялся.
- Автоматическая вставка записей в индексы в COMMIT 1 пропустила уже существовавшие разделы Security. Это обнаружено при проверке diff; обе RU/EN записи ADR и inventory добавлены в индексы отдельным COMMIT 2 вместе с манифестами. Ничего не скрывалось и файлы не удалялись.
- `actor`/`context` — структурная метка, а не аутентификация или доказательство личности. Наличие значения `user` само по себе не подтверждает, что вызов сделал человек.
- GUI confirmation, OS-level authentication, plugin/service authentication и secret vault остаются будущими задачами; Stage 4 не объявляется полностью завершённым.
- `config/llm.json` остаётся `enabled: false`; production prompt counter +2/+7 остаётся открытым. Новые локальные `npm ci`/`npm test` в рамках удалённой операции не запускались; результаты выше — GitHub-hosted CI.

## 2026-12-23 — корректирующий коммит пилота курируемых знаний

- Commit 1 (`8de3d70`) завершился красным CI из-за двух ошибок оформления: README модуля находился вне разрешённого дерева документации, а тест system prompt учитывал регистр первой буквы.
- Исправлено корректирующим коммитом: описание перенесено в парный справочник RU/EN, отдельный README удалён, проверка prompt исправлена без изменения самого prompt.
- Контрольный манифест должен ссылаться на исправленный HEAD и CI Run ID именно корректирующего коммита.

## 2026-12-23 — скелет отдельного модуля курируемых знаний первой помощи

- Добавлен отдельный read-only модуль локальной загрузки и лексического retrieval; он не связан с MemoryStore и не подключён к runtime-контексту.
- Добавлены строгая проверка схемы JSON и ограниченного YAML-подмножества, запрет неизвестных полей, ограничение результатов и fail-closed для неизвестного запроса.
- В репозитории есть только явно помеченная PLACEHOLDER-запись. Реального медицинского контента, проверенных источников и одобренных лицензий нет; человеческая курация обязательна до добавления любого материала.
- В system prompt добавлена инструкция цитировать только применимые проверенные записи и их дисклеймер, не придумывать процедуры/дозировки/экстренные номера и учитывать юрисдикцию. Это инструкция модели, не техническая гарантия.
- Реальная LLM остаётся выключенной (config/llm.json: enabled=false); production prompt counter (+2/+7) остаётся открытым. Retrieval не интегрирован в runtime.

# Журнал изменений подготовительного этапа

[🇷🇺 Русский](Ru_CHANGELOG_PREP.md) | [🇬🇧 English](../En/En_CHANGELOG_PREP.md)

Этот журнал фиксирует подготовку Karina_Core до включения реальной LLM-интеграции. Числа тестов в исторических записях относятся к соответствующим контрольным точкам и не являются текущим результатом. Актуальная проверка описана в `CHECKPOINT_MANIFEST.md`.

## 2026-12-23 — проектирование provenance знаний

- Добавлены парные ADR-документы о текущем происхождении записей, временной актуальности, границах confidence и будущей модели цитирования.
- Зафиксировано решение не менять схему MemoryStore v4 и семантику confidence; `source` остаётся свободной непустой строкой с рекомендуемым, но не обязательным текстовым соглашением.
- Добавлен регрессионный тест сохранения source через MemoryStore list/search и передачи исходной строки в KnowledgeContextBuilder; формат источника не принудителен, схема v4 не расширена.
- Обновлены индексы RU/EN и дорожная карта: устранено устаревшее описание окна напоминаний ±5 минут; текущая реализация выбирает только записи с `expiresAt <= now`.
- Runtime-поведение, MemoryStore, системный prompt и LLM-клиенты не изменялись. Внешний retrieval, embeddings, интернет и отдельная база знаний отложены.
- Конфигурация реальной LLM остаётся выключенной по умолчанию; калибровка production prompt counter (+2/+7) остаётся открытой.

## Подготовительный этап 1

- CLI prompt теперь использует имя помощника из конфигурации.
- `CommandRegistry` хранит каталог команд и ссылку на менеджер разрешений в приватных полях.
- Имена команд проверяются до поиска и выполнения.
- Добавлены четыре регрессионных теста.
- Добавлены `.gitignore`, `AUDIT_REPORT.md` и `PROJECT_ROADMAP.md`.
- Статус готовности LLM исправлен: подключение провайдера отложено до устранения блокирующих проблем.

## Обращение с данными

Файлы runtime в `memory/` и `logs/` не переписывались автоматически. Проблемы истории MemoryStore не исправлялись путём скрытой замены пользовательских данных.

## Этап 2 — промежуточный инкремент

- Каскадное удаление связей теперь отражается в истории отдельными событиями `relation_deleted`.
- Исправлено построение последовательности событий и hash chain для нескольких событий в рамках одной операции удаления.
- Добавлены два регрессионных теста.
- Историческая контрольная точка тестов: 359/359.
- Runtime-файлы памяти не заменялись; совместимость legacy history оставалась отдельной задачей.

## 2026-12-19 — MemoryStore v4

- Формат сохраняемой памяти обновлён до v4.
- Добавлено отдельное сохранение `legacyHistory` и контрольная сумма `baseline` для ранее существовавшего состояния, которое не представлено в современной истории.
- Добавлено безопасное чтение v3: чтение не переписывает файл, преобразование в v4 выполняется при следующей фактической записи.
- Переработан `verifyIntegrity()`: метод повторно применяет переходы записей и связей, а затем сравнивает восстановленное состояние с текущим.
- Добавлен `getLegacyHistory()` и предупреждения целостности для непроверенной legacy history и baseline.
- Добавлены тесты совместимости старого формата, недопустимых переходов, жизненного цикла после перезапуска и имитации ошибки rename.
- Историческая контрольная точка: 368/368 тестов; проверки синтаксиса исходников: 18/18.
- Три архивных файла памяти оставались побайтно неизменными во время анализа.

## 2026-12-20 — укрепление LLM boundary и защита параллельной записи памяти

- Запрещены чувствительные к прототипу идентификаторы провайдеров (`__proto__`, `prototype`, `constructor`); добавлены отрицательные тесты конфигурации.
- Для записи MemoryStore добавлен протокол эксклюзивного lock-файла и проверка ревизии SHA-256 под блокировкой.
- Устаревшие экземпляры MemoryStore теперь завершают запись ошибкой `MEMORY_CONFLICT`, а не молча перезаписывают состояние, уже сохранённое другим процессом.
- Добавлен многопроцессный интеграционный тест: два независимых процесса загружают один снимок; одна запись проходит, вторая получает конфликт. Итоговый файл повторно открывается и проверяется на целостность.
- Многопроцессный тест успешно повторён 10 раз.
- Обновлены документация MemoryStore, Roadmap, LLM readiness и checkpoint, а также двуязычная документация README.
- Исторические результаты набора тестов: **447/447** до проверки предложений инструментов и **451/451** после неё.
- Исходные файлы памяти, runtime-журналы, `package-lock.json` и исходные ZIP-архивы оставались побайтно неизменными.
- Поведение lock-файлов и замены файлов на Windows на тот момент ожидало подтверждения CI.

### Проверка предложений инструментов и шлюз подтверждения

- Добавлен `ActionRegistry.validate()` для проверки входных данных без побочных эффектов, выдачи разрешений или выполнения обработчика.
- Добавлен `LLMToolProposalValidator`: он сверяет предложения модели с доверенным allowlist объявленных инструментов и схемами ActionRegistry, возвращая неизменяемые предложения с обязательным подтверждением. Сам валидатор ничего не выполняет.
- Добавлен `LLMToolApprovalGate`: краткоживущие предложения хранятся в памяти процесса; перед выполнением синхронно записывается аудит; используется доверенный `actor: user`; разрешение перепроверяется; предусмотрены срок действия и защита от повторного выполнения.
- Добавлены тесты ошибок аудита, истечения срока, явного подтверждения, повторной проверки разрешений, replay и параллельных попыток подтверждения.
- Для ограничения памяти шлюза заданы пределы: не более 128 ожидающих предложений и 10 000 уникальных ID предложений за время жизни процесса.
- Доверие к подтверждению усилено: шлюз требует callback `approvalAuthorizer`, предоставленный host-уровнем, и больше не считает переданный вызывающим boolean доказательством согласия. Callback получает неизменяемый снимок конкретного предложения; при отказе или ошибке callback выполнение блокируется.
- В контексте выполнения ActionRegistry запрещены выбранные вызывающим акторы `assistant` и `system`; допустимы только `user` и `unknown`. Аргументы actor от модели отклоняются строгими схемами.
- Исторические контрольные точки после этапов усиления: 460/460, 461/461 и 465/465 тестов.

## 2026-12-20 — интеграция CLI approval bridge

- Добавлен `src/llm/cli-approval-bridge.js`: шлюз подтверждения скрыт за приватным closure и выдаёт одноразовое разрешение только для точного ID предложения, который человек явно ввёл в CLI.
- Добавлены команды CLI `предложения`, `подтвердить ID` и `отклонить ID`.
- Список ожидания показывает точное действие, аргументы, требуемое разрешение и срок действия до принятия решения.
- `initializeComponents()` связывает валидатор предложений, шлюз подтверждения и CLI bridge, сохраняя внутренние механизмы подготовки и подтверждения закрытыми.
- Добавлены тесты запрета прямого вызова, одноразовых разрешений, точных ID и конкурентных запросов, а также end-to-end тесты подготовки, просмотра, подтверждения, отклонения и защиты от повторного выполнения.
- Историческая контрольная точка: **470/470 тестов**; полный архив восстановления был независимо распакован и также прошёл 470/470.
- Проверки синтаксиса JavaScript прошли. Файлы памяти, runtime-журналы, `package-lock.json` и `config/permissions.json` оставались побайтно неизменными.
- Подтверждение через CLI выражает явное намерение человека, но не является криптографической проверкой личности операционной системой. GUI-подтверждение и Windows CI на тот момент оставались будущей работой.
- Публичный фасад `llmToolApproval.prepare()` удалён. Текущий API компонентов не позволяет напрямую подготавливать предложения; внутренний шлюз и CLI-команды сохранены для будущего доверенного orchestration layer.

## 2026-12-20 — текстовая Mock-сессия диалога

- Добавлен `src/llm/conversation-session.js` с фиксированным доверенным system prompt, ограниченной историей ходов в памяти, последовательной отправкой запросов, безопасной очисткой и запросами только с текстом.
- Сессия не объявляет инструменты и не имеет ссылок на MemoryStore, ActionRegistry, PermissionManager или внутренние механизмы подтверждения.
- Ответы с вызовами инструментов отклоняются; неуспешные запросы не меняют историю.
- Узкий интерфейс `llmConversationSession` открыт из `initializeComponents()`; класс сессии экспортирован для изолированных тестов.
- Добавлены модульные и интеграционные тесты успешного Mock-диалога, ошибок, отклонения tool calls, конкурентных отправок, лимитов истории и очистки во время запроса.
- Историческая контрольная точка: **477/477 тестов** в Linux-контейнере Node.js 22.16.0. Проверки синтаксиса исходных JavaScript-файлов прошли.

## 2026-12-20 — безопасная CLI-команда для Mock-диалога

- Добавлена команда `диалог <сообщение>`, которая обращается только к `llmConversationSession`; команда `диалог очистить` очищает историю сессии в памяти процесса.
- Если LLM выключена (это значение по умолчанию), команда сообщает `LLM_DISABLED` и не вызывает провайдера.
- Добавлены интеграционные тесты включённого Mock-диалога, очистки истории и поведения при выключенной по умолчанию LLM.
- Историческая контрольная точка после подключения CLI: **481/481 тест** в Linux-контейнере Node.js 22.16.0.
- Команда не имеет доступа к инструментам, памяти, разрешениям или шлюзу подтверждения.

## Подготовка публичного дерева исходников

- Из публикуемого дерева удалены локальные диагностические результаты, снимки аудита кодировок с абсолютными путями рабочей станции, резервные копии тестовых файлов и диагностический помощник `test-actual-text.js`.
- Файл `test-actual-text.js` автоматически обнаруживался `node --test` из-за имени, хотя не содержал тестовых утверждений. Его удаление изменило отображаемое количество тестов с 520 до 519, не удалив реальный тест.
- Добавлена документация `config/README.md` о безопасных конфигурационных файлах и запрете хранения credentials провайдера в отслеживаемых JSON.
- Сохранены `logs/README.md`, `memory/README.md` и placeholders `.gitkeep`; runtime-журналы и состояние памяти исключены из репозитория.
- Очищенное дерево прошло **519/519 функциональных тестов**, без ошибок и пропусков; все исходные JavaScript-файлы прошли `node --check`.
- Позднее добавлена проверка двуязычности документации. GitHub Actions на контрольном коммите `cb33f9d` подтвердил **520/520 тестов** на Ubuntu и Windows.
- Все исторические числа тестов относятся к своим контрольным точкам и не должны трактоваться как текущий результат.

## 2026-12-20 — публичная документация и аудит разрешений

- Добавлена двуязычная политика открытого проекта, охватывающая бесплатное использование, самостоятельное развёртывание, сторонние модели и конфиденциальность.
- Roadmap расширен отдельными будущими модулями для создания текста, изображений, аудио и видео, а также обучения и доступного взаимодействия.
- Обновлены устаревшие руководства по MemoryStore v4, ActionRegistry, CommandRegistry, ядру, системе знаний и безопасности.
- Удалены внутренние исследовательские упоминания из актуальных проектных файлов и из `.gitignore`.
- При сверке зарегистрированных действий обнаружено отсутствующее начальное разрешение `memory.confirm`; оно добавлено в `config/permissions.json` вместе с регрессионным тестом.
- GitHub Actions на коммите `5719a65` подтвердил **521/521 на Ubuntu и 521/521 на Windows**, без ошибок и пропусков. После этого в PR менялась только Markdown-документация.

## 2026-12-20 — хартия FOC × THHO и правила участия

- Добавлены двуязычные Хартия сообщества FOC × THHO и Политика названий и обозначений.
- Добавлен отдельный обзор истории и философии FOC × THHO, чтобы сохранить творческий контекст и не смешивать его с лицензией программного обеспечения.
- Прямо указано, что документы FOC × THHO не являются юридической лицензией на программное обеспечение и не изменяют Apache License 2.0.
- Добавлены пояснительная политика лицензирования, процесс участия с DCO, правила безопасного участия молодых авторов и политика проверки сторонних материалов.
- Добавлен двуязычный процесс релизов и безопасности с описанием GitHub Releases, SHA-256 и Security Advisories по мере доступности.
- README, CONTRIBUTING и SECURITY дополнены ссылками и уточнениями. Разграничены самостоятельное использование помощника детьми и участие молодых людей в разработке в качестве авторов.
- `LICENSE.txt`, исходный код и конфигурация в рамках этого набора документационных изменений не менялись.

## 2026-12-21 — сквозной аудит LLM boundary и исправления

- Сериализация результата инструмента Ollama исправлена для использования нативного поля `tool_name` при сохранении проверки корреляции общего контракта.
- Недоверенный контекст памяти и знаний перенесён из system role в отдельное сообщение пользовательского уровня в обычном диалоге.
- Тайм-аут диалога и обработка AbortSignal расширены на получение контекста. Уже отменённые запросы не начинают чтение памяти; отмена во время получения контекста останавливает вызов модели.
- Для закрытых ID предложений добавлены краткоживущие replay tombstones и стабильный результат `LLM_TOOL_PROPOSAL_ALREADY_USED`.
- Совокупный лимит символов результатов инструментов теперь проверяется на весь пакет; при этом резервируется место для каждого ещё не разрешённого вызова.
- Отклонение просроченного предложения возвращает явный результат об истечении срока.
- Идентификаторы провайдеров приведены к каноническому нижнему регистру без удаления поддержки пользовательских адаптеров.
- Жёстко заданные CLI-сообщения с именем Микки заменены использованием настроенной идентичности помощника.
- Локальный экспериментальный профиль Ollama обновлён до `ministral-3:3b`; стандартный `config/llm.json` по-прежнему выключен. Локальный профиль и резервные файлы исключены из Git.
- Добавлен end-to-end тест Mock-сценария Ollama с подтверждением и продолжением диалога.
- Исторический результат автоматического набора: **605/605 тестов** в Linux-контейнере Node.js 22.16.0.
- Пользователь выполнял прямые проверки Ministral/Ollama. Live-проверка адаптера приложения, Windows PowerShell и свежий GitHub Actions на тот момент оставались ожидающими.

## 2026-12-21 — независимая Vision-служба и просмотр рабочего стола Windows

- Добавлены независимые от провайдера `VisionService` и реестр, а также отдельный Ollama-адаптер анализа изображений в `config/vision.json`. Модель Vision по умолчанию — `ministral-3:3b`; она отделена от активной разговорной LLM.
- Добавлен `DesktopCapture` для однократного снимка виртуального рабочего стола Windows. Захват требует явного разрешения `desktop.capture` и запускается только пользовательской командой `экран посмотреть`.
- Добавлены команды `экран статус`, `экран разрешить`, `экран запретить` и `экран посмотреть [вопрос]`. Разрешение, выданное через CLI, действует до завершения текущего процесса; в стандартном файле выданных разрешений `desktop.capture` отсутствует.
- Снимки хранятся во временном каталоге с уникальным именем и удаляются после обработки. Байты изображений не записываются в память или журналы; аудит содержит только метаданные события.
- Результат Vision передаётся активной разговорной LLM как временный, явно недоверенный дополнительный контекст. Это сохраняет независимость визуальной модели и позволяет другой настроенной чат-модели использовать тот же результат анализа.
- Фоновый захват, управление мышью, управление клавиатурой и автономный доступ к экрану не добавлялись.
- Добавлены тесты конфигурации, провайдера, сервиса, захвата, CLI, отмены и передачи контекста.
- Историческая контрольная точка: **625/625 тестов** в Linux-контейнере Node.js 22.16.0.
- Реальный захват рабочего стола Windows и live-запрос к визуальной модели Ollama требуют интерактивной сессии Windows; свежий GitHub Actions на тот момент ещё ожидался.

## 2026-12-21 — основа ContextManager

- Добавлен `ContextManager` и подключён к `LLMConversationSession` как предварительная граница проверки контекста.
- Сохранены существующие жёсткие лимиты и fail-closed поведение; обрезка истории, автоматическое суммирование и запись на диск не вводились.
- Добавлен внедряемый контракт счётчика токенов. Пока совместимый с Ministral счётчик не проверен, активная сессия явно остаётся в режиме `character-guarded`; точность токенного окна не заявляется.

## 2026-12-21 — согласование ограничений ContextManager

- Исправлена проверка длины истории: отдельный лимит 80 000 символов теперь применяется независимо и не поглощается общим бюджетом контекста.
- Максимальное число сообщений согласовано с полным поддерживаемым пакетом: 40 сообщений диалога и до четырёх сообщений system/runtime/memory/vision.
- Сериализованные схемы инструментов включены в предварительный расчёт размера ContextManager и передаются внедрённому счётчику токенов, как и на входной границе LLMClient.
- Добавлены регрессионные тесты независимого лимита истории, сборки сообщений при полной ёмкости, учёта схем инструментов и некорректных коллекций инструментов.
- Целевые тесты: 25/25; полный набор: **635/635** в Linux-контейнере.

## 2026-12-21 — подсчёт Tekken v13 и интеграция с ContextManager

- Переданный `Tokenizer_Lab/tekken.json` определён как Tekken v13 для Ministral 3; его SHA-256 точно совпал с официальным tokenizer asset `Ministral-3-3B-Instruct-2512`.
- Добавлен JavaScript BPE-счётчик без runtime-зависимостей, со строгой проверкой Tekken v13 asset и renderer prompt для Ollama `ministral-3:3b`. Точный путь pre-tokenizer проверяется контролируемым сравнением; прежнее предположение о прямом соответствии GGUF `pre=default` стандартному pipeline llama.cpp b10242 больше не считается установленным фактом.
- ContextManager подключён к `LLMConversationSession` и `LLMToolRequestOrchestrator`; схемы инструментов участвуют и в предварительном подсчёте токенов, и в проверке сериализованного размера.
- Добавлен необязательный параметр `providers.ollama.contextWindowTokens` со значением по умолчанию `null`. Максимум из карточки модели и временные эксперименты не считаются фактическим runtime-окном; `num_ctx` не менялся.
- Добавлены golden-count, hash, сериализация инструментов, бюджет контекста, конфигурационные и интеграционные тесты.
- Историческая контрольная точка: **649/649 тестов** в Linux-контейнере Node.js 22.16.0.
- Сравнение с `prompt_eval_count` пользовательской Ollama 0.32.6, проверка фактически выделенного окна контекста и запуск Windows PowerShell оставались ожидающими. Реальная LLM этим изменением не подключалась.

## 2026-12-21 — исследование совместимости подсчёта токенов

- В подготовку включены официальный vocabulary asset Tekken v13 для `ministral-3:3b` и JavaScript-токенизатор без внешних runtime-зависимостей. SHA-256 asset: `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`.
- Контролируемые сравнения разделили три пути: токенизацию Mistral Common chat, исходный Tekken pre-tokenizer pattern и production-счётчик Karina на JavaScript; отдельно учитывался `prompt_eval_count` Ollama.
- В четырёх сценариях с System исходный Tekken pattern совпал с Mistral Common (28, 24, 203, 112); production JavaScript counter вернул 29, 25, 206, 120; Ollama сообщила 29, 25, 204, 113. Это указывало на оставшуюся проблему совместимости pre-tokenizer/template, а не доказывало возможность исправить все запросы одной постоянной поправкой.
- Все четыре последовательности token ID Mistral начинаются с BOS ID 1 и заканчиваются ID 4; следовательно, отличие Ollama на +1 в первых двух сравнениях нельзя объяснить только добавлением BOS.
- Шаблон Ollama содержит длинный встроенный `SYSTEM_PROMPT` fallback, когда запрос не содержит SystemMessage. Для сценария только с User Mistral Common насчитала 13 токенов, а Ollama — 563. Точное воспроизведение fallback token-by-token оставалось незавершённым.
- SHA-256 шаблона: `24c6226aca35b16350187fb9125e7cb4e746795c78edd3cb1de45654c7e77181`.
- Гипотеза о завершающем переводе строки как причине стабильного смещения Ollama +1 для сценариев с System ещё проверялась и не считалась доказанной. Production-токенизатор не менялся на основании частичных данных; `num_ctx` и реальная LLM-интеграция не менялись.

## 2026-12-21 — перенос и проверка публикационной копии

- Публикационная рабочая копия была приведена к GitHub `main` на коммите `ece5f6760b38df394d33ac74045be3d080a53db7`.
- Из канонического рабочего дерева перенесено 47 файлов, не относящихся к документации: исходники, тесты и tokenizer assets. SHA-256 совпал для всех 47 файлов; перед заменой 26 существовавших файлов назначения были сохранены в резервной копии.
- Во время переноса файлы не удалялись, commit и push не выполнялись.
- Публикационная копия прошла **649/649 тестов** под Node.js 22.16.0 в Windows PowerShell; тот же подготовленный снимок прошёл 649/649 в Linux-среде.
- На тот момент свежий GitHub Actions ещё ожидался. Позже это состояние было заменено успешной проверкой точной базы [Tests #421](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51108178925).

## 2026-12-22 — калибровка Stage 2 для токенизатора и контекста

- Подтверждено, что завершающий LF точного шаблона Ollama объясняет отличие +1 от Mistral Common во всех четырёх контролируемых prompt с явным System. Универсальная поправка +1 не вводилась.
- По исходникам Ollama v0.32.6 проверено, что механизм совместимости Mistral 3 может выбирать Tekken, даже если исходные метаданные GGUF указывают `default`.
- В обработке BPE merge в llama.cpp b10242 проверено: индекс пары в merge array является приоритетом и отличается от ранга токена в vocabulary.
- Экспорт merge table из 269 443 пар проверен относительно Tekken vocabulary из 131 072 элементов; SHA-256 и структурные проверки записаны в Tokenizer Lab.
- Выявлены два пробела реализации лабораторного токенизатора: приоритет пары пока выводился из vocabulary rank, а поиск целого Tekken fragment отсутствовал.
- Production-токенизатор, конфигурация Ollama, `num_ctx` и включение реальной LLM не менялись. Полное совпадение token ID на тот момент оставалось открытым.

## 2026-12-22 — целостность tokenizer asset в Windows checkout

- GitHub Actions выявил проблему checkout только на Windows: автоматическое преобразование окончаний строк меняло байты `Tokenizer_Lab/tekken.json`, из-за чего проверка закреплённого SHA-256 завершалась ошибкой и ContextManager переходил на character-guarded fallback.
- Добавлено правило Git attributes для конкретного пути, сохраняющее tokenizer asset побайтно на Windows и других платформах.
- Это исправление целостности checkout репозитория; алгоритм токенизатора и конфигурация модели не менялись.

## 2026-12-22 — сохранение полной GGUF merge table

- Полный экспорт merge table из 269 443 записей добавлен в виде упорядоченных побайтно точных частей, чтобы исходный поток размером 3 680 903 байта можно было восстановить без изменений.
- Добавлен `Tokenizer_Lab/assemble-merge-table.cjs`, который восстанавливает JSON и проверяет исходный SHA-256 до записи файла.
- Добавлена документация о происхождении и лицензионном контексте экспортированных tokenizer metadata.

## 2026-12-22 — итоговая проверка GitHub Actions для исследовательских данных

Коммит `02df573375b834d70cdc5c8e6fc21ef432fe2da3` прошёл матрицу GitHub Actions: **649/649 на Ubuntu и 649/649 на Windows**, без ошибок. Запуск: [Tests #258](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51001803641). В проверенный коммит вошли побайтно точные части merge table, скрипт восстановления, provenance note и обновления документации.

## 2026-12-22 — актуальный аудит GitHub и калибровка prompt count

- Снимок репозитория сверен с GitHub `main` на проверенной базе кода/CI `d93f648d642f3eef102dff072a4bd6fabcd5b515`; последующие коммиты аудита меняли документацию.
- GitHub Actions [Tests #330](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51082002575) прошёл на этой точной базе: 657/657 на Windows и Ubuntu, без ошибок и пропусков.
- Пользовательское сравнение Tokenizer Lab с активным runner Ollama 0.32.6 сохранило результат 343/343 точных совпадений token ID. Диагностика CI на 343 сценариях использует Mistral Common как эталон; это две разные проверки.
- Живое сравнение production prompt count: Ollama сообщает 29, 25, 204, 113 и 563 токена для пяти сценариев; Karina JS сообщает 29, 25, 206, 120 и отказывает в сценарии fallback только с User. Расхождения +2 и +7 оставались открытыми.
- Исправлено описание шаблона: terminal LF присутствует в ветке рендеринга с явным System и отсутствует в fallback-ветке без System.
- На момент аудита в репозитории присутствовали ветки `main`, `docs/public-readiness-refresh` и `fix/karina-khitory-name`. Две немейн-ветки расходились с main; ни одна не сливалась и не удалялась в рамках аудита.
- Production source code и логика токенизатора в этой сверке не менялись.

## 2026-12-22 — CI после документации аудита репозитория

GitHub Actions [Tests #366](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51085275923) прошёл для документационной контрольной точки `fdd7535d032e4cbe8330979b15ec7b2d5d3a0dac`: **657/657 на Windows и 657/657 на Ubuntu**, без ошибок и пропусков. Исходная проверка Tekken на 343 сценариях относительно Mistral Common прошла 343/343 на обеих платформах. Native compatibility-regex differential для b10242 был информационным (308/343, 35 различий) и имел `continue-on-error: true`; он не провалил workflow. Это отдельная проверка от прямого пользовательского результата 343/343 против активного runner Ollama.

## 2026-12-22 — сверка документации и контрольная точка Stage 1

- Повторно проверена GitHub `main`; проверенная база runtime/исходников/тестов: `ff718147f4c3ed909dc1562c19133a7e0d12c94c`. Последующие изменения этого прохода затрагивали только документацию.
- Историческая точная проверка предыдущего HEAD: [Tests #390](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51086152062) прошёл 657/657 на Windows и Ubuntu. Этот запуск позднее перестал быть последней проверкой main.
- Исправлена устаревшая формулировка Roadmap: аудит завершён для текущих CLI, approval bridge и command entry points; повторять его следует при добавлении новых точек входа.
- В SECURITY.md добавлено явное уточнение: строковая метка actor/context не является криптографической аутентификацией или доказательством личности.
- Stage 1 на этой промежуточной точке ещё не объявлялся завершённым. Оставались детерминированный тест жизненного цикла logger/flush и отдельный тест прерывания процесса/восстановления. Уже существовавшие тесты file replacement (включая имитацию rename failure), restart lifecycle и live multi-process conflict не дублировались и не обозначались как отсутствующие.
- Уточнено, что `logger.flush()` существует и вызывается CLI после `application.stop()`, но сам `Application.stop()` тогда ещё не ожидал завершения flush; у logger не было API ротации/закрытия.
- Эта промежуточная документационная сверка не означала изменения runtime-кода, закрытия Stage 1 или начала реальной LLM-интеграции.

## 2026-12-22 — CI перед документационным обновлением

Последний завершённый CI точного HEAD перед тем документационным обновлением — [Tests #424](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51110069418) на коммите main `922b9caad7090689affc649bf0f3e1d0438c8ff3`: 657/657 на Windows и Ubuntu, 0 ошибок и 0 пропусков. База runtime/исходников/тестов оставалась `ff718147f4c3ed909dc1562c19133a7e0d12c94c`. Последующие изменения этого прохода затрагивали только документацию.

## 2026-12-22 — закрытие Stage 1

- В `Application.stop()` добавлено ожидание `logger.flush()` перед завершением остановки.
- Добавлены детерминированные тесты ожидания незавершённого flush, передачи ошибки flush и корректного выхода приложения из состояния stopping.
- Добавлен тест контролируемого аварийного завершения дочернего процесса до rename. Он проверяет сохранность основного снимка MemoryStore, оставшегося владельца блокировки, обнаружение временного файла, очистку только после подтверждения завершения процесса, повторное открытие, проверку целостности и последующую успешную запись.
- Stage 1 закрыт в пределах текущих CLI/approval-bridge/command surfaces и описанного объёма lifecycle/recovery.
- GitHub Actions [Tests #438](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51130570699): **660/660 на Windows и Ubuntu**, 0 ошибок и 0 пропусков.
- Stale/unknown locks остаются fail-closed; автоматическое удаление блокировок не добавлено. API ротации/закрытия logger не добавлены.

## 2026-12-22 — Stage 1 завершён

- Stage 1 завершён: добавлены детерминированные проверки жизненного цикла logger/flush и контролируемого прерывания процесса при сохранении MemoryStore.
- В SECURITY.md зафиксировано, что строковая метка actor/context не является криптографической аутентификацией или доказательством личности.
- В PROJECT_ROADMAP.md Stage 1 отмечен завершённым, Stage 2 — находящимся в процессе.

## 2026-12-23 — полный аудит Markdown и выравнивание RU/EN

- Проверены все 75 отслеживаемых файлов `.md`, включая корневые документы, Tokenizer Lab и справки компонентов.
- Для языковых имён файлов сверено фактическое содержимое: `*_RU_EN.md` должен содержать полноценные русскую и английскую версии; `*_RU.md` / `.ru.md` — русскоязычный текст; `.en.md` — англоязычный текст. Парные файлы проверяются на соответствие друг другу.
- В `LLM_READINESS_REPORT.md` устранены английские фрагменты внутри русской версии; английская версия дополнена недостающими разделами. Обе версии обновлены до контрольной точки 23.12.2026.
- Исправлено расхождение в Roadmap: русская версия Stage 9 теперь отражает уже реализованный базовый Vision-анализ и отдельно оставляет генерацию изображений будущей задачей.
- Обновлены текущие CI-сведения в Project Status, Checkpoint Manifest и Repository File Index.
- `RELEASING.md` перестроен в две самостоятельные языковые версии: сначала English, затем Русский.
- `STAGE2_MEMORY_PROGRESS.md` приведён к порядку: полный английский блок с обновлениями, затем полный русский блок.
- В `NOTICE.md` юридическое примечание об авторитетности английского текста лицензии перенесено в соответствующие языковые разделы.
- В `COMMANDS_REFERENCE_RU_EN.md` добавлен полный русский эквивалент примечаний о разрешениях; русские и английские примечания размещены в своих языковых блоках.
- Усилен `documentation-bilingual.test.js`: проверяются справки `*_info.md`, существенные языковые блоки в `*_RU_EN.md`, а также соответствие доминирующего языка суффиксам `.ru.md` и `.en.md`; сохранена проверка отсутствия legacy `*_info.txt`.
- GitHub Actions [Tests #487](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51254658514) для предыдущей документационной контрольной точки прошёл **663/663 на Windows и 663/663 на Ubuntu**, без ошибок и пропусков. Новый набор тестов запускается на следующем коммите.

## 2026-12-23 — CI проверка языкового стандарта

- GitHub Actions [Tests #491](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51258238886) для документационной контрольной точки `f5d3fc2f6bc2ab664c3d59814f8f4299a4209fe5` прошёл **664/664 на Windows и 664/664 на Ubuntu**, без ошибок и пропусков.
- Проверка исходного Tekken/Mistral Common на 343 сценариях прошла 343/343 на обеих платформах.
- Новая проверка документации прошла на обеих ОС: языковые блоки всех 21 файлов `*_RU_EN.md`, 23 справки `*_info.md`, а также одноязычные суффиксы `.ru.md` и `.en.md`.

## 2026-12-23 — миграция языковых деревьев документации и аудит ссылок

- Завершена парная структура документации: русские файлы находятся в `docs/Ru/` и имеют префикс `Ru_`; английские пары — в `docs/En/` с префиксом `En_`. Относительная структура каталогов и имена файлов совпадают после удаления языкового префикса. Каждый документ содержит только свой язык.
- Руководства для участников и отчёты аудита приведены к действующему контракту парных файлов вместо прежней схемы двуязычных справок `*_info.md`.
- В `testes/documentation-bilingual.test.js` добавлена проверка всех локальных Markdown-ссылок репозитория на существование целевых файлов или каталогов. Исправлены найденные устаревшие адреса, включая ссылки на уведомления о сторонних материалах, политики участников и каталог конфигурации.
- GitHub Actions [Tests #51288696738](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51288696738) прошёл на точном HEAD `b7bedd7c4d5b05a47d54c0d2f0962f923e9bac77`: **672/672 теста на Ubuntu и 672/672 на Windows**, без ошибок. Исходная диагностика Tekken/Mistral Common также прошла **343/343** на обеих платформах.
- Приведённое выше описание проверки `*_RU_EN.md`, `*_info.md` и суффиксов `.ru.md` / `.en.md` относится к исторической контрольной точке и заменено описанным здесь парным стандартом `Ru_*` / `En_*` и аудитом ссылок.

## 2026-12-23 — Stage 2: завершение проверки постоянной и рабочей памяти

- Stage 2 отмечен завершённым после проверки процедур backup/restore/migration, автоматических тестов восстановления и конкурентного доступа, а также локальных Windows-проверок обоих хранилищ.
- На фактическом Windows-томе E: команда `npm run memory:windows:verify` прошла под Node.js v22.23.4: MemoryStore и WorkingMemoryStore заменили существующие файлы, переоткрылись и прошли проверку целостности; временные и lock-файлы не остались.
- Шесть целевых наборов тестов прошли на Windows: **35/35**, без ошибок и пропусков. Отдельные ручные stale-lock проверки обоих хранилищ подтвердили store-specific timeout, сохранность lock-файла и неизменность файла памяти.
- Последний CI перед этой документационной фиксацией — [Tests #51289159765](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51289159765), точный HEAD `eb2226bf847f9f81fa21c8987ea52e8047456f3c`: **672/672 на Windows и 672/672 на Ubuntu**, Tekken token-ID parity **343/343** на обеих платформах.
- Остаются явные ограничения: неизвестные блокировки и резервные копии не выбираются/не удаляются автоматически; hash-chain не является цифровой подписью; полная устойчивость к потере питания не заявляется, поскольку родительский каталог после rename отдельно не синхронизируется. Реальная потеря питания и сохранность метаданных каталога не моделировались.

## 2026-12-23 — озвучивание просроченных напоминаний

- Добавлено безопасное включение просроченных напоминаний в обычный диалог: host-код читает WorkingMemoryStore только через permission-checked action `working-memory.list` с `actor: user`; при отказе или ошибке чтения поле напоминаний опускается, диалог продолжается.
- Host-код выбирает только активные напоминания/обещания с `expiresAt <= now`; любые будущие сроки исключаются, в том числе наступающие в ближайшие пять минут. Результат сортируется по `expiresAt`, ограничивается 10 элементами и 500 символами текста на элемент. Завершённые и отменённые записи не озвучиваются.
- Напоминания передаются отдельно от `activeWorkingMemory`; общий лимит ContextManager остаётся 12 000 символов. Системная инструкция разрешает Карине только сообщить о просроченном напоминании: не выполнять, не менять, не подтверждать его и не выдумывать содержание.
- Создание, изменение и завершение напоминаний по-прежнему проходят через существующий механизм предложений и отдельного явного подтверждения. В этом изменении добавлены регрессионные проверки уже существующего approval-only поведения; сам approval gate не переписывался.
- Изменения реализации и проверок предыдущего прохода: `87e8b97`, `0f1b96c`, `3f2ddb7`, `aec72e0`. Коррекция фильтра выполнена в `516e549`; GitHub Actions [Tests #761](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51318486111), Run ID `51318486111`, прошёл 680/680 на Windows и Ubuntu, token-ID parity 343/343. Документационный коммит манифестов `84c37ed` прошёл [Tests #762](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51319208529), Run ID `51319208529`, также 680/680 на обеих платформах.

## 2026-12-23 — Stage 3: сверка provenance и пилота vetted knowledge

- Последовательность пилота первой помощи: первоначальный коммит `8de3d70` получил красный CI [Tests #765](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51331412581) (690/692 на Windows и Ubuntu; по две ошибки на каждой платформе); корректирующий коммит `c31cfe6` прошёл [Tests #766](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51333716833), Run ID `51333716833` (692/692 на обеих платформах); документационный коммит манифестов `dabdb0f` прошёл [Tests #767](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51334338857), Run ID `51334338857` (692/692 на обеих платформах).
- В корректирующем коммите README модуля перенесён в парные `Ru_VettedKnowledge_info.md` / `En_VettedKnowledge_info.md`; проверка регистра исправлена только в тесте `testes/vetted-knowledge.test.js`. System prompt не менялся.
- В наборе данных остаётся только технический PLACEHOLDER. Реального медицинского текста, проверенных источников и одобренных лицензий нет. Локальный read-only retrieval не подключён к runtime-контексту; это не работающий помощник по первой помощи.
- Stage 3 закрыт в пределах инфраструктуры provenance и документированного пилотного каркаса. Схема MemoryStore v4 не менялась; embeddings, интернет, автоматические обновления и runtime-интеграция отложены.
- DCO-оговорка: в пяти более ранних коммитах `87e8b97`, `0f1b96c`, `3f2ddb7`, `aec72e0` и `c3fd468` отсутствует trailer `Signed-off-by`. История не переписывалась. Начиная с `516e549`, DCO trailer добавляется через GitHub API с noreply-адресом; это не локальный `git commit -s` и не криптографическая подпись коммита.

## 2026-12-23 — CI документационной сверки Stage 3

- Документационный коммит `9f1ab72883ef0690bebb04c832305f397aef9be4` прошёл GitHub Actions [Tests #768](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51338553158), Run ID `51338553158`: **692/692 на Windows и 692/692 на Ubuntu**, 0 ошибок и 0 пропусков; token-ID parity **343/343** на обеих платформах.
- Windows target-volume storage check прошёл. Изменения затрагивали только документацию; исходный код, тесты, конфигурация и workflow не менялись.

### 2026-12-23 — анализ production countText только для чтения

- Добавлены парный RU/EN анализ и локальный offline chunk diagnostic для двух проблемных prompt fixtures.
- Уточнён breakdown: production prompt assembly считает пять framing tokens, но не добавляет terminal LF; прежняя оценка framing 4 была ошибочной. Конкретные причины +2/+7 ещё не доказаны.
- Production tokenizer/runtime не менялись; prompt-counter issue остаётся открытым; LLM configuration остаётся disabled.

### 2026-12-23 — языковая корректировка анализа production countText()

- Исправлено языковое доминирование русского текста в \`docs/Ru/Tokenizer_Lab/Ru_PRODUCTION_COUNT_DELTA_ANALYSIS.md\` после того, как проверка \`documentation-bilingual.test.js\` выявила недостаточную долю кириллицы.
- Техническое содержание, измерения, числовые значения, выводы и production-код не менялись.
- В ходе анализа также была выявлена и исправлена прежняя ошибка толкования: разница −1 относится к отсутствующему завершающему LF в production prompt assembly; число токенов обрамления одинаково — 5/5. Это уточнение сохранено без изменений.
- Поскольку первый коммит анализа не прошёл языковую проверку, серия продолжена отдельным корректирующим коммитом перед обновлением манифеста. Production prompt counter остаётся открытым.

## 2026-12-23 — результат эксперимента Lab-only по merge-priority и whole-fragment lookup

- Зафиксирован пользовательский локальный результат: два запуска BPE priority experiment дали delta 0 на всех пяти фрагментах (188, 10, 13, 94, 162 в обоих режимах). Merge-priority source не объясняет расхождение на этих фрагментах при одинаковом whole-fragment lookup и Lab pre-tokenization.
- Добавлен отдельный `Tokenizer_Lab/experiment_whole_fragment_lookup.cjs` для сравнения Lab `with-lookup` / `without-lookup` с неизменными pre-tokenization, merge candidates и `merge-index` priority; baseline сверяется с `TekkenBpeLab.countText()`.
- Новый lookup-эксперимент ожидает локального запуска пользователя; его числа не записывались. Изменений production-кода нет; `config/llm.json` остаётся `enabled: false`.

## 2026-12-23 — корректирующее исправление fixture эксперимента whole-fragment lookup

- Исправлены только строковые литералы переводов строк в `Tokenizer_Lab/experiment_whole_fragment_lookup.cjs`: long System, multiline User и извлечение первой строки теперь используют реальные символы LF при выполнении. Текст фикстур сверен с `diagnose_prompt_parity.py`; логика эксперимента, режимы, алгоритм подсчёта и результаты прежнего эксперимента не менялись.
- План публикации расширен с двух до трёх коммитов: первоначальная публикация `f541826`, отдельный corrective commit с исправлением литералов и последующий manifest-only commit. История не переписывалась; force-push не выполнялся. Это процедурное отклонение зафиксировано отдельно, по аналогии с предыдущими корректирующими последовательностями.
- Новый whole-fragment lookup эксперимент по-прежнему ожидает локального запуска пользователя; численные результаты не добавлялись. Production-код и конфигурация не изменялись.

## 2026-12-23 — исправление языкового доминирования манифеста контрольной точки

- Исправлено преобладание кириллицы в `docs/Ru/Project/Checkpoints/Ru_CHECKPOINT_MANIFEST.md`, выявленное проверкой `documentation-bilingual.test.js` (проверка № 105).
- Изменено только языковое оформление русского текста; техническое содержание, числовые значения, хеши, перечни коммитов, результаты CI и выводы сохранены без изменений. Производственный код не менялся.

## 2026-12-23 — измерен whole-fragment lookup; добавлен pre-tokenization experiment

- Зафиксирован пользовательский локальный результат `experiment_whole_fragment_lookup.cjs`: delta 0 на всех пяти фрагментах (188/188, 10/10, 13/13, 94/94 и 162/162); Lab default baseline прошёл во всех случаях.
- Вместе с ранее измеренным merge-priority delta 0 оба фактора исключены как самостоятельное объяснение этих пяти наблюдений. Это ограниченный результат, не универсальное доказательство; pre-tokenization остаётся подтверждённым различием кода и кандидатом на объяснение +2/+7, но причинность не доказана.
- Проверены экспорты production tokenizer: `splitPreservingMatches` и `splitGpt2Custom` возвращают массивы частей, но полного публичного метода выдачи spans всего pipeline нет; regex-стадии хранятся в приватном поле. Новый скрипт использует реальные экспортированные helpers с pattern literals, сверенными с исходником, и явно обозначает этот режим как композицию helpers, а не публичный full-pipeline API.
- Добавлен `Tokenizer_Lab/experiment_pretokenization_compare.cjs`: production-helper composition + Lab BPE и три Lab-only варианта (исходный Tekken pattern без collapse, compatibility pattern без collapse, compatibility pattern с category collapse). Новый эксперимент ожидает локального запуска; его чисел в документации нет.
- Скрипт не вызывает Ollama, не генерирует, не меняет `num_ctx`. Production-код и стандартное поведение Lab не менялись; `config/llm.json` остаётся `enabled: false`.

## 2026-12-23 — записан результат сравнения pre-tokenization

- Зафиксированы фактические результаты локального запуска: production `countText()` и композиция экспортированных production helpers + Lab BPE совпали на всех пяти фрагментах — **191, 10, 14, 101, 164**, delta **0** в каждом случае.
- Три Lab-only варианта (исходный Tekken pattern, compatibility pattern и compatibility pattern с category collapse) дали **188, 10, 13, 94, 162**, delta относительно production **−3, 0, −1, −7, −2**. Числа spans: production **109, 6, 9, 61, 92**; Lab **106, 6, 8, 58, 90**.
- В границах этих пяти body fragments pre-tokenization подтверждён как причина body delta. Предыдущие эксперименты merge-priority и whole-fragment lookup дали delta 0 на тех же фрагментах и исключены как самостоятельные объяснения в проверенных условиях. Вывод ограничен данным набором fixtures.
- Это композиция экспортированных production helpers с source-verified regex stages и последующим Lab BPE, а не прямой вызов публичного production spans API. Lab spans/counts не являются production token IDs.
- Отсутствующий terminal LF в production prompt assembly — отдельный, уже известный фактор **−1 на полном prompt**, не относящийся к body fragments. Более раннее значение **165** для первой строки long System и текущее **164** отмечены как наблюдение возможной разницы границы chunk (LF включён/исключён); для текущего запуска записано 164.
- Production tokenizer и counter не менялись; исправление не применялось и требует отдельного согласования. Production prompt counter остаётся открытым до такого исправления. `config/llm.json` остаётся `enabled: false`; настройки Ollama и `num_ctx` не менялись.

## 2026-12-23 — записан локальный результат span-by-span pre-tokenization diff

- Зафиксированы пять результатов span-diff: полный long System — 109/106 spans, первый diff index 1; полный multiline System — 9/8, index 1; первая строка long System — 92/90, index 1; полный multiline User — 61/58, index 9; полный long User — 6/6, последовательности идентичны.
- Локализованы конкретные границы: production-side composition разделяет `" —"` на `" "` + `"—"`, а `".\\n"` на `"."` + `"\\n"`; Lab compatibility + category collapse сохраняет эти пары вместе. На измеренных fixtures это объясняет body delta +3 для long System и +7 для multiline User.
- Production-side spans — композиция экспортированных helpers и source-verified private regex stages, не публичный production spans API; Lab spans не являются production spans или production token IDs. Предыдущее наблюдение 165 против 164 для первой строки long System сохранено как различие chunk-подсчёта, не меняющее вывод.
- Production tokenizer не изменён; исправление не применялось и требует отдельного согласования. Production prompt counter остаётся открытым. `config/llm.json` остаётся `enabled: false`; настройки Ollama и `num_ctx` не менялись.

## 2026-12-24 — исправлен production tokenizer и terminal LF

- Production \`countText()\` переведён на закреплённый compatibility pattern Tekken llama.cpp b10242 с category collapse: ASCII сохраняется, не-ASCII буквы, числа, combining marks и пробелы преобразуются в однобайтовые маркеры/классы перед применением regex. Экспортированные \`splitPreservingMatches()\` и \`splitGpt2Custom()\` сохранены для тестов и вызывающего кода.
- В явной ветке System prompt assembly добавлен один конечный LF, который выводит шаблон Ollama после prompt. Ветка без явного System по-прежнему fail-closed.
- Добавлены регрессии для фрагментов \`" —"\` и \`".\\n"\` относительно Lab \`countText()\`, а также для четырёх prompt fixtures: **29, 25, 204 и 113**.
- Production prompt counter закрыт для двух ранее расходившихся fixtures (204/113) и двух коротких контрольных fixtures (29/25); универсальная parity не заявляется. Lab token-ID parity остаётся **343/343**.
- Production BPE priority и whole-fragment lookup не менялись. Реальная LLM остаётся выключенной: \`config/llm.json\` — \`enabled: false\`; настройки Ollama и \`num_ctx\` не менялись.

## 2026-12-24 — hardening Stage 4 закрыт в согласованном объёме

- Закрыт согласованный объём hardening Stage 4: решение о границе доверия и inventory точек входа; восемь bypass regression-тестов; CLI/TUI UX подтверждения (нумерованный список, короткий псевдоним по индексу, полный UUID, fail-closed); read-only approval policy, задаваемая человеком, выключенная по умолчанию, ограниченная закрытым allowlist, с audit-записью policy-approved решений и лимитом в восемь раундов.
- Явно отложены до появления соответствующих компонентов/сценариев и не заявляются как реализованные: подтверждение в GUI-окне (TUI реализовано, GUI — будущий компонент); OS-level authentication (remote/multi-user сценарии); secret vault (credentials/secrets удалённого провайдера); аутентификация plugin/service (будущие точки входа).
- Метка actor — структурная метка аудита/маршрутизации, а не аутентификация. Будущий GUI будет использовать ту же модель доверия, что и CLI: метка actor плюс явное подтверждение через approval gate.
- Изменения только документационные: production code не менялся; тесты, конфигурация и workflow не менялись. `config/llm.json` остаётся `enabled: false`; `approvalPolicy.readOnlyAutoApprove` остаётся `enabled: false`, `actions: []`.
- Stage 5 остаётся отложенным; реализация возможна только как отдельный, явно согласованный шаг. Статусы Stage 6/7 не менялись.
- Production prompt counts проверены на четырёх fixtures: 29/25/204/113; это не доказывает универсальную prompt parity. Lab token-ID parity 343/343 — отдельный результат; production token-ID parity не доказана.

 
## 2026-12-24 — Stage 5: добавлено data-only представление плана

- Добавлен модуль `src/planner/plan-representation.js`: неизменяемая модель плана с host-generated ID/time, целью, шагами, зависимостями, статусами draft/pending и детерминированным dependency order.
- Добавлена проверка уникальности ID, ссылок зависимостей, self-dependency, циклов, JSON-совместимости action proposal и общего лимита размера; статусы от вызывающей стороны не принимаются.
- Добавлены unit-тесты модели. Action proposal остаётся данными: нет вызова ActionRegistry, approval gate, действий или записи в память.
- Обновлены двуязычные ADR, Roadmap и file index. Dry-run, исполнение, cancellation, timeouts, resource limits и persistence не реализованы. Stage 5 не завершён; Stage 6/7 не менялись.


## 2026-12-24 — Stage 5 substep 1 CI verification

- GitHub Actions Tests #842 (Run ID 51573211935) passed on exact HEAD 0d62e59becd4175181809bcf90855f720b53415f.
- Windows and Ubuntu: 731/731 tests passed, 0 failures, 0 skipped on each platform. Lab token-ID parity remained 343/343. Windows storage replacement passed on Windows; it was skipped on Ubuntu.
- The informational C++ std::regex diagnostic remained 308 exact / 35 mismatches with continue-on-error; this is not a production token-ID parity claim.
- Stage 5 substep 1 is CI-verified. Stage 5 remains incomplete; Stage 6/7 are unchanged.


## 2026-12-24 — Stage 5 substep 2: dry-run preview

- Добавлен `src/planner/plan-preview.js`: проверка структуры/порядка зависимостей, неизменяемый dry-run объект и детерминированный текстовый formatter для host/UI.
- Preview показывает план и точные action arguments; approval не создаётся и не подразумевается. Побочные эффекты, затрагиваемые данные, лимиты и стоимость явно помечаются как неуказанные, а не выводятся догадками.
- Добавлены тесты на dependency order, предложения действий, неизменность исходного плана, non-execution, форматирование и некорректный ввод.
- Нет CLI/GUI-команды, approval integration, исполнения, persistence, отмены, тайм-аутов или плановых лимитов. Stage 5 остаётся незавершённым.


## 2026-12-24 — Stage 5 substep 2 CI checkpoint and substep 3 design start

- GitHub Actions Tests #857, Run ID `51575321386`, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51575321386), проверил точный HEAD `23df649fbcb57e08968f4938ec69f11d392303a7` — success.
- Windows / Node.js 22: **741/741 тест, 0 ошибок, 0 пропусков**; Lab token-ID parity **343/343**, 0 несовпадений; Windows storage replacement прошёл.
- Ubuntu / Node.js 22: **741/741 тест, 0 ошибок, 0 пропусков**; Lab token-ID parity **343/343**, 0 несовпадений; Windows-specific storage replacement пропущен.
- Информационная C++ `std::regex` диагностика: 308 точных случаев / 35 несовпадений; `continue-on-error: true`, workflow не блокирует. Это не production token-ID parity.
- Подэтап 2 принят по CI. Начато проектирование подэтапа 3 — ограниченное последовательное исполнение через существующий approval gate, отдельное подтверждение каждого действия, fail-closed при ошибках, без параллелизма/retries и без автоматической записи в память. Реализация executor/runtime/CLI, отмена, тайм-ауты и плановые бюджеты ещё не добавлены.
- Stage 5 остаётся незавершённым; Stage 4, Stage 6 и Stage 7 не изменялись.


## 2026-12-24 — Stage 5 substeps 3/4: уточнение trust и cancellation boundaries

- Проверены реальные контракты ActionRegistry, LLMToolApprovalGate и CLI approval bridge. Один шаг плана требует отдельного proposal ID и отдельного явного CLI-подтверждения; следующий шаг нельзя подготавливать до успешного результата предыдущего.
- Отказ, истечение срока, audit failure, permission denial или action failure останавливают дальнейшее исполнение; результат остаётся частичным и не называется полным успехом.
- Executor не вызывает handlers напрямую, не обходит approval/schema/permission/audit и не использует read-only policy вместо подтверждения. Параллелизм, retries, replay consequential actions и автоматические записи в память исключены.
- Зафиксировано ограничение: ActionRegistry пока не передаёт AbortSignal handler-ам. Тайм-аут через Promise.race прекращает ожидание, но не гарантирует остановку операции/побочных эффектов. До кооперативной поддержки handlers отмена ограничена pending approval и границами шагов.
- Уточнены будущие preflight limits: число шагов/предложений, размер аргументов/результатов, общий deadline. Hard cancellation и жёсткие CPU/memory budgets произвольных JS handlers не заявляются.
- Только документационное уточнение; executor, runtime/CLI wiring и AbortSignal propagation не добавлены, CI не запускался. Stage 5 остаётся незавершённым.


## 2026-12-24 — Stage 5 implementation and CI closure

### Stage 5 — реализация подэтапов 3/4 и CI checkpoint (2026-12-24)

- Добавлен host-owned `src/planner/plan-executor.js`: строго последовательное исполнение, одно предложение на шаг, отдельное подтверждение через существующий CLI approval bridge; следующий шаг создаётся только после успешного результата.
- CLI approval bridge публикует результат явных approve/reject и поддерживает audited cancellation ожидающего предложения. Gate сохраняет обычные schema, permission, audit и actor checks; executor не вызывает handlers напрямую и не использует policy approval для обхода CLI.
- Добавлены CLI-команды `план просмотр`, `план выполнить`, `план статус`, `план отменить`. Полный dry-run preview показывается до того, как пользователь может подтвердить первый шаг.
- Fail-closed остановка при rejection, expiry, audit failure, permission denial и action failure; частичный результат получает `partially_completed`. Нет parallelism, retries, replay consequential actions или автоматической записи в память.
- Ограничения: максимум 32 шага, 50 000 символов сериализованного плана, 16 000 символов аргументов одного action и сохраняемого результата шага; default deadline 5 минут проверяется на границах шагов, pending approval использует TTL gate. Отмена in-flight handler не заявляется: AbortSignal в ActionRegistry отсутствует; hard CPU/memory budget не заявляется.
- Добавлены тесты bridge notifications, audited cancellation, последовательности, отказа, expiry, audit/permission/action failure, partial completion, deadline и лимитов аргументов/результатов; CLI preview/execute покрыты отдельно.
- GitHub Actions [Tests #894](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51581515301), Run ID `51581515301`, exact code/test HEAD `23f0efd6ad98a23fe22d4696c088014224a34fdc`: Windows **757/757**, Ubuntu **757/757**, 0 ошибок, 0 пропусков; token-ID parity 343/343 на обеих ОС.
- Stage 5 завершён в согласованном начальном объёме. Stage 4, Stage 6 и Stage 7 не изменялись.

### 2026-12-24 — Stage 10: проектный ADR по STT/TTS

- Добавлен парный RU/EN ADR: распознавание речи (STT) и синтез речи (TTS) определены как отдельные необязательные локальные модули с независимым включением и отключением; по умолчанию оба выключены и требуют явного действия пользователя.
- Зафиксированы разделение аудиосервисов и runtime, единый approval path, более слабая надёжность голосового подтверждения, требования к согласию и приватности, проверке лицензий, происхождению синтетической речи и доступности.
- Реализация STT/TTS, голосовая поверхность и голосовое подтверждение не добавлены; Stage 10 не завершён, реализация отложена до отдельного явно согласованного этапа.
- Только документация: production code, тесты, конфигурация и workflow не менялись. Реальная LLM в закоммиченной конфигурации остаётся выключенной (enabled: false); STT/TTS не включены. Production token-ID parity не доказана; Lab 343/343 не является production parity.
