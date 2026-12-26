# ADR: локальная web-поверхность через loopback как первая общая UI

## Дополнение от 2026-12-26 — завершение базового Web UI на initial /session subset

Реализованы ручное повторное подключение и обновление статуса, счётчик UTF-8 и блокировка отправки сверх лимита 16 KiB, блокировка повторных кликов approve/reject во время операции, более точная обработка 401/403/409/429/503 и доступные состояния интерфейса. Запросы выполняются относительно текущего same-origin; bearer capability и CSRF token остаются только в памяти вкладки. Добавлены адаптивные touch-target размеры.

Этап ограничен браузерной поверхностью над существующим loopback `/session/...` subset. Новые API endpoints, SSE, idempotency, history pagination, request resources/cancellation и event-cursor reconnect не добавляются: это следующий этап Client API. Нет автоматического replay mutation, persistent browser storage, remote/LAN, Electron или Android local host. Полный Runtime Host / Client API Implementation Gate остаётся NOT PASSED.

CI точного коммита и smoke-проверка в реальном браузере должны быть зафиксированы отдельно; это дополнение не объявляет их пройденными.

[English version](../../../En/Technical/Architecture/En_WEB_SURFACE_DESIGN.md)


## Дополнение от 2026-12-26 — уточнение существующего API и статуса Web

На момент этого раннего дополнения минимальная Web UI ещё не была добавлена; её последующая реализация в том же loopback server описана в дополнении «минимальная Web UI реализована» выше. Это по-прежнему не самостоятельный Runtime Host.

В перечне gap под Client API следует понимать полный /api/v1/conversations/... protocol, SSE/reconnect, idempotency, cancel/request resources и history pagination. Standalone Runtime Host, launcher, single-instance lock/discovery и process supervision также не реализованы. Минимальный UI теперь имеет Origin/Host и browser CSRF checks; полноценная cookie-based session model, более широкие browser security tests и OS-level authentication остаются вне этого начального scope.

Stage 7 закрыт только в согласованном local Ollama/application-adapter scope. Runtime Host / Client API Implementation Gate остаётся NOT PASSED; успешные проверки начального subset не являются разрешением на Web/Electron или remote/LAN доступ.

## Дополнение от 2026-12-25 — поведение Web UI v1 и lifecycle клиента

**Статус:** проектное расширение; только документация. Не создаёт Web UI, сервер, endpoints или runtime-код. Нормативный wire-контракт остаётся в Client API v1; численные значения, отмеченные там как кандидаты, не становятся утверждёнными этим разделом.

### Модель запуска и подключения

- В первой версии Web UI и Client API обслуживаются одним Runtime Host на одном loopback origin. Внешний static hosting, remote origin и LAN-доступ не используются.
- Web-клиент не запускает и не останавливает Host. Пользователь сначала запускает Host доверенным локальным способом, затем открывает локальную UI-страницу.
- При недоступном Host UI показывает состояние «не подключено» и безопасную инструкцию повторного подключения; он не пытается автоматически открыть внешний адрес, менять bind или запускать неизвестный executable.
- При потере связи UI сохраняет только локальный черновик текущего несданного текста. Черновик не считается отправленным сообщением и не повторяется автоматически.
- После перезагрузки Host старые client sessions и conversations считаются завершёнными. UI предлагает создать новую conversation; он не восстанавливает credential и не воспроизводит сообщения/proposals.

### Обязательные состояния интерфейса

UI должен иметь явные, доступные текстом состояния:
- disconnected / connecting / ready — состояние связи с Host;
- idle / submitting / accepted / running / awaiting_approval / cancelling — состояние request;
- completed / cancelled / timed_out / failed — терминальные состояния;
- pending / approved / rejected / expired — состояния proposal;
- policy-approved — отдельное уведомление о решении host policy, не эквивалентное человеческому подтверждению.

Состояния берутся из Client API snapshots/events, а не выводятся из анимации, таймера браузера или наличия SSE-соединения. SSE disconnect означает только потерю канала событий. UI должен восстановить состояние через snapshot GET и Last-Event-ID; при stream.reset — полностью перечитать доступные snapshots.

### Отправка и отмена

- Отправка блокируется на время принятия одного сообщения; UI создаёт новый Idempotency-Key для новой пользовательской операции и повторно использует его только при сетевом retry той же операции с тем же payload.
- UI не отправляет второе сообщение в conversation, пока request активен; Host остаётся окончательным арбитром и возвращает 409 при гонке.
- Кнопка отмены вызывает только явный Client API cancel для точного request ID. UI сначала показывает cancelling, а cancelled — только после подтверждения Host.
- Закрытие вкладки, reload, browser crash, SSE disconnect или потеря сети не означают cancel. При повторном подключении UI сначала читает request snapshot.
- В v1 не показываются token-by-token output или фиктивная генерация текста. До terminal result показываются только фактические lifecycle/status events и индикатор ожидания.

### Диалог и proposals

