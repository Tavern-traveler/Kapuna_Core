# ADR: Client API и граница host для пользовательских поверхностей

## Дополнение от 2026-12-26 — известные ограничения проверяемости initial subset v1

Текущий `/session/...` — начальный subset, а не полный conversation protocol. Следующие пункты Implementation Gate остаются **NOT TESTED** по причинам ограниченной API-поверхности и наблюдаемости:

- **LIF-25b:** один bootstrap создаёт одну conversation; отдельного маршрута создания/управления conversations нет. Независимый conversation idle/absolute lifecycle нельзя проверить через текущий subset.
- **LCK-04:** Host cap в 64 conversations не может быть проверен через API, поскольку нет маршрута создания отдельных conversations. Это ограничение проверяемости, а не утверждение, что лимит отсутствует.
- **LCK-05:** проверка 32 pending proposals требует контролируемого provider result с 33 tool calls/proposals. Свободный prompt для Ollama не даёт детерминированной гарантии такой формы ответа.
- **LIF-23:** текущий API не предоставляет read-only доступ к Host audit sink, поэтому наличие audit event об отброшенном in-flight результате нельзя подтвердить только через API. Нужен отдельный локальный доступ к log/audit sink; audit endpoint этим дополнением не вводится.

Указанные пункты — известные ограничения доказательной базы текущего v1 API, а не заявленные баги реализации. Их статусы остаются **NOT TESTED**; Runtime Host / Client API Implementation Gate остаётся **NOT PASSED**. Не меняются код, маршруты, DEC-01..DEC-05, лимиты и token behavior. Полный conversation protocol и дополнительные audit/provider test surfaces остаются отдельной будущей работой и не подразумеваются этим ADR.


[English version](../../../En/Technical/Architecture/En_CLIENT_API_HOST_BOUNDARY_DESIGN.md)


## Дополнение от 2026-12-26 — live evidence начального Client API

Дополнение от 2026-12-25 описывает реализованный initial subset. На 2026-12-26 его live-проверка расширена: реальный запрос через Ollama ministral-3:3b, proposal memory.recall, approve/reject через существующий gate, session isolation и выбранные HTTP boundary/rate/cap cases прошли. Точные статусы и непроверенные сценарии приведены в Client API local verification report и Protocol Spec.

Граница реализации остаётся узкой: HTTP server и ClientApiConversationService работают внутри существующего процесса приложения. Это не самостоятельный Runtime Host, не универсальная API-поверхность и не Web/Electron adapter. Capability token — секрет доступа к конкретной session, но не OS authentication и не доказательство личности. Полный /api/v1, SSE, idempotency, request cancellation, history pagination, browser CSRF/session model, standalone Host lifecycle/lock/recovery и все UI surfaces остаются gap.

Stage 7 закрыт только в согласованном local Ollama/application-adapter scope. Runtime Host / Client API Implementation Gate остаётся NOT PASSED.

## Дополнение от 2026-12-25 — начальная реализация Client API

**Статус:** начальная реализация ограниченного Client API добавлена в кодовую базу; доступ только через `127.0.0.1`. Это не завершённый Runtime Host для удалённых клиентов и не полная реализация протокола.

### Реализованный маршрутный subset

- `POST /session/bootstrap` — создаёт session и выдаёт одноразово возвращаемый capability token.
- `POST /session/{id}/message` — передаёт пользовательский текст в orchestrator; может вернуть ответ или staged proposal; endpoint не исполняет действия.
- `GET /session/{id}/proposals` — возвращает ограниченные DTO предложений.
- `POST /session/{id}/proposals/{proposalId}/approve` и `/reject` — передают решение через существующий CLI approval bridge к единому approval gate.
- `GET /session/{id}/status` — безопасные сроки session/conversation и marker ожидающих предложений.
- `POST /session/{id}/close` — закрывает session и инвалидирует её proposals.

### Ограничения и защита

