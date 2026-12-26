# Реестр архитектурных решений Runtime Host / Client API v1


## 2026-12-26 — частичная техническая валидация DEC-01—DEC-04

Начальный Client API /session/... subset реализован в существующем процессе приложения. Live-проверки подтвердили лимит 8 sessions (9-я отклонена HTTP 429), read rate 60/min (61-й запрос отклонён HTTP 429), body limit и user-text limit (413), Host/Origin checks (403), query-token rejection (401), cross-session isolation и базовый session lifecycle.

DEC-01/02: GET status не продлил idle TTL при повторном чтении; message обновил session idle TTL, absolute TTL не изменился. Полное истечение TTL по времени, все renewal paths, conversation idle TTL, restart/revocation matrix и LIF acceptance не проверены. DEC-03/04: session cap и read-rate проверены частично; 10 message submissions/minute, Host-wide active request cap, 64 conversations, 32 proposals/session, fairness/backpressure и response-byte limits остаются непроверенными. DEC-05 history limits требуют отдельной проверки.

Эти результаты являются частичным runtime evidence, а не закрытием DEC validation matrix. Полный /api/v1, SSE, idempotency, standalone Runtime Host и UI surfaces не реализованы. Stage 7 закрыт только в согласованном local Ollama/application-adapter scope; Implementation Gate остаётся NOT PASSED.

## 2026-12-25 — Утверждение DEC-03, DEC-04 и DEC-05; capability token; разрешение начальной реализации

**Статус: DEC-03/DEC-04/DEC-05 APPROVED AS PROJECT REQUIREMENTS v1.** Владелец проекта разрешил начальную реализацию Client API только на IPv4 loopback `127.0.0.1`. Это не означает прохождение Implementation Gate целиком и не меняет статусы Stage 4/5/7/10.

### DEC-03 — лимиты ресурсов

- Одновременно не более **8 sessions**, **64 conversations** и **4 active requests на Host**.
- Не более **32 pending proposals на session**; существующий общий предел approval gate **128** сохраняется.
- JSON request body: **64 KiB**; пользовательский текст: **16 KiB UTF-8**.
- Отдельный Host-wide aggregate rate limit для v1 не требуется.

### DEC-04 — rate limits

- До **10 message submissions/minute/session**.
- До **60 read requests/minute/session**.
- Status и proposals GET учитываются в read budget; heartbeat/status/history read не продлевают idle TTL.

### DEC-05 — границы истории разговора

- `maxConversationHistoryChars = 80000`.
- `maxConversationHistoryBytes = 256 KiB UTF-8`.
- `maxConversationHistoryMessages = 40`.
- При превышении — fail-closed: отклонить новое сообщение с ясной ошибкой; не выполнять silent trim. Пользователь должен явно закрыть/очистить разговор и выполнить новый bootstrap. ContextManager и его schema/implementation не меняются.

### Уточнение sessionToken

- `sessionId` передаётся в URL; token — только в `Authorization: Bearer` или `X-Session-Token`.
- Token возвращается только в bootstrap response; не включается в URL или logs.
- Генерация: `crypto.randomBytes(32)`; Host хранит только SHA-256 hash и сравнивает через constant-time comparison.
- Это capability, **не authentication** и не доказательство OS identity. Loopback-only; close/expiry инвалидируют token. Само наличие token не продлевает TTL.

### Область начальной реализации

- `/session/...` — реализуемый начальный subset: bootstrap, message, proposals, approve/reject, status, close.
- `/api/v1/conversations/...` остаётся целевым протоколом; полный протокол не реализован.
- DEC-01/02 lifetime и expiry policy остаются обязательными: pending proposals инвалидируются; in-flight результат после expiry отбрасывается с audit event.
- Remote/multi-user, OS authentication, vault, TLS, browser origin/CSRF, Web/Electron/Android и policy UI не входят в этот scope.
- Закоммиченная безопасная конфигурация остаётся выключенной; real LLM и read-only auto-approval не включаются.


