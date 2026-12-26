## Дополнение от 2026-12-26 — ручная локальная проверка initial subset


## Дополнение от 2026-12-26 — расширенная live-проверка начального subset

На source HEAD 0571dec20b6d7ae96f14f09a3e9facadaee67de1 пользователь проверил начальный /session/... subset на Windows PowerShell с временным внешним профилем Ollama ministral-3:3b. Реальный POST message вернул ответ модели; в отдельном сценарии модель создала memory.recall proposal, HTTP approve вернул success, а продолжение модели сообщило, что подходящих записей в памяти не найдено. HTTP reject также вернул success, список proposals после решения был пуст. Raw tool payload отдельно не сохранён.

Проверены Host/Origin 403, body 70 000 bytes → 413, неверный Content-Type → 415, malformed JSON → 400, token в query string → 401, прямой POST /memory/write → 404, read rate 61-й запрос → 429, лимит 8 sessions (9-я → 429), user text 16 385 bytes → 413, cross-session token isolation и ownership proposal. GET status не продлил idle TTL при повторном чтении; message обновил session idle TTL, absolute TTL не изменился. Conversation idle TTL в этом сравнении не измерялся.

Остаются непроверенными: 10 message submissions/minute, header/URL/JSON-depth/response-byte limits, точное истечение TTL по времени, полный LIF/CAP/LCK acceptance, полный /api/v1/conversations/... protocol, history/pagination, request cancellation, SSE/reconnect и idempotency. Один HTTP 502 REQUEST_FAILED остаётся необъяснённым. Continuation, возвращающий новые proposals, остаётся неподтверждённым source-review candidate и требует отдельного теста/воспроизведения.

Эта запись исправляет более раннее дополнение от 2026-12-26, в котором реальный LLM message path ещё не был проверен. Оно сохраняется как историческая запись начального subset. Полный Runtime Host / Client API Implementation Gate остаётся NOT PASSED.

Ручная проверка на Windows PowerShell подтвердила bootstrap, чтение пустого списка proposals, чтение session status, close и отказ в авторизации после закрытия (HTTP 401). При выключенной постоянной LLM-конфигурации `POST /message` вернул HTTP 503; исходный код связывает эту ветку с `LLM_DISABLED`. Модель проекта — `ministral-3:3b`, но реальный запрос к ней через Client API в этом запуске не выполнялся. Полный отчёт: [результаты локальной проверки Client API](./Ru_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md).

Это подтверждает только перечисленные ручные сценарии начального loopback subset. HTTP approve/reject с реальными proposals, LLM message path, LIF/CAP/LCK матрицы и полный целевой `/api/v1/conversations/...` protocol остаются непроверенными/нереализованными в соответствующем объёме. Implementation Gate остаётся NOT PASSED.

# Спецификация Client API v1 — локальный протокол поверхностей

[English version](../../../En/Technical/Architecture/En_CLIENT_API_PROTOCOL_SPEC.md)

## Дополнение от 2026-12-25 — mapping целевого протокола и начального subset

**Реализуемый initial subset:** `POST /session/bootstrap`, `POST /session/{id}/message`, `GET /session/{id}/proposals`, `POST /session/{id}/proposals/{proposalId}/approve`, `POST /session/{id}/proposals/{proposalId}/reject`, `GET /session/{id}/status`, `POST /session/{id}/close`. Сервер привязан только к `127.0.0.1`; token передаётся только в header.

| Целевой ресурс `/api/v1` | Покрытие initial subset |
|---|---|
| Health/status | Частично: только session status; общего Host health/status нет |
| Conversations create/read | Bootstrap создаёт одну conversation, отдельного GET нет |
| Conversation messages | POST message покрыт; GET history/pagination не покрыты |
| Requests/status/cancel | Отдельных request resource и cancel endpoint нет |
| Proposals list/decision | Покрыты в пределах одной session |
| SSE/events | Не покрыты |
| Idempotency/replay API | Не покрыты; proposal replay/expiry остаются под gate |
| Web/Electron adapters | Не покрыты |

Полный `/api/v1/conversations/...` protocol **не реализован**. Лимиты и сроки — утверждённые DEC-01—DEC-05; безопасный LLM config остаётся выключенным.

## Дополнение от 2026-12-25 — контракты сессии, событий и ограничений v1

**Статус:** целевой wire-контракт; начальный subset `/session/...` реализован и описан в дополнении выше. Полный `/api/v1/conversations/...` остаётся целевым, не реализованным протоколом. Значения DEC-01—DEC-05 утверждены для initial subset.

### Bootstrap и клиентская сессия