Реализованы DEC-01/02: session idle/absolute **30 минут/12 часов**, conversation idle/absolute **60 минут/24 часа**; успешные явные действия продлевают только разрешённые сроки. Status/read не продлевают. Pending proposals инвалидируются при expiry/close; in-flight результат после expiry не доставляется и фиксируется audit event.

Лимиты DEC-03/04: 8 sessions, 64 conversations (Host ceiling; текущий subset создаёт одну conversation на session), 4 active requests Host-wide, 32 proposals/session, 64 KiB JSON, 16 KiB UTF-8 user text, 10 messages/min/session и 60 reads/min/session. DEC-05: 80 000 chars, 256 KiB UTF-8 и 40 history messages; превышение отклоняется без silent trim.

Token создаётся через `crypto.randomBytes(32)`; Host хранит SHA-256 hash и использует constant-time comparison. Token только в bootstrap response и request header, никогда в URL/logs. Это capability, не authentication.

Approval остаётся в существующем gate; Client API не получает gate/registry/permission/memory internals и не предоставляет прямые memory mutation/action execution endpoints. Закоммиченный LLM config остаётся выключенным; API возвращает явную ошибку вместо вызова provider.

### Не реализовано

Полный `/api/v1/conversations/...` protocol, history GET/pagination, request resources/cancel, SSE, idempotency, multi-conversation-per-session, Web/Electron/Android, OS authentication, vault, TLS, browser Origin/CSRF controls, remote/multi-user и policy UI. `/session/...` — только начальный subset. Stage 4/5/7/10 не объявляются завершёнными; Implementation Gate не объявляется полностью пройденным.

## Дополнение от 2026-12-25 — модель доверия для локальных клиентов v1

**Статус:** проектное уточнение границ. Начальный loopback `/session/...` subset реализован отдельным дополнением ниже; полный Client API protocol и остальные поверхности остаются целевыми. Оно не вводит аутентификацию OS identity и не меняет модель разрешений.

### Границы доверия по поверхностям

- **Runtime Host** — доверенная композиция, единственный владелец внутренних объектов, provider credentials, MemoryStore, ActionRegistry, PermissionManager и approval gate.
- **Web browser** — недоверенный клиент даже при same-origin размещении. Он получает только сериализованные DTO и не получает внутренние объекты или секреты.
- **Electron main** — доверенный адаптер запуска/подключения Host и Client API. Его входы от renderer считаются недоверенными и валидируются по allowlist.
- **Electron preload** — узкий типизированный мост с фиксированными методами. Никаких универсальных send(channel, payload), произвольных IPC channel names, Node APIs или filesystem access.
- **Electron renderer** — недоверенная presentation surface. Он не хранит provider credentials, host bootstrap secret или approval permits.
- **CLI/TUI** — текущая отдельная интеграция через существующие команды/approval bridge; до отдельной миграции она не считается Client API adapter.

### Локальный browser threat model

Same-origin и loopback уменьшают поверхность атаки, но не делают браузер или локальный порт доверенными. До реализации Web должны быть выполнены все пункты:
- Host принимает browser mutations только от ожидаемого локального origin и проверяет Host header против фактического authority.
- Не использовать wildcard CORS; неожиданные Origin и cross-site mutation requests отклонять.
- Session cookie — host-only, HttpOnly, SameSite=Strict; session credential не помещается в URL, fragment, localStorage или sessionStorage.
- Для изменяющих запросов требуется отдельный CSRF token в custom header; token не считается OS authentication.
- Проверять Fetch Metadata (Sec-Fetch-Site) как дополнительный сигнал, но не как единственную защиту.
- Страница Web UI должна обслуживаться тем же Host/origin, чтобы bootstrap не зависел от внешнего сайта.
- Защита от DNS rebinding требует проверки Host/Origin и точного allowlist loopback authority; сам bind на loopback недостаточен.

Эти меры защищают прежде всего от cross-site browser abuse. Они не защищают от вредоносного процесса с теми же правами ОС; этот остаточный риск должен быть явно указан.