## 2026-12-25 — Утверждение DEC-01 и DEC-02 владельцем проекта

**Статус: DEC-01 и DEC-02 APPROVED AS PROJECT REQUIREMENTS v1; документация только.** Утверждение относится только к локальному loopback-сценарию 127.0.0.1. Remote/multi-user исключены из v1 и требуют отдельного пересмотра после OS authentication + vault (Stage 4 deferred). Это решение не разрешает реализацию и не меняет закоммиченные настройки.

### DEC-01 — Session TTL

- Idle TTL: **30 минут**.
- Absolute TTL: **12 часов** с момента создания; не продлевается.
- Idle TTL продлевается только после успешного явного действия пользователя: отправки принятого сообщения/команды, подтверждения proposal или отклонения proposal.
- Heartbeat, status polling, чтение истории, открытое SSE-соединение, неуспешная валидация/авторизация и повтор запроса не продлевают idle TTL.
- После expiry новые операции запрещены; требуется новый bootstrap. Истечение не является отменой уже принятого in-flight request.

### DEC-02 — Conversation TTL

- Idle TTL: **60 минут**.
- Absolute TTL: **24 часа** с момента создания; не продлевается.
- Idle TTL продлевается только принятым пользовательским сообщением. Выполнение модели/инструмента и активность других разговоров срок не продлевают.
- После expiry новые сообщения запрещены; разговор переходит к контролируемой очистке.

### Общие правила expiry и approval

- Pending proposals немедленно становятся невыполнимыми при expiry или revoke родительской сессии либо разговора. Они инвалидируются; последующий approve/reject не может привести к исполнению.
- TTL proposal **60 секунд** остаётся самостоятельным верхним пределом. Proposal действителен только пока не истёк его собственный TTL и одновременно действительны его родительские session и conversation. Фактический срок — самое раннее из этих истечений; proposal TTL не продлевает родительские ресурсы.
- In-flight request не отменяется автоматически при expiry. Если session или conversation истекли до завершения, вычисление может завершиться в пределах отдельного Host-owned deadline, но результат пользователю не доставляется; Host записывает минимальное audit-событие об отбрасывании результата после expiry. Новые сообщения/операции после expiry запрещены.
- TTL — конфигурируемые defaults будущей реализации. Конфигурационные ключи должны быть предусмотрены проектом, но текущая закоммиченная конфигурация остаётся безопасной и не включает новые runtime-механизмы.
- Обязательная проверка LIF на Windows и Ubuntu: create → idle → permitted extension → idle without activity → expiry → re-bootstrap; отдельно для session и conversation; expiry при in-flight request; pending proposals при expiry; границы 60-second proposal TTL.

Решения DEC-01/02 утверждены владельцем проекта **2026-12-25**. Их техническая валидация остаётся **NOT TESTED** до выполнения LIF-сценариев. Implementation Gate остаётся **NOT PASSED**, реализация не разрешена.

[English version](../../../En/Technical/Architecture/En_RUNTIME_HOST_ARCHITECTURE_DECISION_REGISTER_V1.md)

## 2026-12-25 — Decision Register v1

**Статус: рабочий реестр, только документация.** Он разделяет записанную архитектурную базу, решения владельца проекта и вопросы, требующие технических доказательств. Реестр не утверждает кандидатные значения, не меняет конфигурацию и не разрешает реализацию.

### Пояснение к назначению реестра

Этот документ нужен для того, чтобы подготовка будущего Host шла последовательно и проверяемо. В архитектуре уже описаны важные границы: кто владеет состоянием, какие сведения разрешено передавать клиенту, как подтверждаются действия и что происходит при потере связи или перезапуске. Эти правила следует сохранять. Одновременно остаются вопросы, на которые нельзя отвечать догадками: сколько времени живёт вход, когда очищается разговор, сколько одновременных операций допускается и как программа ведёт себя при перегрузке.