- Conversation list и history — временные данные текущего Host instance; интерфейс не называет их persistent memory и не обещает восстановление после рестарта.
- История загружается страницами с ограниченным размером; UI не запрашивает неограниченный полный transcript.
- Proposal card показывает только безопасную проекцию Client API: действие, разрешённые существенные аргументы, статус и expiry. Скрытые поля/аргументы не восстанавливаются из текста модели.
- Approve/reject требует отдельного явного действия пользователя и адресуется точному proposal ID. После решения UI ждёт ответ Host и обновляет snapshot; повторный клик не создаёт второе исполнение.
- Отсутствие решения, истечение срока, закрытие страницы и ошибки не трактуются как согласие.

### Ошибки, доступность и локальные данные

- Ошибки отображаются через безопасный стабильный error code и понятное действие пользователя. Не показывать stack trace, provider body, пути файлов, headers, session/CSRF token или внутренние поля.
- Для 401 UI прекращает использовать текущую session и требует нового bootstrap; для 403 сообщает о блокировке browser boundary без обходного retry; для 409 перечитывает актуальный snapshot; для 429 учитывает Retry-After; для 503 предлагает повторить подключение без автоматического replay mutation.
- Текстовый ввод, история, proposal review и ошибки доступны с клавиатуры и screen reader. Focus после отправки/решения перемещается предсказуемо; статусы объявляются через доступные live regions без навязчивого повтора.
- UI не сохраняет provider credentials, session cookie, CSRF token или approval material в web storage. Несданный текстовый draft может оставаться только в памяти вкладки; persistent local draft storage требует отдельного privacy decision.
- Масштабирование, узкий экран Android browser, landscape/portrait, системный high contrast и touch target sizes должны быть проверены до release.

### Границы первой версии

В v1 не входят: push notifications вне активной страницы, background request cancellation, service worker с доступом к API, offline queue, автоматический replay, multi-device sync, remote access, голосовой ввод/вывод, управление настройками Host и persistent-memory browser UI.

### Проверки допуска Web UI

До реализации требуются UI/API integration tests для всех перечисленных состояний; refresh/disconnect/reconnect; stream.reset и устаревшего cursor; повторной отправки с тем же Idempotency-Key; cancel request/late completion; approve/reject и proposal expiry; 401/403/409/429/503; ограниченной пагинации; отсутствия секретов в DOM/storage/logs; keyboard/screen-reader и responsive checks на PC и Android browser. Этот ADR не утверждает, что проверки выполнены.

Связанные спецификации: [Runtime Host](./Ru_RUNTIME_HOST_LIFECYCLE_DESIGN.md), [Client API v1](./Ru_CLIENT_API_PROTOCOL_SPEC.md), [общий контракт поверхностей](./Ru_CLIENT_SURFACE_INTERACTION_CONTRACT.md).

## Статус и область решения

**Архитектурное решение записано; минимальная статическая Web UI реализована в loopback scope.** Локальная web-поверхность остаётся общей браузерной UI-целью для PC; она использует ограниченный Client API и работает только через loopback.

ADR конкретизирует [Client API / host boundary](./Ru_CLIENT_API_HOST_BOUNDARY_DESIGN.md). Прикладной контракт маршрутов, JSON, request lifecycle и SSE описан в [спецификации Client API v1](./Ru_CLIENT_API_PROTOCOL_SPEC.md); процессный lifecycle — в [ADR Runtime Host](./Ru_RUNTIME_HOST_LIFECYCLE_DESIGN.md). Минимальные static assets и их serving реализованы; полный protocol, standalone Host, reconnect flow и Android-интеграция остаются design-only. Статусы Stage 4/5/7/10 не переопределяются.

## Цель и модель размещения

Цель — единый браузерный интерфейс при одном runtime, одном Client API и одном approval gate.

- Будущий сервер привязывается только к `127.0.0.1`; `0.0.0.0`, LAN/WAN и внешние интерфейсы запрещены.
- Браузер подключается к службе на том же устройстве, где работает runtime.
- PC loopback не делает службу доступной браузеру отдельного Android-устройства. Для Android потребуется runtime/host на самом Android либо отдельная будущая архитектура. Доступ через LAN этим ADR не разрешается.
- Ошибка bind/address validation должна останавливать запуск, а не расширять доступность.

Loopback снижает сетевую экспозицию, но не является аутентификацией и не доказывает личность процесса или пользователя.

## Только Client API

Web UI взаимодействует с runtime **только через ограниченный Client API**. Запрещены импорт, получение или прямой вызов внутренних объектов:
- MemoryStore / WorkingMemoryStore;
- ActionRegistry;
- PermissionManager;
- LLMToolApprovalGate, approvalAuthorizer, permits и приватное состояние gate;
- privileged composition object, внутренние audit-объекты, secrets и provider credentials.

Используются только логические возможности из host-boundary ADR: пользовательский ввод, вывод runtime, безопасная проекция pending proposals, передача явного решения, policy-approved notices и заранее разрешённый несекретный status. Web UI не исполняет actions самостоятельно и не получает прямую запись в память или конфигурацию.

## Подтверждение и единая модель доверия