### Electron boundary

- Только main process знает адрес Host и bootstrap credential и выполняет сетевые запросы к Client API.
- Preload публикует только методы конкретных операций Client API и безопасные event subscriptions.
- Renderer не может указать URL, HTTP method, headers, filesystem path, executable path или произвольный IPC channel.
- Все данные из renderer повторно валидируются в main; preload allowlist не заменяет host-side schema/permission checks.
- Renderer не получает actor, permission, action execution context, proposal internals, provider config или persistent-memory APIs.

### Клиенты и approval

- Несколько локальных клиентов могут подключаться к одному Host в рамках одного OS user/profile; это не создаёт нескольких доверенных principals.
- Client ID — диагностический/session-scoped идентификатор, не доказательство личности.
- Решение approve/reject всегда адресуется точному proposal ID и проходит через существующий gate. Клиент не может передать actor, permission, action arguments или permit.
- UI обязан показывать безопасную проекцию действия и существенных аргументов; отсутствие ответа, disconnect, timeout и ошибка API не равны согласию.
- Policy-approved действие и человеческое подтверждение должны отображаться раздельно.

### Остаточные риски и условия допуска

Loopback API доступен другим локальным процессам с правами того же пользователя. Session/CSRF controls не являются sandbox и не защищают от полного компрометации пользовательской учётной записи. До remote/multi-user по-прежнему требуются отдельные OS-level authentication, trusted principal, secret vault, TLS и threat review.

До реализации обязательны browser-origin/CSRF tests, cross-site form/fetch rejection, DNS-rebinding/Host validation tests, Electron IPC allowlist tests, renderer isolation checks и approval replay/concurrency tests. Этот раздел не объявляет их выполненными.

Связанные спецификации: [Runtime Host](./Ru_RUNTIME_HOST_LIFECYCLE_DESIGN.md) и [Client API v1 protocol](./Ru_CLIENT_API_PROTOCOL_SPEC.md).

## Статус и область решения

**Архитектурное решение записано.** Этот ADR уточняет UI-agnostic runtime и существующие решения о границе доверия и approval policy. Начальный loopback subset реализован; полный target API для TUI, web, Electron и Android остаётся будущей работой.

Полный target protocol, адаптеры поверхностей, GUI и аутентификация этим ADR не реализуются. Начальный `/session/...` subset описан выше. Статусы Stage 4, Stage 5, Stage 7 и Stage 10 этим ADR не переопределяются.

## Контекст

Runtime уже отделён от пользовательского интерфейса на уровне архитектурного решения. Текущая CLI/TUI-поверхность принимает команды и передаёт явные approve/reject через существующий CLI approval bridge к единственному `LLMToolApprovalGate`.

При этом текущая композиция host-кода — доверенный in-process API: объект композиции может возвращать host-коду внутренние stores и registries. Это не контракт для произвольных поверхностей, браузера или недоверенных клиентов. Полный универсальный Client API сейчас не реализован; начальный `/session/...` subset реализован отдельно.

## Решение

**Все поверхности в целевой архитектуре взаимодействуют с runtime только через ограниченный Client API.** Это относится к TUI-адаптеру, web, Electron и будущему Android. Поверхности не импортируют, не получают и не вызывают внутренние runtime-объекты напрямую. Они не получают privileged composition object.

Текущее CLI/TUI остаётся существующей in-process интеграцией через команды и CLI approval bridge. Оно ещё не переведено на Client API. Будущий Client API-backed TUI adapter — отдельная, пока не реализованная точка входа.

Client API — узкая host-owned граница представления и транспорта, а не второй runtime, не альтернативный command/action dispatcher и не новый механизм разрешений.

## Обязанности Client API

Client API предоставляет только следующие логические возможности:

1. **Передать пользовательский ввод:** принять текст/ввод пользователя в пределах заданной схемы и лимитов, затем передать его runtime как недоверенный пользовательский ввод.
2. **Получить результат:** передать поверхности текстовый вывод модели/runtime и ограниченные состояния обработки, необходимые для отображения диалога.
3. **Просмотреть ожидающие предложения:** вернуть ограниченное представление ожидающих proposals, достаточное для осознанного решения пользователя: идентификатор предложения, имя действия, безопасное для показа представление существенных аргументов, статус и срок действия. Внутренние объекты и приватное состояние gate не возвращаются.
4. **Передать явное решение:** принять approve/reject для конкретного proposal ID и передать его через host-owned adapter в тот же существующий approval gate. Решение не исполняется на стороне поверхности.
5. **Получить уведомления о policy-approved действиях:** доставлять только уведомления, сформированные runtime после решения gate. Уведомление информирует о фактическом источнике допуска и не является командой на выполнение или подтверждением человека. Сам механизм уведомлений пока не реализован.
6. **Получить статус и безопасную конфигурацию:** предоставить только заранее разрешённые несекретные сведения о состоянии runtime и эффективных безопасных настройках. Это не общий endpoint для чтения конфигурационных файлов или окружения.

Этот перечень задаёт логический контракт. Первый прикладной контракт HTTP/JSON, request lifecycle, SSE events, ошибки и idempotency зафиксированы в [спецификации Client API v1](./Ru_CLIENT_API_PROTOCOL_SPEC.md). Это целевая схема полного protocol; реализованный initial subset и утверждённые лимиты перечислены в дополнении выше. Browser security controls остаются открытыми.

## Что Client API не предоставляет

Client API **не** предоставляет:

- прямую запись, изменение или удаление данных MemoryStore/WorkingMemoryStore;
- прямой вызов ActionRegistry, запуск произвольного action или обход proposal flow;
- выдачу, отзыв или изменение permissions;
- доступ к PermissionManager, ActionRegistry, MemoryStore, WorkingMemoryStore, approval gate, approvalAuthorizer, permit-механизмам, приватному состоянию или внутренним audit-объектам;
- возможность выбирать, менять или отключать approval policy;
- секреты, provider credentials, API keys, токены, содержимое secret storage или произвольные переменные окружения;
- произвольное чтение/изменение конфигурации;
- передачу клиентом actor как доказательства личности или доверенного principal.

Поверхность не получает внутренних gate internals даже для отображения pending proposals. Для UI формируется отдельная безопасная проекция.

## Единая точка решения и подтверждение

**Approval gate остаётся единственной точкой принятия решения** о допуске consequential action. Client API не создаёт второй gate и не принимает решение о permissions или policy.

Явное подтверждение/отклонение с любой поверхности адресует точный proposal ID и передаётся в тот же runtime approval path. Gate продолжает отвечать за срок действия, состояние предложения, доверенный approval authorizer, аудит, повторную проверку схемы и permissions и вызов действия. API не выдаёт поверхности permit и не раскрывает внутренний механизм authorizer.

Поверхность должна показать пользователю действие и существенные аргументы до явного подтверждения. Неоднозначный ввод, отсутствие ответа, timeout, некорректный ID или ошибка транспорта не означают согласие: предложение остаётся неподтверждённым или истекает по правилам gate.

Read-only approval policy остаётся host-owned и оценивается внутри gate. Поверхность не выбирает правило и не расширяет allowlist. Уведомление о policy-approved действии должно явно отличать policy approval от человеческого подтверждения; оно не должно создавать впечатление, что пользователь нажал approve. Policy notifications пока не реализованы.

Поле `actor` остаётся структурной меткой маршрутизации/аудита, а не аутентификацией, доказательством личности или подтверждением OS identity. Client-supplied actor не является доверенным удостоверением; назначение actor остаётся ответственностью доверенного host-кода.

## Локальная модель: только loopback

Первая целевая транспортная конфигурация — **HTTP только на loopback** для локального однопользовательского использования:

- сервер, когда он будет реализован, должен привязываться только к loopback-интерфейсу (например, `127.0.0.1` и/или `::1`);
- запрещена привязка к `0.0.0.0`, публичным интерфейсам или LAN-адресам;
- удалённый доступ, reverse-proxy exposure и прослушивание внешних интерфейсов не входят в первый этап;
- ошибки проверки адреса привязки должны приводить к отказу запуска, а не к расширению доступности.

Loopback ограничивает сетевую экспозицию, но **не является аутентификацией** и не доказывает личность локального процесса. Локальные процессы могут обращаться к loopback-службам. Перед включением browser surface должны быть отдельно определены и проверены origin/CSRF/session-защиты; браузер не становится доверенным host.

До реализации Client API сервер отсутствует, поэтому описанная топология является целевым ограничением, а не текущей сетевой возможностью.

## Валидация, лимиты и журналирование

Будущий Client API обязан:

- валидировать тип, схему, кодировку и допустимые значения каждого входного сообщения;
- ограничивать размер текстового ввода, сериализованных данных, proposal ID, количества/частоты запросов и возвращаемых проекций;
- отклонять malformed, oversized, неизвестные и просроченные запросы fail-closed;
- не принимать от поверхности произвольные имена action, permissions, actor или внутренние поля контекста;
- не логировать секреты, provider credentials, токены, ключи, содержимое заголовков авторизации и чувствительные значения аргументов;
- журналировать только минимальные метаданные безопасности и результаты, необходимые для аудита, с сохранением существующего источника решения в approval gate.

Конкретные численные лимиты и схемы будут определены отдельной реализационной спецификацией и тестами; этот ADR не выдумывает уже существующие значения.

## Remote и multi-user — отложено

Remote/multi-user режим **не входит в текущий дизайн реализации**. Нельзя открывать Client API на LAN/WAN или подключать удалённых пользователей до отдельного security review и выполнения оставшихся требований Stage 4:

- OS-level authentication и надёжное установление отдельного principal;
- secret vault для credentials и других секретов;
- TLS для сетевого канала;
- rate limiting и защита от исчерпания ресурсов;
- отдельная проверка авторизации, сессий, аудита, replay и изоляции данных для нескольких principals.

Эти меры не реализованы этим ADR. Loopback-only не является промежуточным разрешением на удалённый доступ. Stage 4 не объявляется полностью завершённым этим решением; существующий статус hardening в согласованном объёме остаётся без изменения, а перечисленные будущие требования остаются открытыми.

## Явно не реализовано

- универсальный Client API и его host-owned adapter;
- Полный Runtime Host и target API protocol; начальный loopback `/session/...` subset реализован, но не заменяет полную спецификацию;
- Conversation Service и session registry, объединяющие текстовый диалог и tool-proposal lifecycle;
- Client API-backed TUI adapter;
- web/browser surface;
- Electron surface;
- Android surface;
- policy-approved notification delivery;
- OS-level authentication, secret vault, TLS и rate limiting для remote/multi-user;
- browser origin/CSRF/session controls.

Существующая CLI/TUI-поверхность не считается доказательством реализации универсального API. Этот ADR не меняет статус Stage 5 (включая отложенную in-flight cancellation), Stage 7 (закрыт только в согласованном local Ollama/application-adapter scope) или Stage 10 (реальные STT/TTS и runtime integration не реализованы).

## Последствия решения

Новые поверхности смогут различаться presentation и transport, сохраняя один runtime, один approval gate и единые проверки. Реализационный порядок и граница процесса определены в [ADR Runtime Host](./Ru_RUNTIME_HOST_LIFECYCLE_DESIGN.md), а прикладной контракт — в [Client API v1 specification](./Ru_CLIENT_API_PROTOCOL_SPEC.md). Цена этой изоляции — отдельный узкий API-контракт и host adapter до подключения любой новой поверхности. До его реализации поверхности не должны обходить существующую композицию через прямой доступ к внутренним объектам.
