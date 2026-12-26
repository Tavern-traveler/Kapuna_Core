# ADR Review: Runtime Host и Client API v1 — реестр решений и пробелов

[English version](../../../En/Technical/Architecture/En_ARCHITECTURE_DECISION_REVIEW_HOST_CLIENT_V1.md)


## 2026-12-26 — обновление после разрешённой начальной реализации

После принятия DEC-03/04/05 и отдельного разрешения владельца проекта реализован начальный Client API /session/... subset внутри существующего процесса приложения на 127.0.0.1. Live-проверки покрыли реальный LLM message/proposal/approve/reject path, session isolation и выбранные HTTP boundary/cap/rate сценарии. Это частичный результат реализации, а не завершение архитектурного трека.

Открыты standalone Runtime Host, launcher/single-instance lock/discovery/recovery, полный /api/v1 protocol, SSE/reconnect, idempotency, cancellation, history pagination, browser session/CSRF controls, Web/Electron, полный LIF/CAP/LCK acceptance и несколько HTTP limits. Один HTTP 502 остаётся необъяснённым; continuation returning new proposals — неподтверждённый source-review candidate. Implementation Gate остаётся NOT PASSED. Кандидатные значения, не утверждённые DEC, остаются предложениями; Stage 7 закрыт только в local Ollama/application-adapter scope.

## 2026-12-25 — Architecture Decision Review v1

**Статус:** обзор решений и implementation gate; только документация. Обзор не принимает кандидатные значения как окончательные решения и не разрешает реализацию. Он сводит текущие ADR Runtime Host, Client API, Web, Electron и общий Client Surface contract.

### 1. Статусы

- **Зафиксировано в дизайне** — архитектурная граница уже описана, но не обязательно реализована.
- **Рекомендуемая позиция** — предлагаемый безопасный вариант, требующий явного принятия.
- **Открытый блокер** — данных недостаточно для безопасной реализации.
- **Проверка реализации** — требование должно быть доказано тестами на Windows и Ubuntu.

### 2. Зафиксированная архитектурная база

| Область | Текущая позиция | Граница |
|---|---|---|
| Runtime ownership | Один Runtime Host на пользовательский профиль | Web/Electron не создают второй runtime |
| Network | Только loopback, базовый адрес 127.0.0.1 | LAN/WAN и fallback на внешний интерфейс запрещены |
| Port | OS-assigned ephemeral port | Endpoint публикуется только после bind/readiness |
| Trust | Host доверенный; Web/renderer — недоверенные клиенты | Только DTO allowlist; секреты и внутренние объекты остаются в Host |
| Approval | Один существующий approval gate | Решение передаётся только для точного proposal ID |
| Concurrency | Один активный request на conversation | Повторная/конкурирующая отправка не создаёт параллельное исполнение |
| Disconnect | Disconnect/SSE loss/window close не равны cancel | Cancel — отдельная операция по request ID |
| Restart | Sessions/conversations временные и теряются при Host restart | Нет replay или автоматического восстановления credentials |
| Web | Host запускается отдельно; браузер подключается к нему | UI и API имеют один Host/origin |
| Electron | Main владеет spawn/attach; renderer не запускает процессы | Только контролируемый packaged Host entrypoint |
| Audio | Микрофон не активируется при запуске | Только явное действие; always-on/wake-word/background recording вне v1 |

Это архитектурная база документов, не свидетельство реализации.

### 3. Реестр кандидатов и открытых решений

| Тема | Текущее состояние | Следующий шаг | Статус |
|---|---|---|---|
| Single-instance lock | OS-backed lock или проверенная cross-platform library | Выбрать конкретный механизм после Node/Electron/Windows/Ubuntu validation; PID — только metadata | Блокер |
| Stale lock | Запрещено удаление только по возрасту/отсутствию PID | Fail-closed и документированная ручная recovery procedure | База зафиксирована; нужен тест |
| Endpoint descriptor | Атомарная публикация после readiness | Private per-user runtime directory, отсутствие credentials, instance-ID handshake | Проверка реализации |
| Bind | 127.0.0.1 + ephemeral port | Сохранить; IPv6 ::1 — отдельное решение после тестов | Кандидат |
| Web launch | Host отдельно от браузера | Утвердить launcher/CLI и UX reconnect | Требует принятия |
| Electron launch | Main spawn-or-attach | Утвердить packaged runtime и orphan-Host behaviour | Требует принятия |
| Shutdown | Последовательность задана; 15 секунд — кандидат | Разбить на stage budgets и проверить stuck provider/action до принятия | Блокер |
| Session TTL | Idle TTL не задан | Утвердить idle/absolute TTL, rotation, revoke/logout и multi-client semantics | Блокер |
| Conversation TTL | Idle TTL/cleanup не заданы | Утвердить expiry, max lifetime и поведение при активном request | Блокер |
| Idempotency | 16–128 ASCII; 10 минут — кандидат | Утвердить формат, scope, record cap и cleanup | Кандидат |
| SSE replay | 256 events/conversation — кандидат | Добавить byte cap, event payload cap, heartbeat, idle timeout и overflow semantics | Блокер |
| HTTP limits | Body 64 KiB и text 16 KiB UTF-8 — кандидаты | Определить header/URL/JSON depth/response-byte limits | Кандидат/блокер |
| Session limits | 16 conversations и 4 SSE streams/session — кандидаты | Добавить Host-wide caps и проверить нагрузку | Кандидат |
| Rate limits | 10 messages/min и 60 reads/min/session — кандидаты | Утвердить burst/window algorithm, Retry-After и отдельные health/events budgets | Кандидат |
| History pagination | Обязательна, page size не задан | Зафиксировать cursor, ordering, max page size и response cap | Блокер |
| Proposal limits | Нет общего cap pending proposals/arguments | Определить count/byte caps per request и conversation; overflow fail-closed | Блокер |
| Global concurrency | Нет Host-wide active-request cap | Определить cap, fairness и backpressure | Блокер |
| Request deadlines | Host-owned runtime/provider policy | Согласовать API deadline, provider timeout и cancellation grace | Требует принятия |
| Android | PC loopback недоступен отдельному Android устройству | Только local Android Host или отдельная будущая архитектура; LAN workaround запрещён | Граница зафиксирована |

