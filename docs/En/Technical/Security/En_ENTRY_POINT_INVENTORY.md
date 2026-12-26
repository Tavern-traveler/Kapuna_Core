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

## 2026-12-26 — CI exact-head confirmation #1044

GitHub Actions [Tests #1044](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51926012647), Run ID `51926012647`, verified exact HEAD `3fd8427f6ee784d51960fb8e9081f5fd2bf0bd88`: success. Windows and Ubuntu: **793/793**, 0 failures, 0 skipped on each platform; Lab token-ID parity **343/343** on both. Windows memory-storage replacement passed; the corresponding Windows-only step was skipped on Ubuntu as expected. This CI verifies the preceding documentation HEAD, not the subsequent documentation-only update.

# Entry-point and security-check inventory

## 2026-12-26 — Web UI base-scope CI verification

The minimal loopback Web UI was expanded and verified by CI #1043 on exact HEAD `0e9370d6cf7f3f10df1ea705df83a9c19c7de7be`: Windows 793/793, Ubuntu 793/793, 0 failures and 0 skips; token-ID parity 343/343 on both platforms. Windows memory-storage replacement passed; the Windows-only step was skipped on Ubuntu as expected. A real-browser smoke check remains pending. The full Client API and Implementation Gate are not complete.

## 2026-12-26 — minimal Web UI added

A minimal static Web UI is implemented in `src/client-api/web/` and served by the same Client API HTTP server on `127.0.0.1:3210`. It is a browser entry point, not a new runtime. The UI calls only the initial `/session/...` subset; the bearer capability and separate CSRF token stay in tab memory and are sent in headers. CORS is not enabled, foreign Origins are rejected, and the bind remains loopback-only. Static-serving and browser-CSRF checks were added to `testes/client-api.test.js`; results await CI for the exact commit.

Electron and the Android local host remain future surfaces. OS auth, vault, TLS, remote/multi-user, voice, policy UI, and the full `/api/v1/conversations/...` protocol are not implemented. Actor is not authentication; the Runtime Host / Client API Implementation Gate remains **NOT PASSED**.




## 2026-12-26 — Client API coverage clarification

The initial Client API /session/... subset is now an existing entry point, not a future/gap: the Host-owned HTTP server runs inside the current application process and listens only on 127.0.0.1. It provides bootstrap, message, proposal list/approve/reject, status, and close. Authorization uses a capability token in a header; this is not OS authentication and does not prove user identity. Proposal decisions are forwarded through the CLI approval bridge to the single approval gate.

Verified coverage includes Host/Origin rejection, body/content-type/JSON validation, query-token rejection, read rate limiting, session capacity, cross-session isolation, and proposal ownership. The full /api/v1 protocol, SSE, idempotency, cancel/request resources, history pagination, standalone Runtime Host, browser CSRF/session controls, Web/Electron/Android, and remote/multi-user remain gaps. The committed LLM configuration remains disabled; the real model was enabled only through a temporary profile outside the repository.

The Client API row in the table below is updated for the implemented initial subset; other future surfaces and API extensions remain gaps. The full Implementation Gate remains NOT PASSED.

## 2026-12-25 — Client API initial implementation

**Implemented:** a Host-owned Client API server bound to IPv4 loopback `127.0.0.1` only, with the initial `/session/...` subset (bootstrap, message, proposal list/approve/reject, status, close). The service exposes bounded DTOs and capability-token authorization; approval is forwarded through the existing CLI bridge to the existing approval gate. The LLM-disabled path fails closed.

**Not implemented:** the full `/api/v1/conversations/...` protocol, history GET/pagination, request resources/cancel, SSE, Web, Electron, Android, OS authentication, vault, TLS, remote/multi-user, browser Origin/CSRF controls, and policy UI. The token is a capability, not authentication. No direct MemoryStore, ActionRegistry, PermissionManager, or approval-gate internals are exposed.

Stage 4/5/10 statuses are unchanged; Stage 7 is closed only within the agreed local Ollama/application-adapter scope. This inventory entry describes only the initial loopback subset.

## 2026-12-25 — v1 status clarification for voice/tactile

Under the [Client Surface Interaction Contract](../Architecture/En_CLIENT_SURFACE_INTERACTION_CONTRACT.md), Voice and tactile surfaces remain future / not in v1. Voice confirmation for consequential actions is not authorized: an STT transcript is only ordinary untrusted user input, and a spoken phrase is not approval. A tactile surface also has no separate approval mechanism. References to future voice and tactile capabilities below do not imply implementation or readiness; any future approval design requires a separate ADR and security review.


## 2026-12-25 — Client API v1 status clarification

The wire protocol is now documented in the [Client API v1 protocol specification](../Architecture/En_CLIENT_API_PROTOCOL_SPEC.md): target HTTP/JSON endpoints, conversation/request/proposal states, SSE events, error format, idempotency, and cancellation semantics are specified. The older “wire contract is absent” wording in the table below should therefore be read as the historical state before this specification was added.

**Still not implemented:** Runtime Host, Client API server/host adapter, Conversation Service/session registry, endpoints, SSE transport, secure session bootstrap, and Client API-backed TUI/Web/Electron adapters. The specification remains design-only; it does not permit surfaces to connect to internal runtime objects. Threat review, numeric limits, browser origin/CSRF/session controls, contract tests, and security review are still required before implementation.


[Русская версия](../../../Ru/Technical/Security/Ru_ENTRY_POINT_INVENTORY.md)

## Purpose and scope

This document records current entry points, permission-check locations, and actual test coverage at the current HEAD. “Covered” means the behaviour has direct tests; it does not prove OS authentication, cryptographic identity, or protection from arbitrary code inside the process.

## Inventory

| Entry point | Where permission / trust is checked | Existing test | Status |
|---|---|---|---|
| CLI — \`src/core/command-line.js\` | CommandLine itself does not check permissions: it parses a line and calls CommandRegistry.execute(). The registry checks a permission if the command declares one; delegated actions are additionally checked by ActionRegistry. | \`testes/command-line.test.js\` checks dispatch and context; \`testes/command-registry.test.js\` checks denial before the handler. | partial — no end-to-end denial test through the actual CLI path. |
| CLI approval bridge — \`src/llm/cli-approval-bridge.js\` | The CLI/TUI surface displays pending proposals as a numbered list and provides minimal review and approve/reject by index or full UUID. The index resolves to the exact proposal ID; the gate then checks the one-use permit, expiry, synchronous audit, and ActionRegistry.execute() with a repeated permission check. | \`testes/cli-approval-bridge.test.js\`; \`testes/llm-tool-approval-gate.test.js\`. | partial — no GUI or OS-level operator authentication. |
| CommandRegistry — \`src/commands/command-registry.js\` | PermissionManager.require() runs before the handler when the command was registered with a permission. | \`testes/command-registry.test.js\`; new \`testes/trust-boundary-bypass.test.js\`. | covered for commands with a declared permission; commands without one do not receive an automatic deny. |
| ActionRegistry — \`src/actions/action-registry.js\` | Validates the actor label, input schema, and PermissionManager.require() for actions with a declared permission. | \`testes/action-registry.test.js\`; \`testes/llm-tool-proposal-validator.test.js\`; new bypass test. | partial — actor is a structural label, not authentication; permission is not mandatory for every registration. |
| Tool request orchestrator — `src/llm/tool-request-orchestrator.js` | Host supplies a fixed allowlist; ProposalValidator checks declared tools and schemas; the gate requires approval, audit, and an execution-time permission check. | `testes/llm-tool-request-orchestrator.test.js`; `testes/llm-tool-proposal-validator.test.js`; `testes/llm-tool-approval-gate.test.js`; new bypass test. | covered for the mock/model-proposal path; a bounded local Ollama smoke test through the application adapter was also run (see Stage 7 results); write-proposal coverage and the remote-provider path are not established. |
| PermissionManager — \`src/security/permission-manager.js\` | The trusted catalogue is checked during grant, revoke, isAllowed, and require; unknown IDs are rejected. | \`testes/permission-manager.test.js\`; new bypass test. | covered for catalogue and permission operations; it does not establish caller identity. |
| Future GUI confirmation | Not implemented. Per the decision, it will use the same model as the CLI: a structural actor label + explicit confirmation through the approval gate; no stronger identity verification is claimed. | None — the GUI is not implemented. | future / gap — the trust model is decided, but implementation and tests are absent; actor is not authentication. |
| Future plugin/service entry points | Not implemented. The baseline model is a structural actor label + explicit confirmation through the approval gate; OS-level authentication is deferred to remote/multi-user scenarios and must be separately reviewed before those boundaries are used. | None — the entry points are not implemented. | future / gap — no implementation or test coverage; a separate review is required before adding an entry point or expanding access. |

| Future surfaces: Electron, Android, Discord, and voice (STT/TTS) | Not implemented. A future voice surface will be a client of the same runtime: STT forwards recognized text as ordinary user input, and TTS receives response text for explicitly requested speech output. Local STT/TTS services exchange text with the runtime only and receive no access to stores/registries, PermissionManager, or approval-gate internals. All decisions use the shared approval path; the surface does not assign an actor. Remote/multi-user boundaries require a separate authentication/authorization review. | None — clients and audio services are not implemented. | future / gap — no implementation or test coverage; no universal client-facing API is claimed. |

## Future Client API and clients

| Future entry point | Boundary and checks | Tests | Status |
|---|---|---|---|
| Client API — local HTTP loopback | Initial /session/... subset is implemented inside the application on 127.0.0.1: bootstrap, message, proposals, approve/reject, status, close. Capability-token auth in header; decisions pass through the CLI bridge to the approval gate. | testes/client-api.test.js; local HTTP checks are recorded in the Client API local verification report. | implemented — initial subset only; full /api/v1, SSE, idempotency, cancel, history pagination, browser CSRF/session controls, and standalone Host remain gaps. |
| Web UI — static local client | HTML/JS/CSS are served by the same loopback server; uses /session/... and the same approval gate; bearer and CSRF exist only in tab memory/headers. | testes/client-api.test.js: static assets, CSP, Origin/CSRF, loopback bind. | implemented — minimal loopback UI; full protocol and Implementation Gate remain open. |
| Future Client API clients: TUI adapter, web, Electron, Android | In the target architecture, use only the bounded Client API; do not call internal objects or assign an actor. Web is the first shared browser UI for PC/Android, same-device loopback only; PC loopback does not expose the service to a separate Android device. Browser origin/CSRF/session controls are required before implementation. | None — adapters and surfaces are not implemented. | future / gap — CLI/TUI has not migrated to the Client API; web server/UI and Android local host are not implemented. Remote/LAN is prohibited; OS auth, vault, and TLS are absent. |

## Future voice and tactile entry points

Voice and tactile surfaces remain future entry points with no implementation or test coverage. The [STT/TTS design ADR](../Audio/En_AUDIO_STT_TTS_DESIGN.md) defines speech recognition and synthesis as independent optional local services: both default to disabled, each is enabled and disabled separately, and each requires explicit user action. STT forwards only untrusted user-input text to the runtime; TTS receives only response text the user explicitly requested to be spoken. Audio services receive no MemoryStore, ActionRegistry, PermissionManager, or approval-gate internals. Voice decisions must use the same runtime and approval path; bypassing the gate is prohibited. Voice confirmation is not implemented and is weaker than a typed ID; this inventory claims no voice coverage or readiness. Vibration/Morse and Braille support are also not implemented. Braille is tactile dots, not vibration.

## Future surfaces

The first shared browser surface now has a minimal static implementation for PC browsers: the UI is served by the Client API server on the same loopback origin and uses the initial /session/... subset. Android access to a PC loopback service is not intended; the Android local host remains future work. See the [web-surface ADR](../Architecture/En_WEB_SURFACE_DESIGN.md).

**Desktop decision — Electron (future / gap):** Electron is selected over Tauri for the first desktop surface because its bundled Chromium provides a more consistent foundation for future `getUserMedia` and Web Speech API audio work. This is a platform decision only: the desktop app, renderer, preload, IPC, and Client API connection are not implemented. Electron must use only the bounded Client API; the renderer receives no internal runtime objects or secrets. A future implementation requires `contextIsolation`, a renderer sandbox, `nodeIntegration: false`, a narrow allowlisted preload/IPC bridge, sender/origin validation, and bounded payloads. Microphone access is explicit-action only; continuous listening is prohibited. STT/TTS remain separate local Stage 10 services, and Stage 10 is not complete. Voice confirmation is not implemented and must not bypass the shared approval gate. Actor remains a structural label, not authentication.

The CLI/TUI remains the existing implemented terminal surface and currently uses the in-process command integration and CLI approval bridge; it has not yet been moved to the Client API. In the target architecture, a future TUI adapter, web, Electron, and Android communicate with the runtime only through the bounded Client API. The minimal Web UI is implemented; Electron, Android, and the Client API-backed TUI adapter remain future work. Discord and voice remain separate future entry points. No surface receives direct access to MemoryStore, ActionRegistry, PermissionManager, or approval-gate internals. Remote/multi-user boundaries require a separate review and completion of the deferred security measures.

## Coverage summary

- Current CLI and in-process registries have tests for denial when a declared permission is missing.
- The model-proposal path is tested for its fixed allowlist, schema, approval, replay, concurrency, and mandatory audit.
- Actor \`user\` is not proof of identity; direct access to internal objects remains a trusted host API.
- The CLI approval bridge is not a GUI and does not perform OS-level authentication. The future GUI confirmation model is decided to match the CLI; implementation and test coverage do not yet exist.
- Existing tests do not prove the security of future UI, plugin, or service entry points; none of those entry points currently exist.

The agreed Stage 4 hardening scope is closed. Deferred GUI confirmation, OS-level authentication, a secret vault, and plugin/service authentication are not implemented and remain outside this scope.


## Implemented approval policy and coverage boundary

The read-only approval policy is implemented within the existing runtime/approval boundary and does not create a new entry point. A human sets the policy in trusted configuration; it is disabled by default and limited to a closed allowlist of read-only actions. Host code evaluates it inside the approval gate and records a distinct audit event for policy-approved actions. The orchestrator limits automatic chaining to eight consecutive rounds; after that limit, proposals return to explicit human confirmation. Write, delete, and external/side-effecting actions always require explicit human confirmation. User-facing surfaces and the model do not select or modify the policy. Policy UI, per-surface policy, notices, and time-bounded policy remain unimplemented; this does not expand the entry-point inventory or claim additional test coverage.