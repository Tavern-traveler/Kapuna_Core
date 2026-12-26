## Дополнение от 2026-12-26 — source review LIF-25b: истечение conversation инвалидирует session

**Область анализа:** read-only review точного исходного HEAD `7271cfff4ac08a9bb99b4c268023f71e6833ad45`; просмотрены `src/client-api/conversation-service.js`, `testes/client-api.test.js` и утверждённые правила в Lifecycle Test Plan. Runtime expiry в этом анализе не запускался.

### Наблюдаемое поведение исходного кода

- `#expire()` удаляет просроченные proposals, затем проверяет одним условием session idle, session absolute, conversation idle и conversation absolute deadlines.
- При достижении любого из четырёх сроков выполняются `#invalidate(s, 'expired')` и удаление session из `#sessions`.
- `#invalidate()` закрывает session, отменяет и очищает pending proposals, обнуляет token hash и записывает `client_api.session_invalidated`.
- Следовательно, истечение только conversation deadline в текущей реализации также закрывает всю session. Раздельного состояния «conversation истекла, session ещё действует» этот код не сохраняет.

### Сопоставление с контрактом и тестами

Утверждённая политика разделяет session и conversation lifecycle: истечение conversation должно запрещать новые сообщения и запускать контролируемую очистку разговора; истечение session отдельно отзывает доступ ко всей session. Текущий `/session/...` subset создаёт одну conversation на bootstrap и не предоставляет отдельного маршрута управления conversations.

В `testes/client-api.test.js` есть проверка session idle expiry после продвижения часов на 31 минуту и проверка отбрасывания in-flight результата после такого же интервала. Тест отдельно не продвигает часы до conversation idle/absolute deadline при ещё действующей session. Absolute TTL тест проверяет только рассчитанные значения 12/24 часа, а не независимое истечение.

### Статус и ограничения

**Source-review finding; LIF-25b: BLOCKED / NOT TESTED.** Обнаружено расхождение между утверждённой независимостью жизненных циклов и текущим поведением `#expire()`. Это статическое чтение исходников, а не runtime FAIL/PASS и не проверка фактического ожидания 60 минут или 24 часов. Независимое conversation expiry нельзя принять через текущую модель «одна conversation на session» и существующий набор маршрутов.

Требуется отдельное решение/реализация независимого conversation lifecycle и соответствующие тесты; этот документальный фикс не разрешает source changes. **Runtime Host / Client API Implementation Gate остаётся NOT PASSED.** Код, тесты, маршруты и committed configuration не менялись.

---

## Дополнение от 2026-12-26 — CAP-01/CAP-02: повторная локальная проверка capability и изоляции сессий (Windows)

**Область проверки:** локальный Kapuna Host на `127.0.0.1:3210`, Windows PowerShell, временный профиль `D:\Kapuna_Smoke\llm.client-api.json`. Проверки выполнены на свежих сессиях A и B. Секреты, токены и session IDs не публикуются; Ollama не останавливался и не перезапускался. Код, tests, routes и постоянная конфигурация не менялись.

### Фактические результаты

- CAP-01: валидный Bearer token для своей session ранее в этом прогоне обеспечил HTTP `200`; запрос без Authorization с фиктивным query token вернул HTTP `401`. Query token не предоставил capability.
- CAP-02: POST close для session A вернул HTTP `200`, `closed:true`; последующий GET status со старым token A вернул HTTP `401`.
- Новый bootstrap создал session B. Её token имел длину 43 символа, CSRF token присутствовал, а новый capability token отличался от token A.
- GET status для session B с token A вернул HTTP `401`; с собственным token B — HTTP `200`.
- POST close для session B вернул HTTP `200`, `closed:true`.

### Вывод и ограничения

**CAP-01 и CAP-02: PASS для перечисленных локальных Windows-сценариев.** Проверены Bearer header vs query token, отзыв после close, выдача отличающейся capability при новом bootstrap, межсессионная изоляция и штатное закрытие обеих тестовых сессий.

Это не подтверждает CAP-03 (idle/absolute expiry), CAP-04 (хранение hash и timing-safe comparison), CAP-05 (границы capability относительно OS identity), Ubuntu или полный Client API protocol. **Runtime Host / Client API Implementation Gate остаётся NOT PASSED.**

---

## Дополнение от 2026-12-26 — LIF-21c: валидация, авторизация и read-only polling не продлевают TTL (Windows)

**Область проверки:** локальный Client API Host на `127.0.0.1:3210`, Windows PowerShell, временный профиль `D:\Kapuna_Smoke\llm.client-api.json`. Создана новая session через `POST /session/bootstrap`; секреты, session ID и токены не публикуются. Постоянный `config/llm.json`, production code, routes и tests не менялись.

### Фактический результат

Исходный GET status зафиксировал:
- session idle: `2026-12-26T13:42:10.174Z`;
- session absolute: `2026-12-27T01:12:10.174Z`;
- conversation idle: `2026-12-26T14:12:10.174Z`;
- conversation absolute: `2026-12-27T13:12:10.174Z`.

Затем выполнены три проверки:
1. Повторный авторизованный GET status прошёл успешно. Все четыре deadline совпали с исходными.
2. GET status без `Authorization` вернул HTTP `401`.
3. POST message с валидными Bearer и CSRF headers, но пустым `text`, вернул HTTP `400`. По проверенному `conversation-service.js` пустой текст отклоняется проверкой `INVALID_INPUT` до вызова orchestrator; renewal находится только в успешной ветке обработки сообщения.

После этих запросов выполнен ещё один авторизованный GET status. Session idle, session absolute, conversation idle и conversation absolute deadlines все четыре остались равны исходным значениям.

### Вывод и ограничения

**LIF-21c: PASS для трёх проверенных случаев на Windows.** Подтверждено, что read-only status polling, запрос без capability token и пустое/невалидное сообщение не продлили ни session idle, ни conversation idle; absolute deadlines также не изменились. Для пустого сообщения вывод о невызове модели основан на порядке валидации в исходном коде (проверка до orchestrator), а не на отдельной instrumentation/trace модели.

Это локальное свидетельство для текущего `/session/...` subset и Windows. Ubuntu, длительное ожидание полного TTL, остальные LIF/CAP/LCK сценарии и полный Client API protocol не закрыты. **Общий Runtime Host / Client API Implementation Gate остаётся NOT PASSED.** Код, tests, routes, DEC-01..DEC-05 и committed configuration не менялись.

---

## Дополнение от 2026-12-26 — локальная проверка истечения proposal TTL (LIF-24, Windows)

**Область проверки:** локальный Client API Host на `127.0.0.1:3210`, Windows PowerShell, временный профиль `D:\Kapuna_Smoke\llm.client-api.json`, Ollama `ministral-3:3b`. Временный профиль был переключён с IPv4 `127.0.0.1:11434` на доступный IPv6 loopback `[::1]:11434`: IPv4 HTTP-запросы завершались timeout, IPv6 возвращал HTTP 200. После перезапуска только Kapuna Host прямая генерация через Ollama прошла; оба процесса Ollama оставались запущенными. Постоянный `config/llm.json` не менялся.

