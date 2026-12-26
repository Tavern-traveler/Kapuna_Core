## 2026-12-26 — Web UI manual browser smoke test completed

The user completed a manual browser check from Windows/PowerShell against the local Host at `127.0.0.1:3210`, after fast-forwarding the checkout to HEAD `3fd8427f6ee784d51960fb8e9081f5fd2bf0bd88`.

- Static page load and bootstrap of a new temporary session: PASS; the UI showed connection to the local Host and session/conversation expiry data.
- Manual status refresh: PASS.
- UTF-8 counter: the sample `Привет, Карина! ❄️` was displayed as 26 bytes.
- Send guard: at 27048/16384 bytes, the Send button was disabled. The text area itself does not truncate input; the send action is guarded.
- Sending an ordinary message with the committed LLM configuration disabled: the Host returned the expected `LLM_DISABLED`; no real model was called.
- Session close: PASS; the UI showed “Session closed on Host”, and actions requiring an active session became unavailable.
- Reconnect: PASS; the active “Retry connection” control created a new temporary session and the UI returned to “Connected to local Host”.
- Proposal-list refresh after reconnect: PASS; the list correctly displayed “No pending proposals”. No artificial proposals were created.

The listed local smoke scope is complete. This does not test a real LLM, approve/reject with a live proposal, every HTTP error/boundary, or the full Client API. No endpoints were expanded, and the Runtime Host / Client API Implementation Gate is not closed. Electron and the Client API follow-up were not started as part of this smoke test; the Implementation Gate remains **NOT PASSED**.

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

## 2026-12-26 — Client API source review and CI #1023

## 2026-12-26 — Web UI base-scope CI verification

