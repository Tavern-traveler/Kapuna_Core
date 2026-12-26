## Addendum dated 2026-12-26 — source review and CI #1023

The exact source HEAD `0571dec20b6d7ae96f14f09a3e9facadaee67de1` on `main` was reviewed. The temporary external profile was locally verified: Ollama enabled, model `ministral-3:3b`, base URL `http://127.0.0.1:11434`, timeout 120000 ms, 6000-character input/output limits, and 512 max output tokens. The committed `config/llm.json` was unchanged.

Client API uses `ClientApiConversationService → LLMToolRequestOrchestrator → LLMClient → Ollama provider`; CLI `диалог` uses a separate conversation-session path. `runtime-context.js` supplies provider/model metadata and tool-calling capability. `context-manager.js` validates limits without rewriting messages. No programmatic substitution of “Недоступно данные для ответа” was found in the reviewed path: the orchestrator passes through `response.result.content`, and the Ollama provider passes through `body.message.content`. The raw Ollama response for the problematic request was not saved, so the phrase's origin remains undetermined.

An unconfirmed source-review candidate was found in continuation flow: after approve/reject, continuation may return new `result.proposals` that the reviewed path does not add to the session proposal collection. Current `testes/client-api.test.js` does not test continuation returning new proposals. This is not a reproduced runtime failure; a dedicated regression test and controlled live probe are required. No fix was made.

