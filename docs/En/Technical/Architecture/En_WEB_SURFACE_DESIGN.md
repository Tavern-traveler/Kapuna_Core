# ADR: local loopback web surface as the first shared UI

## Addendum dated 2026-12-26 — base Web UI completion on the initial /session subset

Added manual reconnect and status refresh, a UTF-8 counter and 16 KiB send guard, protection against duplicate approve/reject clicks while an operation is active, more precise 401/403/409/429/503 handling, and accessible status controls. Requests are same-origin relative; bearer capability and CSRF token remain in tab memory only. Responsive touch-target sizing is included.

This stage is limited to the browser surface over the existing loopback `/session/...` subset. It adds no API endpoints, SSE, idempotency, history pagination, request resources/cancellation, or event-cursor reconnect; those belong to the subsequent Client API stage. There is no automatic mutation replay, persistent browser storage, remote/LAN access, Electron, or Android local host. The full Runtime Host / Client API Implementation Gate remains NOT PASSED.

Exact-head CI and a real-browser smoke check must be recorded separately; this addendum does not claim either has passed.

[Русская версия](../../../Ru/Technical/Architecture/Ru_WEB_SURFACE_DESIGN.md)


## Addendum dated 2026-12-26 — existing API and Web status clarification

At the time of this earlier addendum, the minimal Web UI had not yet been added; its subsequent implementation in the same loopback server is recorded in the addendum above. This is still not a standalone Runtime Host.

References to Client API gaps below mean the full /api/v1/conversations/... protocol, SSE/reconnect, idempotency, cancel/request resources, and history pagination. A standalone Runtime Host, launcher, single-instance lock/discovery, and process supervision are also unimplemented. The minimal UI now has Origin/Host and browser CSRF checks; a full cookie-based session model, broader browser security tests, and OS-level authentication remain outside this initial scope.

Stage 7 is closed only within the agreed local Ollama/application-adapter scope. The Runtime Host / Client API Implementation Gate remains NOT PASSED; successful checks of the initial subset do not authorize Web/Electron implementation or remote/LAN access.

## Addendum dated 2026-12-25 — v1 Web UI behaviour and client lifecycle

**Status:** design expansion; documentation only. It creates no Web UI, server, endpoints, or runtime code. The Client API v1 document remains the normative wire contract; values marked as candidates there are not approved by this section.

### Launch and connection model

- In v1, the Web UI and Client API are served by one Runtime Host on one loopback origin. External static hosting, remote origins, and LAN access are not used.
- The Web client does not start or stop the Host. The user first starts the Host through a trusted local mechanism, then opens the local UI page.
- If the Host is unavailable, the UI shows a disconnected state and safe reconnect instructions; it does not open an external address, change the bind address, or launch an unknown executable.
- On connection loss, the UI retains only the local draft of the current unsent text. A draft is not a submitted message and is never replayed automatically.
- After a Host restart, old client sessions and conversations are considered ended. The UI offers a new conversation; it does not restore credentials or replay messages/proposals.

### Required UI states

The UI must expose clear text-accessible states:
- disconnected / connecting / ready — Host connectivity;
- idle / submitting / accepted / running / awaiting_approval / cancelling — request lifecycle;
- completed / cancelled / timed_out / failed — terminal request states;
- pending / approved / rejected / expired — proposal states;
- policy-approved — a separate host-policy notice, not equivalent to human confirmation.

States come from Client API snapshots/events, not browser animation, local timers, or the mere presence of an SSE connection. SSE disconnection means only that the event channel was lost. The UI must recover through snapshot GET and Last-Event-ID; on stream.reset it must reload the available snapshots.

### Submission and cancellation

- Submission is locked while one message is being accepted. The UI creates a new Idempotency-Key for a new user operation and reuses it only when retrying that same operation with the same payload.
- The UI does not submit a second message to a conversation while a request is active; the Host remains authoritative and returns 409 on a race.
- The cancel control invokes only the explicit Client API cancellation operation for the exact request ID. The UI first shows cancelling; it shows cancelled only after Host confirmation.
- Closing a tab, reload, browser crash, SSE disconnect, or network loss does not mean cancel. On reconnect, the UI reads the request snapshot first.
- V1 does not display token-by-token output or simulated generated text. Before a terminal result, it shows only actual lifecycle/status events and a waiting indicator.

### Conversation and proposals