В таблицах отдельно показаны предложения и обязательные доказательства. Предложенное число — это исходная точка для обсуждения, а не настройка по умолчанию. Даже разумное на вид ограничение может оказаться слишком строгим для обычного использования или слишком мягким для защиты памяти и устойчивости. Поэтому владелец проекта сначала выбирает ожидаемое поведение, после чего техническая проверка показывает, выдерживает ли выбранный вариант реальные условия. Если испытание обнаруживает проблему, значение возвращается на пересмотр, а не меняется незаметно.

Особенно важно не смешивать удобство пользователя и гарантии безопасности. Продление срока входа не должно случайно продлевать срок разговора. Потеря соединения не должна отменять уже принятую работу. Переполнение очереди не должно приводить к обходу подтверждения. Неопределённый результат не должен показываться как успешный. Эти различия влияют на устройство нескольких частей системы, поэтому их следует согласовать до начала программирования, а затем проверить на обеих поддерживаемых настольных платформах.

Реестр также помогает отличать документальную готовность от фактической. Наличие описания, таблицы сценариев или успешной общей проверки репозитория не доказывает, что будущий сервер уже выдерживает параллельный запуск, аварийное завершение, медленного клиента или исчерпание памяти. Для таких утверждений нужны отдельные испытания с зафиксированными условиями и наблюдаемым результатом. До получения этих доказательств соответствующий пункт остаётся открытым, даже если остальные документы оформлены и согласованы.

Поэтому текущая задача — не ускорить переход к коду любой ценой, а убрать неоднозначность и сохранить безопасные границы проекта. Владелец проекта принимает только те решения, которые относятся к ожидаемому поведению продукта. Технические гарантии подтверждаются прототипами и испытаниями. Лишь после этого можно отдельно пересмотреть допуск к реализации; сам этот реестр такого допуска не выдаёт.

### 1. Статусы

- **База дизайна — сохранять:** требование записано в документах; это не доказывает наличие реализации.
- **Нужно решение владельца:** продуктовая политика или численное значение требуют явного выбора.
- **Нужен прототип/тест:** необходимы измерения и проверки на Windows и Ubuntu.
- **Смешанный статус:** сначала выбирается политика, затем доказывается её работоспособность.

Ни один кандидат из Resource Limits Proposal v1.1 не становится принятым из-за включения в этот реестр.

### 2. Зафиксированная база — не переоткрывать без отдельного ADR

| ID | Область | Записанная позиция | Граница |
|---|---|---|---|
| BASE-01 | Runtime ownership | Один Host на профиль | Web/Electron подключаются к нему; второй runtime не создаётся |
| BASE-02 | Network | Только loopback; базовый bind 127.0.0.1, порт назначает ОС | LAN/WAN и fallback на внешний интерфейс запрещены |
| BASE-03 | Trust | Host владеет внутренними объектами; клиентам выдаются allowlisted DTO | Renderer/browser/model не получают credentials, permissions и прямой доступ к реестрам |
| BASE-04 | Approval | Один Host-owned approval gate и точный proposal ID | Ошибка, timeout, disconnect, expiry и отсутствие ответа не являются согласием |
| BASE-05 | Request | Один активный request на conversation | Disconnect/SSE loss/window close не равны cancel; cancel — отдельная операция по request ID |
| BASE-06 | Restart | Sessions/conversations принадлежат одному Host instance | После restart они недействительны; автоматический replay запрещён |
| BASE-07 | Desktop | Выбран Electron; main владеет spawn/attach, renderer изолирован | Сравнение Electron/Tauri не открывается повторно; packaging — отдельное решение |
| BASE-08 | Audio | Микрофон не активируется при запуске | Always-on, wake-word и background recording исключены из v1 |

### 3. Решения владельца проекта

Варианты взяты из действующих документов. Это не голосование и не автоматическое принятие рекомендаций.