- Host создаёт краткоживущую client session отдельно от conversation. Session связывает локального клиента с набором доступных ему conversations; conversation ID не является credential.
- Для Web bootstrap выполняется только через страницу, обслуживаемую тем же Host/origin. Host выдаёт host-only cookie с HttpOnly и SameSite=Strict; session credential не помещается в URL, fragment, localStorage или sessionStorage.
- Для изменяющих запросов Web использует отдельный случайный CSRF token в custom header. Он выдаётся bootstrap-страницей и хранится только в памяти UI. Cookie и CSRF token не доказывают OS identity.
- Для Electron bootstrap credential передаётся только между доверенным main и Host по контролируемому IPC/stdin каналу запуска; он не передаётся renderer/preload и не записывается в URL или обычные логи.
- Client session и conversation — временные in-memory ресурсы. Host restart отзывает все сессии и завершает все conversations; автоматическое восстановление credential или replay request после перезапуска запрещены.
- Disconnect клиента не отменяет request в v1. Явная отмена — только POST /requests/{id}/cancel.

### Конкурентность и владение

- Разные conversations могут обрабатываться независимо в пределах общих Host resource limits.
- Одна conversation имеет максимум один активный request. Попытка отправить второе сообщение возвращает 409 CONFLICT с безопасным текущим состоянием.
- Несколько клиентов одного локального профиля могут читать одну conversation. Результат approve/reject определяется атомарно gate; повторное или конкурирующее решение не исполняет proposal повторно.
- Сессия не даёт клиенту права выбирать provider, менять permissions, читать persistent memory или вызывать action напрямую.

### Idempotency-Key

- POST /conversations/{id}/messages и POST /proposals/{id}/decision требуют Idempotency-Key; POST /requests/{id}/cancel идемпотентен по request ID.
- Ключ ограничен текущей client session и типом операции. Повтор того же ключа с тем же payload возвращает первоначальный результат; тот же ключ с другим payload возвращает 409 IDEMPOTENCY_CONFLICT.
- **Кандидат:** 16–128 ASCII символов из безопасного набора; запись результата хранится 10 минут в памяти Host. После restart таблица ключей очищается; request не воспроизводится.
- Idempotency не заменяет approval gate и не разрешает повторное исполнение side-effecting action.

### SSE reconnect и восстановление

- eventId уникален в пределах одного Host instance и монотонен в рамках event stream; он не является глобальным или долговременным cursor.
- Клиент reconnect использует Last-Event-ID. Host повторяет события, пока cursor присутствует в ограниченном in-memory replay buffer.
- **Кандидат:** до 256 событий на conversation; buffer очищается при остановке Host. Переполнение удаляет самые старые события.
- Если cursor отсутствует/устарел или принадлежит другому Host instance, Host отправляет stream.reset без приватного payload; клиент повторно получает conversation/request/proposal snapshots через GET.
- SSE — read-only. Любое решение и любая отмена отправляются отдельным HTTP mutation request. Потеря SSE не меняет состояние request.

### HTTP status и error mapping

| HTTP | Стабильные коды (примеры) | Семантика |
|---|---|---|
| 400 | INVALID_INPUT, INVALID_IDEMPOTENCY_KEY | некорректная схема/значение |
| 401 | SESSION_REQUIRED, SESSION_EXPIRED | нет действующей client session |
| 403 | ORIGIN_REJECTED, CSRF_REJECTED | запрос не прошёл browser boundary |
| 404 | NOT_FOUND | ресурс отсутствует или недоступен этой session |
| 409 | CONFLICT, IDEMPOTENCY_CONFLICT, PROPOSAL_ALREADY_RESOLVED | конфликт состояния/повтор операции |
| 413 | BODY_TOO_LARGE | превышен лимит тела |
| 415 | UNSUPPORTED_MEDIA_TYPE | неподдерживаемый Content-Type |
| 422 | PROPOSAL_EXPIRED, INVALID_DECISION | запрос корректен по синтаксису, но не может быть принят |
| 429 | RATE_LIMITED | превышен rate limit; Retry-After при наличии |
| 503 | HOST_STOPPING, HOST_NOT_READY | временная недоступность Host |
| 500 | INTERNAL_ERROR | безопасная нормализованная внутренняя ошибка |

Внешнее сообщение не раскрывает stack trace, абсолютные пути, внутренние аргументы, provider response body или секреты. retryable выставляется только по определённой семантике кода, а не по общему факту HTTP 5xx.

### Кандидаты начальных лимитов v1