GitHub Actions [Tests #1023](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51914654538), Run ID `51914654538`, verified exact HEAD `0571dec20b6d7ae96f14f09a3e9facadaee67de1`: Windows and Ubuntu Node.js 22 jobs succeeded; Run tests and the 343-case Tekken token-ID diagnostic passed on both platforms; Windows memory-storage replacement passed and its Windows-only step was skipped on Ubuntu. This is CI for the exact source HEAD, not full Client API acceptance or CI for the new documentation commit.

Open items include raw response capture, continuation regression, live 10/min message rate, header/URL/JSON-depth/response-byte limits, the full `/api/v1/conversations/...` protocol, SSE/reconnect, idempotency, complete Host lock/recovery, LIF/CAP/LCK acceptance, and Web/Electron. One HTTP 502 `REQUEST_FAILED` remains unexplained. **The Implementation Gate remains NOT PASSED.**

The continuation candidate requires a regression test and reproduction before it can be classified as a confirmed defect. No implementation change is made at this stage, and the Gate status is unchanged.

## Addendum dated 2026-12-26 — CI for the exact documentation HEAD

GitHub Actions [Tests #1014](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51914258111) verified the exact preceding HEAD `8e80d6f47ceadb41be9d92f99c46d220272cc698`: workflow success; Node.js 22 Windows and Ubuntu jobs, Run tests, and the 343-case Tekken token-ID diagnostic succeeded on both platforms. Windows memory-storage replacement verification passed; the Windows-only step was skipped on Ubuntu. This confirms CI for the preceding documentation checkpoint, but does not close Client API acceptance criteria. **The Implementation Gate remains NOT PASSED.**

## Addendum dated 2026-12-26 — new verification results

Full local npm test: **791/791 PASS, 0 failed, 0 cancelled, 0 skipped, 0 todo** (60.966 s); separate Client API suite — **15/15 PASS**. CI #1005 verified the preceding HEAD 39f3c776a205787db1790c8137b04005ba0768c6: 791/791 on Windows and Ubuntu, Lab token-ID diagnostic 343/343 on both platforms.

Manual HTTP checks confirmed Origin/Host 403, body 413, Content-Type 415, malformed JSON 400, query-token 401, no direct memory-write route 404, read rate 60/61 (429), capacity 8/9 sessions (429), user text 16,385 bytes (413), cross-session isolation, and proposal ownership. The temporary Ollama profile with ministral-3:3b passed message/proposal/approve/reject scenarios.

The live 10/min message rate, header/URL/JSON-depth/response-byte limits, and real-time TTL expiry were not tested. One HTTP 502 remains unexplained. The full protocol, SSE, idempotency, Host lock/recovery, and Web/Electron are not confirmed. **The Implementation Gate remains NOT PASSED.** Source code and committed configuration were unchanged; historical entries are preserved.

## Addendum dated 2026-12-26 — live Client API / Ministral approval probe

After the previous local check, a temporary profile outside the repository was used at `D:\Kapuna_Smoke\llm.client-api.json`: Ollama + `ministral-3:3b`, context window 4096; the committed `config/llm.json` was not changed. PowerShell sent JSON as a UTF-8 byte array.

Confirmed: a real Russian-language message path through Client API; model-generated `memory.recall` proposal with permission `memory.read`; and HTTP approval through the existing Gate, returning `success: true`. The subsequent model response stated that no matching records were found in available memory. The raw tool payload was not separately captured, so the exact tool result was not independently inspected. No write action was requested.

The first direct Ollama request using a string JSON body returned an irrelevant answer; the retry with explicit UTF-8 transmission succeeded. One earlier Client API request returned HTTP 502 `REQUEST_FAILED`; its root cause remains undetermined. Later UTF-8 message and proposal/approval scenarios passed.

Detailed evidence and limits: [local verification report](./En_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md). This adds evidence for the initial loopback subset but does not close the full protocol, HTTP boundary/security, LIF/CAP/LCK, Host lifecycle/recovery, or Web/Electron work. **The Implementation Gate remains NOT PASSED.** Earlier entries are preserved.

## Addendum dated 2026-12-26 — initial Client API implementation and local verification

The 2026-12-25 entry below records the state at the time the Gate was approved. After that checkpoint, the initial loopback-only Client API implementation was added: `/session/bootstrap`, `/session/{id}/message`, proposals, approve/reject, status, and close. The test-correction commit `594cc263855b66846cf4af21981b35c8da01de5c` was verified by CI #991 (Run ID `51896331518`): Windows and Ubuntu each reported 791/791, 0 failed, 0 skipped; Tekken token-ID diagnostics were 343/343.

Manual local verification on 2026-12-26 confirmed bootstrap, proposal/status reads, close, and HTTP 401 after close. With LLM disabled in the committed configuration, the message path returned HTTP 503 (the source branch identifies this as `LLM_DISABLED`). A real request through Client API to the selected model `ministral-3:3b` has not yet been made. Details: [local verification report](./En_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md).

This subsequent progress does not pass this Implementation Gate. The full protocol, HTTP approval lifecycle with real proposals, security/boundary tests, LIF/CAP/LCK evidence, Host lifecycle/recovery, Web/Electron, and remote access remain open. **The Implementation Gate remains NOT PASSED.** Earlier entries are preserved as historical snapshots.

# Runtime Host and Client API v1 Implementation Gate


## 2026-12-25 — Addendum: DEC-01/02 approved; implementation remains unauthorized

DEC-01 and DEC-02 are approved as v1 project requirements for local loopback at 127.0.0.1 only: session 30-minute idle / 12-hour absolute; conversation 60-minute idle / 24-hour absolute. Remote/multi-user operation is excluded pending a separate review after OS authentication + vault (Stage 4 deferred).

Session idle is renewed only by an accepted message/command, proposal approval, or proposal rejection. Conversation idle is renewed only by an accepted user message. Heartbeats, polling, history reads, SSE, failed requests, and retries do not renew TTL. Absolute TTL is never extended.

Expiry/revocation of either parent immediately invalidates pending proposals. The 60-second proposal TTL is an independent maximum; the earliest of proposal TTL and either parent deadline wins. An in-flight request is not cancelled; if a parent expires before completion, the result is discarded without user delivery and a minimal audit event is recorded.

Values are configurable defaults for future implementation; current configuration remains unchanged and no new mechanisms are enabled. LIF validation is mandatory on Windows and Ubuntu. DEC-01/02 are approved but NOT TESTED. **Implementation Gate remains NOT PASSED; implementation is not authorized.**

[Русская версия](../../../Ru/Technical/Architecture/Ru_RUNTIME_HOST_CLIENT_API_IMPLEMENTATION_GATE_V1.md)

## Addendum dated 2026-12-25 — consolidated Implementation Gate v1

**Status: NOT PASSED. Implementation is not authorized.** This document consolidates the decisions, candidates, blockers, and evidence required before implementing Runtime Host, Client API, Web, and Electron. It is a control register, not an immediate coding specification or a change to existing ADR decisions.

## Purpose and status rules

This document is the single checkpoint before implementation begins. Detailed contracts remain in their respective ADRs and specifications; this register identifies what is recorded, what still requires a decision, and what must prove readiness.

- **Recorded in design** — a boundary or behaviour is documented in the architecture; this does not prove implementation exists.
- **Security policy** — a mandatory boundary that future implementation must not bypass.
- **Candidate** — a proposed option or number not approved by the project owner.
- **Blocker** — an unresolved issue that prevents safe implementation of the affected scope.
- **Verification required** — a decision must be demonstrated by code and tests on target platforms.
- **Passed** — only when a specific verifiable result and evidence link exist.

An absent blocker entry does not mean the issue is resolved. A successful general CI does not close platform, browser, Electron, or load checks that CI does not run.

## Recorded architectural baseline

The following points are already documented and must be preserved during further design:

| Area | Recorded position | Boundary |
|---|---|---|
| Runtime ownership | One Runtime Host per user profile | Web/Electron do not create an independent runtime |
| Network | Loopback only; baseline 127.0.0.1 | LAN/WAN and external-interface fallback prohibited |
| Port | OS-assigned ephemeral port | Publish descriptor only after bind and readiness |
| Internal objects | Ownership remains inside Host | Clients receive allowlisted DTOs only |
| Web | UI and API are served by one Host/origin | Origin/Host/CSRF/DNS-rebinding protection required |
| Electron | Main owns spawn/attach; renderer never launches processes | Preload is a fixed typed allowlist |
| Sessions | Temporary and owned by one Host instance | Restart revokes sessions; credentials are not automatically recovered |
| Conversation/request | One active request per conversation | Host is the source of truth for state |
| Disconnect | Window/network/SSE/IPC loss is not cancellation | Cancel is a separate operation by request ID |
| Approval | One host-owned approval gate | Exact proposal ID only; at most one execution |
| Actor | Structural routing/audit label | Not authentication or proof of identity |
| Policy | Read-only auto-approval is constrained by host policy | Disabled by default; write/external actions require human approval |
| SSE | Event delivery and reconnect only | Not used for mutation or approval |
| Restart | No replay of unfinished requests or side effects | Unknown outcome is not presented as success/cancellation |
| Audio | Microphone does not activate at launch | Always-on/wake-word/background recording excluded from v1 |

This baseline does not mean that Host, API, Web, or Electron have been implemented.

## Mandatory security policies

The following constraints are hard project boundaries, not candidates for weakening:

1. The model, renderer, and browser receive no internal objects, permissions, provider credentials, permits, or direct MemoryStore/ActionRegistry access.
2. A client cannot assign a trusted actor, permission, action arguments, execution context, or approval permit.
3. Every consequential action passes through the existing approval gate; policy-approved read-only actions are clearly distinguished from human approval.
4. Error, timeout, disconnect, expiry, unknown ID, and no response are not consent.
5. Session credentials are never placed in URLs, fragments, localStorage/sessionStorage, descriptors, renderer, or ordinary logs.
6. Web mutations require strict Origin/Host and CSRF validation; wildcard CORS is prohibited.
7. Electron renderer receives no Node APIs, filesystem access, arbitrary IPC, arbitrary URL/HTTP proxy, or process-launch authority.
8. DTOs are built from allowlists; stack traces, secrets, internal paths, and sensitive arguments are not returned to clients and are redacted from logs.
9. All transport and resource limits fail closed; overflow must not trigger hidden retries or bypass the gate.
10. Remote/LAN/multi-user operation is prohibited without a separate principal model, OS-level authentication, secret vault, TLS, and a new threat assessment.

## Numeric limits: approved TTLs and remaining candidates

| Topic | Proposal | Why not accepted |
|---|---|---|
| Single-instance lock | OS-backed lock; if unsuitable, test atomic mkdir as an alternative | No completed prototype or crash/recovery tests on Windows/Ubuntu |
| Bind | 127.0.0.1 + ephemeral port; IPv6 ::1 separately | Platform behaviour and conflicts require testing |
| Session TTL | **APPROVED v1, local-only:** 30-minute idle; 12-hour absolute | LIF validation on Windows/Ubuntu remains required; remote/multi-user excluded |
| Conversation TTL | **APPROVED v1, local-only:** 60-minute idle; 24-hour absolute | LIF validation on Windows/Ubuntu remains required; active-request expiry behaviour must be tested |
| Idempotency | 16–128 ASCII characters; 10-minute retention | Record caps, scope, cleanup, and replay tests required |
| SSE replay | 256 events/conversation; proposed byte caps | Payload cap, heartbeat, idle timeout, and overflow tests required |
| HTTP/JSON | 64 KiB body; 16 KiB user text; 16 KiB headers; 4 KiB URL; depth 16 | Agreement and measurement of full response/serialization costs required |
| Session/Host caps | 8 sessions; 64 conversations; 4 active requests; 32 pending proposals; 16 SSE streams | Candidates require load evidence and fairness review |
| Other limits | Up to 50 messages/page; 256 KiB response; 16 KiB safe proposal projection; bounded replay/history/idempotency stores | Unified byte/count caps require agreement |
| Rate limits | 10 messages/min and 60 reads/min/session | Burst/window algorithm, Retry-After, and health/events budgets required |
| Shutdown | 15-second overall deadline with stage budgets | Stuck provider/action and real resource cleanup tests required |

DEC-01/02 TTLs are approved for local-only v1 but remain unvalidated. All other values and options above remain proposals from Resource Limits Proposal v1.1 and related ADRs. They must not be copied into runtime configuration or used to authorize implementation without a separate project-owner decision.

## Open blockers

| Blocker | Required decision | Minimum closure evidence |
|---|---|---|
| Lock and recovery | Concrete mechanism, ACL, descriptor ownership, stale recovery | Windows/Ubuntu prototype; crash, PID reuse, concurrent startup, stale-state tests |
| Host launcher/discovery | Web launcher/CLI contract; Electron packaged entrypoint and orphan-Host behaviour | Documented lifecycle and attach/spawn/stop ownership tests |
| Session lifecycle | Bootstrap, rotation, revoke/logout, idle/absolute expiry, multi-client semantics | Expiry, theft/replay, and restart contract tests |
| DTOs and errors | Complete allowlist schemas, unknown-field policy, safe errors | Schema tests and JSON/SSE/error secret scan |
| HTTP boundary | Header/URL/body/JSON-depth/response-byte limits, content types, bind validation | Boundary and malformed/oversized request tests |
| Pagination/history | Cursor, ordering, max page size, response cap, retention behaviour | Snapshot/cursor tests, including stale/foreign cursor |
| SSE | Event allowlist, event/byte caps, heartbeat, idle timeout, replay/reset | Reconnect, overflow, cross-instance cursor, and slow-client tests |
| Idempotency | Key format/scope, record cap, retention, payload equality | Same-key/same-payload and same-key/different-payload tests without repeated side effect |
| Approval | Atomic decision, exact proposal ID, expiry recheck, one-use execution | Concurrency, replay, expiry, and permission regression tests |
| Capacity/fairness | Host-wide concurrency, per-session caps, backpressure, rate-limit algorithm | Load tests and predictable 409/429/503 responses |
| Cancellation/deadlines | API deadline, provider timeout, cancellation grace, and unknown outcome | Integration tests for stuck operations and shutdown |
| Logging/privacy | Redaction policy, retention, minimal security events | Automated secret scan and error/log payload review |
| Threat model | Close the mandatory threat matrix against the concrete implementation | Browser/Electron/Host integration tests and a repeated threat review |

An affected surface is not ready while its blocker remains open. Isolated prototyping may be separately scoped only after explicit authorization and must not be enabled in the user-facing runtime.

## Admission sequence

Recommended order after explicit project-owner authorization:

1. **Close design decisions:** approve candidates, limits, schemas, lifecycle, and the exact first-implementation scope.
2. **Host foundation:** lock, runtime directory/ACL, descriptor, bind, readiness, instance ownership, launch/stop, and crash recovery.
3. **Client API contract:** session bootstrap, DTOs, errors, idempotency, pagination, request lifecycle, and bounded SSE.
4. **Browser security:** same-origin bootstrap, Origin/Host validation, CSRF, DNS-rebinding protection, cookie policy, and rate limits.
5. **Electron adapter:** packaged main spawn/attach, preload allowlist, renderer isolation, IPC validation, and orphan-Host policy.
6. **Security integration:** approval atomicity, replay/race, secret redaction, DoS/resource limits, and recovery.
7. **Cross-platform evidence:** repeatable Windows/Ubuntu tests, load measurements, bilingual documentation checks, and CI on the exact HEAD.
8. **Release review:** repeat threat assessment, dependency/license/packaging review, and a separate explicit decision to enable the surface.

This sequence does not authorize starting any stage. Implementation requires a separate explicit user instruction and closure of the relevant blockers.

## Implementation Gate pass criteria

The gate may change to PASSED only when all conditions are met:

- the project owner explicitly approves v1 scope, architecture decisions, and every candidate parameter that will enter implementation;
- all blockers required for the selected scope have documented decisions and owners;
- lock/discovery/lifecycle and credential handling are validated on Windows and Ubuntu;
- browser, Electron IPC, DTO/error/logging, approval replay/race, and resource-exhaustion tests are implemented and pass;
- the mandatory Threat Model matrix is completed; residual risks are explicitly accepted rather than hidden;
- CI verifies the exact commit, and results/limitations are recorded in paired RU/EN checkpoint documents;
- no unintended source/config/secrets/workflows/releases/tags changes exist and no current safe defaults are bypassed.

Until every condition is met, the status remains **NOT PASSED**. A successful documentation CI run alone does not change this status.

## Current outcome and related documents

**As of 2026-12-25: Implementation Gate NOT PASSED.** Host, Client API server, Web, and Electron remain design targets; this document does not claim they exist or authorize implementation. Stage 7 remains open. Safe defaults and existing configuration remain unchanged.

- [Architecture Decision Review v1](./En_ARCHITECTURE_DECISION_REVIEW_HOST_CLIENT_V1.md)
- [Runtime Host and Client API v1 Threat Model](../Security/En_RUNTIME_HOST_CLIENT_API_THREAT_MODEL_V1.md)
- [Resource Limits Proposal v1.1](./En_HOST_CLIENT_RESOURCE_LIMITS_PROPOSAL_V1_1.md)
- [Single-instance Host Lock Options](./En_HOST_SINGLE_INSTANCE_LOCK_OPTIONS_V1.md)
- [Client API v1 Specification](./En_CLIENT_API_PROTOCOL_SPEC.md)
- [Runtime Host Lifecycle](./En_RUNTIME_HOST_LIFECYCLE_DESIGN.md)
- [Client API and Host Boundary ADR](./En_CLIENT_API_HOST_BOUNDARY_DESIGN.md)
- [Client Surface Interaction Contract](./En_CLIENT_SURFACE_INTERACTION_CONTRACT.md)
- [Electron Desktop Surface](./En_ELECTRON_DESKTOP_SURFACE_DESIGN.md)