### Фактический результат

Через `POST /session/{id}/message` получено ровно одно предложение:
- action: `memory.search`;
- permission: `memory.read`;
- arguments: `query=Kapuna_Core`, `type=fact`;
- proposal `expiresAt`: `2026-12-26T13:01:39.568Z`.

Снимок status при ожидающем proposal:
| Поле | Значение |
|---|---|
| Session idleExpiresAt | `2026-12-26T13:30:39.570Z` |
| Session absoluteExpiresAt | `2026-12-27T00:59:00.130Z` |
| Conversation idleExpiresAt | `2026-12-26T14:00:39.570Z` |
| Conversation absoluteExpiresAt | `2026-12-27T12:59:00.130Z` |
| `proposalsPending` | `true` |

Таким образом, в этом запуске собственный срок proposal наступал раньше обоих idle deadlines и обоих absolute deadlines. После ожидания 21 секунды сверх `expiresAt` GET status показал `proposalsPending=false`; GET proposals вернул пустой массив. Все четыре session/conversation deadlines остались без изменений. Последующий POST approve для этого proposal вернул HTTP `404 Not Found`. Предложение не подтверждалось; поиск по памяти не выполнялся.

### Вывод и ограничения

**PARTIAL PASS — подтверждена ветка, в которой собственный proposal TTL истекает раньше обоих родительских TTL: предложение исчезло из списка и не было доступно для approve (HTTP 404).** Наблюдение не доказывает отдельный внутренний state transition `expired` вместо удаления/очистки. Не проверены ветви, где session или conversation idle/absolute expiry наступает раньше proposal TTL, и не проверена конкурентная гонка непосредственно на границе сроков. Поэтому полный LIF-24 остаётся открытым, а Runtime Host / Client API Implementation Gate остаётся **NOT PASSED**.

Это локальное свидетельство только для Windows и текущего `/session/...` subset. Proposal ID, session ID и Bearer token в документацию не включены. Код, тесты, маршруты и committed configuration не менялись; процессы Ollama не останавливались.

---

## Дополнение от 2026-12-26 — отзыв сессии и блокировка approve (LIF-22, Windows)

**Область проверки:** локальный Host на `127.0.0.1:3210`, Windows/PowerShell, временный профиль `D:\Kapuna_Smoke\llm.client-api.json`, Ollama с `ministral-3:3b`. Код, маршруты и committed configuration не менялись. Токены, session IDs и proposal IDs в документацию не включены.

### Фактический результат

На новой session POST message вернул HTTP `200` и сформировал два pending-предложения `memory.search` с разрешением `memory.read`. До истечения их TTL выполнен POST `/session/{id}/close`; ответ содержал `ok:true`. Затем POST `approve` для одного из точных proposalId с прежним Bearer token вернул HTTP `401`. Тело ответа, доступное через PowerShell, оказалось пустым. Второе предложение не использовалось.

### Вывод и ограничения

**PARTIAL PASS — закрытие session блокирует последующий approve со старым токеном.** Это подтверждает, что после закрытия session старый token не может пройти к операции approve; успешного approve/исполнения не произошло. Однако по пустому телу `401` нельзя установить конкретный `error.code`. Проверка не доказывает отдельно внутреннее изменение состояния proposal: запрос мог быть отклонён на этапе аутентификации до проверки proposal. Ветка `reject` после закрытия не проверялась; expiry session/conversation не проверялся этим запуском.

LIF-22 остаётся **PARTIAL PASS**, а не полным PASS. Полный Runtime Host / Client API Implementation Gate остаётся **NOT PASSED**. Это локальное Windows-свидетельство; кроссплатформенная проверка и остальные LIF/CAP/LCK критерии остаются открытыми. Старая тестовая session была закрыта; её опубликованный в терминальном выводе токен отозван и не используется повторно. Новая тестовая session также закрыта. Никакие code, tests, routes или committed configuration не менялись.

---

## Дополнение от 2026-12-26 — изолированная проверка TTL после approve (Windows)

**Область проверки:** тот же локальный Host на `127.0.0.1:3210`, Windows/PowerShell, Node.js `v22.23.4`, временный профиль `D:\Kapuna_Smoke\llm.client-api.json`, Ollama с `ministral-3:3b`. Код и committed configuration не менялись. Session IDs, proposal IDs и токены в документацию не включены.

### Фактический результат

На активной session было получено одно предложение `memory.search` с разрешением `memory.read` (аргументы содержали только поисковый запрос и тип `fact`). Первый отдельный запрос approve для предыдущего предложения вернул `NOT_FOUND`; его status snapshot показал, что idle и absolute deadlines не изменились, а `proposalsPending` стало `false`. Этот неуспешный запрос не считается успешным approve и не используется как TTL PASS.

Для нового предложения снимок status был сделан непосредственно перед approve, затем в одном PowerShell-блоке выполнены POST approve и немедленный GET status:

| Поле | До approve | После approve |
|---|---|---|
| Session idleExpiresAt | `2026-12-26T11:59:51.490Z` | `2026-12-26T12:00:08.226Z` |
| Session absoluteExpiresAt | `2026-12-26T23:27:50.089Z` | Без изменений |
| Conversation idleExpiresAt | `2026-12-26T12:29:51.490Z` | Без изменений |
| Conversation absoluteExpiresAt | `2026-12-27T11:27:50.089Z` | Без изменений |
| `proposalsPending` | `true` | `false` |

POST approve вернул `decision:approve`, `success:true`. Session idle deadline сдвинулся на **16 минут 42,736 секунды**; после выполнения он соответствовал новому 30-минутному окну от времени approve с учётом времени выполнения запроса. Conversation idle и оба absolute deadlines не изменились.

### Вывод и статус

**PASS — TTL effect для проверенного approve изолирован и подтверждён.** Вместе с ранее зафиксированными успешными message и reject это подтверждает ожидаемое поведение проверенных операций LIF-21b: approve/reject продлевают session idle; только message продлевает conversation idle; absolute deadlines не продлеваются. Фактическое имя действия в этом запуске — `memory.search`, не `memory.recall`; разрешение — `memory.read`.

Это локальное Windows-свидетельство для проверенного сценария, а не закрытие всех LIF-21b вариантов или полного Client API. **LIF-21b в целом остаётся PARTIAL PASS; Runtime Host / Client API Implementation Gate остаётся NOT PASSED.** Полный протокол, оставшиеся LIF/CAP/LCK критерии, expiry-ветви и кроссплатформенная приёмка остаются открытыми. Код, тесты, маршруты, DEC-01..DEC-05 и committed configuration не менялись.

---

## Дополнение от 2026-12-26 — локальная проверка approve/reject и TTL (Windows)

**Область проверки:** локальный Host на `127.0.0.1:3210`, Windows/PowerShell, Node.js `v22.23.4`, временный профиль `D:\Kapuna_Smoke\llm.client-api.json`, Ollama с `ministral-3:3b`. Проверки выполнены после синхронизации документационного HEAD `17dab28fb4540e78f0594d946523670836d892ce`; production-код относительно `1bae638278daf99bebb9eaf652ee11223bbe6e4f` не менялся. Токены и session IDs в документацию не включены.