| Ресурс | Кандидат | Примечание |
|---|---:|---|
| JSON request body | 64 KiB | до JSON parsing и runtime dispatch |
| User text | 16 KiB UTF-8 | отдельно от LLM maxInputChars; runtime может отклонить меньший effective limit |
| Conversations | 16 на client session | удаление/idle cleanup требуют отдельного lifecycle contract |
| SSE streams | 4 на client session | лишние подключения закрываются предсказуемой ошибкой |
| Replay buffer | 256 events на conversation | только в памяти одного Host |
| Message submissions | 10 в минуту на client session | отдельно от provider timeout |
| Read requests | 60 в минуту на client session | health/status могут иметь отдельный бюджет |

Это не действующие настройки и не значения из config/llm.json. До реализации кандидаты проверяются на обычном desktop устройстве, Windows/Ubuntu, медленном provider, нескольких conversations и повторных reconnect. Лимиты должны быть конфигурируемы только доверенным Host config, а не клиентом.

### Сроки и очистка

- Proposal expiry остаётся под контролем существующего approval gate; Client API не продлевает TTL.
- Request deadline берётся из host-owned runtime/provider policy; клиент не может увеличить его через payload.
- Session idle TTL, conversation idle TTL и точная политика очистки пока открыты. Их нельзя выводить из proposal TTL или Idempotency-Key retention.
- Снимки истории должны иметь pagination и конечный page size до реализации; произвольная выдача всей истории запрещена.

### Остановка Host и состояние активных запросов

Остановка Host — отдельная операция lifecycle, а не эквивалент явного `POST /requests/{id}/cancel`. Она не должна отображаться как пользовательская отмена и не является согласием на proposal. Host прекращает принимать новые операции и в пределах согласованного shutdown deadline завершает либо ограниченно ожидает активные операции. Незавершённые операции не воспроизводятся после перезапуска; старые client sessions и conversations становятся недействительными. Если до закрытия Host доступен терминальный результат, он отражает фактический результат или безопасную ошибку остановки, но не подменяется `cancelled`. При аварийном/принудительном завершении клиент выполняет новый bootstrap и не делает выводов о результате по одному факту disconnect.

### Contract tests до реализации

Нужны проверки: bootstrap/session isolation; отсутствие credential в URL/storage/logs; CSRF и Origin/Host rejection; session expiry/revocation; body/text limits; per-session rate limits; один active request per conversation; duplicate Idempotency-Key same/different payload; concurrent approve/reject; cancel idempotency; SSE replay, stale cursor и stream.reset; Host restart invalidation; safe error mapping; отсутствие token streaming и приватных полей в DTO.

## Статус и область решения

**Целевая спецификация; полный протокол остаётся design target, начальный `/session/...` subset реализован отдельно.** Документ развивает [ADR Client API / host boundary](./Ru_CLIENT_API_HOST_BOUNDARY_DESIGN.md) и задаёт первый прикладной контракт для Web и Electron через единый Runtime Host.

Разделы ниже описывают полный целевой контракт. Реализованные маршруты ограничены `/session/...` subset, перечисленным в датированном дополнении выше; остальные маршруты и схемы остаются целевыми и недоступными.

## 1. Основные решения

- Версионированный префикс: `/api/v1`.
- Транспорт команд и снимков состояния: HTTP + JSON.
- Доставка изменений состояния: Server-Sent Events (SSE) через отдельную конечную точку событий только для чтения.
- Web-интерфейс и API в первой конфигурации Web/Desktop размещаются на одном локальном origin через loopback. Wildcard CORS не используется.
- renderer Electron не обращается к API напрямую: основной процесс Electron использует Client API и передаёт ограниченные данные через preload/IPC с разрешённым списком операций.
- Один Runtime Host обслуживает один пользовательский профиль. Все поверхности используют единую модель сессий, запросов и подтверждений под управлением Host.
- В первой версии нет потоковой передачи отдельных токенов: текущие адаптеры провайдеров не предоставляют общего контракта потоковой генерации. Интерфейс получает состояние выполнения и итоговый текст; потоковые фрагменты могут появиться только после отдельного решения для провайдера и API.

## 2. Ресурсы и жизненный цикл

### Диалоговая сессия

Диалоговая сессия — временная сессия runtime с отдельной историей сообщений и состоянием запросов. История первой версии хранится в памяти Host и не является долговременной памятью пользователя. Перезапуск Host завершает все диалоговые сессии; сохранённые записи MemoryStore остаются отдельным механизмом.

Для каждой диалоговой сессии используется непрозрачный случайный ID. Клиент не назначает внутренние идентификаторы сессии и не передаёт объекты Host.

### Запрос

