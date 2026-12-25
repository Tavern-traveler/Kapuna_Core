# ADR: настольная поверхность Electron

## 2026-12-25 — уточнение границ микрофона

Микрофон не запускается при старте приложения. Постоянное прослушивание, фоновая запись и режим wake-word не входят в этот дизайн. Доступ к микрофону возможен только для конкретного явного действия пользователя; разрешение операционной системы не заменяет согласие других участников записи. Это уточнение синхронизирует русскую версию с английской и не реализует аудиофункции.

[English version](../../../En/Technical/Architecture/En_ELECTRON_DESKTOP_SURFACE_DESIGN.md)

## Дополнение от 2026-12-25 — desktop lifecycle, IPC и поведение окна v1

**Статус:** проектное расширение; только документация. Electron application, launcher, renderer, preload и IPC не реализованы. Этот раздел уточняет роли компонентов, не разрешая обход Client API или approval gate.

### Владение процессами

- Electron main — единственный владелец решений attach/spawn/stop для Runtime Host. Renderer и preload не запускают процессы.
- При запуске main проверяет Host discovery descriptor и выполняет readiness/instance handshake. Если действующий Host найден, main подключается к нему. Если Host отсутствует, main может запустить только поставляемый с приложением контролируемый Host entrypoint и дождаться readiness.
- Main не использует произвольный executable из PATH, не принимает путь/аргументы/environment от renderer и не переключается на внешний bind при ошибке.
- Host остаётся отдельным процессом. Закрытие окна не означает автоматическую остановку Host; v1 использует явный пункт «Завершить приложение и Host» либо отдельную команду остановки, подтверждающую владельца instance. Политика по умолчанию — оставить Host работающим при закрытии последнего окна.
- Повторный запуск приложения подключается к уже работающему Host; он не создаёт второй runtime. Single-instance и stale-lock recovery подчиняются Runtime Host ADR.
- Фоновая служба, login auto-start, remote control и multi-user desktop sessions не входят в v1.

### IPC contract

Preload публикует только именованные типизированные операции, сопоставленные конкретным Client API use case, например:
- host.getStatus() и host.reconnect();
- conversation.create(), conversation.getSnapshot(), conversation.listMessages(), conversation.sendMessage();
- request.getSnapshot() и request.cancel();
- proposal.listPending() и proposal.decide();
- events.subscribe() / events.unsubscribe() для ограниченных lifecycle events.

Это имена логических методов, а не утверждение о существующих функциях или окончательном API. В preload запрещены универсальные send(channel, payload), произвольные channel names, generic HTTP proxy, filesystem/shell методы и доступ к Node/Electron internals.

Для каждой операции main:
1. проверяет sender webContents, main frame и ожидаемый локальный renderer;
2. проверяет operation schema, типы, размер и rate;
3. извлекает session/bootstrap context только из собственного доверенного состояния;
4. вызывает только фиксированный Client API route;
5. возвращает нормализованный DTO или стабильный error code.

Renderer не передаёт URL, HTTP method, headers, Host address, session credential, executable path, actor, permission, action args вне safe proposal decision или arbitrary object. Main повторно проверяет всё, даже если preload уже типизирован.

### Window, reconnect и request lifecycle

- При старте UI показывает connecting; ready выставляется только после успешного Host instance/readiness handshake и Client API bootstrap.
- Потеря Client API/SSE переводит поверхность в disconnected/reconnecting, но не отменяет активный request. Main может переподключить event stream и восстановить состояние через snapshots.
- Повторная отправка mutation использует исходный Idempotency-Key только для того же payload и той же операции; новая пользовательская отправка получает новый ключ.
- Cancel — отдельная команда для точного request ID. Renderer показывает cancelling до подтверждения Host; закрытие окна, crash renderer или IPC disconnect не считаются отменой.
- После Host restart все in-memory sessions/conversations недействительны; main выполняет новый bootstrap и UI предлагает новую conversation. Автоматический replay сообщений, proposal decisions или actions запрещён.

### Безопасность окна и обновлений

- Для renderer обязательны contextIsolation: true, sandbox: true, nodeIntegration: false; navigation и external protocols закрыты по умолчанию и ограничены allowlist.
- Разрешён только упакованный локальный renderer origin. Remote content, arbitrary loadURL, devtools в production и произвольные child windows не входят в release configuration.
- Main ограничивает IPC payload size/rate, удаляет секреты из ошибок/логов и не передаёт renderer внутренние host/API objects.
- Code signing, update channel, update verification, rollback, migration и поведение при обновлении работающего Host остаются отдельным packaging/release ADR. До него автообновление и silent replacement Host не предполагаются.
- Установка/обновление не меняют user config, secrets, memory data или permission policy без отдельного миграционного решения и явного контроля.