### 4. Обязательные контракты до реализации

1. **Session lifecycle:** idle TTL, absolute TTL, rotation, revoke/logout, несколько вкладок/клиентов и restart.
2. **Conversation lifecycle:** idle TTL, maximum age, cleanup, per-session cap и expiry во время активного request.
3. **Bounded memory:** Host-wide limits для sessions, conversations, requests, pending proposals, replay events и суммарной истории.
4. **Pagination:** cursor semantics, ordering, page size, response-byte cap и изменения истории между страницами.
5. **SSE:** max event size, суммарный byte cap replay buffer, heartbeat, idle timeout, reconnect limit и overflow/reset.
6. **HTTP boundary:** header/URL limits, JSON depth/field count, DTO response bytes, content type/encoding и отказ до JSON parsing.
7. **Concurrency:** Host-wide/per-session active request caps, отсутствие скрытой очереди по умолчанию, fairness и backpressure.
8. **Shutdown:** stage budgets, stuck provider/action, audit-flush failure и clean/unclean exit.
9. **Lock/discovery:** конкретная библиотека/OS primitive, process identity validation, atomic descriptor replacement, ACL/permissions и manual recovery.
10. **Electron ownership:** orphan Host при crash/quit/update, controlled runtime packaging и запрет второго экземпляра.
11. **Security verification:** Origin/Host/CSRF/DNS-rebinding, session fixation/rotation, secret leakage, DTO allowlist, IPC sender/frame validation и abuse/rate tests.

### 5. Последовательность закрытия

1. Принять или отклонить TTL, API limits, replay bounds и shutdown deadline; не превращать кандидаты в нормативные значения без решения.
2. Определить bounded-resource model для всего Host, а не только per-session.
3. Завершить lock/discovery и endpoint descriptor.
4. Завершить pagination/SSE/HTTP byte limits и backpressure.
5. Завершить session/conversation expiry и request/shutdown race semantics.
6. Подготовить threat model и Windows/Ubuntu test matrix.
7. После этого провести отдельный implementation gate.

### 6. Итог

**Architecture review частично закрыт; implementation gate НЕ пройден.** Архитектурные границы и trust/approval/lifecycle инварианты описаны. Конкретный lock primitive, TTL, Host-wide memory/concurrency caps, точные HTTP/SSE/history limits и shutdown budgets остаются блокерами. Кандидатные числа не объявлены принятыми настройками.

Документ не меняет config/llm.json, approval policy, audio settings, Stage 7 или Stage 10. Runtime Host, Client API, Web и Electron не реализованы.


### 7. Пояснение для принятия решений

Этот обзор нужен не для того, чтобы усложнить устройство программы, а чтобы заранее ограничить число неизвестных при её запуске. Каждый временный объект занимает память и может оставаться доступным дольше, чем предполагалось. Поэтому недостаточно ограничить только размер одного сообщения: необходимо заранее определить, сколько разговоров, запросов, ожидающих решений и событий может одновременно хранить один работающий экземпляр.

Срок жизни клиентского входа и срок жизни разговора — разные величины. Вход подтверждает право конкретного окна или клиента обращаться к Host, а разговор содержит временную историю общения. Истечение одного срока не должно случайно продлевать другой. При завершении срока Host должен безопасно закрыть доступ, сообщить поверхности о необходимости нового входа и не отправлять повторно уже принятые команды.

Ограничение количества событий само по себе также не гарантирует ограничение памяти: одно событие может быть значительно больше другого. Поэтому для потока событий требуются одновременно предел количества записей и предел общего объёма данных. Аналогично, ограничение числа разговоров не заменяет ограничение размера истории, вложенных полей и итогового ответа. Все пределы должны проверяться до передачи данных в основную логику.

Общий предел для Host необходим даже при наличии отдельных ограничений для каждого клиента. Иначе несколько вкладок или окон смогут по отдельности соблюдать свои нормы, но вместе исчерпать память или занять все доступные рабочие ресурсы. При достижении общего предела Host должен предсказуемо отказать в новой работе, сохранив возможность получить состояние и завершить уже начатые операции безопасным способом.

Наконец, истечение срока, потеря соединения и остановка процесса не должны превращаться в выдуманный результат. Если подтверждённого конечного состояния нет, клиент показывает неизвестный или недоступный результат и предлагает восстановить соединение. Он не повторяет отправку, не подтверждает действие и не считает отсутствие ответа согласием. Эти правила должны быть одинаковыми для командной строки, браузера и настольного окна.

Пока указанные пределы и сроки не согласованы, корректное решение — оставить их открытыми и не начинать реализацию. Это не задержка ради формальности: именно эти правила защищают программу от неограниченного роста памяти, повторного выполнения действий и неоднозначного состояния после сбоя.