| ID | Вопрос | Кандидат / рекомендация | Что требуется зафиксировать |
|---|---|---|---|
| DEC-01 | Session TTL | **APPROVED v1:** 30 min idle / 12 h absolute; local loopback only | Approved 2026-12-25; explicit renewal actions and expiry semantics are in the dated addendum; LIF validation required |
| DEC-02 | Conversation TTL | **APPROVED v1:** 60 min idle / 24 h absolute; local loopback only | Approved 2026-12-25; ownership after re-bootstrap remains a separate open question; LIF validation required |
| DEC-03 | Count caps | 8 sessions, 64 conversations, 4 active requests Host-wide, 32 proposals, 16 SSE streams | Утвердить caps первой реализации либо измеримый диапазон |
| DEC-04 | Rate limit | Token bucket для burst; 10 messages/min и 60 reads/min per session | Утвердить алгоритм, burst/window, Host-wide и health/status budgets |
| DEC-05 | HTTP/JSON | Body 64 KiB, text 16 KiB UTF-8, headers 16 KiB, URL 4 KiB, depth 16 | Утвердить границы, неизвестные поля и content types |
| DEC-06 | Pagination | До 50 messages и 256 KiB/page | Утвердить max page size, cursor semantics и retention |
| DEC-07 | Idempotency | 16–128 ASCII chars, retention 10 min | Утвердить key scope, payload equality, record cap и restart semantics |
| DEC-08 | Proposal capacity | 8 per conversation / 32 Host-wide | Утвердить caps; overflow остаётся fail-closed |
| DEC-09 | Shutdown | 15 s total с предложенным распределением этапов | Утвердить deadline и последствия его исчерпания |
| DEC-10 | Error contract | 409 / 413 / 429 / 503 и SESSION_EXPIRED предложены | Утвердить каталог кодов, HTTP mapping и safe DTOs |
| DEC-11 | Retry-After | Для 429, если время восстановления известно | Утвердить формат и поведение клиента при неизвестном времени |
| DEC-12 | IPv6 | ::1 после отдельной проверки | Решить, входит ли IPv6 в v1; dual-stack не включать по умолчанию |
| DEC-13 | Web launch | Host отдельно, браузер подключается к нему | Утвердить запуск, discovery и reconnect UX |
| DEC-14 | Electron lifecycle | Main spawn-or-attach; orphan-Host поведение открыто | Утвердить поведение при close, renderer crash, quit и update |
| DEC-15 | Ownership | Несколько локальных клиентов могут подключаться к Host | Решить, могут ли клиенты одного профиля совместно видеть conversation и как bootstrap выдаёт доступ |

DEC-01/02 утверждены как проектные требования local-only v1. Кандидаты DEC-03—DEC-09 из Resource Limits Proposal v1.1 остаются неутверждёнными. Утверждение TTL не доказывает их техническую безопасность под нагрузкой.

### 4. Вопросы, требующие прототипа или измерений

| ID | Область | Что необходимо доказать | План |
|---|---|---|---|
| TEST-01 | Single-instance lock | Exclusive ownership, crash release, PID reuse, atomic recovery, ACL, symlink/reparse safety, packaged launch | LCK-01—LCK-18 |
| TEST-02 | Runtime directory/descriptor | Private per-user permissions, atomic publish, instance identity, owner-only cleanup | LCK + threat model |
| TEST-03 | TTL и часы | Монотонное измерение, expiry races, cleanup, независимые idle/absolute сроки | LIF-01—LIF-20 |
| TEST-04 | Resource accounting | Реальный объём UTF-8/JSON/DTO/history/replay и count + byte caps | CAP-01—CAP-25 |
| TEST-05 | Fairness/concurrency | Отсутствие starvation, per-session/Host-wide caps, bounded admission | CAP-01—CAP-25 |
| TEST-06 | Rate limiting | Конкурентные burst, несколько клиентов, bounded counters, health/status availability | CAP-01—CAP-25 |
| TEST-07 | SSE replay/snapshot | Lost cursor, byte/event overflow, slow client, reset, отсутствие gaps/duplicates | CAP-01—CAP-25 |
| TEST-08 | History pagination | Stable cursor при конкурентном append, foreign/stale cursor, bounded response | CAP-01—CAP-25 |
| TEST-09 | Shutdown | Stuck provider/action, flush, lock release, общий deadline, truthful unclean exit | CAP + LIF |
| TEST-10 | Packaging | Lock, permissions, runtime assets и packaged launch на Windows/Ubuntu | LCK-16 + platform matrix |