- Conversation lists and history are temporary data from the current Host instance; the UI must not call them persistent memory or promise recovery after restart.
- History is loaded in bounded pages; the UI never requests an unbounded full transcript.
- A proposal card shows only the safe Client API projection: action, approved-to-display material arguments, status, and expiry. Hidden fields/arguments are never reconstructed from model text.
- Approve/reject requires a separate explicit user action and targets the exact proposal ID. After the decision, the UI waits for the Host response and refreshes the snapshot; a repeated click must not cause a second execution.
- No decision, expiry, page closure, or error is interpreted as consent.

### Errors, accessibility, and local data

- Errors are displayed using a safe stable error code and a clear user action. Never show stack traces, provider bodies, file paths, headers, session/CSRF tokens, or internal fields.
- For 401, the UI stops using the current session and requires a new bootstrap; for 403, it reports browser-boundary rejection without a bypass retry; for 409, it reloads the current snapshot; for 429, it respects Retry-After; for 503, it offers reconnection without automatic mutation replay.
- Text entry, history, proposal review, and errors are keyboard- and screen-reader-accessible. Focus after submission/decision moves predictably; statuses are announced through accessible live regions without repetitive announcements.
- The UI does not store provider credentials, session cookies, CSRF tokens, or approval material in web storage. An unsent text draft may remain only in the tab's memory; persistent local draft storage requires a separate privacy decision.
- Zoom, narrow Android browser screens, landscape/portrait, system high contrast, and touch target sizes must be tested before release.

### First-version exclusions

V1 excludes: push notifications outside the active page, background request cancellation, a service worker with API access, offline queues, automatic replay, multi-device sync, remote access, voice input/output, Host settings management, and browser UI for persistent memory.

### Web UI admission tests

Before implementation, require UI/API integration tests for all listed states; refresh/disconnect/reconnect; stream.reset and stale cursors; retry with the same Idempotency-Key; cancellation/late completion; approve/reject and proposal expiry; 401/403/409/429/503; bounded pagination; no secrets in DOM/storage/logs; keyboard/screen-reader and responsive checks on PC and Android browsers. This ADR does not claim these tests have passed.

Related specifications: [Runtime Host](./En_RUNTIME_HOST_LIFECYCLE_DESIGN.md), [Client API v1](./En_CLIENT_API_PROTOCOL_SPEC.md), [shared surface contract](./En_CLIENT_SURFACE_INTERACTION_CONTRACT.md).

## Decision status and scope

**Architectural decision recorded; a minimal static Web UI is implemented within the loopback scope.** The local web surface remains the shared browser-UI target for PC; it uses the bounded Client API and operates through loopback only.

This ADR refines the [Client API / host-boundary ADR](./En_CLIENT_API_HOST_BOUNDARY_DESIGN.md). The application contract for routes, JSON, request lifecycle, and SSE is described in the [Client API v1 specification](./En_CLIENT_API_PROTOCOL_SPEC.md); process lifecycle is described in the [Runtime Host ADR](./En_RUNTIME_HOST_LIFECYCLE_DESIGN.md). The minimal static assets and their serving are implemented; the full protocol, standalone Host, reconnect flow, and Android integration remain design-only. It does not redefine Stages 4, 5, 7, or 10.

## Purpose and deployment model

The goal is one browser interface with one runtime, one Client API, and one approval gate.

- The future server binds only to `127.0.0.1`; `0.0.0.0`, LAN/WAN, and external interfaces are prohibited.
- The browser connects to the service on the same device that runs the runtime.
- PC loopback does not make the service reachable from a browser on a separate Android device. Android requires a runtime/host running locally on Android or a separately designed future architecture. This ADR does not permit LAN access as a workaround.
- Bind/address-validation failure must stop startup rather than broaden exposure.

Loopback reduces network exposure, but it is not authentication and does not prove process or user identity.

## Client API only

The web UI communicates with the runtime **only through the bounded Client API**. It must not import, receive, or directly invoke:
- MemoryStore / WorkingMemoryStore;
- ActionRegistry;
- PermissionManager;
- LLMToolApprovalGate, approvalAuthorizer, permits, or private gate state;
- privileged composition objects, internal audit objects, secrets, or provider credentials.

It uses only the logical capabilities in the host-boundary ADR: user input, runtime output, a safe pending-proposal projection, forwarding an explicit decision, policy-approved notices, and allowlisted non-secret status. The web UI does not execute actions itself and has no direct memory or configuration write access.

## Approval and one trust model