### Результаты

| Проверка | Фактическое свидетельство | Результат |
|---|---|---|
| LIF-21b — approve | Получено ровно одно предложение `memory.recall` с разрешением `memory.read`; POST approve вернул `ok:true`, `decision:approve`, `success:true`. После approve session idle был `11:48:44.051Z`, conversation idle — `12:18:44.011Z`; оба absolute deadline не изменились. Отдельный status snapshot непосредственно перед approve не снимался, поэтому продление именно от approve нельзя отделить от продления после предшествующего message. | **PASS — выполнение approve; TTL effect PARTIAL / не изолирован.** |
| LIF-21b — reject | На отдельной свежей session получено одно предложение `memory.recall` / `memory.read`. До reject: session idle `11:49:15.187Z`, conversation idle `12:19:15.187Z`. POST reject вернул `ok:true`, `decision:reject`, `success:true`. После reject: session idle `11:49:15.194Z` (+7 мс); conversation idle остался `12:19:15.187Z`; оба absolute deadline не изменились. `proposalsPending` стало `false`. | **PASS для проверенного reject и его TTL effect.** |
| LIF-24 / истечение proposal | В новом локальном Windows-прогоне proposal `memory.search` / `memory.read` имел `expiresAt=13:01:39.568Z`, раньше session idle `13:30:39.570Z` и conversation idle `14:00:39.570Z`; absolute deadlines также были позже. После ожидания 21 секунды GET proposals вернул пустой массив, `proposalsPending=false`, все deadlines остались прежними; POST approve вернул HTTP `404`. Proposal не исполнялся. | **PARTIAL PASS — подтверждено только истечение собственного proposal TTL первым; parent-expiry и boundary-race ветви не проверены.** |

**Итог по LIF-21b:** общий статус остаётся **PARTIAL PASS**. Успешный message и reject показали ожидаемое продление session idle; message продлевает также conversation idle. Approve как операция успешно выполнен, но для отдельного PASS его TTL effect нужен снимок status непосредственно перед approve и сразу после него. В успешных approve/reject циклах absolute deadlines не изменились; reject не продлил conversation idle.

### Ограничения

Проверки локальные и выполнены только на Windows. Они не закрывают полный Client API protocol, все expiry-сценарии, кроссплатформенные критерии или Implementation Gate. **Runtime Host / Client API Implementation Gate остаётся NOT PASSED.** Код, тесты, маршруты, DEC-01..DEC-05 и committed configuration не менялись.

---

## Дополнение от 2026-12-26 — результаты локальной проверки Client API (Windows)

**Область проверки:** локальный Host на `127.0.0.1:3210`, Windows/PowerShell, Node.js `v22.23.4`, временный профиль `D:\Kapuna_Smoke\llm.client-api.json`, Ollama с `ministral-3:3b`. Проверка выполнялась на кодовом HEAD `1bae638278daf99bebb9eaf652ee11223bbe6e4f`; закоммиченный `config/llm.json` не менялся. Токены оставались в переменных PowerShell; в документацию не включены.

### Подтверждённые результаты

| ID | Фактическая проверка | Результат |
|---|---|---|
| LIF-21a | Bootstrap; GET status и GET proposals; повторные чтения status после read-only и неавторизованных запросов. Значения idle deadlines сравнивались точно. | **PASS для проверенного read-only subset.** GET status, GET proposals и неавторизованные попытки не сдвинули session/conversation idle deadlines; значения совпали до миллисекунды. Это не доказывает все возможные heartbeat/polling варианты или длительное ожидание TTL. |
| LIF-21b | Успешный POST message с нейтральным запросом; затем GET status. | **PARTIAL PASS.** Session idle deadline сдвинулся с `11:15:47.981Z` на `11:17:46.714Z`, conversation idle — с `11:45:47.981Z` на `11:47:46.714Z`; absolute deadlines остались прежними. Approve/reject не проверялись. |
| LIF-21c | Пустое сообщение вернуло HTTP `400 INVALID_INPUT`; отсутствие Bearer и фиктивный query token вернули HTTP `401 SESSION_REQUIRED`. После каждого отказа сроки B были сверены с исходными. | **PASS для проверенных случаев.** Session idle `11:24:40.865Z` и conversation idle `11:54:40.865Z` не изменились; absolute deadlines также не изменились. |
| CAP-01 | Валидный Bearer давал доступ; запрос с фиктивным `?token=` без Authorization вернул `401 SESSION_REQUIRED`. | **PASS для header-vs-query проверки.** Реальный token в URL не помещался. |
| CAP-02 | POST close для A вернул `200`, `closed:true`; старый token A после закрытия получил `401`. Bootstrap B вернул `201`; token A при обращении к B получил `401`; собственный token B получил `200` на GET status. | **PASS для проверенных close/reissue/isolation сценариев.** |

### Ограничения доказательной базы

Проверка была локальной и выполнена на Windows. Это не закрывает кроссплатформенные критерии, полный Client API protocol или Implementation Gate. В частности, approve/reject и их влияние на TTL, expiry по времени, LIF-22/23/24/25, CAP-03/04/05, остальные LCK-сценарии, GUI/browser acceptance и Ubuntu остаются непроверенными либо имеют ранее зафиксированные ограничения. Для LIF-21a подтверждены конкретные read-only запросы и сравнение deadlines, но не полный 30-минутный интервал наблюдения.

**Итог:** результаты выше являются точечными PASS/PARTIAL PASS только в указанном объёме. Все прочие строки чек-листа сохраняют прежний статус; **Runtime Host / Client API Implementation Gate остаётся NOT PASSED**. Никакие маршруты, код, тесты, DEC-01..DEC-05, лимиты или конфигурация этим дополнением не менялись.

---

## Дополнение от 2026-12-26 — известные ограничения API v1 (/session/... initial subset)

**Статус проверки: NOT TESTED. Implementation Gate остаётся NOT PASSED.** Перечисленные ниже пункты — ограничения проверяемости текущего начального API subset, а не заявленные дефекты реализации. Их нельзя отмечать PASS по одному лишь source review или CI.

| ID | Известное ограничение текущего v1 subset | Статус и условие проверки |
|---|---|---|
| LIF-25b | На один bootstrap создаётся одна conversation; отдельного маршрута создания/управления conversations нет. Поэтому независимый conversation idle/absolute lifecycle нельзя изолированно проверить через `/session/...`. | **NOT TESTED — известное ограничение v1.** Повторная проверка возможна после появления полного conversation protocol или отдельной conversation-management surface. |
| LCK-04 | Лимит Host capacity в 64 conversations описан в DEC и реализации, но текущий `/session/...` subset не предоставляет маршрут создания отдельных conversations; 65-ю conversation через этот API создать нельзя. | **NOT TESTED — известное ограничение v1.** Не считать cap 64 API-проверенным до появления подходящего маршрута/протокола. |
| LCK-05 | Для проверки лимита 32 pending proposals нужен один контролируемый результат провайдера, содержащий 33 tool calls/proposals. Обычная Ollama-модель и свободный prompt не гарантируют такую форму ответа. | **NOT TESTED.** Требуется детерминированный controlled/mock provider, способный вернуть ровно 33 tool calls; без него сценарий не воспроизводим надёжно. |
| LIF-23 | API не предоставляет read-only endpoint для просмотра Host audit sink. Поэтому факт записи `client_api.inflight_result_discarded_after_expiry` нельзя подтвердить только HTTP-запросами текущего API. | **NOT TESTED — известное ограничение наблюдаемости v1.** Нужен доступ к локальному Host log/audit sink вне API либо отдельное решение о read-only audit surface; endpoint в рамках этой задачи не добавляется. |

