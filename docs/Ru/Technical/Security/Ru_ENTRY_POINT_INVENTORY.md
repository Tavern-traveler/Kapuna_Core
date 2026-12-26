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

# Инвентаризация точек входа и проверок безопасности

## 2026-12-26 — Web UI base-scope CI verification

Минимальная loopback Web UI расширена и проверена в CI #1043 на точном HEAD `0e9370d6cf7f3f10df1ea705df83a9c19c7de7be`: Windows 793/793, Ubuntu 793/793, ошибок и пропусков 0; token-ID parity 343/343 на обеих платформах. Windows Memory Storage replacement check прошёл; на Ubuntu Windows-only шаг пропущен ожидаемо. Реальная браузерная smoke-проверка ещё ожидается. Полный Client API и Implementation Gate не закрыты.

## 2026-12-26 — добавлена минимальная Web UI

Минимальная статическая Web UI реализована в `src/client-api/web/` и обслуживается тем же Client API HTTP server на `127.0.0.1:3210`. Это браузерная точка входа, но не новый runtime. UI вызывает только начальный `/session/...` subset; bearer capability и отдельный CSRF token находятся только в памяти вкладки и передаются заголовками. Сервер не включает CORS и отклоняет чужой Origin; bind остаётся loopback-only. Проверки static serving и browser CSRF добавлены в `testes/client-api.test.js`; результат ожидает CI точного коммита.

Electron и Android local host остаются будущими поверхностями. Не реализованы OS auth, vault, TLS, remote/multi-user, voice, policy UI и полный `/api/v1/conversations/...` protocol. Actor — не authentication; Runtime Host / Client API Implementation Gate остаётся **NOT PASSED**.




## 2026-12-26 — уточнение фактического покрытия Client API

Начальный Client API /session/... subset теперь является существующей точкой входа, а не future/gap: Host-owned HTTP server работает внутри текущего процесса приложения и слушает только 127.0.0.1. Он предоставляет bootstrap, message, proposals list/approve/reject, status и close. Авторизация — capability token в header; это не OS authentication и не доказательство личности пользователя. Решения по proposal передаются через CLI approval bridge к единому approval gate.

Фактически проверены Host/Origin rejection, body/content-type/JSON validation, query-token rejection, read rate limit, session capacity, cross-session isolation и ownership proposal. Полный /api/v1 protocol, SSE, idempotency, cancel/request resources, history pagination, standalone Runtime Host, browser CSRF/session controls, Web/Electron/Android и remote/multi-user остаются gap. Закоммиченная LLM-конфигурация выключена; реальная модель включалась только временным профилем вне репозитория.

Строка Client API в таблице ниже обновлена для начального реализованного subset; остальные будущие поверхности и расширения API остаются gaps. Полный Implementation Gate остаётся NOT PASSED.

## 2026-12-25 — Client API initial implementation

**Implemented:** Host-owned Client API server on IPv4 loopback `127.0.0.1` only, with the initial `/session/...` subset (bootstrap, message, proposal list/approve/reject, status, close). The service exposes bounded DTOs and capability-token authorization; approval is forwarded through the existing CLI bridge to the existing approval gate. The LLM-disabled path fails closed.

**Not implemented:** full `/api/v1/conversations/...` protocol, history GET/pagination, request resources/cancel, SSE, Web, Electron, Android, OS authentication, vault, TLS, remote/multi-user, browser Origin/CSRF controls, and policy UI. The token is a capability, not authentication. No direct MemoryStore, ActionRegistry, PermissionManager, or approval-gate internals are exposed.

Stage 4/5/10 statuses are unchanged; Stage 7 is closed only within the agreed local Ollama/application-adapter scope. This inventory entry describes the initial loopback subset only.

## 2026-12-25 — уточнение статуса voice/tactile в v1

