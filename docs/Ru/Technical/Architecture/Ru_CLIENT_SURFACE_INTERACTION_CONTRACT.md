# ADR: единый контракт взаимодействия пользовательских поверхностей

[English version](../../../En/Technical/Architecture/En_CLIENT_SURFACE_INTERACTION_CONTRACT.md)

Связанные спецификации: [Client API v1](./Ru_CLIENT_API_PROTOCOL_SPEC.md), [Runtime Host](./Ru_RUNTIME_HOST_LIFECYCLE_DESIGN.md), [UI-agnostic runtime](./Ru_UI_AGNOSTIC_RUNTIME_DESIGN.md), [Web Surface](./Ru_WEB_SURFACE_DESIGN.md), [Electron Desktop](./Ru_ELECTRON_DESKTOP_SURFACE_DESIGN.md).

## Дополнение от 2026-12-25 — базовый контракт v1

**Статус:** проектное решение, только документация. Не реализует UI, Client API, события или новые approval-механизмы. Это общий пользовательский контракт для CLI/TUI, будущих Web и Electron; конкретные wire-схемы остаются в Client API v1.

### Цель и граница

Все пользовательские поверхности должны предоставлять одну и ту же семантику диалога, request lifecycle, отмены и подтверждения, даже если визуально и по способу ввода они различаются.

- Runtime Host и Client API владеют состоянием и являются источником истины.
- Поверхность отображает безопасные snapshots/events и передаёт ограниченные пользовательские операции.
- UI не вычисляет состояние исполнения самостоятельно, не назначает actor, не выбирает permissions и не исполняет actions.
- CLI/TUI остаётся действующей поверхностью; Web и Electron — проектные цели, не реализованные клиенты.
- Discord и Voice остаются будущими отдельными направлениями. Этот контракт сам по себе не разрешает remote/multi-user подключение или голосовое подтверждение.

### Канонические состояния

| Область | Состояния | Общее значение |
|---|---|---|
| Host connection | disconnected, connecting, ready, stopping, unavailable | состояние соединения и готовности Host |
| Conversation | active, ended, unavailable | временная conversation текущего Host instance |
| Request | accepted, running, awaiting_approval, cancelling, completed, cancelled, timed_out, failed | жизненный цикл одной отправки |
| Proposal | pending, approved, rejected, expired | состояние одного предложения через approval gate |
| Policy notice | policy-approved | host policy разрешила допустимое read-only действие без отдельного подтверждения в этот момент |

Поверхность обязана различать request и proposal: pending proposal не является отдельным request и не означает, что весь request завершён. Если несколько proposals ожидают решения, каждый отображается и решается отдельно по точному proposal ID.

Состояния берутся из Host snapshots/events. Локальная анимация, таймер, открытая вкладка, активное окно или подключённый SSE не являются источником истины. Неизвестное состояние показывается как безопасное unavailable/unknown, а не угадывается.

### Единые пользовательские операции

- **Send message:** отправляет конкретный текст в конкретную conversation. Новая пользовательская отправка получает новый Idempotency-Key. Retry той же операции с тем же payload повторно использует прежний ключ.
- **Cancel request:** отдельная явная операция по request ID. Сначала отображается cancelling; cancelled отображается только после подтверждения Host.
- **Approve / reject:** отдельное явное решение по точному proposal ID. Повторный клик, двойная отправка или параллельное решение не могут исполнить proposal повторно.
- **Reconnect / refresh:** восстанавливает состояние через Client API snapshots и доступные события; не повторяет mutation.
- **Create conversation:** создаёт новую временную conversation; не обещает восстановление прежней после перезапуска Host.

Закрытие вкладки/окна, выход из приложения, reload, потеря сети, SSE disconnect, IPC disconnect, timeout интерфейса и отсутствие ответа не являются отменой request и не являются согласием на proposal.

### Отображение результата и прогресса

Client API v1 не обещает token-by-token streaming. Пока request активен, поверхность показывает только реальные lifecycle/status updates и понятное состояние ожидания. Финальный текст показывается как результат только после terminal state completed. UI не должен подделывать потоковый вывод или сообщать «отменено» до подтверждения Host.

Для failed и timed_out показываются безопасный стабильный код ошибки и понятное следующее действие. Provider response body, stack trace, абсолютные пути, внутренние аргументы, секреты и приватные данные не отображаются.