Эти пункты остаются открытыми как ограничения доказательной базы текущего v1 subset. Это не разрешение расширять API ради закрытия пунктов и не изменение требований/значений DEC-01..DEC-05. Никакой новый маршрут или код не добавляется. Полная приёмка Implementation Gate не заявляется.

### Уточнение сценария LIF-25a

Продление session idle TTL должно быть выполнено **до истечения** текущих 30 минут бездействия — например, примерно на 25-й минуте. Нельзя ждать полные 30 минут и только затем пытаться выполнить продлевающее действие: к этому моменту session уже должна считаться истёкшей. После успешного разрешённого действия начать новый интервал бездействия и дождаться его полного истечения без дальнейшей разрешённой активности.

---

## Дополнение от 2026-12-26 — локальный план проверки Implementation Gate (LIF/CAP/LCK)

**Статус: NOT TESTED. Implementation Gate остаётся NOT PASSED.** Это чек-лист для будущего локального прогона владельцем проекта на Windows с временным профилем Ollama. Ни один сценарий ниже ещё не выполнен в рамках этого плана. Чтение кода, CI и предыдущие частичные smoke tests не дают права отмечать эти пункты PASS.

### Безопасные условия

- Только локальный Host на http://127.0.0.1:3210 и запросы с той же Windows-машины.
- Для message/proposal сценариев использовать временный профиль Ollama вне репозитория (например, D:\Kapuna_Smoke\) и ministral-3:3b. Не менять закоммиченный config/llm.json: enabled=false; policy и audio template остаются disabled.
- Каждый независимый сценарий начинать с POST /session/bootstrap. sessionId и sessionToken держать только в переменных текущего PowerShell процесса. Передавать token только через Authorization: Bearer; не помещать его в URL, файлы, скриншоты или отчёты.
- Текущие маршруты subset: POST /session/bootstrap, POST /session/{id}/message, GET /session/{id}/status, GET /session/{id}/proposals, POST /session/{id}/proposals/{proposalId}/approve|reject, POST /session/{id}/close. PowerShell без browser Origin не требует CSRF header; не добавлять искусственный Origin.
- JSON передавать UTF-8 bytes. Записывать HTTP status и безопасное error.code; не записывать секреты и полный token.
- Проверка только loopback + локальный Ollama. Это не remote-provider test, не GUI/browser acceptance и не проверка OS authentication, vault или TLS. Эти механизмы не заявляются как реализованные. Windows-only результат не закрывает cross-platform LIF criteria, где требуются Windows и Ubuntu.

### Общая заготовка PowerShell

~~~powershell
$base = 'http://127.0.0.1:3210'
$boot = Invoke-RestMethod -Method Post -Uri "$base/session/bootstrap" -ContentType 'application/json' -Body '{}'
$sid = $boot.data.sessionId
$token = $boot.data.sessionToken
$headers = @{ Authorization = "Bearer $token" }
Invoke-RestMethod -Method Get -Uri "$base/session/$sid/status" -Headers $headers
$text = 'Короткий нейтральный запрос без просьбы вызвать инструменты.'
$json = ConvertTo-Json -Compress @{ text = $text }
$bytes = [Text.Encoding]::UTF8.GetBytes($json)
Invoke-WebRequest -Method Post -Uri "$base/session/$sid/message" -Headers $headers -ContentType 'application/json; charset=utf-8' -Body $bytes
~~~

При ожидаемом HTTP 4xx/5xx PowerShell может выбросить исключение; фиксировать реальный status code и JSON error body. Само исключение не является результатом теста.

### LIF — lifetime / жизненный цикл

| ID | Команда / запрос | Ожидаемый результат по DEC-01/02 | Статус |
|---|---|---|---|
| LIF-21a | Bootstrap; записать session idleExpiresAt и absoluteExpiresAt через GET status; повторять только GET status/proposals и дождаться контрольного интервала. | Чтения, polling и heartbeat не сдвигают session idle deadline. | **NOT TESTED** |
| LIF-21b | На свежей session выполнить успешный POST message. Отдельно получить реальный proposal и выполнить approve; в другом цикле — reject. После каждого действия прочитать status. | Успешные message/approve/reject продлевают session idle до min(now+30m, absolute). Только принятый message продлевает conversation idle до min(now+60m, absolute). Absolute deadlines не меняются. | **PARTIAL PASS** — message, reject и approve TTL проверены; approve TTL подтверждён отдельными снимками до/после. Остальные ограничения критерия и кроссплатформенная проверка остаются открытыми. |
| LIF-21c | Выполнить invalid message (пустой text), запрос без token и read-only status polling; сравнить deadlines до/после. | Validation/auth failure и read-only запросы не продлевают idle TTL. | **PASS для трёх проверенных случаев на Windows** — GET status без Authorization: HTTP `401`; пустой message: HTTP `400`; read-only polling и итоговый snapshot оставили все четыре deadlines неизменными. Ubuntu и полный 30-минутный интервал не проверены. |
| LIF-22 | Получить pending proposal; дождаться expiry session/conversation либо закрыть session через POST close; затем повторить approve/reject по точному proposalId. | Proposal сразу становится невыполнимым при expiry/revoke любого родителя; approve/reject не исполняет действие. Старый token после revoke/expiry получает 401. | **PARTIAL PASS** — POST close вернул `ok:true`; последующий approve с прежним token вернул HTTP `401`. Тело ответа пустое; конкретный error.code и отдельный reject после close не проверены. |
| LIF-23 | Запустить длительный message request через Ollama; во время выполнения дождаться parent TTL expiry, затем проверить ответ и доступный Host audit log. | Запрос не объявляется cancelled; результат не доставляется после expiry; записано минимальное событие client_api.inflight_result_discarded_after_expiry. Новые действия запрещены. | **NOT TESTED** |
| LIF-24 | Получить proposal; сравнить его expiresAt (60 секунд) с session/conversation deadlines; попробовать approve до и после самого раннего срока. | Исполнение возможно только до самого раннего из трёх сроков; после любого expiry approve не исполняет действие. | **NOT TESTED** |
| LIF-25a | Session cycle: bootstrap → примерно на 25-й минуте, до idle expiry, выполнить разрешённое успешное message/approve/reject → затем 30 минут без дальнейшей разрешённой активности → status/message → новый bootstrap. | Продлевающее действие должно произойти до истечения 30-минутного idle TTL. После нового idle expiry старый token не работает; нужен новый bootstrap с новым sessionId/token. Absolute TTL 12 часов не сдвигается. | **NOT TESTED** |
| LIF-25b | Отдельный conversation cycle: bootstrap → 60 минут idle / проверка absolute 24 часа → message → re-bootstrap. | Conversation истекает независимо от session; новые сообщения запрещены, история/временные данные очищаются по policy. | **NOT TESTED — BLOCKED текущей моделью subset** |
| LIF-25c | Повторить применимые LIF-21..25 на Windows и отдельно на Ubuntu. | Результаты фиксируются отдельно для каждой ОС; Windows evidence не переносится на Ubuntu. | **NOT TESTED** |