The base loopback Web UI enhancements are present in `src/client-api/web/` and remain limited to the existing `/session/...` subset. Exact HEAD `0e9370d6cf7f3f10df1ea705df83a9c19c7de7be` passed GitHub Actions [Tests #1043](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51925737795), Run ID `51925737795`: Windows **793/793**, Ubuntu **793/793**, 0 failures and 0 skipped on each platform; Lab token-ID parity **343/343** on both. Windows memory-storage replacement passed; the Windows-only step was skipped on Ubuntu as expected.

The UI work includes explicit reconnect, manual status refresh, 16 KiB UTF-8 input guard, duplicate proposal-decision click protection, same-origin requests, and safer error states. The real-browser smoke check is still pending. Full `/api/v1/conversations/...`, SSE, idempotency, history pagination, request resources/cancellation, standalone Runtime Host, Electron, and Android remain outside this UI stage. The Client API stage follows Web UI acceptance; Implementation Gate remains NOT PASSED.


## 2026-12-26 — Client API initial subset verified; full surface track remains open

Stage 7 is closed only within the agreed local Ollama/application-adapter scope. The initial Host-owned Client API /session/... subset is implemented inside the existing application process and has passed local real-model message/proposal/approval/rejection and selected HTTP boundary checks. Source HEAD 0571dec20b6d7ae96f14f09a3e9facadaee67de1 passed GitHub Actions #1023 on Windows and Ubuntu; the local full suite passed 791/791 and the Client API suite 15/15.

This does not close the Runtime Host / Client API Implementation Gate. The full /api/v1/conversations/... protocol, SSE/reconnect, idempotency, complete LIF/CAP/LCK acceptance, standalone Host lifecycle/lock/recovery, Web UI, and Electron remain open. The 10/min message rate and several HTTP boundary limits remain untested; an HTTP 502 remains unexplained; the continuation-with-new-proposals concern remains an unconfirmed source-review candidate. The committed LLM configuration remains disabled. Earlier roadmap records are retained.

The exact source HEAD `0571dec20b6d7ae96f14f09a3e9facadaee67de1` on `main` was reviewed. The temporary external profile was locally verified: Ollama enabled, model `ministral-3:3b`, base URL `http://127.0.0.1:11434`, timeout 120000 ms, 6000-character input/output limits, and 512 max output tokens. The committed `config/llm.json` was unchanged.

Client API uses `ClientApiConversationService → LLMToolRequestOrchestrator → LLMClient → Ollama provider`; CLI `диалог` uses a separate conversation-session path. `runtime-context.js` supplies provider/model metadata and tool-calling capability. `context-manager.js` validates limits without rewriting messages. No programmatic substitution of “Недоступно данные для ответа” was found in the reviewed path: the orchestrator passes through `response.result.content`, and the Ollama provider passes through `body.message.content`. The raw Ollama response for the problematic request was not saved, so the phrase's origin remains undetermined.

An unconfirmed source-review candidate was found in continuation flow: after approve/reject, continuation may return new `result.proposals` that the reviewed path does not add to the session proposal collection. Current `testes/client-api.test.js` does not test continuation returning new proposals. This is not a reproduced runtime failure; a dedicated regression test and controlled live probe are required. No fix was made.

GitHub Actions [Tests #1023](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51914654538), Run ID `51914654538`, verified exact HEAD `0571dec20b6d7ae96f14f09a3e9facadaee67de1`: Windows and Ubuntu Node.js 22 jobs succeeded; Run tests and the 343-case Tekken token-ID diagnostic passed on both platforms; Windows memory-storage replacement passed and its Windows-only step was skipped on Ubuntu. This is CI for the exact source HEAD, not full Client API acceptance or CI for the new documentation commit.

Open items include raw response capture, continuation regression, live 10/min message rate, header/URL/JSON-depth/response-byte limits, the full `/api/v1/conversations/...` protocol, SSE/reconnect, idempotency, complete Host lock/recovery, LIF/CAP/LCK acceptance, and Web/Electron. One HTTP 502 `REQUEST_FAILED` remains unexplained. **The Implementation Gate remains NOT PASSED.**

## 2026-12-26 — Повторный source review Client API и CI #1023

Проверен точный исходный HEAD `0571dec20b6d7ae96f14f09a3e9facadaee67de1` ветки `main`. Временный профиль вне репозитория локально подтверждён: Ollama включён, модель `ministral-3:3b`, base URL `http://127.0.0.1:11434`, timeout 120000 ms, input/output limits 6000 chars, max output 512 tokens; постоянный `config/llm.json` не менялся.

Client API использует цепочку `ClientApiConversationService → LLMToolRequestOrchestrator → LLMClient → Ollama provider`; CLI-команда `диалог` использует отдельный conversation-session path. `runtime-context.js` передаёт metadata провайдера/модели и tool-calling capability. `context-manager.js` проверяет лимиты, не переписывая сообщения. В просмотренной цепочке не найдена программная подстановка фразы «Недоступно данные для ответа»: orchestrator передаёт `response.result.content`, а Ollama provider — `body.message.content`. Raw Ollama response проблемного запроса не сохранён, поэтому источник фразы не установлен.

Обнаружен неподтверждённый source-review candidate в continuation flow: после approve/reject continuation может вернуть новые `result.proposals`, которые, по просмотренному пути, не добавляются в коллекцию proposals сессии. Текущие `testes/client-api.test.js` не проверяют continuation с новыми proposals. Это не воспроизведённый runtime failure; нужны отдельный regression test и контролируемый live probe. Исправление не выполнялось.

GitHub Actions [Tests #1023](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51914654538), Run ID `51914654538`, проверил точный HEAD `0571dec20b6d7ae96f14f09a3e9facadaee67de1`: Windows и Ubuntu Node.js 22 jobs завершились success; Run tests и Tekken token-ID diagnostic 343-case прошли на обеих платформах; Windows memory-storage replacement прошла, Windows-only шаг пропущен на Ubuntu. Это CI точного исходного HEAD, не приёмка полного Client API и не CI нового документационного коммита.

Открыты raw response capture, continuation regression, live message-rate 10/min, header/URL/JSON-depth/response-byte limits, полный `/api/v1/conversations/...`, SSE/reconnect, idempotency, полный Host lock/recovery, LIF/CAP/LCK acceptance и Web/Electron. Один HTTP 502 `REQUEST_FAILED` остаётся необъяснённым. **Implementation Gate остаётся NOT PASSED.**

## 2026-12-26 — CI exact-head confirmation #1014

GitHub Actions [Tests #1014](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51914258111) проверил точный предыдущий HEAD `8e80d6f47ceadb41be9d92f99c46d220272cc698`: workflow success; Node.js 22 jobs Windows/Ubuntu, Run tests и Tekken token-ID diagnostic 343-case прошли на обеих платформах. Windows memory-storage replacement verification прошла; Windows-only шаг пропущен на Ubuntu. Это CI подтверждение документационного checkpoint, а не отдельная приёмка Client API; Implementation Gate остаётся **NOT PASSED**.

## 2026-12-26 — CI exact-head confirmation #1014

GitHub Actions [Tests #1014](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51914258111) verified exact preceding HEAD `8e80d6f47ceadb41be9d92f99c46d220272cc698`: workflow success; Node.js 22 Windows/Ubuntu jobs, Run tests, and the 343-case Tekken token-ID diagnostic passed on both platforms. Windows memory-storage replacement verification passed; the Windows-only step was skipped on Ubuntu. This is CI confirmation of the documentation checkpoint, not separate Client API acceptance; the Implementation Gate remains **NOT PASSED**.

# Karina Hitori / Kapuna_Core — Development Roadmap
# План развития Карины Хитори / Kapuna_Core

Checkpoint / Контрольная точка: 2026-12-26

## 2026-12-26 — minimal loopback Web UI implementation

A minimal static Web UI is implemented in `src/client-api/web/` and served by the existing Client API server on `127.0.0.1:3210`. It uses only the initial `/session/...` subset and forwards proposal decisions through the existing approval gate. The bearer capability and separate CSRF token remain in tab memory; no CORS or remote origin is enabled. Built-in Node tests cover static assets, browser Origin/CSRF checks, and loopback bind refusal. Exact-commit CI is pending; local `npm ci` / `npm test` were not available in the publication environment.

This does not complete the full Client API protocol or Runtime Host Implementation Gate. Electron, Android, OS authentication, vault, TLS, remote/multi-user, voice, policy UI, SSE/reconnect, idempotency, cancellation endpoints, and history pagination remain unimplemented. Stage 4, Stage 5, Stage 7, and Stage 10 statuses are unchanged; the Implementation Gate remains **NOT PASSED**.

## 2026-12-26 — минимальная loopback Web UI

Добавлен минимальный статический Web UI в `src/client-api/web/`; существующий Client API server обслуживает его на `127.0.0.1:3210`. Интерфейс использует только начальный subset `/session/...`, а решения по предложениям передаются через существующий approval gate. Bearer capability и отдельный CSRF token находятся только в памяти вкладки; CORS и внешние origins не включены. Встроенные Node tests проверяют статические файлы, browser Origin/CSRF и отказ от bind на не-loopback адрес. CI точного коммита ожидается; локальные `npm ci` / `npm test` в среде публикации недоступны.

Это не завершает полный Client API protocol и Runtime Host Implementation Gate. Electron, Android, OS authentication, vault, TLS, remote/multi-user, voice, policy UI, SSE/reconnect, idempotency, cancel endpoints и history pagination не реализованы. Статусы Stage 4/5/7/10 не меняются; Implementation Gate остаётся **NOT PASSED**.


## 2026-12-26 — full local test and extended Client API verification

Local Windows PowerShell npm test: **791/791 PASS, 0 failed, 0 cancelled, 0 skipped, 0 todo** (60.966 s); separate Client API suite: **15/15 PASS**. GitHub Actions #1005 verified the preceding exact HEAD 39f3c776a205787db1790c8137b04005ba0768c6: 791/791 on Windows and Ubuntu; Lab token-ID diagnostic 343/343 on both platforms. That CI does not include this documentation update.

Manual checks with temporary ministral-3:3b profile covered message/proposal/approve/reject, two-session isolation, Host/Origin and HTTP 400/401/403/413/415 handling, read-rate/session-capacity/user-text limits, and TTL deadlines. Full protocol and Implementation Gate remain **NOT PASSED**. Live message-rate, header/URL/JSON-depth/response-byte limits, real-time TTL expiry, Host recovery, SSE/idempotency, and Web/Electron remain open. See paired [RU](docs/Ru/Technical/Architecture/Ru_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md) / [EN](docs/En/Technical/Architecture/En_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md) reports.

## 2026-12-26 — полный локальный тестовый прогон и расширенная Client API проверка

Локальный Windows PowerShell npm test: **791/791 PASS, 0 failed, 0 cancelled, 0 skipped, 0 todo** (60.966 s); отдельный Client API suite: **15/15 PASS**. GitHub Actions #1005 проверил предшествующий HEAD 39f3c776a205787db1790c8137b04005ba0768c6: 791/791 на Windows и Ubuntu; Lab token-ID 343/343 на обеих платформах. Этот CI не включает данное обновление документации.

Ручные проверки с временным профилем ministral-3:3b охватили message/proposal/approve/reject, изоляцию двух сессий, Host/Origin и HTTP 400/401/403/413/415, read-rate/session-capacity/user-text limits и TTL deadlines. Полный протокол и Implementation Gate остаются **NOT PASSED**. Live message-rate, header/URL/JSON-depth/response-byte limits, реальное истечение TTL, Host recovery, SSE/idempotency и Web/Electron остаются открытыми. Подробности — в парных RU/EN отчётах.

## 2026-12-26 — local Client API loopback smoke test

The initial Host-owned `/session/...` subset was manually exercised from Windows PowerShell against the local Host on `127.0.0.1:3210`. Bootstrap, proposal/status reads, close, and rejection of a closed session (HTTP 401) passed. With the committed safe LLM configuration disabled, `POST /message` returned HTTP 503 (`LLM_DISABLED` according to the source branch). The selected project model is `ministral-3:3b`, but no real model request was made through Client API in this run. A separate temporary Ollama profile via `--llm-config` remains the next validation step. The full target protocol and Implementation Gate remain incomplete; see the paired [RU](docs/Ru/Technical/Architecture/Ru_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md) / [EN](docs/En/Technical/Architecture/En_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md) report.

## 2026-12-26 — локальная проверка Client API в loopback scope

Начальный Host-owned subset `/session/...` вручную проверен из Windows PowerShell против локального Host на `127.0.0.1:3210`. Bootstrap, чтение proposals/status, close и отказ в доступе к закрытой сессии (HTTP 401) прошли. При выключенной постоянной LLM-конфигурации `POST /message` вернул HTTP 503 (ветка исходного кода — `LLM_DISABLED`). Выбранная модель проекта — `ministral-3:3b`, но реальный запрос к модели через Client API в этом запуске не выполнялся. Следующий шаг — отдельный временный профиль Ollama через `--llm-config`. Полный целевой протокол и Implementation Gate остаются незавершёнными; подробности — в парном [RU](docs/Ru/Technical/Architecture/Ru_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md) / [EN](docs/En/Technical/Architecture/En_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md) отчёте.

## 2026-12-25 — Client API initial implementation (loopback subset)

The initial Host-owned Client API subset is implemented in code: `/session/bootstrap`, `/session/{id}/message`, proposal listing and approve/reject, session status, and close. The HTTP server binds only to `127.0.0.1`; capability tokens are returned at bootstrap and supplied only in headers. DEC-01/02 lifetime, DEC-03/04 resource/rate limits, and DEC-05 history bounds are enforced by the Host-owned service. Approval continues through the existing approval gate; the committed LLM configuration remains disabled and requests fail closed while disabled.

This is **not** the full `/api/v1/conversations/...` protocol. History GET/pagination, request resources/cancellation, SSE, idempotency, Web, Electron, Android, OS authentication, vault, TLS, remote/multi-user, browser Origin/CSRF controls, and policy UI remain unimplemented. The current subset creates one conversation per session; the Host conversation ceiling is 64 while session ceiling is 8. Stages 4/5/7/10 remain unchanged. CI is the verification gate; local npm ci/npm test were not run in this environment.

## 2026-12-25 — exact-head documentation checkpoint #925

GitHub Actions [Tests #925](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51779551171), Run ID `51779551171`, completed successfully on exact HEAD `f1fb6c81541ab4f434e1086483dd232606a56572` on `main`. Node.js 22 Windows and Ubuntu jobs succeeded; the test and 343-case Lab token-ID verification steps passed on both platforms. Windows memory-storage replacement passed; Ubuntu skipped the Windows-only check. No aggregate individual test-case count is claimed. The informational native compatibility-regex diagnostic is not production token-ID parity.

The Runtime Host lifecycle ADR and Client API v1 protocol remain the target architecture. The initial Host-owned loopback `/session/...` subset is implemented; full protocol, Web UI, and Electron remain future work. Stage 4/5/7/10 status is unchanged; safe committed defaults remain disabled.

*The earlier #924 checkpoint immediately below is retained as historical evidence.*



**Latest exact-head CI:** GitHub Actions [Tests #924](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51778977749), Run ID `51778977749`, verified exact HEAD `ac4becf23d2e7d762839fc7e4f7fec61a4336c39` — success. The Node.js 22 jobs on Windows and Ubuntu both succeeded; the available summary does not support an aggregate individual test-case count. This is hosted CI, not a local PowerShell/Ollama run.

**Последняя CI-проверка точного HEAD:** GitHub Actions [Tests #924](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51778977749), Run ID `51778977749`, проверил точный HEAD `ac4becf23d2e7d762839fc7e4f7fec61a4336c39` — success. Jobs Node.js 22 на Windows и Ubuntu завершились успешно; агрегированное количество отдельных тест-кейсов по доступной сводке не заявляется. Это hosted CI, а не локальный запуск PowerShell/Ollama.

## English

### Product vision

Kapuna_Core is intended to become a friendly, modular, privacy-respecting personal assistant that people can run themselves, inspect, adapt, and improve. It should be useful to adults, young people under appropriate safeguards, beginners, older adults, and people who benefit from accessible interaction.

The project is intended to remain free to use and self-host under Apache License 2.0. There must be no mandatory subscription, forced cloud account, artificial feature lock, or undisclosed telemetry in the core. Optional third-party providers, model weights, hosting, and compute resources may have separate licences or costs; these must be disclosed and must never be presented as a mandatory Kapuna_Core payment.

### Core principles

- Keep Kapuna_Core independent from Mukku_Core; do not mix source, configuration, memory, or project history.
- Local-first operation and data minimization. Remote processing must be explicit, documented, and opt-in.
- No real LLM provider or external service is enabled automatically.
- Treat model output and retrieved content as untrusted data.
- Require trusted validation and explicit human approval for consequential actions.
- Preserve author notices, licence obligations, and third-party provenance.
- Document features as implemented, tested, experimental, planned, or unavailable.
- Keep Russian and English documentation semantically equivalent.
- Test safety, accessibility, privacy, and platform-specific behaviour rather than relying on test counts alone.

### Stage 0 — Inventory and baseline audit (completed)

- Initial archive and repository structure were inventoried.
- The initial source test baseline was 408/408.
- Preparation work was published through PR #10 and merged into `main` on 2026-12-20.
- The duplicate repository was not treated as a backup because it had not been populated and verified.
- Runtime memory, logs, local archives, and personal data are not intended for source control.

### Stage 1 — Identity, application lifecycle, and security foundation (completed; 2026-12-22)

Implemented:
- Assistant identity is loaded from configuration.
- Application lifecycle, command handling, logging, action registration, and permission checks have dedicated components and tests.
- ActionRegistry and PermissionManager keep their internal registries private.
- ActionRegistry validates input and rechecks permissions at execution.
- Security audit failures block protected permission changes.

Verification completed:
- The entry-point review covers the current CLI, approval-bridge, and command surfaces. Review every future UI, plugin, service, or other host entry point when it is introduced.
- A string actor label/context is an audit/routing label, not cryptographic authentication or proof of caller identity. The trusted host must establish the principal at the boundary.
- Logger lifecycle: deterministic tests prove pending writes are awaited by flush; Application.stop() awaits logger.flush(); flush failures propagate while the application leaves the stopping state. The logger has no explicit rotate() or close() API; log rotation is not implemented.
- Controlled persistence interruption: a child process exits inside the rename boundary after writing its temporary snapshot. The test verifies that the primary snapshot remains unchanged, the lock belongs to the terminated child, and the orphan temporary file is detectable. It removes the lock only after observing child termination and confirming the recorded PID/host, then reopens MemoryStore, verifies integrity, confirms only committed data is present, performs a new write, and checks that no lock or temporary file remains.
- GitHub Actions [Tests #438](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51130570699) passed on the code/test commit `48cec0783b1769e3581d14b4b9b8a80135c44cd1`: **660/660 on Windows and 660/660 on Ubuntu**, 0 failures and 0 skipped tests.

Operational boundary:
- MemoryStore remains fail-closed for stale/unknown locks. The crash test performs explicit, owner-verified cleanup after the child has exited; it does not claim that MemoryStore automatically removes stale locks.
- The current logger has no rotation or close API. Do not introduce a rotation policy without a separate design decision.

### Stage 2 — Persistent and working memory (completed; 2026-12-23)

Implemented:
- MemoryStore v4 separates modern hash-chain history, preserved legacy history, and baseline state.
- Entry and relation operations, replay, migration, and integrity checks have automated tests.
- Concurrent writers use a lock/revision check; stale writers fail with a conflict instead of silently overwriting newer data.
- Both MemoryStore and WorkingMemoryStore flush completed temporary snapshots with FileHandle.sync() and close the handle before rename.
- Automated tests cover partial temporary writes, sync failures, rename failures, controlled child-process interruption before rename, owner-verified cleanup, restart, and stale-writer conflicts.
- Explicit-path backup validation runs against isolated temporary copies, verifies both stores, and does not modify source backups.
- A safe target-volume Windows verification command and bilingual backup/restore/migration procedures are provided.
- Runtime user memory is kept out of the repository.

Verification:
- GitHub Actions [Tests #51289159765](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51289159765) passed on the exact pre-documentation HEAD `eb2226bf847f9f81fa21c8987ea52e8047456f3c`: **672/672 on Windows and 672/672 on Ubuntu**, 0 failures and 0 skips.
- The Windows CI job's memory-storage replacement check passed. The Ubuntu job does not run this Windows-specific step.
- The user ran `npm run memory:windows:verify` locally on the actual E: volume with Node.js v22.23.4. MemoryStore and WorkingMemoryStore replaced existing files, reopened, and passed integrity checks; no temporary or lock files remained.
- The user ran the six targeted Windows test files: **35/35 passed**, 0 failures and 0 skips. Coverage includes persistence lifecycle, multi-instance conflicts, backup validation, legacy compatibility, relation migration, and v3 baseline recovery.
- Separate manual Windows stale-lock checks passed for both MemoryStore and WorkingMemoryStore. Each returned its store-specific lock timeout, preserved the lock file, and left the memory file unchanged.
- Tekken token-ID parity passed **343/343** on both CI platforms.

Stage 2 is complete for the implemented backup/migration, persistence/recovery, target-volume replacement, concurrency, and stale-lock verification scope.

Remaining operational limitations:
- Never automatically select backups, lock files, or temporary files, and never invent historical events.
- Hash chains detect inconsistencies; they are not a digital signature against an attacker who can rewrite the complete store.
- Do not claim complete power-loss durability: the parent directory is not synchronized after rename; actual power-loss and directory-metadata durability were not tested.

### Stage 3 — Knowledge and retrieval (completed as provenance infrastructure; vetted pilot skeleton only, runtime integration deferred)

Implemented:
- KnowledgeEngine distinguishes confirmed, unverified, and rejected information.
- KnowledgeContextBuilder preserves sources, confidence, and contradictions while enforcing size limits.
- MemoryRecallEngine provides bounded, read-only lexical retrieval.
- The paired Knowledge Provenance Design ADRs document source-string provenance, record timestamps, confidence semantics, and external-source validity/trust gaps. MemoryStore v4 and confidence semantics remain unchanged.
- A separate read-only `src/knowledge/vetted/` pilot skeleton provides local schema-checked loading and bounded lexical retrieval, without network access, embeddings, MemoryStore writes, or action/command integration.
- Its data directory contains only a technical PLACEHOLDER. No real medical content, reviewed source, or approved licence is included. Retrieval is not wired into runtime context; this is not a working first-aid assistant.

Remaining:
- Real records require human review of source authenticity, licence, jurisdiction, freshness, and applicability before inclusion.
- Keep embeddings, external retrieval services, internet access, automatic updates, and runtime integration deferred until separately reviewed and approved.

### Stage 4 — Actions, permissions, and audit (agreed-scope hardening completed; future-component items deferred)

The Stage 4 hardening work is closed within the explicitly agreed scope. This closure records the implemented safeguards and decisions below; it does not claim that future GUI, remote-authentication, vault, or plugin/service components exist.

Implemented and verified within the agreed scope:
- Trust-boundary decision: the local single-user loopback model uses a structural actor label plus explicit human confirmation through the approval gate. An actor label is an audit/routing label, not authentication or proof of caller identity.
- Current entry-point inventory and trust-boundary/approval-policy decisions are documented in the paired security ADRs and inventory.
- Eight bypass regression tests cover actor labels, permission denial, undeclared model tools, missing approval authorization, replay, unknown permission IDs, and audit failure.
- CLI/TUI approval UX provides a numbered pending-proposal list, short index aliases, full UUID confirmation/rejection, and fail-closed handling of invalid, unknown, or expired indices.
- The read-only approval policy is human-set, disabled by default, limited to a closed read-only allowlist, and records policy-approved decisions in the audit path. The orchestrator enforces an eight-round limit; after the limit, proposals return to explicit human confirmation.
- Existing schema validation, exact host-declared tool allowlisting, one-use proposal permits, synchronous pre-execution audit, and execution-time permission checks remain the enforcement boundary.

Deferred until the corresponding future components or scenarios exist:
- **GUI window confirmation:** the TUI confirmation surface exists; a GUI window does not. When a GUI surface is introduced, it will use the same structural actor label plus explicit confirmation through the approval gate as the CLI, not a stronger identity model.
- **OS-level authentication:** deferred until remote or multi-user scenarios introduce multiple human principals or remote providers. The actor label is not authentication.
- **Secret vault:** deferred until remote-provider credentials/secrets become part of the system; it is required before real use of a remote provider.
- **Plugin/service authentication:** deferred until plugin or service entry points exist. Each future entry point must receive a separate authentication/authorization review before access is added or expanded.
- **Bounded Client API / host boundary:** the initial `/session/...` HTTP subset is implemented on loopback `127.0.0.1`; full target protocol and surface adapters remain unimplemented. Remote/multi-user exposure remains deferred until OS-level authentication, a secret vault, TLS, and rate limiting are implemented and reviewed.
- **Local web surface:** the paired web-surface ADR is recorded as the first shared browser UI target for PC and Android. The web server/UI and Android local host are not implemented. Browser access is same-device loopback only; a PC loopback service is not reachable from a separate Android device. Browser origin/CSRF/session protections require a separate implementation specification and review.
- **Electron desktop surface:** the paired Electron ADR selects Electron over Tauri for the first desktop client because its bundled Chromium provides a more predictable foundation for future Web Speech API / `getUserMedia` audio work. Electron remains a client of the bounded Client API, not a second runtime. The app, renderer, preload, IPC, audio controls, STT/TTS, OS authentication, and vault are not implemented.

Continue bypass testing whenever a new entry point or trust boundary is introduced. Keep the committed real-LLM configuration disabled. Stage 4 hardening is completed in the agreed scope only; the future-component items above are not implemented and are not included in this closure.

### Stage 5 — Multi-task planning and sequential execution (agreed initial scope complete; hard in-flight cancellation deferred)

Substeps 1–2 provide CI-verified immutable plan representation and dry-run preview. Substeps 3–4 are implemented: the host-owned `src/planner/plan-executor.js` runs steps strictly sequentially, creates only one proposal for the current step, and waits for a separate explicit CLI confirmation. The CLI approval bridge notifies the executor only after an actual `approveFromCli` or `rejectFromCli` decision; the executor never calls handlers directly, never invokes approve/approvePolicy itself, and does not bypass ActionRegistry, schema validation, permissions, or audit. The next step is prepared only after the previous action succeeds.

Rejection, expiry, audit failure, permission denial, or action failure stops the plan. Earlier successful steps remain in bounded in-memory results, and the final status becomes `partially_completed` when part of the plan has succeeded. There is no parallelism, automatic retry, consequential-action replay, persistence, or automatic MemoryStore/WorkingMemoryStore write. CLI commands are `план просмотр <JSON>`, `план выполнить <JSON>`, `план статус`, and `план отменить`; each action still requires its own `предложения` / `подтвердить <ID>` interaction.

Substep 4 limits: maximum 32 steps and 50,000 serialized plan characters; arguments for one action and the retained result for one step are each limited to 16,000 characters. The default overall deadline is 5 minutes and is checked at safe step boundaries; the existing approval-gate TTL continues to govern a pending approval. Cancellation is supported for a pending proposal and at step boundaries. ActionRegistry does not pass AbortSignal to handlers, so cancellation of an already-running handler and guaranteed termination of its side effects are not claimed. No hard CPU/memory budget is claimed for arbitrary JavaScript handlers.

GitHub Actions [Tests #894](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51581515301), Run ID `51581515301`, verified exact code/test HEAD `23f0efd6ad98a23fe22d4696c088014224a34fdc`: Windows and Ubuntu each passed **757/757 tests**, with 0 failures and 0 skipped; Lab token-ID parity was **343/343** on both platforms. Windows storage replacement passed; Ubuntu skipped only the Windows-specific check. The informational C++ `std::regex` diagnostic remains 308 exact / 35 mismatches with `continue-on-error` and is not production token-ID parity.

**Status:** Stage 5 is complete within the agreed initial scope. Cooperative AbortSignal cancellation for in-flight handlers remains a separate future enhancement and is outside this scope. Stage 4, Stage 6, and Stage 7 are unchanged.

### Stage 6 — Provider-independent LLM boundary (native tool calling and context management implemented; current snapshot locally verified)

Implemented:
- Provider-independent client and private provider registry.
- Request/response validation, timeout, cancellation, and normalized errors.
- Registered Mock, Ollama, and OpenAI-compatible adapters; network providers remain disabled by default.
- Bounded text-only in-memory conversation session.
- Model tool requests are untrusted proposals and are not executed by the LLM client.
- A fixed allowlist binds bounded reads plus `memory.add` and `working-memory.add` to the originating request; every model call becomes an approval-gated proposal.
- Due reminder context is selected by host code through permission-checked `working-memory.list`, not by the model. Only active reminders/promises with `expiresAt <= now` are included; future deadlines are excluded. Selection is sorted by expiry and capped at 10 items/500 characters each. Completed/cancelled records are excluded, and read failure omits the reminder context without breaking dialogue.
- Reminder context is separate from active working memory and remains inside the 12,000-character ContextManager limit. The assistant may announce due reminders but cannot execute or modify them. Reminder creation, modification, and completion remain approval-gated proposals.
- Ollama and OpenAI-compatible adapters transport native tool calls; provider results are returned to the model after every proposal in a batch is resolved.
- CLI status reports configured provider/model and adapter capability without making a network request.
- Default configuration leaves LLM disabled; the user may explicitly select a separate local Ollama profile for experiments. Current diagnostic model: `ministral-3:3b`; Qwen3 is the comparison fallback.

Verification checkpoint:
- Code/test HEAD `aec72e06255acd460b851e917fa2c9a9480f0cce` passed GitHub Actions [Tests #51312463092](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51312463092): **680/680 on Windows and 680/680 on Ubuntu**, with 0 failures and 0 skipped tests; the 343-case Tekken token-ID diagnostic passed 343/343 on both platforms. The user's separate local Windows suite also passed 680/680. Hosted CI and local PowerShell results are distinct.
- The Tokenizer Lab's 343-case token-ID comparison against the active Ollama runner was separately performed by the user and passed 343/343; CI's 343-case diagnostic uses Mistral Common as its reference. These are distinct checks. Production prompt-count calibration remains open (+2 long-System, +7 multi-line-User).

### Stage 7 — Real LLM provider integration (local loopback scope closed; deferred integrations remain)

**Status: CLOSED IN THE AGREED LOCAL LOOPBACK SCOPE (2026-12-26).** This closure covers the controlled local Ollama integration through the CLI/application adapter and associated automated cancellation and approval-lifecycle regression coverage. It is not a benchmark, remote-provider acceptance, or a claim that every future client surface is complete.

The local Ollama 0.32.6 / `ministral-3:3b` smoke test on 2026-12-24 passed: CLI startup, plain dialogue, staged read-only `memory.recall`, explicit one-time approval, rejection without execution, unchanged memory hashes across the recall interval, 1 ms timeout/recovery, and clean shutdown. The memory baseline was captured after plain dialogue; it does not prove pre-/post-dialogue identity. The real model did not produce a write proposal. See [Stage 7 results](docs/En/Technical/LLM/En_STAGE7_SMOKE_TEST_RESULTS.md).

Automated regression coverage:
- GitHub Actions [Tests #921](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51749817495) checked commit `99fbb979c32b72cd2c52f034a1814786049d5f1a`; Windows and Ubuntu Node.js 22 jobs succeeded. Tests cover active CLI Ctrl+C cancellation through AbortSignal without CLI shutdown, idle Ctrl+C shutdown, signal forwarding through dialogue/tools/screen flows, and HTTP adapter AbortSignal forwarding with `ABORTED` mapping.
- Approval-lifecycle tests for `memory.add` and `working-memory.add` cover staging without a write, exactly one write after explicit approval, and rejection without a write. These use controlled test providers; the local Ollama smoke test did not demonstrate a real-model write proposal. CI #921 explicitly reports the `working-memory.add` lifecycle coverage.
- HTTP cancellation tests establish client-side AbortSignal propagation/handling. They do **not** establish termination of computation already running inside Ollama or another provider.
- CI #988/#989 repository checkpoints passed on Windows and Ubuntu with **776/776** tests and Lab token-ID diagnostics **343/343**. The Lab result is separate from production token-ID parity and is not evidence of universal prompt parity.

**Closed items in this scope:** local Ollama loopback startup and dialogue; read-only proposal staging/approval/rejection; memory integrity check across the read-only recall interval; timeout and CLI recovery; clean shutdown; automated CLI Ctrl+C cancellation and HTTP abort handling; automated approval lifecycle for `memory.add` and `working-memory.add`.

**Deferred / not established:**
- Production token-ID parity is **not proven**. Production prompt counts match only four fixtures (**29, 25, 204, 113**); Lab **343/343** is separate evidence. Decide separately whether production token-ID parity is a mandatory gate.
- Universal prompt parity is **not claimed**.
- Remote provider integration and its security/privacy/licence/cost review are deferred; no remote provider was tested.
- GUI confirmation was not tested.
- Secret vault, OS-level authentication, and plugin/service authentication are not implemented.
- Actor is an audit/routing label, **not authentication**.
- A real Ollama-generated write proposal was not observed; write lifecycle coverage is from controlled test providers.
- Server-side termination of provider computation after abort is not proven.

The committed `config/llm.json` remains `enabled: false`; the approval policy remains disabled with an empty allowlist. This Stage 7 closure does not change Stage 4, Stage 5, or Stage 10 status, and does not claim those stages complete.

#### Tokenizer/context calibration track

The production prompt-count fix was verified against four controlled fixtures: **29, 25, 204, and 113**. This closes the measured count differences for those fixtures only. It does not prove universal prompt parity or production token-ID parity. The Tokenizer Lab's **343/343** exact token-ID comparison against the active Ollama 0.32.6 runner is a separate lab result, not production token-ID evidence. See `Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md`.

Provider adapters must not gain direct access to core memory, permissions, or action internals. External requests must disclose the data being sent. A local provider path should remain possible where hardware and model licences permit.

### Cross-cutting architecture track — Runtime Host and client surfaces (initial loopback subset implemented; live LLM path manually verified)

The paired Runtime Host lifecycle ADR and Client API v1 protocol specification are recorded. The initial Host-owned `/session/...` Client API subset is implemented on loopback `127.0.0.1`; it is not the full `/api/v1/conversations/...` protocol. On 2026-12-26, a manual integration check using a temporary external Ollama profile and `ministral-3:3b` confirmed a Russian-language Client API message response, generation of a read-only `memory.recall` proposal, and successful HTTP approval through the existing Gate. The subsequent model response reported no matching memory records; the raw tool payload was not separately captured. An earlier HTTP 502 in the same test series remains unexplained. The committed LLM configuration was not changed. Runtime Host lifecycle/recovery, full protocol resources, comprehensive security and LIF/CAP/LCK evidence, Web UI, and Electron client remain open. The Implementation Gate remains NOT PASSED; this track does not change Stage 4, Stage 5, Stage 7, or Stage 10 status.


### Stage 8 — Text creation and creative assistance (future optional module)

Explore writing, poetry, stories, rewriting, translation, brainstorming, and structured drafting. The module should distinguish user-provided material from generated suggestions, respect copyright and model terms, support content controls, and avoid claiming that generated work is automatically free of third-party rights.

### Stage 9 — Image generation and understanding (Vision service implemented; live verification and generation remain future)

Implemented initial image understanding: an independent local Vision service can analyze one-shot Windows desktop screenshots and pass an untrusted text description to any active chat LLM. The Vision model is configured separately from the chat provider; capture is permission-gated, user-initiated, temporary, and does not control mouse or keyboard.

Remaining: evaluate broader image uploads and local/external image models separately; image generation is not implemented. Document model licences, hardware needs, input/output privacy, safety controls, provenance, and restrictions involving real people, minors, and copyrighted material. Image features must remain independently optional and disableable.

### Stage 10 — Audio and speech (future optional module)

The Stage 10 STT/TTS design ADR is recorded in [the paired audio design documents](docs/En/Technical/Audio/En_AUDIO_STT_TTS_DESIGN.md). The repository now contains isolated STT/TTS placeholder contracts and skeleton modules with tests; both audio features remain disabled by default, and the audio template is not loaded automatically. These placeholders are not working speech services: STT accepts placeholder descriptors only and fails closed on real audio bytes; TTS returns a placeholder descriptor with `audio: null`. Real STT/TTS services, microphone/audio capture, audio processing, speech synthesis, a voice surface or voice confirmation, and runtime integration are **not implemented**. Stage 10 is **not complete**; real implementation is deferred to a separate, explicitly agreed step. Broader audio generation remains outside this ADR.

### Stage 11 — Video (future optional module)

Treat video understanding and generation as resource-intensive, separately licensed capabilities. Require clear disclosure of source material, processing location, resource use, and synthetic-media status. Add safeguards against deceptive impersonation and non-consensual content.

### Stage 12 — Learning, accessibility, and supportive interaction (future design and evaluation)

Potential directions:
- a learning mode that explains steps and encourages understanding rather than merely doing homework for a student;
- age-appropriate language and guardian/teacher-supervised controls for younger users;
- accessible text size, contrast, speech options, simple navigation, and repeatable instructions;
- a respectful, easy-to-use mode for older adults, including veterans;
- clear uncertainty, source checking, and referral to trusted human or official services for medical, legal, financial, benefits, and emergency matters.

No child-facing mode may be described as suitable for unsupervised use until a dedicated safety, privacy, and age-appropriateness review has been completed. Do not impersonate a relative, veteran, teacher, clinician, or public official.

### Stage 13 — Public release and community governance (ongoing preparation)

Before making the repository public or publishing a stable release:
- review all branches, tags, and reachable Git history for secrets, personal data, private archives, and material that should not be public;
- verify all licences and provenance, including transitive dependencies and model assets;
- ensure security reporting and moderation processes are workable;
- verify documentation links, bilingual parity, installation instructions, and supported platforms;
- run CI on the exact commit intended for publication;
- keep a clear changelog and release notes.

**Progress checkpoint — 2026-12-25:** the read-only public-preparation audit items F-01–F-06 have been documented as closed with accepted risks. This does not authorize a public release or complete Stage 13. Recorded limitations include historical absolute paths in Git history, no tags at scan time (rescan if tags are created), pattern scanning that cannot prove the absence of unknown secret formats, and a top-30 blob sample rather than a byte-for-byte review of all history. Exact findings and scope remain in the paired checkpoint manifests and changelog.

The current Apache 2.0 licence permits broad reuse and redistribution subject to its terms, but does not require downstream forks to publish their changes. Do not change the project's licence without a separate, explicit decision.

## Русский

### Видение продукта

Kapuna_Core задуман как доброжелательный, модульный и уважающий конфиденциальность персональный помощник, который люди смогут самостоятельно развёртывать, изучать, настраивать и улучшать. Он должен быть полезен взрослым, молодым пользователям при наличии соответствующих мер защиты, новичкам, пожилым людям и тем, кому необходим доступный интерфейс.

Проект предполагается сохранять бесплатным для использования и самостоятельного развёртывания на условиях Apache License 2.0. В ядре не должно быть обязательной подписки, принудительного облачного аккаунта, искусственных блокировок функций или нераскрытой телеметрии. У сторонних провайдеров, весов моделей, хостинга и вычислительных ресурсов могут быть отдельные лицензии и расходы; их необходимо раскрывать и никогда не выдавать за обязательную оплату Kapuna_Core.

### Основные принципы

- Сохранять независимость Kapuna_Core от Mukku_Core; не смешивать исходный код, конфигурацию, память и историю проектов.
- Предпочитать локальную работу и минимизацию данных. Внешняя обработка должна быть явной, документированной и включаться по желанию пользователя.
- Не включать автоматически реальные LLM-провайдеры и внешние сервисы.
- Считать ответы модели и полученные сведения недоверенными данными.
- Для значимых действий требовать доверенную проверку и явное подтверждение человека.
- Сохранять уведомления об авторстве, лицензионные обязательства и сведения о происхождении сторонних компонентов.
- Разделять реализованные, проверенные, экспериментальные, планируемые и недоступные функции.
- Поддерживать смысловую равнозначность русской и английской документации.
- Проверять безопасность, доступность, конфиденциальность и особенности платформ, а не ориентироваться только на число тестов.

### Этап 0 — Инвентаризация и исходный аудит (выполнен)

- Проведена инвентаризация исходного архива и структуры репозитория.
- Исходный набор тестов проекта составлял 408/408.
- Подготовительная работа была опубликована через PR №10 и слита в `main` 2026-12-20.
- Дублирующий репозиторий не считался резервной копией, поскольку он не был заполнен и проверен.
- Рабочая память, журналы, локальные архивы и личные данные не должны попадать в систему контроля версий.

### Этап 1 — Идентичность, жизненный цикл приложения и основа безопасности (завершён; 2026-12-22)

Реализовано:
- Идентичность помощника загружается из конфигурации.
- Жизненный цикл приложения, обработка команд, журналирование, регистрация действий и проверка разрешений вынесены в отдельные компоненты и тесты.
- ActionRegistry и PermissionManager хранят внутренние реестры в приватных полях.
- ActionRegistry проверяет входные данные и повторно проверяет разрешения при выполнении.
- Ошибки аудита блокируют защищённые изменения разрешений.

Завершённые проверки:
- Проверка точек входа охватывает текущие CLI, approval-bridge и command surfaces. Каждую будущую UI, plugin, service или другую точку входа host необходимо проверять при её добавлении.
- Строковый actor label/context — это метка аудита/маршрутизации, а не криптографическая аутентификация и не доказательство личности вызывающего. Доверенный host обязан установить субъекта на внешней границе.
- Жизненный цикл logger: детерминированные тесты подтверждают ожидание незавершённых записей методом flush; Application.stop() ожидает logger.flush(); ошибки flush передаются вызывающему, а приложение выходит из состояния stopping. У logger нет явных API rotate() или close(); ротация журналов не реализована.
- Контролируемое прерывание сохранения: дочерний процесс завершается внутри границы rename после записи временного снимка. Тест подтверждает неизменность основного снимка, принадлежность блокировки завершившемуся дочернему процессу и обнаружение оставшегося временного файла. Блокировка удаляется только после подтверждения завершения процесса и сверки записанных PID/host. Затем MemoryStore открывается заново, проверяется целостность, подтверждается наличие только зафиксированных данных, выполняется новая запись и проверяется отсутствие блокировки и временных файлов.
- GitHub Actions [Tests #438](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51130570699) успешно прошёл на коммите кода и тестов `48cec0783b1769e3581d14b4b9b8a80135c44cd1`: **660/660 на Windows и 660/660 на Ubuntu**, 0 ошибок и 0 пропусков.

Эксплуатационные ограничения:
- MemoryStore сохраняет fail-closed поведение для устаревших и неизвестных блокировок. Crash-тест выполняет явную очистку после подтверждения завершения и владельца процесса; автоматическое удаление stale lock самим MemoryStore не заявляется.
- У logger нет API ротации или закрытия. Не вводить политику ротации без отдельного архитектурного решения.

### Этап 2 — Постоянная и рабочая память (завершён; 2026-12-23)

Реализовано:
- MemoryStore v4 разделяет современную историю с hash-chain, сохранённую legacy-историю и baseline.
- Операции с записями и отношениями, воспроизведение, миграция и проверки целостности покрыты автоматическими тестами.
- Параллельные записи используют блокировку и проверку ревизии; устаревший экземпляр получает конфликт вместо молчаливой перезаписи новых данных.
- Оба хранилища — MemoryStore и WorkingMemoryStore — синхронизируют готовые временные снимки через FileHandle.sync() и закрывают handle до rename.
- Автоматические тесты проверяют частичную запись временного файла, ошибки sync и rename, контролируемое прерывание дочернего процесса до rename, проверку владельца блокировки и восстановление после перезапуска.
- Проверка резервных копий с явно заданными путями работает на изолированных временных копиях, проверяет оба хранилища и не изменяет исходные файлы.
- Добавлена безопасная команда проверки на целевом Windows-томе и двуязычные процедуры резервного копирования, проверки, восстановления и миграции.
- Личные рабочие данные памяти не включаются в репозиторий.

Проверка:
- GitHub Actions [Tests #51289159765](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51289159765) прошёл на точном HEAD до этого документационного обновления `eb2226bf847f9f81fa21c8987ea52e8047456f3c`: **672/672 на Windows и 672/672 на Ubuntu**, 0 ошибок и 0 пропусков.
- Windows job CI прошёл отдельную проверку замены файлов памяти. Ubuntu job не запускает этот Windows-специфичный шаг.
- Пользователь выполнил `npm run memory:windows:verify` локально на фактическом томе E: под Node.js v22.23.4. MemoryStore и WorkingMemoryStore заменили существующие файлы, переоткрылись и прошли проверку целостности; временные и lock-файлы не остались.
- Пользователь запустил шесть целевых Windows test-файлов: **35/35 пройдено**, 0 ошибок и 0 пропусков. Покрыты persistence lifecycle, multi-instance conflicts, backup validation, legacy compatibility, relation migration и v3 baseline recovery.
- Отдельные ручные Windows-проверки stale-lock прошли для MemoryStore и WorkingMemoryStore. Каждое хранилище вернуло собственную ошибку тайм-аута блокировки, сохранило lock-файл и не изменило файл памяти.
- Совпадение token ID Tekken — **343/343** на обеих CI-платформах.

Этап 2 завершён в пределах реализованного и проверенного объёма: backup/migration, persistence/recovery, замена файлов на целевом томе, конкурентный доступ и защита от stale-lock.

Оставшиеся эксплуатационные ограничения:
- Не выбирать резервные копии, lock-файлы или временные файлы автоматически и никогда не создавать исторические события задним числом.
- Hash-chain помогает обнаруживать несоответствия, но не является цифровой подписью против злоумышленника, способного переписать всё хранилище.
- Не заявлять полную устойчивость при потере питания: родительский каталог после rename не синхронизируется; реальная потеря питания и сохранность метаданных каталога не проверялись.

### Этап 3 — Знания и поиск (завершён как инфраструктура provenance; только пилотный скелет vetted, runtime-интеграция отложена)

Реализовано:
- KnowledgeEngine различает подтверждённые, неподтверждённые и отклонённые сведения.
- KnowledgeContextBuilder сохраняет источники, уровень уверенности и противоречия, ограничивая размер результата.
- MemoryRecallEngine выполняет ограниченный лексический поиск только для чтения.
- Парные ADR Knowledge Provenance Design описывают строковый source, временные метки записей, семантику confidence и пробелы в проверке актуальности/доверия внешних источников. Схема MemoryStore v4 и семантика confidence не изменены.
- Добавлен отдельный read-only пилотный скелет `src/knowledge/vetted/`: локальная загрузка с проверкой схемы и ограниченный лексический retrieval без сети, embeddings, записи в MemoryStore и интеграции с actions/commands.
- В каталоге данных находится только технический PLACEHOLDER. Реального медицинского текста, проверенных источников и одобренных лицензий нет. Retrieval не подключён к runtime-контексту; это не работающий помощник по первой помощи.

Остаётся:
- Реальные записи допускаются только после человеческой проверки подлинности источника, лицензии, юрисдикции, актуальности и применимости.
- Embeddings, внешние сервисы поиска, интернет, автоматические обновления и runtime-интеграция остаются отложенными до отдельной проверки и согласования.

### Этап 4 — Действия, разрешения и аудит (hardening в согласованном объёме завершён; вопросы будущих компонентов отложены)

Работы по hardening Stage 4 закрыты в пределах отдельно согласованного объёма. Эта запись фиксирует реализованные меры и принятые решения, но не означает, что будущие GUI, удалённая аутентификация, хранилище секретов или plugin/service-компоненты уже существуют.

Реализовано и проверено в согласованном объёме:
- Решение о границе доверия: локальная однопользовательская loopback-модель использует структурную метку actor и явное подтверждение человека через approval gate. Метка actor служит для аудита и маршрутизации, но не является аутентификацией или доказательством личности вызывающей стороны.
- Документированы текущие точки входа, граница доверия и решения по approval policy в парных security ADR и inventory.
- Восемь bypass regression-тестов охватывают actor-метки, отказ по разрешению, необъявленные model tools, отсутствие approval authorization, replay, неизвестные permission ID и ошибку аудита.
- CLI/TUI-подтверждение показывает нумерованный список ожидающих предложений, короткие псевдонимы по индексу, подтверждение/отклонение по полному UUID и fail-closed обработку неверных, неизвестных или истёкших индексов.
- Политика read-only approval задаётся человеком, по умолчанию выключена, ограничена закрытым allowlist read-only действий и записывает одобренные политикой решения в audit path. Orchestrator ограничивает автоматическую последовательность восемью раундами; после достижения лимита предложения возвращаются на явное подтверждение человека.
- Существующие проверки схем, точный allowlist инструментов от host, одноразовые permits для предложений, синхронный аудит до выполнения и повторная проверка разрешений при исполнении остаются границей enforcement.

Отложено до появления соответствующих будущих компонентов или сценариев:
- **Подтверждение в GUI-окне:** TUI-подтверждение реализовано, GUI-окно — нет. После появления GUI оно будет использовать ту же модель, что и CLI: структурная метка actor плюс явное подтверждение через approval gate, без заявления более сильной проверки личности.
- **OS-level authentication:** отложена до появления удалённых или multi-user сценариев с несколькими человеческими principals либо удалёнными провайдерами. Метка actor не является аутентификацией.
- **Secret vault:** отложен до появления в системе credentials/secrets удалённого провайдера; он обязателен до реального использования такого провайдера.
- **Аутентификация plugin/service:** отложена до появления точек входа plugin или service. До добавления или расширения доступа для каждой будущей точки входа потребуется отдельная проверка аутентификации и авторизации.
- **Ограниченный Client API и граница host:** парный ADR записан; сервер API и адаптеры поверхностей не реализованы. Первый целевой вариант — HTTP только на loopback. Remote/multi-user доступ отложен до реализации и отдельной проверки OS-level authentication, secret vault, TLS и rate limiting.
- **Локальная web-поверхность:** парный ADR фиксирует первую общую browser UI для PC и Android; сервер/UI и Android local host не реализованы. Доступ — только same-device loopback; браузер отдельного Android-устройства не подключается к PC loopback-службе.
- **Настольная поверхность Electron:** парный ADR выбирает Electron вместо Tauri для первого desktop-клиента из-за более предсказуемой основы Chromium для будущих Web Speech API / `getUserMedia`. Electron остаётся клиентом ограниченного Client API, а не вторым runtime. Приложение, renderer, preload, IPC, аудиоконтролы и STT/TTS не реализованы.

Продолжать bypass-тестирование при появлении каждой новой точки входа или границы доверия. Закоммиченная конфигурация реальной LLM должна оставаться выключенной. Hardening Stage 4 завершён только в согласованном объёме; перечисленные выше вопросы будущих компонентов не реализованы и в это закрытие не входят.

### Этап 5 — Планирование и последовательное исполнение (согласованный начальный объём завершён; hard in-flight cancellation отложен)

Подэтапы 1–2 предоставляют CI-проверенные неизменяемые представление плана и dry-run preview. Подэтапы 3–4 реализованы: host-owned `src/planner/plan-executor.js` исполняет шаги строго последовательно, создаёт только одно предложение на текущий шаг и ждёт отдельного явного подтверждения через CLI. CLI approval bridge уведомляет executor только после фактического `approveFromCli` или `rejectFromCli`; executor не вызывает handlers напрямую, не вызывает approve/approvePolicy самостоятельно и не обходит ActionRegistry, schema validation, permissions или audit. Следующий шаг подготавливается только после успешного результата предыдущего.

Отказ, expiry, audit failure, permission denial или action failure останавливают план. Успешные предыдущие шаги сохраняются в bounded in-memory results, а итог получает статус `partially_completed`, если часть плана уже завершилась. Параллелизм, автоматические retries, replay consequential actions, persistence и автоматические записи в MemoryStore/WorkingMemoryStore отсутствуют. CLI предоставляет `план просмотр <JSON>`, `план выполнить <JSON>`, `план статус`, `план отменить`; подтверждение каждого действия по-прежнему выполняется отдельно командами `предложения` и `подтвердить <ID>`.

Ограничения подэтапа 4: максимум 32 шага и 50 000 символов сериализованного плана; аргументы одного action и сохраняемый результат одного шага ограничены 16 000 символами. Общий deadline по умолчанию — 5 минут и проверяется на безопасных границах шагов; срок ожидающего approval по-прежнему контролирует существующий TTL approval gate. Отмена поддерживается для ожидающего предложения и на границах шагов. ActionRegistry не передаёт AbortSignal handlers, поэтому отмена уже выполняющегося handler и гарантированное прекращение его побочных эффектов не заявляются. Жёсткие CPU/memory budgets произвольных JS handlers также не заявляются.

GitHub Actions [Tests #894](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51581515301), Run ID `51581515301`, проверил точный code/test HEAD `23f0efd6ad98a23fe22d4696c088014224a34fdc`: Windows и Ubuntu — по **757/757 тестов**, 0 ошибок, 0 пропусков; Lab token-ID parity — **343/343** на обеих платформах. Windows storage replacement прошёл; Ubuntu пропустил только Windows-specific проверку. Информационная C++ `std::regex` диагностика остаётся 308 exact / 35 mismatches с `continue-on-error` и не является production token-ID parity.

**Статус:** Stage 5 завершён в согласованном начальном объёме. Кооперативная AbortSignal cancellation для in-flight handlers остаётся отдельным будущим улучшением и не входит в этот scope. Stage 4, Stage 6 и Stage 7 не изменялись.

### Этап 6 — Независимая от провайдера граница LLM (native tool calling и управление контекстом реализованы; текущий снимок проверен локально)

Реализовано:
- Клиент и приватный реестр провайдеров, независимые от конкретной модели.
- Проверка запросов и ответов, тайм-ауты, отмена и нормализованные ошибки.
- Зарегистрированы адаптеры Mock, Ollama и OpenAI-compatible; сетевые провайдеры по умолчанию выключены.
- Ограниченная текстовая сессия диалога с хранением истории в памяти процесса.
- Запросы инструментов от модели считаются недоверенными предложениями и не выполняются LLM-клиентом.
- Фиксированный allowlist привязывает ограниченные чтения и `memory.add`/`working-memory.add` к исходному запросу; каждый вызов модели становится предложением с обязательным подтверждением.
- Контекст наступивших напоминаний выбирает host-код через permission-checked `working-memory.list`, а не модель. Включаются только активные напоминания/обещания с `expiresAt <= now`; будущие сроки исключаются. Сортировка — по сроку, максимум 10 элементов по 500 символов. Завершённые и отменённые записи исключаются; ошибка чтения не прерывает диалог.
- Напоминания отделены от active working memory и остаются в пределах лимита ContextManager 12 000 символов. Помощник может озвучить напоминание, но не выполнить и не изменить его. Создание, изменение и завершение остаются предложениями с обязательным подтверждением.
- Адаптеры Ollama и OpenAI-compatible передают native tool calls; результаты возвращаются модели после решения по всей партии предложений.
- CLI-статус показывает заданные конфигурацией провайдера/модель и capability адаптера без сетевого запроса.
- По умолчанию LLM отключена; пользователь может явно выбрать отдельный локальный профиль Ollama для экспериментов. Текущая диагностическая модель — `ministral-3:3b`; Qwen3 оставлена резервной для сравнений.

Контрольная проверка:
- Кодовый HEAD `aec72e06255acd460b851e917fa2c9a9480f0cce` прошёл GitHub Actions [Tests #51312463092](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51312463092): **680/680 на Windows и 680/680 на Ubuntu**, 0 ошибок и 0 пропусков; диагностика token ID Tekken прошла 343/343 на обеих платформах. Пользователь отдельно подтвердил локальный Windows-запуск 680/680. CI и локальная проверка — разные результаты.
- Отдельное сравнение лабораторного токенизатора с активным Ollama runner выполнено пользователем: 343/343 exact token-ID matches. CI использует Mistral Common как reference для своего 343-case теста. Калибровка production prompt counter остаётся открытой (+2 для длинного System, +7 для многострочного User).

### Этап 7 — Подключение реального LLM-провайдера (локальный loopback scope закрыт; внешние интеграции отложены)

**Статус: ЗАКРЫТ В СОГЛАСОВАННОМ ЛОКАЛЬНОМ LOOPBACK SCOPE (2026-12-26).** Закрытие охватывает контролируемую интеграцию локального Ollama через CLI/application adapter и связанные автоматизированные регрессионные проверки отмены и lifecycle подтверждения. Это не benchmark, не приёмка удалённого провайдера и не утверждение о готовности всех будущих клиентских поверхностей.

Локальный smoke test Ollama 0.32.6 / `ministral-3:3b` от 24.12.2026 прошёл: запуск CLI, обычный диалог, staged read-only `memory.recall`, явное однократное подтверждение, отклонение без исполнения, неизменность хешей памяти в интервале read-only recall, timeout 1 мс с восстановлением CLI и штатное завершение. Baseline памяти снят после обычного диалога и не доказывает неизменность до/после самого диалога. Реальная модель не сформировала write proposal. См. [результаты Stage 7](docs/Ru/Technical/LLM/Ru_STAGE7_SMOKE_TEST_RESULTS.md).

Автоматизированные регрессионные проверки:
- GitHub Actions [Tests #921](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51749817495) проверил коммит `99fbb979c32b72cd2c52f034a1814786049d5f1a`; задания Node.js 22 на Windows и Ubuntu завершились успешно. Тесты покрывают отмену активной CLI-команды Ctrl+C через AbortSignal без закрытия CLI, idle Ctrl+C для завершения, передачу сигнала через dialogue/tools/screen flow, а также передачу AbortSignal HTTP-адаптерами и отображение `ABORTED`.
- Lifecycle-тесты подтверждения для `memory.add` и `working-memory.add` проверяют staging без записи, ровно одну запись после явного подтверждения и отсутствие записи после отклонения. Эти проверки используют контролируемые тестовые providers; локальный Ollama smoke test не продемонстрировал write proposal от реальной модели. CI #921 отдельно подтверждает покрытие lifecycle `working-memory.add`.
- HTTP cancellation tests подтверждают передачу и клиентскую обработку AbortSignal. Они **не** доказывают остановку вычислений, уже выполняющихся внутри Ollama или другого provider.
- Репозиторные CI-контрольные точки #988/#989 прошли на Windows и Ubuntu: **776/776** тестов и Lab token-ID diagnostics **343/343**. Результат Lab отделён от production token-ID parity и не является доказательством универсальной prompt parity.

**Закрытые пункты в этом scope:** локальный loopback запуск Ollama и диалог; staging/подтверждение/отклонение read-only proposal; проверка целостности памяти в интервале read-only recall; timeout и восстановление CLI; штатное завершение; автоматизированная отмена активной CLI-команды Ctrl+C и обработка HTTP abort; автоматизированный lifecycle подтверждения для `memory.add` и `working-memory.add`.

**Отложено / не подтверждено:**
- Production token-ID parity **не доказана**. Production prompt counts совпадают только на четырёх fixtures (**29, 25, 204, 113**); Lab **343/343** не является production token-ID parity. Отдельно решить, обязательна ли production token-ID parity как самостоятельный gate.
- Универсальная prompt parity **не заявляется**.
- Интеграция remote provider и её security/privacy/licence/cost review отложены; удалённый provider не тестировался.
- GUI confirmation не тестировалось.
- Secret vault, OS-level authentication и plugin/service authentication не реализованы.
- Метка actor — аудит/маршрутизация, **не аутентификация**.
- Write proposal, сформированное реальной Ollama-моделью, не наблюдалось; lifecycle записи проверялся на контролируемых тестовых providers.
- Остановка серверных вычислений provider после abort не доказана.

Закоммиченный `config/llm.json` остаётся `enabled: false`; approval policy остаётся выключенной с пустым allowlist. Это закрытие Stage 7 не меняет статусы Stage 4, Stage 5 или Stage 10 и не объявляет эти этапы завершёнными.

#### Калибровка токенизатора и контекста

Исправление production prompt count проверено на четырёх контролируемых fixtures: **29, 25, 204 и 113**. Это закрывает измеренные расхождения только для этих fixtures. Это не доказывает универсальную prompt parity или production token-ID parity. Лабораторное сравнение Tokenizer Lab **343/343** против активного Ollama 0.32.6 runner — отдельный результат и не является доказательством production token-ID parity. Подробности — `Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md`.

Адаптеры провайдеров не должны получать прямой доступ к внутренним объектам памяти, разрешений или действий. Перед внешними запросами необходимо раскрывать передаваемые данные. По возможности должна сохраняться возможность локального провайдера с учётом оборудования и лицензий моделей.

### Сквозной архитектурный трек — Runtime Host и клиентские поверхности (спецификация записана)

Записаны парные ADR жизненного цикла Runtime Host и спецификация протокола Client API v1. Начальный Host-owned `/session/...` subset реализован только на loopback `127.0.0.1`; полный `/api/v1/conversations/...` protocol не реализован. Runtime Host lifecycle, полные ресурсы протокола, Web UI и Electron app остаются design-only. Этот трек не меняет статусы Stage 4, Stage 5 или Stage 10.

### Этап 8 — Создание текстов и творческая помощь (будущий необязательный модуль)

Исследовать написание текстов, стихов, историй, редактирование, перевод, генерацию идей и структурированных черновиков. Модуль должен различать пользовательский материал и предложения модели, соблюдать авторские права и условия моделей, поддерживать настройки содержания и не обещать, что созданный текст автоматически свободен от прав третьих лиц.

### Этап 9 — Генерация и понимание изображений (Vision реализован частично; расширение и генерация остаются будущими задачами)

Первичное понимание изображений реализовано: независимый локальный Vision-сервис может анализировать однократные снимки рабочего стола Windows и передавать недоверенное текстовое описание активной чат-модели. Модель Vision настраивается отдельно от чат-провайдера; захват требует разрешения, запускается пользователем, использует временный файл и не управляет мышью или клавиатурой.

Осталось отдельно оценить загрузку пользовательских изображений и локальные/внешние модели изображений; генерация изображений ещё не реализована. Необходимо документировать лицензии моделей, требования к оборудованию, конфиденциальность входных и выходных данных, меры безопасности, происхождение материалов и ограничения в отношении реальных людей, несовершеннолетних и материалов, защищённых авторским правом. Возможности работы с изображениями должны оставаться независимыми и отключаемыми.

### Этап 10 — Аудио и речь (будущий необязательный модуль)

Проектный ADR Stage 10 по STT/TTS зафиксирован в [парных документах по аудио](docs/Ru/Technical/Audio/Ru_AUDIO_STT_TTS_DESIGN.md). В репозитории уже есть изолированные placeholder-контракты и skeleton-модули STT/TTS с тестами; обе аудиофункции по умолчанию выключены, шаблон аудиоконфигурации автоматически не загружается. Эти заглушки не являются работающими речевыми сервисами: STT принимает только placeholder-дескрипторы и fail-closed отклоняет реальные аудиобайты; TTS возвращает placeholder-дескриптор с `audio: null`. Реальные STT/TTS-сервисы, захват микрофона/аудио, обработка аудио, синтез речи, голосовая поверхность или голосовое подтверждение и интеграция с runtime **не реализованы**. Stage 10 **не завершён**; реальная реализация отложена до отдельного явно согласованного этапа. Более широкая генерация аудио в этот ADR не входит.

### Этап 11 — Видео (будущий необязательный модуль)

Рассматривать понимание и генерацию видео как ресурсоёмкие возможности с отдельными лицензиями. Требовать ясного раскрытия исходных материалов, места обработки, расхода ресурсов и синтетического характера результата. Предусмотреть защиту от обманной имитации личности и материалов без согласия участников.

### Этап 12 — Обучение, доступность и поддержка пользователей (будущий этап проектирования и оценки)

Возможные направления:
- учебный режим, который объясняет ход решения и помогает понять материал, а не просто выполняет домашнюю работу вместо ученика;
- соответствующий возрасту язык и настройки под присмотром родителей или учителей для младших пользователей;
- доступный размер текста, контрастность, голосовые возможности, простая навигация и повторяемые инструкции;
- уважительный и простой режим для пожилых людей, включая ветеранов;
- ясное обозначение неопределённости, проверка источников и направление к доверенным людям или официальным службам по медицинским, юридическим, финансовым вопросам, льготам и чрезвычайным ситуациям.

Нельзя называть детский режим пригодным для самостоятельного использования, пока не проведена отдельная проверка безопасности, конфиденциальности и соответствия возрасту. Помощник не должен выдавать себя за родственника, ветерана, учителя, медицинского работника или государственного служащего.

### Этап 13 — Публичный выпуск и управление сообществом (подготовка продолжается)

Перед открытием репозитория или публикацией стабильного релиза необходимо:
- проверить все ветки, теги и доступную Git-историю на наличие секретов, личных данных, приватных архивов и материалов, которые не должны публиковаться;
- проверить лицензии и происхождение компонентов, включая транзитивные зависимости и материалы моделей;
- убедиться, что процедуры сообщений об уязвимостях и модерации действительно работают;
- проверить ссылки документации, равнозначность языковых версий, инструкции установки и поддерживаемые платформы;
- запустить CI для точного коммита, предназначенного к публикации;
- поддерживать понятный журнал изменений и заметки к релизам.

**Контрольная точка прогресса — 25.12.2026:** пункты F-01–F-06 read-only аудита подготовки к публичному выпуску документально закрыты с принятыми рисками. Это не разрешение на публичный выпуск и не завершение Stage 13. Зафиксированные ограничения: исторические абсолютные пути в Git-истории; отсутствие тегов на момент сканирования (при создании тегов повторить проверку); pattern scan не доказывает отсутствие неизвестных форматов секретов; top-30 blob review был выборкой, а не побайтной проверкой всей истории. Точные результаты и границы сохранены в парных checkpoint manifests и changelog.

Действующая Apache 2.0 разрешает широкое повторное использование и распространение при соблюдении её условий, но не требует от производных проектов публиковать свои изменения. Не менять лицензию проекта без отдельного явного решения.

## Related documents / Связанные документы

- [Public Project Policy](docs/En/Policies/En_PUBLIC_PROJECT_POLICY.md) / [Политика открытого проекта](docs/Ru/Policies/Ru_PUBLIC_PROJECT_POLICY.md)
- [Public Release Checklist](docs/En/Policies/Releases/En_PUBLIC_RELEASE_CHECKLIST.md) / [Контрольный список публичного выпуска](docs/Ru/Policies/Releases/Ru_PUBLIC_RELEASE_CHECKLIST.md)
- [Accessibility and Assistive Use](docs/En/Guides/En_ACCESSIBILITY_AND_ASSISTIVE_USE.md) / [Доступность и помощь пользователям](docs/Ru/Guides/Ru_ACCESSIBILITY_AND_ASSISTIVE_USE.md)
- [Assistant Behaviour Guidelines](docs/En/Policies/En_ASSISTANT_BEHAVIOUR_GUIDELINES.md) / [Принципы поведения помощника](docs/Ru/Policies/Ru_ASSISTANT_BEHAVIOUR_GUIDELINES.md)
- [Documentation Standard](docs/En/Policies/En_DOCUMENTATION_STANDARD.md) / [Стандарт документации](docs/Ru/Policies/Ru_DOCUMENTATION_STANDARD.md)
- [Safety Notes](SAFETY.md)
- [Getting Started](docs/En/Guides/En_GETTING_STARTED.md) / [Начало работы](docs/Ru/Guides/Ru_GETTING_STARTED.md)
- [Memory Backup, Restore, and Migration](docs/En/Guides/En_MEMORY_BACKUP_RESTORE.md) / [Резервное копирование, восстановление и миграция памяти](docs/Ru/Guides/Ru_MEMORY_BACKUP_RESTORE.md)