### Закрытие и аварии

- Закрытие окна и завершение приложения — разные события. При обычном закрытии последнего окна Host продолжает работу, пока пользователь явно не выбрал остановку.
- При явном завершении main отправляет Host штатный shutdown request и ждёт подтверждения в рамках бюджета Runtime Host ADR. Принудительное завершение не обозначается как graceful.
- При аварийном завершении Electron main Host может остаться работать; следующий запуск должен обнаружить его и подключиться, а не создавать новый экземпляр.
- При аварии Host клиент теряет все временные sessions/conversations; никакие незавершённые actions/proposals не воспроизводятся автоматически.

### Проверки допуска Electron

**Уточнение от 2026-12-25:** явное завершение приложения и Host инициирует shutdown процесса, а не серию пользовательских cancel-команд для всех активных requests. UI не должен объявлять такие requests `cancelled` без подтверждения Host по конкретному request ID. При остановке Host незавершённые операции не воспроизводятся после нового bootstrap; результат, который Host не успел подтвердить, остаётся неизвестным, а не считается отменённым или успешно выполненным.

### Проверки допуска Electron

До реализации нужны тесты: single-instance attach/spawn; renderer не может spawn/stop Host; preload API allowlist; IPC sender/frame/schema/size/rate validation; запрет arbitrary URL/channel; отсутствие секретов в renderer/IPC/logs; Host restart/reconnect; window close без cancel; explicit shutdown и timeout; main crash с оставшимся Host; duplicate submit и Idempotency-Key; cancel race/late completion; approve/reject replay; navigation/new-window restrictions. Этот ADR не утверждает, что проверки выполнены.

Связанные спецификации: [Runtime Host](./Ru_RUNTIME_HOST_LIFECYCLE_DESIGN.md), [Client API v1](./Ru_CLIENT_API_PROTOCOL_SPEC.md), [общий контракт поверхностей](./Ru_CLIENT_SURFACE_INTERACTION_CONTRACT.md).

## Статус и область решения

**Архитектурное решение записано; только дизайн, без реализации.** Для первой настольной GUI-поверхности Kapuna_Core выбран Electron вместо Tauri. Electron будет клиентской оболочкой существующего runtime, а не самостоятельным приложением с отдельной бизнес-логикой или вторым runtime.

Этот ADR фиксирует выбор платформы и требования к будущей интеграции. Он не добавляет приложение, renderer, preload, IPC, Client API, аудиозахват, STT/TTS, конфигурацию, команды, действия, тесты или новые механизмы подтверждения. Он не меняет статус Stage 4, Stage 5 или Stage 7 и не является доказательством завершения этих этапов. Stage 10 остаётся незавершённым.

## Решение: Electron вместо Tauri

Для первой настольной поверхности выбран **Electron**.

Причины выбора в рамках требований проекта:

- Electron поставляет согласованную Chromium-среду вместе с приложением. Это даёт более предсказуемую базу для будущих браузерных аудиовозможностей, включая Web Speech API там, где он поддерживается, и `getUserMedia` для явного пользовательского захвата аудио.
- Для будущей голосовой поверхности важна зрелость Chromium/Web-аудиостека, доступность знакомых Web API и более однородное поведение между поддерживаемыми desktop-средами.
- Electron позволяет разделить main process, preload bridge и renderer, сохранив узкую IPC-границу и отдельный host-owned Client API.

Tauri остаётся более лёгкой альтернативой по размеру и потреблению ресурсов. Однако его WebView и аудиоповедение в большей степени зависят от системного WebView и платформенных различий. Для текущей цели — снизить неопределённость будущего аудиоввода/вывода — это считается менее подходящей отправной точкой. Это проектная оценка для данного решения, а не универсальное утверждение, что Tauri не способен работать с аудио.

**Tauri сейчас не выбран.** Его можно повторно рассмотреть позднее только через отдельный ADR с проверкой актуальных платформ, WebView, аудиосценариев, размера приложения, производительности, доступности и стоимости сопровождения. Сам по себе этот ADR не запрещает будущий пересмотр.