**Ограничение LIF:** текущий ClientApiConversationService хранит один conversation на session, а #expire() инвалидирует всю session, если истёк любой session/conversation idle/absolute deadline. Поэтому независимый conversation expiry (включая 24h conversation absolute при 12h session absolute) нельзя корректно подтвердить через текущий subset. LIF-25b заблокирован до появления отдельной conversation-management surface; DEC-01/02 не меняются. LIF-23 требует доступного владельцу тестовой среды audit sink; без него результат остаётся NOT TESTED.

### CAP — capability token

| ID | Команда / запрос | Ожидаемый результат | Статус |
|---|---|---|---|
| CAP-01 | Bootstrap; GET status с Authorization: Bearer $token; затем запрос без Authorization, но с фиктивным ?token=not-a-valid-token. | Header token даёт 200; query token не авторизует запрос и возвращает 401. Реальный token не помещается в URL. | **PASS — проверенные локальные Windows-сценарии; подробности в дополнении выше** |
| CAP-02 | Bootstrap session A; close A; повторить status с прежними id/token. Затем bootstrap session B и попробовать token A с id B. | После close старый token недействителен (401); новый bootstrap выдаёт другой token; token A не открывает B. | **PASS — проверенные локальные Windows-сценарии; подробности в дополнении выше** |
| CAP-03 | Дождаться idle/absolute expiry и повторить запрос со старым token; затем выполнить новый bootstrap. | Старый token получает 401; новая capability выдаётся только новым bootstrap. | **NOT TESTED** |
| CAP-04 | Source check в PowerShell: Select-String -Path .\src\client-api\conversation-service.js -Pattern 'tokenHash|createHash|timingSafeEqual'. | Host хранит SHA-256 hash, не исходный token; сравнение — crypto.timingSafeEqual. Это source-level evidence, private state через HTTP не раскрывается. | **NOT TESTED** |
| CAP-05 | Проверить контракт: bearer token даёт capability только для конкретной session; проверить, что запросы/ответы не заявляют OS identity. | Capability token — не authentication, не доказательство личности/учётной записи Windows и не замена OS authorization. | **NOT TESTED** |

### LCK — locks, capacity и limits

| ID | Команда / запрос | Ожидаемый результат | Статус |
|---|---|---|---|
| LCK-01 | В одной session отправить 11 валидных POST message в одном скользящем 60-секундном окне; использовать нейтральные prompts без proposals. | Первые 10 submissions допускаются при отсутствии других блокировок; 11-й получает HTTP 429 RATE_LIMITED. | **NOT TESTED** |
| LCK-02a | В отдельной session накопить 40 history entries (role messages; обычный user+assistant обмен = две entries), затем отправить следующее сообщение. | Превышение 40 entries отклоняется fail-closed: HTTP 413 CONVERSATION_HISTORY_LIMIT; silent trim отсутствует. | **NOT TESTED** |
| LCK-02b | В свежей session накопить более 80 000 Unicode code points в суммарной history, соблюдая 16 KiB на каждый user text; отправить следующий message. | HTTP 413 CONVERSATION_HISTORY_LIMIT; silent trim/rewrite отсутствует. | **NOT TESTED** |
| LCK-02c | В другой свежей session накопить более 256 KiB UTF-8 в history (user и assistant entries); отправить следующий message. | HTTP 413 CONVERSATION_HISTORY_LIMIT; silent trim/rewrite отсутствует. | **NOT TESTED** |
| LCK-03 | Создать 8 sessions через bootstrap, затем выполнить 9-й POST /session/bootstrap. | Первые 8 создаются; 9-я получает HTTP 429 SESSION_LIMIT. | **NOT TESTED** |
| LCK-04 | Попытаться создать 65-й conversation через целевой conversation-creation API. | 65-я conversation должна получить HTTP 429; Host cap — 64. | **NOT TESTED — BLOCKED: маршрут создания conversation отсутствует в текущем /session subset** |
| LCK-05 | Получить в одном message result 33 pending proposals; запросить GET proposals. | Host fail-closed: HTTP 429 PENDING_PROPOSAL_LIMIT; proposals сверх лимита не остаются исполнимыми. | **NOT TESTED** |
| LCK-06 | POST с JSON body размером 65 537 bytes на локальный API (например, bootstrap с большим неизвестным полем). | HTTP 413 BODY_TOO_LARGE до JSON/runtime dispatch; body limit — 65 536 bytes. | **NOT TESTED** |
| LCK-07 | В свежей session отправить user text размером 16 385 UTF-8 bytes; повторить на границе 16 384 bytes в другой session. | 16 385 bytes → HTTP 413 USER_TEXT_TOO_LARGE; 16 384 проходит этот boundary check (history/rate/model checks независимы). | **NOT TESTED** |
| LCK-08 | Запустить 4 длительных message requests одновременно в 4 разных sessions (PowerShell background jobs + медленный локальный Ollama prompt); пока они активны, отправить 5-й request из пятой session. | Четыре Host-wide active requests допускаются; 5-й получает HTTP 429 ACTIVE_REQUEST_LIMIT. Зафиксировать перекрытие request intervals; очередь Ollama сама по себе не доказывает Host cap. | **NOT TESTED** |

**Ограничения воспроизводимости:** текущий subset не предоставляет route для создания 64 conversations. Лимит 32 proposals можно проверить только если один контролируемый model result действительно содержит 33 proposals; свободный prompt не гарантирует такую форму ответа. Код считает history role entries, а не HTTP message submissions. Каждый лимит проверять в отдельной свежей session; записывать точные UTF-8 размеры и HTTP status.

### Форма записи результата

Для каждого ID отдельно записать: дату/время; commit SHA; Windows build/PowerShell/Node.js versions; временный Ollama profile и model tag; точный request/размер/число параллельных операций; фактический HTTP status и безопасный error code; ожидаемый/фактический результат; redacted audit excerpt; PASS/FAIL/BLOCKED. Не прикладывать bearer/CSRF tokens, полные headers или приватные данные.

**Текущий итог:** все пункты остаются **NOT TESTED**. LIF-25b и LCK-04 дополнительно заблокированы отсутствующей независимой conversation surface; LCK-05 зависит от детерминированного 33-proposal результата. План не утверждает LIF/CAP/LCK acceptance и не меняет **Implementation Gate: NOT PASSED**.

## Дополнение от 2026-12-26 — source review и CI #1023