The web surface uses **the same trust model as CLI/TUI**, with no second approval mechanism:
1. Display a safe pending-proposal view: exact action, material arguments, status, and expiry.
2. Forward explicit approve/reject for the exact proposal ID through the Client API.
3. The host-owned adapter forwards the decision to the same runtime approval gate. Only the gate checks expiry, state, authorizer, audit, schema, and permissions.
4. No click, tab closure, lost connection, timeout, unknown ID, or request failure means consent; behaviour is fail-closed.

The web surface does not issue permits, call handlers, or decide permissions/policy. Actor remains a structural routing/audit label, **not authentication or proof of identity**. The client cannot assign itself a trusted actor.

## Read-only policy and notices

If a human has previously enabled a rule in trusted host configuration, an eligible read-only action from the closed allowlist may execute without per-action confirmation. Only the approval gate makes that decision; the web UI cannot select or broaden the policy.

The interface must show a clear **policy-approved** notice/audit marker, distinct from human approval at that moment. Write, delete, state-changing, and external/side-effecting actions are never auto-approved by this policy; they always require explicit human confirmation through the same approval path. The policy is disabled by default; committed configuration remains `enabled: false`, `actions: []`. UI notice delivery is not implemented.

## Browser-surface security

Before implementation, a separate specification and tests must define:
- strict validation and limits for request/header/serialized-data/text/proposal-ID/response sizes; malformed or oversized requests fail closed;
- no secrets, provider credentials, API keys, access tokens, or session secrets in URLs, query strings, fragments, HTML, client bundles, errors, or logs;
- no wildcard CORS and no remote origins by default; allow only the exact expected local UI origin, never arbitrary `Origin` values;
- CSRF protection for state-changing requests, including Origin/Host validation and an unpredictable CSRF token; CORS alone is not CSRF protection;
- a safe browser-session model: least privilege, short lifetime, secure cookie flags where cookies are used, session rotation/closure, and no secrets in URLs;
- Host/Origin validation against DNS rebinding and pages opened from other origins; loopback binding alone is insufficient;
- no provider credentials sent to the browser; provider calls are made by the trusted host/runtime;
- minimal logging: never log secrets, authorization headers, cookies, session/CSRF tokens, or sensitive arguments; retain only necessary audit/security metadata;
- startup refusal on an external bind; no remote origins or LAN clients by default.

Loopback-only is a network-interface restriction, not a substitute for authentication. Access must not be extended to other devices/interfaces before OS-level authentication and a secret vault exist. TLS, OS authentication, and the vault are not implemented by this ADR.

## Accessibility and usability

The future UI should provide adjustable text size and zoom, sufficient contrast, simple predictable navigation, clear labels, full keyboard operation, visible focus indicators, and screen-reader compatibility. Pending / approved / rejected / expired states must be textual and distinguish human approval from policy approval.

Voice input and spoken responses remain future optional directions, are not part of the first web implementation, and do not replace typed confirmation. No child-facing mode is claimed safe for unsupervised use without a dedicated safety, privacy, and age-appropriateness review.

## Current state and target state

**Current:** CLI/TUI is the existing surface using the current in-process command integration and CLI approval bridge; it has not migrated to the Client API.

**Target:** a local web surface for PC and Android browsers using the Client API on the same device as the runtime, with the same approval gate and host policy.

**Not implemented:** standalone Runtime Host, launcher/discovery, and single-instance manager; the full /api/v1 protocol, SSE, and target request/session resources; web server/UI; Android browser integration and local Android host/runtime; browser session/CSRF/CORS/origin controls; OS-level authentication; secret vault; TLS and remote/multi-user access.

This ADR does not claim that a web surface or Android integration exists. Stage 4 is closed only within its previously agreed scope; OS authentication, the vault, and TLS are not implemented. Stage 5 is not expanded and in-flight cancellation remains deferred. Stage 7 is closed only within the agreed local Ollama/application-adapter scope. Stage 10 is not complete; real STT/TTS and runtime integration are not implemented.

## Consequences and next specification

“Shared” means a shared UI contract, not remote Android access to a PC loopback service. Before implementation, decisions are still required for Runtime Host discovery/bootstrap, browser security/session controls, numeric API limits, UI states, accessibility, and a local Android host. The baseline Client API v1 protocol is now documented but still requires contract tests and security review before code. Implementation must pass security review and tests for access boundaries, CSRF/CORS/origin, request limits, approval/rejection, and policy audit.