## Роль Electron и граница runtime

Electron — только desktop surface/client. Он не содержит отдельные копии памяти, conversation orchestration, ActionRegistry, PermissionManager, approval policy или исполнения действий.

В целевой архитектуре Electron взаимодействует с runtime **только через ограниченный Client API** и не получает прямого доступа к внутренним объектам:

- MemoryStore и WorkingMemoryStore;
- ActionRegistry и CommandRegistry;
- PermissionManager;
- LLMToolApprovalGate, approvalAuthorizer, permits и приватному состоянию gate;
- privileged composition object, внутренним audit-объектам, секретам и provider credentials.

Client API и его host adapter пока не реализованы. До их появления Electron не должен подключаться к runtime через прямые импорты внутренних модулей или обходные in-process ссылки. IPC Electron не является заменой Client API: IPC обслуживает границу renderer ↔ main внутри desktop-приложения, а main process обращается к runtime через Client API. Main process подключается к единому Runtime Host; если Host отсутствует, desktop launcher может запустить его и дождаться readiness. Сам Host остаётся отдельным процессом и не останавливается только из-за закрытия окна. Процессный lifecycle и discovery определяются [ADR Runtime Host](./Ru_RUNTIME_HOST_LIFECYCLE_DESIGN.md), а HTTP/JSON и SSE contract — [спецификацией Client API v1](./Ru_CLIENT_API_PROTOCOL_SPEC.md).

## Окно и подтверждение действий

Desktop window показывает диалог, ограниченный статус runtime и безопасную проекцию ожидающих proposals. Пользователь должен иметь возможность просмотреть действие и существенные аргументы до решения.

Явные approve/reject передаются для **точного proposal ID** через Client API в существующий runtime approval path и тот же единственный approval gate. Electron не создаёт второй механизм подтверждения, не выдаёт permits, не вызывает handlers и не принимает решения о permissions или policy.

- Отсутствие клика, закрытие окна, потеря соединения, timeout, ошибка IPC/API, неизвестный или истёкший ID не являются согласием.
- Повторное подтверждение и исполнение остаются ответственностью approval gate и существующего host-пути.
- Политика read-only auto-approval остаётся единой host policy, заранее задаваемой человеком и проверяемой внутри gate. Desktop не может включить, изменить или расширить её.
- Если разрешённое политикой read-only действие выполнено без отдельного подтверждения, поверхность должна ясно обозначить его как **policy-approved**, а не human-approved, и отобразить соответствующий notice/audit marker, когда runtime предоставляет такое уведомление.
- Write, delete и external/side-effecting действия не могут auto-approve этой политикой и всегда требуют явного решения пользователя через тот же approval gate.

Поле `actor` остаётся структурной меткой маршрутизации/аудита, назначаемой доверенным host-кодом. Оно не является аутентификацией, доказательством личности или OS identity. Renderer и IPC-вызов не могут превратить actor в удостоверение пользователя.

## Голос и аудиоконтролы

Electron может в будущем предоставлять только пользовательскую поверхность для аудио: видимые кнопки записи/остановки, индикатор состояния микрофона, выбор устройств, управление воспроизведением и запрос явного озвучивания ответа. Наличие Electron или Chromium API не означает, что голосовые функции уже существуют.

STT и TTS остаются **раздельными необязательными локальными сервисами** по Stage 10 ADR:

- STT принимает аудио только после явного действия пользователя и передаёт runtime распознанный текст как обычный недоверенный пользовательский ввод.
- TTS получает только текст ответа runtime, который пользователь явно попросил озвучить, либо использует отдельно включённый пользователем режим голосовых ответов.
- Electron не встраивает модели или аудиодвижки в core и не получает доступ к памяти, actions, permissions или approval internals.
- Микрофон не включается при старте приложения; постоянное прослушивание, фоновая запись и wake-word режим не входят в этот дизайн.
- Запрос доступа к микрофону должен быть связан с конкретным явным действием записи. Запись других людей требует их согласия; системный prompt разрешения микрофона сам по себе такого согласия не заменяет.
- STT и TTS включаются и отключаются независимо. По умолчанию оба остаются выключенными; аудиошаблон остаётся выключенным и не загружается автоматически.