Проверен точный исходный HEAD `0571dec20b6d7ae96f14f09a3e9facadaee67de1` ветки `main`. Временный профиль вне репозитория локально подтверждён: Ollama включён, модель `ministral-3:3b`, base URL `http://127.0.0.1:11434`, timeout 120000 ms, input/output limits 6000 chars, max output 512 tokens; постоянный `config/llm.json` не менялся.

Client API использует цепочку `ClientApiConversationService → LLMToolRequestOrchestrator → LLMClient → Ollama provider`; CLI-команда `диалог` использует отдельный conversation-session path. `runtime-context.js` передаёт metadata провайдера/модели и tool-calling capability. `context-manager.js` проверяет лимиты, не переписывая сообщения. В просмотренной цепочке не найдена программная подстановка фразы «Недоступно данные для ответа»: orchestrator передаёт `response.result.content`, а Ollama provider — `body.message.content`. Raw Ollama response проблемного запроса не сохранён, поэтому источник фразы не установлен.

Обнаружен неподтверждённый source-review candidate в continuation flow: после approve/reject continuation может вернуть новые `result.proposals`, которые, по просмотренному пути, не добавляются в коллекцию proposals сессии. Текущие `testes/client-api.test.js` не проверяют continuation с новыми proposals. Это не воспроизведённый runtime failure; нужны отдельный regression test и контролируемый live probe. Исправление не выполнялось.

