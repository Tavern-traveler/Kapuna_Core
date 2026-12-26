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