Согласно [Client Surface Interaction Contract](../Architecture/Ru_CLIENT_SURFACE_INTERACTION_CONTRACT.md), Voice и tactile surfaces остаются future / not in v1. Голосовое подтверждение consequential actions не разрешено: STT-транскрипт — только обычный недоверенный пользовательский ввод, а голосовая фраза не является approval. Тактильная поверхность также не имеет отдельного механизма подтверждения. Упоминания будущих голосовых и тактильных возможностей ниже не означают их реализации или готовности; любой будущий approval-дизайн требует отдельного ADR и security review.


## 2026-12-25 — уточнение статуса Client API v1

Спецификация wire-протокола теперь записана в [Client API v1 protocol specification](../Architecture/Ru_CLIENT_API_PROTOCOL_SPEC.md): определены целевые HTTP/JSON endpoints, состояния conversation/request/proposal, события SSE, формат ошибок, idempotency и семантика отмены. Поэтому прежнее описание «wire-контракт отсутствует» в таблице ниже следует читать как историческое состояние до появления этой спецификации.

**По-прежнему не реализовано:** Runtime Host, Client API server/host adapter, Conversation Service/session registry, endpoints, SSE transport, secure session bootstrap и Client API-backed TUI/Web/Electron adapters. Спецификация остаётся design-only; она не разрешает подключать поверхности к внутренним runtime-объектам. До реализации нужны threat review, численные лимиты, browser origin/CSRF/session controls, contract tests и security review.


[English version](../../../En/Technical/Security/En_ENTRY_POINT_INVENTORY.md)

## Назначение и границы

Документ фиксирует существующие точки входа, места проверок разрешений и фактическое тестовое покрытие на текущем HEAD. «Covered» означает, что поведение имеет прямые тесты; это не доказывает OS-аутентификацию, криптографическую идентичность или защиту от произвольного кода внутри процесса.

## Инвентаризация