Web использует **ту же модель доверия, что и CLI/TUI**, без второго механизма подтверждения:
1. Показывает безопасное представление pending proposal: точное действие, существенные аргументы, статус и срок.
2. Передаёт явный approve/reject для точного proposal ID через Client API.
3. Host-owned adapter направляет решение в тот же runtime approval gate. Только gate проверяет срок, состояние, authorizer, аудит, схему и permissions.
4. Нет клика, закрытие вкладки, потеря соединения, timeout, неизвестный ID или ошибка запроса не означают согласие; поведение fail-closed.

Web не выдаёт permits, не вызывает handlers и не решает вопросы permissions/policy. Actor остаётся структурной меткой маршрутизации/аудита, **не аутентификацией и не доказательством личности**. Клиент не может назначить себе доверенный actor.

## Read-only policy и уведомления

Если человек заранее включил правило в доверенной host-конфигурации, read-only действие из закрытого allowlist может исполниться без отдельного подтверждения каждого действия. Решение принимает только approval gate; web UI не выбирает и не расширяет policy.

Интерфейс должен явно показать **policy-approved** notice/audit marker, отличая его от human approval в этот момент. Write, delete, state-changing и внешние/side-effecting действия никогда не auto-approve этой политикой и всегда требуют явного человеческого подтверждения через тот же approval path. Политика по умолчанию выключена; закоммиченная конфигурация остаётся `enabled: false`, `actions: []`. Доставка UI-уведомлений не реализована.

## Безопасность браузерной поверхности

До реализации отдельная спецификация и тесты должны определить:
- строгую валидацию и лимиты размеров запросов, заголовков, сериализованных данных, текста, proposal ID и ответов; malformed/oversized запросы отклоняются fail-closed;
- отсутствие secrets, provider credentials, API keys, access/session tokens в URL, query, fragment, HTML, клиентском bundle, ошибках и логах;
- отсутствие wildcard CORS и удалённых origins по умолчанию; только точный ожидаемый origin локального UI, без доверия произвольному `Origin`;
- CSRF-защиту изменяющих состояние запросов, включая Origin/Host validation и непредсказуемый CSRF token; CORS сам по себе не защищает от CSRF;
- безопасную browser-session модель: минимальные полномочия, короткий срок, безопасные cookie flags при использовании cookies, ротация/закрытие сессии, отсутствие секретов в URL;
- Host/Origin проверки против DNS rebinding и страниц из других origins; одного loopback bind недостаточно;
- provider credentials никогда не передаются браузеру; запросы к провайдерам выполняет доверенный host/runtime;
- минимальное журналирование: не записывать секреты, auth headers, cookies, session/CSRF tokens и чувствительные аргументы; сохранять только необходимые audit/security metadata;
- отказ запуска при внешнем bind; remote origins и LAN-клиенты по умолчанию отсутствуют.

Loopback-only — ограничение сетевого интерфейса, а не замена аутентификации. До OS-level authentication и secret vault доступ нельзя расширять на другие устройства/интерфейсы. TLS, OS authentication и vault этим ADR не реализуются.

## Доступность и удобство

Будущий интерфейс должен обеспечивать регулируемый размер текста и масштабирование, достаточный контраст, простую предсказуемую навигацию, ясные подписи, полную работу с клавиатуры, видимый focus indicator и совместимость со screen reader. Статусы pending / approved / rejected / expired должны быть текстовыми и различать human approval и policy approval.

Голосовой ввод и озвучивание остаются будущими необязательными направлениями, не частью первой web-реализации и не заменяют typed confirmation. Никакой child-facing mode не объявляется безопасным для самостоятельного использования без отдельной проверки безопасности, приватности и соответствия возрасту.

## Текущее состояние и целевое состояние

**Сейчас:** CLI/TUI — существующая поверхность на текущей in-process интеграции команд и CLI approval bridge; миграция на Client API не выполнена.

**Цель:** локальная web-поверхность для PC и Android browser через Client API на том же устройстве, что и runtime, с тем же approval gate и host policy.

**Не реализовано:** standalone Runtime Host, launcher/discovery и single-instance manager; полный /api/v1 protocol, SSE и request/session resources целевого протокола; web server/UI; Android browser integration и локальный Android host/runtime; browser session/CSRF/CORS/origin controls; OS-level authentication; secret vault; TLS и remote/multi-user доступ.

ADR не утверждает, что web surface или Android integration существуют. Stage 4 закрыт только в ранее согласованном объёме; OS authentication, vault и TLS не реализованы. Stage 5 не расширяется, in-flight cancellation отложена. Stage 7 закрыт только в согласованном local Ollama/application-adapter scope. Stage 10 не завершён; реальные STT/TTS и runtime integration не реализованы.

## Последствия и дальнейшая спецификация

«Общая» означает общий UI-контракт, а не удалённое подключение Android к PC loopback-службе. До реализации нужны завершённые решения по Runtime Host discovery/bootstrap, browser security/session controls, численным API limits, UI states, accessibility и локальному Android host. Базовый протокол Client API v1 уже описан, но требует contract tests и security review перед кодом. Реализация должна пройти security review и тесты границ доступа, CSRF/CORS/origin, request limits, approval/rejection и policy audit.