### Подтверждение и политика

- Human approval и policy-approved — разные события и визуально/текстово различаются.
- Для human approval поверхность показывает безопасную проекцию действия и существенных аргументов, затем ждёт отдельного решения пользователя.
- Policy-approved notice сообщает, что решение приняла заранее настроенная host policy; нельзя оформлять его как клик пользователя.
- No response, disconnect, expiry, unknown ID, error и timeout всегда означают отсутствие согласия.
- Actor — структурная метка маршрутизации/аудита, а не идентификатор личности или credential. Клиент не может назначить или повысить actor.

### Данные и восстановление

Остановка Host — отдельная операция lifecycle, не пользовательская отмена request. Она не переводит запрос в `cancelled` автоматически и не является согласием на proposal. Если Host завершает процесс до получения терминального результата, после нового bootstrap клиент не воспроизводит запрос и не угадывает его исход по disconnect; прежние sessions/conversations недействительны.

### Данные и восстановление

- Conversation history v1 — временное состояние в памяти Host, а не persistent MemoryStore.
- После перезапуска Host client sessions и conversations становятся недействительными; поверхность начинает новый bootstrap и предлагает новую conversation.
- Несданный текстовый draft может оставаться локально в памяти активного UI. Он не отправляется автоматически после reconnect/restart.
- Sent mutation, proposal decision и action никогда не воспроизводятся автоматически после ошибки или перезапуска.
- История запрашивается ограниченными страницами; UI не запрашивает неограниченные transcript или внутреннюю память.
- Session credentials, CSRF token, provider credentials, permits и внутренние объекты не сохраняются в UI state, web storage, renderer или обычных логах.

### Доступность и единообразие

Семантика должна оставаться одинаковой на мыши, клавиатуре, touch и вспомогательных технологиях:
- все значимые действия имеют текстовые подписи и доступные имена;
- состояния не кодируются только цветом, иконкой, звуком или анимацией;
- pending/approved/rejected/expired, cancelling/cancelled и policy-approved различимы текстом;
- фокус после отправки, отмены и решения перемещается предсказуемо;
- важные изменения объявляются screen reader через ненавязчивые live announcements;
- действия approve/reject и их существенные аргументы доступны до решения;
- интерфейс не требует голосового ввода или озвучивания как единственного способа.

Голосовой ввод и TTS могут быть отдельными необязательными средствами ввода/вывода после Stage 10 и отдельной проверки. Голосовая фраза не является подтверждением consequential action в v1. Этот ADR не разрешает voice approval.

### Матрица поверхностей и границы

| Surface | Статус | Допустимая роль |
|---|---|---|
| CLI/TUI | реализована текущая интеграция | команды, текстовый диалог, список proposals, явное решение через существующий gate |
| Web | design-only | локальный browser client через Client API на том же устройстве |
| Electron | design-only | desktop client; main обращается к Client API, renderer — только через узкий preload |
| Discord | future / not in v1 | отдельный remote/multi-user threat model и approval design обязательны |
| Voice front-end | future / not in v1 | отдельные STT/TTS и consent/accessibility decisions; не отдельный runtime |

### Условия допуска к реализации

До реализации Web/Electron требуется согласовать и проверить:
- wire contract, DTO allowlist, error mapping, session/bootstrap, limits и pagination Client API;
- единые snapshots/events для перечисленных состояний;
- cancel race и late completion; duplicate submission и Idempotency-Key;
- concurrent approve/reject, proposal expiry и replay protection;
- Host restart, reconnect, stale SSE cursor и stream.reset;
- отсутствие секретов/внутренних объектов в UI state, DOM, IPC, storage и logs;
- keyboard, screen-reader, touch, responsive layout и различение policy/human approval;
- безопасность browser Origin/Host/CSRF и Electron IPC allowlist.

Этот ADR не объявляет перечисленные проверки выполненными и не разрешает implementation stage. Stage 7 остаётся отдельным открытым этапом; состояние тестирования CLI не подменяется готовностью Web/Desktop.

## История решения

### 2026-12-25
Создан общий UI interaction contract для согласования Web и Electron с Client API v1. Старые ADR и исторические checkpoints не переписываются.