GitHub Actions [Tests #1023](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51914654538), Run ID `51914654538`, проверил точный HEAD `0571dec20b6d7ae96f14f09a3e9facadaee67de1`: Windows и Ubuntu Node.js 22 jobs завершились success; Run tests и Tekken token-ID diagnostic 343-case прошли на обеих платформах; Windows memory-storage replacement прошла, Windows-only шаг пропущен на Ubuntu. Это CI точного исходного HEAD, не приёмка полного Client API и не CI нового документационного коммита.

Открыты raw response capture, continuation regression, live message-rate 10/min, header/URL/JSON-depth/response-byte limits, полный `/api/v1/conversations/...`, SSE/reconnect, idempotency, полный Host lock/recovery, LIF/CAP/LCK acceptance и Web/Electron. Один HTTP 502 `REQUEST_FAILED` остаётся необъяснённым. **Implementation Gate остаётся NOT PASSED.**

Новый continuation candidate требует regression test и воспроизведения до классификации как подтверждённого дефекта. До этого момента реализация не меняется и Gate не пересматривается.

## Дополнение от 2026-12-26 — CI точного документационного HEAD

GitHub Actions [Tests #1014](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51914258111) проверил точный предыдущий HEAD `8e80d6f47ceadb41be9d92f99c46d220272cc698`: workflow success; Node.js 22 jobs Windows и Ubuntu, шаги Run tests и Tekken token-ID diagnostic 343-case — success на обеих платформах. Windows memory-storage replacement verification прошла; Windows-only шаг пропущен на Ubuntu. Это подтверждает CI для предыдущего документационного checkpoint, но не закрывает Client API acceptance criteria. **Implementation Gate остаётся NOT PASSED.**

## Дополнение от 2026-12-26 — новый тестовый результат

Полный локальный npm test: **791/791 PASS, 0 failed, 0 cancelled, 0 skipped, 0 todo** (60.966 s); отдельный Client API suite — **15/15 PASS**. CI #1005 проверил предшествующий HEAD 39f3c776a205787db1790c8137b04005ba0768c6: Windows и Ubuntu по 791/791, Lab token-ID diagnostic 343/343 на обеих платформах.

Ручные HTTP-проверки подтвердили Origin/Host 403, body 413, Content-Type 415, malformed JSON 400, query-token 401, отсутствие прямого memory-write route 404, read-rate 60/61 (429), capacity 8/9 sessions (429), user-text 16,385 bytes (413), межсессионную изоляцию и ownership proposal. Временный профиль Ollama + ministral-3:3b прошёл message/proposal/approve/reject сценарии.

Live message-rate 10/min, header/URL/JSON-depth/response-byte limits и реальное ожидание TTL не проверялись. Один HTTP 502 остаётся без установленной причины. Полный протокол, SSE, idempotency, Host lock/recovery и Web/Electron не подтверждены. **Implementation Gate остаётся NOT PASSED.** Исходный код и постоянная конфигурация не менялись; исторические записи сохранены.

## Дополнение от 2026-12-26 — live Client API / Ministral approval probe

После предыдущей локальной проверки выполнен тест с временным профилем вне репозитория `D:\Kapuna_Smoke\llm.client-api.json`: Ollama + `ministral-3:3b`, контекст 4096; постоянный `config/llm.json` не менялся. PowerShell отправлял JSON как UTF-8 byte array.

Подтверждено: реальный русскоязычный message path через Client API; формирование моделью предложения `memory.recall` с permission `memory.read`; принятие HTTP approve через штатный Gate с `success: true`. Последующий ответ модели сообщил, что совпадающих записей в доступной памяти нет. Сырой tool payload не был отдельно сохранён, поэтому точный результат инструмента независимо не проверен. Write action не запрашивался.

Первый прямой Ollama запрос со строковым JSON-телом дал нерелевантный ответ; повтор с явной UTF-8 передачей прошёл. Один предыдущий Client API запрос завершился HTTP 502 `REQUEST_FAILED`; его первопричина не установлена. Позднейшие UTF-8 message и proposal/approval сценарии прошли.

Подробные результаты и ограничения: [отчёт локальной проверки](./Ru_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md). Это повышает доказательную базу для начального loopback subset, но не закрывает полный протокол, HTTP boundary/security, LIF/CAP/LCK, Host lifecycle/recovery или Web/Electron. **Implementation Gate остаётся NOT PASSED.** Предыдущие записи сохранены.

## Дополнение от 2026-12-26 — начальная реализация и локальная проверка Client API

Запись от 2026-12-25 ниже фиксирует состояние на момент утверждения Gate. После этой контрольной точки в проект была внесена начальная loopback-only реализация Client API: `/session/bootstrap`, `/session/{id}/message`, proposals, approve/reject, status и close. Корректирующий коммит тестов `594cc263855b66846cf4af21981b35c8da01de5c` проверен CI #991 (Run ID `51896331518`): Windows и Ubuntu — по 791/791, 0 failed, 0 skipped; Tekken token-ID diagnostic 343/343.

Локальная ручная проверка 2026-12-26 подтвердила bootstrap, чтение proposals/status, close и HTTP 401 после закрытия. При выключенной LLM-конфигурации message path вернул HTTP 503 (`LLM_DISABLED` по исходной ветке кода). Реальный запрос к выбранной модели `ministral-3:3b` через Client API ещё не выполнялся. Подробности: [отчёт локальной проверки](./Ru_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md).

Это последующее продвижение не означает прохождение данного Implementation Gate. Полный протокол, HTTP approval lifecycle с реальными proposals, security/boundary tests, LIF/CAP/LCK evidence, Host lifecycle/recovery, Web/Electron и удалённый доступ остаются открытыми. **Implementation Gate остаётся NOT PASSED.** Предыдущие записи сохранены как исторические срезы.

# Контрольный шлюз реализации Runtime Host и Client API v1


## 2026-12-25 — Дополнение: DEC-01/02 утверждены, реализация не разрешена

DEC-01 и DEC-02 утверждены как проектные требования v1 только для локального loopback 127.0.0.1: session 30 минут idle / 12 часов absolute; conversation 60 минут idle / 24 часа absolute. Remote/multi-user исключены до отдельного пересмотра после OS authentication + vault (Stage 4 deferred).

Session idle продлевается только принятым сообщением/командой, approve или reject proposal. Conversation idle продлевается только принятым пользовательским сообщением. Heartbeat, polling, history reads, SSE, неуспешные запросы и retries не продлевают TTL. Absolute TTL не продлевается.

Expiry/revoke любого родителя немедленно инвалидирует pending proposals. TTL proposal 60 секунд — независимый максимум; действует самое раннее из собственного TTL proposal и сроков обоих родителей. In-flight request не отменяется; если родитель истёк до завершения, результат отбрасывается без доставки пользователю и фиксируется минимальное audit-событие.

Значения являются конфигурируемыми defaults будущей реализации; текущая конфигурация не меняется и новые механизмы не включаются. LIF-валидация обязательна на Windows и Ubuntu. DEC-01/02 approved, but NOT TESTED. **Implementation Gate remains NOT PASSED; implementation is not authorized.**

[English version](../../../En/Technical/Architecture/En_RUNTIME_HOST_CLIENT_API_IMPLEMENTATION_GATE_V1.md)

## Дополнение от 2026-12-25 — сводный Implementation Gate v1

**Статус: NOT PASSED. Реализация не разрешена.** Документ сводит решения, кандидаты, блокеры и доказательства, необходимые перед реализацией Runtime Host, Client API, Web и Electron. Это контрольный реестр, а не техническое задание на немедленное кодирование и не изменение уже принятых ADR.

## Назначение и правила статусов

Этот документ используется как единая контрольная точка перед началом реализации. Более подробные контракты остаются в профильных ADR и спецификациях; этот реестр показывает, что уже зафиксировано, что ещё требует решения и чем необходимо подтвердить готовность.

- **Зафиксировано в проекте** — граница или поведение записаны в согласованной архитектурной документации; это не доказывает наличие реализации.
- **Политика безопасности** — обязательная граница, которую будущая реализация не должна обходить.
- **Кандидат** — предлагаемый вариант или число, не утверждённое владельцем проекта.
- **Блокер** — вопрос, без решения которого безопасная реализация соответствующей части не допускается.
- **Требуется проверка** — решение должно быть подтверждено кодом и тестами на целевых платформах.
- **Пройдено** — только при наличии конкретного проверяемого результата и ссылки на доказательство.

Отсутствие записи о блокере не означает, что он решён. Успешный общий CI не закрывает платформенные, browser, Electron или нагрузочные проверки, которых CI не выполняет.

## Зафиксированная архитектурная база

Следующие пункты уже описаны в связанных документах и должны сохраняться при дальнейшей детализации:

| Область | Зафиксированная позиция | Ограничение |
|---|---|---|
| Владение runtime | Один Runtime Host на пользовательский профиль | Web/Electron не создают независимый runtime |
| Сеть | Только loopback; базовый адрес 127.0.0.1 | LAN/WAN и fallback на внешний интерфейс запрещены |
| Порт | OS-assigned ephemeral port | Descriptor публикуется только после bind и readiness |
| Внутренние объекты | Владение остаётся внутри Host | Клиенты получают только allowlist DTO |
| Web | UI и API обслуживаются одним Host/origin | Origin/Host/CSRF/DNS rebinding защита обязательна |
| Electron | Main владеет spawn/attach; renderer не запускает процессы | Preload — фиксированный typed allowlist |
| Сессии | Временные, принадлежат одному Host instance | Restart отзывает сессии; credentials не восстанавливаются автоматически |
| Conversation/request | Одна активная request на conversation | Host является источником истины для состояния |
| Disconnect | Потеря окна/сети/SSE/IPC не равна cancel | Cancel — отдельная операция по request ID |
| Approval | Один host-owned approval gate | Только точный proposal ID; максимум одно исполнение |
| Actor | Структурная метка маршрутизации/аудита | Не аутентификация и не доказательство личности |
| Policy | Read-only auto-approval ограничен host policy | По умолчанию выключен; write/external actions требуют human approval |
| SSE | Только доставка событий и reconnect | Не используется для mutation или approval |
| Restart | Нет replay незавершённых запросов и side effects | Неизвестный результат не выдаётся за success/cancel |
| Audio | Микрофон не активируется при запуске | Always-on/wake-word/background recording вне v1 |

Эта база не означает, что Host, API, Web или Electron уже реализованы.

## Обязательные политики безопасности

Следующие ограничения являются жёсткими границами проекта, а не кандидатами для ослабления:

1. Модель, renderer и браузер не получают внутренние объекты, permissions, provider credentials, permits или прямой доступ к MemoryStore/ActionRegistry.
2. Клиент не может назначить доверенный actor, permission, action arguments, execution context или approval permit.
3. Любое consequential действие проходит через существующий approval gate; policy-approved read-only действие явно отличается от human approval.
4. Ошибка, timeout, disconnect, expiry, неизвестный ID и отсутствие ответа не являются согласием.
5. Сессионные credentials не помещаются в URL, fragment, localStorage/sessionStorage, descriptor, renderer или обычные логи.
6. Web mutations требуют строгой проверки Origin/Host и CSRF; wildcard CORS запрещён.
7. Electron renderer не получает Node APIs, filesystem, произвольный IPC, произвольный URL/HTTP proxy или право запускать процессы.
8. DTO формируются по allowlist; stack trace, секреты, внутренние пути и чувствительные аргументы не возвращаются клиенту и редактируются в логах.
9. Все транспортные и ресурсные пределы должны работать fail-closed; переполнение не должно запускать скрытый retry или обход gate.
10. Remote/LAN/multi-user режим не допускается без отдельной модели principal, OS-level authentication, secret vault, TLS и новой оценки угроз.

## Численные ограничения: утверждённые TTL и остальные кандидаты

| Тема | Предложение | Почему не принято |
|---|---|---|
| Single-instance lock | OS-backed lock; если не подходит — проверить atomic mkdir как альтернативу | Нет завершённого прототипа и crash/recovery тестов на Windows/Ubuntu |
| Bind | 127.0.0.1 + ephemeral port; IPv6 ::1 отдельно | Нужна проверка платформенного поведения и конфликтов |
| Session TTL | **APPROVED v1, local-only:** idle 30 минут; absolute 12 часов | LIF-валидация на Windows/Ubuntu обязательна; remote/multi-user исключены |
| Conversation TTL | **APPROVED v1, local-only:** idle 60 минут; absolute 24 часа | LIF-валидация на Windows/Ubuntu обязательна; проверить expiry при in-flight request |
| Idempotency | 16–128 ASCII символов; retention 10 минут | Нужны record caps, scope, cleanup и replay tests |
| SSE replay | 256 events/conversation; предлагаемые byte caps | Требуются payload cap, heartbeat, idle timeout и overflow tests |
| HTTP/JSON | Body 64 KiB; user text 16 KiB; headers 16 KiB; URL 4 KiB; depth 16 | Нужны согласование и измерение полного response/serialization costs |
| Session/Host caps | 8 sessions; 64 conversations; 4 active requests; 32 pending proposals; 16 SSE streams | Кандидаты требуют нагрузочного подтверждения и fairness review |
| Другие лимиты | До 50 сообщений/page; 256 KiB response; 16 KiB safe proposal projection; bounded replay/history/idempotency stores | Требуется согласовать единые byte/count caps |
| Rate limits | 10 messages/min и 60 reads/min/session | Нужны burst/window алгоритм, Retry-After и budgets для health/events |
| Shutdown | Общий deadline 15 секунд с этапными бюджетами | Нужны тесты зависшего provider/action и реального закрытия ресурсов |

DEC-01/02 TTL утверждены для local-only v1, но не валидированы. Остальные числа и варианты выше остаются предложениями из Resource Limits Proposal v1.1 и связанных ADR. Их нельзя переносить в runtime config или использовать как основание для реализации без отдельного решения владельца проекта.

## Открытые блокеры

| Блокер | Необходимое решение | Минимальное доказательство закрытия |
|---|---|---|
| Lock и recovery | Конкретный механизм, ACL, descriptor ownership, stale recovery | Windows/Ubuntu prototype; crash, PID reuse, concurrent startup, stale-state tests |
| Host launcher/discovery | Web launcher/CLI contract; Electron packaged entrypoint и orphan-Host behaviour | Документированный lifecycle и тесты attach/spawn/stop ownership |
| Session lifecycle | Bootstrap, rotation, revoke/logout, idle/absolute expiry, multi-client semantics | Contract tests на expiry, theft/replay и restart |
| DTO и errors | Полные allowlist schemas, unknown-field policy, safe errors | Schema tests и secret scan для JSON/SSE/errors |
| HTTP boundary | Header/URL/body/JSON depth/response-byte limits, content types, bind validation | Boundary tests и malformed/oversized request tests |
| Pagination/history | Cursor, ordering, max page size, response cap, retention behaviour | Snapshot/cursor tests, including stale/foreign cursor |
| SSE | Event allowlist, event/byte caps, heartbeat, idle timeout, replay/reset | Reconnect, overflow, cross-instance cursor и slow-client tests |
| Idempotency | Key format/scope, record cap, retention, payload equality | Same-key/same-payload и same-key/different-payload tests без повторного side effect |
| Approval | Атомарное решение, точный proposal ID, expiry recheck, one-use execution | Concurrency, replay, expiry и permission regression tests |
| Capacity/fairness | Host-wide concurrency, per-session caps, backpressure, rate-limit algorithm | Нагрузочные тесты и предсказуемые 409/429/503 |
| Cancellation/deadlines | API deadline, provider timeout, cancellation grace и неизвестный результат | Интеграционные тесты на зависшие операции и shutdown |
| Logging/privacy | Redaction policy, retention, минимальные security events | Автоматический поиск секретов и проверка error/log payloads |
| Threat model | Закрыть обязательную матрицу угроз для конкретной реализации | Browser/Electron/Host integration tests и повторный threat review |

До закрытия блокера нельзя считать соответствующую поверхность готовой. Допускается отдельное прототипирование изолированного решения только после явного ограничения scope и без включения его в пользовательский runtime.

## Последовательность допуска

Рекомендуемый порядок работ после явного разрешения владельца проекта:

1. **Закрыть проектные решения:** утвердить кандидаты, лимиты, схемы, lifecycle и точный scope первой реализации.
2. **Host foundation:** lock, runtime directory/ACL, descriptor, bind, readiness, instance ownership, launch/stop и crash recovery.
3. **Client API contract:** session bootstrap, DTO, errors, idempotency, pagination, request lifecycle и bounded SSE.
4. **Browser security:** same-origin bootstrap, Origin/Host validation, CSRF, DNS-rebinding protection, cookie policy и rate limits.
5. **Electron adapter:** packaged main spawn/attach, preload allowlist, renderer isolation, IPC validation и orphan-Host policy.
6. **Security integration:** approval atomicity, replay/race, secret redaction, DoS/resource limits и recovery.
7. **Cross-platform evidence:** повторяемые Windows/Ubuntu тесты, нагрузочные измерения, bilingual documentation checks и CI на точном HEAD.
8. **Release review:** повторная оценка угроз, review зависимостей/лицензий/упаковки и отдельное явное решение о включении поверхности.

Этот порядок не является разрешением начинать этапы. Для перехода к реализации требуется отдельное явное указание пользователя и закрытие соответствующих блокеров.

## Критерии прохождения Implementation Gate

Gate может быть изменён на PASSED только когда одновременно выполнены все условия:

- владелец проекта явно утвердил scope v1, архитектурные решения и каждый кандидатный параметр, который войдёт в реализацию;
- все блокеры, необходимые для выбранного scope, имеют документированное решение и владельца;
- lock/discovery/lifecycle и credential handling проверены на Windows и Ubuntu;
- browser, Electron IPC, DTO/error/logging, approval replay/race и resource-exhaustion tests реализованы и проходят;
- обязательная матрица Threat Model выполнена; остаточные риски явно приняты, а не скрыты;
- CI проверяет точный commit, а результаты и ограничения отражены в RU/EN checkpoint документах;
- нет непреднамеренных изменений source/config/secrets/workflows/releases/tags и нет обхода действующих безопасных defaults.

Пока хотя бы одно условие не выполнено, статус остаётся **NOT PASSED**. Успешный CI документационного коммита сам по себе не меняет этот статус.

## Текущий итог и связанные документы

**На 2026-12-25: Implementation Gate NOT PASSED.** Host, Client API server, Web и Electron остаются проектными целями; этот документ не утверждает их наличие и не разрешает реализацию. Stage 7 остаётся открытым. Безопасные defaults и существующие конфигурации не меняются.

- [Architecture Decision Review v1](./Ru_ARCHITECTURE_DECISION_REVIEW_HOST_CLIENT_V1.md)
- [Модель угроз Runtime Host и Client API v1](../Security/Ru_RUNTIME_HOST_CLIENT_API_THREAT_MODEL_V1.md)
- [Предложение ресурсных лимитов v1.1](./Ru_HOST_CLIENT_RESOURCE_LIMITS_PROPOSAL_V1_1.md)
- [Варианты блокировки единственного Host](./Ru_HOST_SINGLE_INSTANCE_LOCK_OPTIONS_V1.md)
- [Спецификация Client API v1](./Ru_CLIENT_API_PROTOCOL_SPEC.md)
- [Жизненный цикл Runtime Host](./Ru_RUNTIME_HOST_LIFECYCLE_DESIGN.md)
- [ADR границы Client API и Host](./Ru_CLIENT_API_HOST_BOUNDARY_DESIGN.md)
- [Контракт взаимодействия поверхностей](./Ru_CLIENT_SURFACE_INTERACTION_CONTRACT.md)
- [Electron Desktop Surface](./Ru_ELECTRON_DESKTOP_SURFACE_DESIGN.md)