Каждое принятое сообщение создаёт запрос с уникальным request ID. Целевые состояния:
- `accepted` — Host принял запрос и готовит его к началу обработки;
- `running` — выполняется обработка;
- `awaiting_approval` — есть предложения, ожидающие решения;
- `cancelling` — отмена запрошена, завершение ещё не подтверждено;
- `completed` — получен конечный ответ;
- `cancelled` — Host подтвердил отмену;
- `timed_out` — истёк deadline;
- `failed` — запрос завершился нормализованной ошибкой.

В одной conversation одновременно допускается не более одного активного request. Второе сообщение при активном request получает конфликт состояния, а не скрытую параллельную обработку. Очередь сообщений не создаётся автоматически.

### Предложение инструмента

Предложение инструмента — недоверенное предложение модели, прошедшее проверку на стороне Host и ожидающее решения. Клиент получает только безопасную проекцию: proposal ID, отображаемое имя действия, разрешённые к показу существенные аргументы, статус и срок действия. Внутренние call IDs, permits, состояние authorizer, схемы инструментов и приватные объекты не передаются.

## 3. Целевые endpoints

| Метод и путь | Назначение | Результат |
|---|---|---|
| `GET /api/v1/health` | Минимальная проверка доступности процесса | `ok`, версия протокола, состояние readiness без секретов |
| `GET /api/v1/status` | Безопасный статус runtime | allowlisted state, uptime и безопасные capability flags |
| `POST /api/v1/conversations` | Создать временную conversation | `conversationId`, `createdAt`, `state` |
| `GET /api/v1/conversations/{id}` | Получить метаданные conversation | состояние и временные метки |
| `GET /api/v1/conversations/{id}/messages` | Получить ограниченную историю текущей conversation | упорядоченные user/assistant messages |
| `POST /api/v1/conversations/{id}/messages` | Передать пользовательский текст | `202 Accepted`, `requestId`, начальное состояние |
| `GET /api/v1/requests/{id}` | Получить снимок request | состояние и доступный финальный результат/ошибка |
| `POST /api/v1/requests/{id}/cancel` | Запросить отмену активного request | подтверждение принятия запроса на отмену |
| `GET /api/v1/conversations/{id}/proposals` | Просмотреть pending proposals | безопасные проекции предложений |
| `POST /api/v1/proposals/{id}/decision` | Передать явное решение по одному proposal | результат обработки решения через host gate |
| `GET /api/v1/events?conversationId={id}` | Получать события жизненного цикла | SSE event stream |

`POST /messages` принимает JSON вида `{"text":"..."}`. Пустой текст, неизвестные поля, некорректная кодировка и превышение настроенных лимитов отклоняются до вызова runtime.

Решение по proposal принимает только `{"decision":"approve"}` или `{"decision":"reject"}`. Дополнительные поля, включая actor, permission, action name, arguments и execution result, запрещены.

`POST /requests/{id}/cancel` не означает, что запрос уже отменён. Клиент получает отдельное терминальное состояние через request snapshot или событие. Если request уже завершён, API возвращает его фактическое состояние и не меняет результат задним числом.

## 4. События SSE

Первоначальный event contract:
- `request.accepted`;
- `request.started`;
- `request.awaiting_approval`;
- `proposal.created`;
- `proposal.resolved`;
- `request.completed`;
- `request.cancelled`;
- `request.timed_out`;
- `request.failed`;
- `runtime.status_changed`.

Каждое событие содержит `eventId`, `type`, `occurredAt`, необязательные `conversationId` и `requestId`, а также минимальный type-specific payload. События не содержат system prompt, скрытый context, chain-of-thought, provider credentials, внутренние объекты или чувствительные аргументы.

SSE используется для статусов и готовых результатов, а не для токенов. Клиент может восстановить актуальное состояние через GET endpoints после reconnect. Гарантия replay через перезапуск Host не предоставляется; in-memory event history ограничивается реализационным лимитом.

## 5. Единая модель диалога и предложений инструментов

До реализации нужен сервис диалогов под управлением Host, который координирует:
- независимую временную историю каждой conversation;
- текстовые запросы к LLM;
- ограниченный поток запросов инструментов;
- связь запросов с ожидающими предложениями;
- продолжение диалога после approve/reject;
- отмену и timeout;
- формирование безопасных событий и проекций.

Текущие `LLMConversationSession` и `LLMToolRequestOrchestrator` существуют как отдельные компоненты с разными моделями истории. Текущая композиция создаёт один экземпляр `LLMConversationSession`, а orchestrator начинает цикл запроса инструментов с собственного набора сообщений. Это не готовый сервис диалогов для нескольких клиентов. Нельзя подключать Web/Electron напрямую к этим объектам или считать, что их текущая история уже объединена.