| Точка входа | Где проверяется разрешение / доверие | Существующий тест | Статус |
|---|---|---|---|
| CLI — \`src/core/command-line.js\` | Сам CommandLine не проверяет разрешения: разбирает строку и вызывает CommandRegistry.execute(). Реестр проверяет разрешение, если у команды оно объявлено; делегированные действия дополнительно проверяются ActionRegistry. | \`testes/command-line.test.js\` проверяет передачу команды и контекста; \`testes/command-registry.test.js\` проверяет отказ до обработчика. | partial — нет сквозного теста запрета через настоящий CLI-путь. |
| CLI approval bridge — \`src/llm/cli-approval-bridge.js\` | CLI/TUI показывает ожидающие предложения нумерованным списком и позволяет просмотреть и подтвердить/отклонить предложение по индексу или полному UUID. Индекс разрешается в точный proposal ID; затем gate проверяет одноразовый permit, срок, синхронный аудит и ActionRegistry.execute() с повторной проверкой разрешения. | \`testes/cli-approval-bridge.test.js\`; \`testes/llm-tool-approval-gate.test.js\`. | partial — нет GUI и OS-подтверждения личности оператора. |
| CommandRegistry — \`src/commands/command-registry.js\` | PermissionManager.require() вызывается до обработчика, если команда зарегистрирована с permission. | \`testes/command-registry.test.js\`; новый \`testes/trust-boundary-bypass.test.js\`. | covered для команд с объявленным permission; команды без permission не получают автоматический deny. |
| ActionRegistry — \`src/actions/action-registry.js\` | Проверяются actor-метка, input schema и PermissionManager.require() для действий с объявленным permission. | \`testes/action-registry.test.js\`; \`testes/llm-tool-proposal-validator.test.js\`; новый bypass-тест. | partial — actor является структурной меткой, а не аутентификацией; permission не обязателен для каждой регистрации. |
| Tool request orchestrator — `src/llm/tool-request-orchestrator.js` | Host задаёт фиксированный allowlist; ProposalValidator проверяет объявленные инструменты и схемы; gate требует подтверждение, аудит и execution-time permission check. | `testes/llm-tool-request-orchestrator.test.js`; `testes/llm-tool-proposal-validator.test.js`; `testes/llm-tool-approval-gate.test.js`; новый bypass-тест. | covered для mock/model-proposal пути; дополнительно проведён ограниченный локальный smoke test Ollama через application adapter (см. Stage 7 results); write-proposal coverage и remote-provider path не подтверждены. |
| PermissionManager — \`src/security/permission-manager.js\` | Trusted catalogue проверяется при grant, revoke, isAllowed и require; неизвестный ID отклоняется. | \`testes/permission-manager.test.js\`; новый bypass-тест. | covered для каталога и операций разрешений; не устанавливает личность вызывающего. |
| Будущее GUI-подтверждение | Не реализовано. По принятому решению использует ту же модель, что CLI: структурная метка actor + явное подтверждение через approval gate; более сильная проверка личности не заявляется. | Нет — GUI не реализован. | future / gap — модель доверия определена, реализация и тесты отсутствуют; actor не является аутентификацией. |
| Будущие plugin/service entry points | Не реализованы. Базовая модель — структурная метка actor + явное подтверждение через approval gate; OS-level authentication отложена до remote/multi-user сценариев и должна быть отдельно рассмотрена до использования таких границ. | Нет — точки входа не реализованы. | future / gap — нет реализации и тестового покрытия; требуется отдельный review до добавления или расширения доступа. |

| Будущие поверхности: Electron, web, Discord и voice (STT/TTS) | Не реализованы. Будущая voice-поверхность будет клиентом того же runtime: STT передаёт распознанный текст как обычный пользовательский ввод, TTS получает текст ответа для явного озвучивания. Локальные STT/TTS-сервисы обмениваются с runtime только текстом и не получают доступ к stores/registries, PermissionManager или approval gate internals. Любые решения проходят через общий approval path; поверхность не назначает actor. Для remote/multi-user границ требуется отдельный authentication/authorization review. | Нет — клиенты и аудиосервисы не реализованы. | future / gap — нет реализации и тестового покрытия; универсальный client-facing API не заявлен. |

## Будущий Client API и клиенты

| Будущая точка входа | Граница и проверка | Тесты | Статус |
|---|---|---|---|
| Client API — локальный HTTP loopback | Начальный /session/... subset реализован внутри приложения на 127.0.0.1: bootstrap, message, proposals, approve/reject, status, close. Capability-token auth в header; решения проходят через CLI bridge к approval gate. | testes/client-api.test.js; локальные HTTP проверки зафиксированы в Client API local verification report. | implemented — только initial subset; full /api/v1, SSE, idempotency, cancel, history pagination, browser CSRF/session controls и standalone Host остаются gap. |
| Web UI — локальный статический клиент | HTML/JS/CSS обслуживаются тем же loopback server; использует /session/... и тот же approval gate; bearer и CSRF только в памяти/headers. | testes/client-api.test.js: static assets, CSP, Origin/CSRF, loopback bind. | implemented — минимальная loopback UI; полный protocol и Implementation Gate не закрыты. |
| Будущие Client API-клиенты: TUI adapter, web, Electron, Android | В целевой архитектуре используют только ограниченный Client API; не вызывают внутренние объекты и не назначают actor. Web — первая общая browser UI для PC/Android, только same-device loopback; PC loopback не открывает доступ отдельному Android-устройству. Browser origin/CSRF/session controls обязательны до реализации. | Нет — адаптеры и поверхности не реализованы. | future / gap — CLI/TUI ещё не переведён на Client API; web server/UI и Android local host не реализованы. Remote/LAN запрещён; OS auth, vault и TLS отсутствуют. |

## Будущие голосовые и тактильные точки входа

Голосовые и тактильные поверхности остаются будущими точками входа без реализации и тестового покрытия. Проектный ADR [STT/TTS](../Audio/Ru_AUDIO_STT_TTS_DESIGN.md) определяет распознавание и синтез речи как независимые необязательные локальные сервисы: оба по умолчанию выключены, каждый включается и отключается отдельно и требует явного действия пользователя. STT передаёт в runtime только недоверенный текст пользовательского ввода; TTS получает только текст ответа, который пользователь явно запросил озвучить. Аудиосервисы не получают MemoryStore, ActionRegistry, PermissionManager или внутренние объекты approval gate. Голосовые решения должны идти через тот же runtime и approval path; обход gate запрещён. Голосовое подтверждение не реализовано и слабее typed ID; этот inventory не заявляет голосовое покрытие или готовность. Вибрация/код Морзе и поддержка Брайля также не реализованы. Брайль — тактильные точки, а не вибрация.

## Будущие поверхности

Первая общая browser-поверхность теперь имеет минимальную статическую реализацию для PC browser: UI обслуживается Client API server на том же loopback origin и использует начальный /session/... subset. Доступ с Android к PC loopback-службе не предполагается; Android local host остаётся будущей работой. См. [ADR web-поверхности](../Architecture/Ru_WEB_SURFACE_DESIGN.md).

**Desktop decision — Electron (future / gap):** Electron выбран вместо Tauri для первой настольной поверхности из-за более однородной Chromium/Web-аудиоосновы для будущих `getUserMedia` и Web Speech API. Это только решение о платформе: desktop app, renderer, preload, IPC и подключение к Client API не реализованы. Electron должен использовать только ограниченный Client API; renderer не получает внутренние runtime-объекты или секреты. Будущая реализация требует `contextIsolation`, renderer sandbox, `nodeIntegration: false`, узкого allowlisted preload/IPC, проверки sender/origin и ограничений payload. Микрофон — только по явному действию; постоянное прослушивание не допускается. STT/TTS остаются отдельными локальными сервисами Stage 10, который не завершён. Голосовое подтверждение не реализовано и не должно обходить общий approval gate. Actor остаётся структурной меткой, не аутентификацией.

CLI/TUI остаётся существующей реализованной terminal surface и пока работает через текущую in-process интеграцию команд и CLI approval bridge; она ещё не использует Client API. В целевой архитектуре будущий TUI adapter, web, Electron и Android взаимодействуют с runtime только через ограниченный Client API. Минимальная Web UI реализована; Electron, Android и Client API-backed TUI adapter остаются будущей работой. Discord и voice остаются отдельными будущими entry points. Ни одна поверхность не получает прямого доступа к MemoryStore, ActionRegistry, PermissionManager или approval gate internals. Для remote/multi-user границ требуется отдельный review и выполнение отложенных мер безопасности.

## Итоги покрытия

- Текущие CLI и in-process реестры имеют тесты на отказ при отсутствии объявленного разрешения.
- Путь предложения модели проверяется на фиксированный allowlist, схему, подтверждение, replay, конкуренцию и обязательный аудит.
- Actor \`user\` не является доказательством личности; прямой доступ к внутренним объектам остаётся доверенным host API.
- CLI approval bridge не является GUI и не выполняет OS-level authentication. Для будущего GUI зафиксирована та же модель подтверждения, что и для CLI; реализации и тестового покрытия пока нет.
- Тесты не доказывают безопасность будущих UI, plugin или service entry points; таких точек входа пока нет.

Согласованный объём hardening Stage 4 закрыт. Отложенные GUI, OS-level authentication, secret vault и plugin/service authentication не реализованы и не входят в этот scope.


## Реализованная approval policy и границы покрытия

Read-only approval policy реализована внутри существующей runtime/approval boundary и не создаёт новую точку входа. Политику заранее задаёт человек в доверенной конфигурации; по умолчанию она выключена и ограничена закрытым allowlist read-only действий. Host-код проверяет политику внутри approval gate и записывает отдельное audit-событие для policy-approved действий. Orchestrator ограничивает автоматическую цепочку восемью последовательными раундами; после лимита предложения возвращаются к явному подтверждению человека. Write, delete и external/side-effecting действия всегда требуют явного подтверждения. Пользовательские поверхности и модель не выбирают и не изменяют политику. Policy UI, per-surface policy, уведомления и time-bounded policy остаются нереализованными; это не расширяет инвентаризацию точек входа или тестовое покрытие.