Голосовой ввод не является подтверждением. Если отдельный будущий ADR разрешит голосовое подтверждение consequential action, должны соблюдаться требования аудио- и accessibility ADR: до решения точно сообщить действие и аргументы; запросить отдельную заранее определённую фразу, однозначно связанную с одним proposal; ограничить подтверждение по времени; записать способ подтверждения и фактическую confidence STT в audit. Неуверенное или неоднозначное распознавание, отсутствие пригодной confidence, timeout или отсутствие ответа означают **нет согласия**. Typed ID остаётся более надёжным ориентиром; для write/delete/external действий может потребоваться второй канал, который должен быть отдельно определён до реализации. Голосовая поверхность не ослабляет gate, schema, permission, audit или replay guarantees.

Ни Electron, ни этот ADR не реализуют микрофон, STT, TTS, voice UI или voice confirmation. Stage 10 не завершён.

## Безопасность Electron

Будущая реализация обязана сохранять узкую и проверяемую границу между renderer, preload и main process:

- `contextIsolation: true`;
- `sandbox: true` для renderer;
- `nodeIntegration: false` для renderer;
- renderer не получает Node.js API, Electron internals, файловую систему, произвольный shell или секреты; main process является единственным Electron-компонентом, который обращается к Client API; renderer получает только нормализованные ответы и события через allowlisted preload/IPC;
- preload публикует только минимальный allowlisted API через `contextBridge`; запрещён универсальный IPC bridge или произвольная передача имён каналов;
- IPC payloads валидируются по схеме, имеют ограничения размера/частоты и не содержат произвольных исполняемых объектов;
- main process проверяет отправителя, frame/origin, тип операции и полномочия каждого IPC-вызова; неизвестные каналы и некорректные сообщения отклоняются fail-closed;
- ошибки, URL, renderer state и диагностические журналы не должны раскрывать provider credentials, API keys, access tokens или иные секреты;
- удалённые origins и удалённый контент не загружаются по умолчанию; навигация, новые окна и внешние протоколы ограничиваются allowlist и безопасной обработкой;
- доступ к микрофону/медиа запрашивается только для явного действия и только в рамках ожидаемого локального renderer origin.

Main process обращается к runtime через Client API на loopback; внешний bind, LAN/WAN и удалённый Client API для первой desktop-поверхности запрещены. Loopback снижает сетевую экспозицию, но не является аутентификацией и не защищает от всех локальных процессов или вредоносных страниц. До реализации нужны отдельные проверки Host/Origin, CSRF, CORS, сессии, DNS rebinding и request limits. CORS не является самостоятельной защитой. Нельзя включать wildcard origins или принимать произвольные remote origins.

Секреты и provider credentials никогда не передаются в renderer, preload API, URL, query/fragment, browser storage или IPC payloads. Если секрет требуется runtime, его обрабатывает только доверенная host-часть по отдельной модели secret management; secret vault этим ADR не реализуется. OS-level authentication и vault остаются отложенными требованиями для соответствующих сценариев. Loopback и actor не заменяют их.

## Доступность и безопасное использование

Desktop UI должен предусматривать регулируемый размер текста и масштабирование, достаточную контрастность, простую предсказуемую навигацию, клавиатурное управление, заметный focus, ясные подписи и доступные состояния ожидания/ошибки/подтверждения. Голосовой ввод и вывод — дополнительные опции, а не единственный путь взаимодействия или подтверждения. Важные действия и их аргументы должны оставаться доступными в текстовой форме.

Требования к голосовому подтверждению определяются аудио- и accessibility ADR; интерфейс не должен трактовать общий ответ «да», молчание или неоднозначную речь как согласие. Никакой child-facing mode не объявляется безопасным для самостоятельного использования без отдельной проверки безопасности, конфиденциальности и соответствия возрасту.

## Что НЕ реализовано

- Electron desktop app и его packaging/update lifecycle;
- renderer, preload и IPC contract/implementation;
- Runtime Host, launcher и безопасный Host discovery/bootstrap;
- Client API server/host adapter и подключение Electron к runtime;
- Conversation Service/session registry и общий lifecycle диалога для нескольких поверхностей;
- окно чата, proposal review UI и policy-approved notices;
- voice UI, controls for microphone/audio playback, getUserMedia integration;
- реальные STT/TTS-сервисы, аудиозахват, обработка аудио, синтез речи и runtime integration;
- voice confirmation;
- OS-level authentication, secret vault, TLS и remote/multi-user access.

Этот ADR фиксирует только выбор Electron и будущие требования. Он не объявляет desktop surface, голосовые возможности или Stage 10 реализованными.