Conversation Service должен использовать существующий approval gate. Явное решение клиента передаётся по точному proposal ID через host-owned facade; только gate повторно проверяет срок, статус, схему, permission и допустимость исполнения. Client API не исполняет actions самостоятельно.

## 6. Отмена и конкурирующие операции

Отмена адресуется request ID и принадлежит Host. Повторный cancel должен быть безопасным и идемпотентным. Решение о proposal, поступившее после истечения или разрешения proposal, не может повторно исполнить действие. Одновременные approve/reject для одного ID должны приводить максимум к одному принятому решению через существующий gate.

Отмена не является откатом уже завершённого действия. API обязан различать `cancelling`, `cancelled` и `completed`; отсутствие терминального подтверждения не трактуется как успех отмены. Гарантии прекращения вычислений или побочных эффектов конкретного provider/action определяются их собственными контрактами и тестами.

## 7. Формат ответов и ошибок

Успешный синхронный ответ использует envelope `{"ok":true,"data":{...}}`. Ошибка использует `{"ok":false,"error":{"code":"...","message":"...","retryable":false}}`. Асинхронное принятие request возвращает HTTP 202 и request ID.

Коды ошибок должны быть стабильными и машинно-читаемыми: например, `INVALID_INPUT`, `NOT_FOUND`, `CONFLICT`, `PROPOSAL_EXPIRED`, `PROPOSAL_ALREADY_RESOLVED`, `RATE_LIMITED`, `HOST_STOPPING`, `REQUEST_CANCELLED`, `REQUEST_TIMEOUT`, `INTERNAL_ERROR`. Внешний ответ не раскрывает stack trace, абсолютные пути, внутренние аргументы, тела provider errors или секреты.

Повторяемые POST-операции используют `Idempotency-Key`. Для отправки сообщения повтор ключа возвращает исходный request, а не создаёт вторую генерацию. Для approve/reject повтор ключа возвращает исходный результат и не повторяет исполнение.

## 8. Безопасность и ограничения

- Только loopback; запрет LAN/WAN и внешнего bind.
- Web UI и API используют один origin; wildcard CORS запрещён.
- Проверяются Host и Origin; запросы, не соответствующие локальному UI origin, отклоняются.
- До реализации определяются CSRF и session bootstrap. Секреты сессии нельзя помещать в URL, query string, fragment или localStorage.
- Loopback и session token не являются OS-level authentication и не доказывают личность локального процесса.
- Все body, headers, IDs, строки, история, число предложений и частота запросов имеют конечные лимиты. Конкретные значения должны быть выбраны и проверены до реализации, а не подразумеваться этим ADR.
- Не логируются cookies, session/CSRF tokens, Authorization headers, secrets, provider credentials и чувствительные значения arguments.
- Клиент не может выбирать provider, менять конфигурацию, выдавать permissions, вызывать action или читать/писать persistent memory напрямую.

## 9. Совместимость и границы первой версии

Первая версия предназначена для локального текстового диалога и review/approve/reject tool proposals. Она не включает:
- долговременное хранение conversation transcripts;
- синхронизацию истории между разными устройствами;
- remote/multi-user доступ;
- загрузку файлов и изображений;
- Vision capture и управление рабочим столом;
- STT/TTS, microphone capture, voice UI или voice approval;
- streaming token deltas;
- произвольные действия и прямые API для MemoryStore/ActionRegistry.

Будущие возможности добавляются через новую версию или совместимое расширение контракта, а не через скрытое изменение семантики v1.

## 10. Условия перехода к реализации

До реализации должны быть готовы:
1. Runtime Host lifecycle ADR и решение о безопасном discovery/bootstrap.
2. Conversation Service/session registry и правила нескольких клиентов.
3. Проверка browser origin/CSRF/session threat model.
4. Численные лимиты, rate limits и shutdown deadline.
5. Набор contract tests для request lifecycle, cancellation, proposals, idempotency, reconnect и fail-closed ошибок.
6. Security review и подтверждение, что ни одна поверхность не получает прямого доступа к runtime internals.

## Явно не реализовано

Полный целевой набор конечных точек /api/v1, SSE, отдельный Runtime Host, Web/Electron adapters и полный UI contract остаются проектными целями. Начальный /session/... subset (bootstrap, message, proposals, approve/reject, status, close) реализован внутри существующего приложения. Текущие CLI-команды продолжают работать через существующую композицию и не мигрировали на Client API.