Документационный CI не закрывает TEST-*. Нужны результаты конкретных сценариев, commit/build identity, платформа, условия и критерии PASS.

### 5. Порядок закрытия

1. Владелец проекта принимает или меняет TTL, caps, rate-limit policy, error contract и shutdown deadline.
2. Lock, resource-accounting, fairness, replay и shutdown прототипы подтверждают реализуемость выбранной политики.
3. Уточняются pagination/cursor, DTO/error schema, idempotency scope, expiry и ownership semantics.
4. Проверки повторяются на Windows и Ubuntu, затем в packaged Electron для соответствующих сценариев.
5. Implementation Gate обновляется только с явным решением и ссылками на доказательства; после этого возможен отдельный admission review.

Если прототип опровергает кандидат, вопрос возвращается владельцу проекта. Тест не даёт права самостоятельно ослабить security policy.

### 6. Доказательства и текущий статус

| Источник | Подтверждает | Не подтверждает |
|---|---|---|
| Architecture Decision Review v1 | Базу и открытые вопросы | Не принимает кандидаты |
| Resource Limits Proposal v1.1 | Предлагаемые числа и bounded-resource model | Не является принятой конфигурацией |
| Lock Recovery Test Plan | 18 будущих LCK-сценариев | Не выбирает lock и не свидетельствует о тестах |
| Session/Conversation Lifecycle Test Plan | 20 будущих LIF-сценариев | Не утверждает TTL и не подтверждает реализацию |
| Capacity/Backpressure Test Plan | 25 будущих CAP-сценариев | Не является load-test result |
| CI #951 | Repository checks прошли на Windows/Ubuntu для commit 94ef035243717d77d26591bea947350c915b1b70 | Не исполняет LCK/LIF/CAP и не подтверждает Runtime Host |
| Implementation Gate v1 | Критерии допуска и блокеры | Остаётся NOT PASSED |

**Итог на 2026-12-25:** база дизайна записана; DEC-01/02 утверждены для local-only v1; DEC-03—DEC-15 ожидают отдельных решений; TEST-* ожидают прототипов и доказательств. Implementation Gate остаётся **NOT PASSED**. Runtime Host, Client API, Web и Electron integration не объявляются реализованными. Stage 7 остаётся открытым. Без отдельного явного разрешения реализация не начинается.

### 7. Связанные документы

- [Architecture Decision Review](./Ru_ARCHITECTURE_DECISION_REVIEW_HOST_CLIENT_V1.md)
- [Implementation Gate](./Ru_RUNTIME_HOST_CLIENT_API_IMPLEMENTATION_GATE_V1.md)
- [Resource Limits Proposal v1.1](./Ru_HOST_CLIENT_RESOURCE_LIMITS_PROPOSAL_V1_1.md)
- [Lock Recovery Test Plan](./Ru_HOST_LOCK_RECOVERY_TEST_PLAN_V1.md)
- [Session/Conversation Lifecycle Test Plan](./Ru_HOST_SESSION_CONVERSATION_LIFECYCLE_TEST_PLAN_V1.md)
- [Capacity/Backpressure Test Plan](./Ru_HOST_CAPACITY_BACKPRESSURE_TEST_PLAN_V1.md)
- [Runtime Host Threat Model](../Security/Ru_RUNTIME_HOST_CLIENT_API_THREAT_MODEL_V1.md)
- [Electron Desktop Surface Design](./Ru_ELECTRON_DESKTOP_SURFACE_DESIGN.md)
