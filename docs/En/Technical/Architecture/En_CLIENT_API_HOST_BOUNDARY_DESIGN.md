# ADR: Client API and host boundary for client surfaces

## Addendum dated 2026-12-26 — known verification limitations of the v1 initial subset

The current `/session/...` API is an initial subset, not the full conversation protocol. The following Implementation Gate items remain **NOT TESTED** because of the limited API surface and observability:

- **LIF-25b:** one bootstrap creates one conversation; there is no separate conversation creation/management route. Independent conversation idle/absolute lifecycle cannot be verified through the current subset.
- **LCK-04:** the Host cap of 64 conversations cannot be verified through the API because no route creates separate conversations. This is a verification limitation, not a claim that the limit is absent.
- **LCK-05:** verifying 32 pending proposals requires a controlled provider result containing 33 tool calls/proposals. A free-form Ollama prompt does not deterministically guarantee that response shape.
- **LIF-23:** the current API provides no read-only access to the Host audit sink, so the discarded in-flight result audit event cannot be confirmed through the API alone. Separate local access to the log/audit sink is required; this addendum does not introduce an audit endpoint.

These are known evidence limitations of the current v1 API, not asserted implementation bugs. Their statuses remain **NOT TESTED**; the Runtime Host / Client API Implementation Gate remains **NOT PASSED**. No code, routes, DEC-01..DEC-05, limits, or token behavior are changed. The full conversation protocol and additional audit/provider test surfaces remain separate future work and are not implied by this ADR.


[Русская версия](../../../Ru/Technical/Architecture/Ru_CLIENT_API_HOST_BOUNDARY_DESIGN.md)


## Addendum dated 2026-12-26 — live evidence for the initial Client API

The 2026-12-25 addendum describes the implemented initial subset. On 2026-12-26 its live verification was expanded: a real request through Ollama ministral-3:3b, a memory.recall proposal, approve/reject through the existing gate, session isolation, and selected HTTP boundary/rate/cap cases passed. Exact outcomes and untested scenarios are recorded in the Client API local verification report and Protocol Spec.

The implementation boundary remains narrow: the HTTP server and ClientApiConversationService run inside the existing application process. This is not a standalone Runtime Host, a universal API surface, or a Web/Electron adapter. The capability token is a secret for access to a specific session, not OS authentication or proof of identity. The full /api/v1 protocol, SSE, idempotency, request cancellation, history pagination, browser CSRF/session model, standalone Host lifecycle/lock/recovery, and all UI surfaces remain gaps.

Stage 7 is closed only within the agreed local Ollama/application-adapter scope. The Runtime Host / Client API Implementation Gate remains NOT PASSED.

## Addendum dated 2026-12-25 — initial Client API implementation

**Status:** an initial bounded Client API implementation has been added to the codebase; access is restricted to `127.0.0.1`. This is not a remote-client Runtime Host and not the full protocol implementation.

### Implemented route subset

- `POST /session/bootstrap` — creates a session and returns a capability token once.
- `POST /session/{id}/message` — submits user text to the orchestrator; may return an answer or staged proposals; this endpoint does not execute actions.
- `GET /session/{id}/proposals` — returns bounded proposal DTOs.
- `POST /session/{id}/proposals/{proposalId}/approve` and `/reject` — forward the decision through the existing CLI approval bridge to the single approval gate.
- `GET /session/{id}/status` — safe session/conversation deadlines and a pending-proposals marker.
- `POST /session/{id}/close` — closes the session and invalidates its proposals.

### Limits and protections

DEC-01/02 are enforced: session idle/absolute **30 minutes/12 hours**, conversation idle/absolute **60 minutes/24 hours**; successful explicit actions renew only the permitted deadlines. Status/read operations do not renew. Pending proposals are invalidated on expiry/close; an in-flight result after expiry is not delivered and an audit event is recorded.

DEC-03/04 limits: 8 sessions, 64 conversations (Host ceiling; the current subset creates one conversation per session), 4 Host-wide active requests, 32 proposals/session, 64 KiB JSON, 16 KiB UTF-8 user text, 10 messages/minute/session, and 60 reads/minute/session. DEC-05: 80,000 chars, 256 KiB UTF-8, and 40 history messages; excess is rejected without silent trimming.

The token is generated with `crypto.randomBytes(32)`; the Host stores a SHA-256 hash and uses constant-time comparison. The token appears only in the bootstrap response and request header, never in URLs/logs. It is a capability, not authentication.

Approval remains in the existing gate; the Client API receives no gate/registry/permission/memory internals and exposes no direct memory-mutation or action-execution endpoints. The committed LLM config remains disabled; the API returns an explicit error instead of calling a provider.

### Not implemented

The full `/api/v1/conversations/...` protocol, history GET/pagination, request resources/cancel, SSE, idempotency, multiple conversations per session, Web/Electron/Android, OS authentication, vault, TLS, browser Origin/CSRF controls, remote/multi-user, and policy UI. `/session/...` is only the initial subset. Stages 4/5/7/10 are not declared complete; the overall Implementation Gate is not declared passed.

## Addendum dated 2026-12-25 — local-client trust model v1

**Status:** trust-boundary design clarification. The initial loopback `/session/...` subset is implemented in a separate addendum below; the full Client API protocol and other surfaces remain target work. It does not introduce OS-identity authentication or change the permission model.

### Trust boundaries by surface

- **Runtime Host** is the trusted composition root and sole owner of internal objects, provider credentials, MemoryStore, ActionRegistry, PermissionManager, and the approval gate.
- **Web browser** is an untrusted client even when served same-origin. It receives serialized DTOs only, never internal objects or secrets.
- **Electron main** is the trusted Host launch/attach and Client API adapter. Inputs from the renderer are untrusted and must be validated against an allowlist.
- **Electron preload** is a narrow typed bridge with fixed methods. No generic send(channel, payload), arbitrary IPC channel names, Node APIs, or filesystem access.
- **Electron renderer** is an untrusted presentation surface. It stores no provider credentials, Host bootstrap secret, or approval permits.
- **CLI/TUI** remains the current separate integration through existing commands/approval bridge; until separately migrated, it is not a Client API adapter.

### Local browser threat model

Same-origin and loopback reduce exposure but do not make the browser or local port trusted. Before implementing Web, all of the following are required:
- Host accepts browser mutations only from the expected local origin and validates the Host header against the actual authority.
- Do not use wildcard CORS; reject unexpected Origin and cross-site mutation requests.
- Session cookie is host-only, HttpOnly, SameSite=Strict; never place session credentials in URLs, fragments, localStorage, or sessionStorage.
- Mutating requests require a separate random CSRF token in a custom header; the bootstrap page provides it and the UI keeps it in memory only. This token is not OS authentication.
- Check Fetch Metadata (Sec-Fetch-Site) as an additional signal, not the sole protection.
- Serve the Web UI from the same Host/origin so bootstrap does not depend on an external site.
- DNS-rebinding protection requires Host/Origin validation and an exact loopback-authority allowlist; loopback binding alone is insufficient.

These controls primarily mitigate cross-site browser abuse. They do not protect against a malicious process running with the same OS-user privileges; document that residual risk explicitly.

### Electron boundary

- Only the main process knows the Host address and bootstrap credential and performs Client API network requests.
- Preload exposes only methods for specific Client API operations and safe event subscriptions.
- The renderer cannot specify a URL, HTTP method, headers, filesystem path, executable path, or arbitrary IPC channel.
- All renderer inputs are validated again in main; a preload allowlist does not replace host-side schema/permission checks.
- The renderer receives no actor, permission, action execution context, proposal internals, provider configuration, or persistent-memory APIs.

### Clients and approval

- Multiple local clients may attach to one Host within one OS user/profile; this does not create multiple trusted principals.
- A Client ID is a diagnostic/session-scoped identifier, not proof of identity.
- Approve/reject always addresses the exact proposal ID and passes through the existing gate. A client cannot submit actor, permission, action arguments, or a permit.
- The UI must show a safe projection of the action and material arguments; no response, disconnect, timeout, or API error is not consent.
- Policy-approved actions and human confirmation must be displayed separately.

### Residual risks and admission conditions

The loopback API is reachable by other local processes running with the same user privileges. Session/CSRF controls are not a sandbox and do not protect against full compromise of the user account. Remote/multi-user use still requires separate OS-level authentication, a trusted principal, a secret vault, TLS, and a threat review.

Before implementation, require browser-origin/CSRF tests, cross-site form/fetch rejection, DNS-rebinding/Host validation tests, Electron IPC allowlist tests, renderer-isolation checks, and approval replay/concurrency tests. This section does not claim that these tests have passed.

Related specifications: [Runtime Host](./En_RUNTIME_HOST_LIFECYCLE_DESIGN.md) and [Client API v1 protocol](./En_CLIENT_API_PROTOCOL_SPEC.md).

## Decision status and scope

**Architectural decision recorded; design only, no implementation.** This ADR refines the UI-agnostic runtime and the existing trust-boundary and approval-policy decisions. It defines the target Client API for TUI, web, Electron, and future Android.

This document does not add an HTTP server, routes/endpoints, a programmatic API, adapters, GUI, authentication, configuration, commands, actions, tests, or an approval-policy change. It does not redefine the status of Stages 4, 5, 7, or 10.

## Context

The runtime is already separated from user interfaces at the architectural-decision level. The current CLI/TUI surface accepts commands and forwards explicit approve/reject decisions through the existing CLI approval bridge to the single `LLMToolApprovalGate`.

However, the current host composition is a trusted in-process API: its composition object can return internal stores and registries to host code. It is not a contract for arbitrary surfaces, browsers, or untrusted clients. A universal bounded Client API is not currently implemented.

## Decision

**In the target architecture, every surface communicates with the runtime only through a bounded Client API.** This applies to the TUI adapter, web, Electron, and future Android. Surfaces do not import, receive, or invoke internal runtime objects directly. They do not receive the privileged composition object.

The current CLI/TUI remains the existing in-process integration through commands and the CLI approval bridge. It has not yet been migrated to the Client API. A future Client API-backed TUI adapter is a separate, not-yet-implemented entry point.

The Client API is a narrow host-owned presentation and transport boundary, not a second runtime, an alternative command/action dispatcher, or a new permission mechanism.

## Client API responsibilities

The Client API exposes only these logical capabilities:

1. **Submit user input:** accept user text/input within a defined schema and limits, then pass it to the runtime as untrusted user input.
2. **Receive results:** deliver model/runtime text output and bounded processing state needed to render the conversation.
3. **Review pending proposals:** return a constrained view of pending proposals sufficient for an informed user decision: proposal identifier, action name, a safe-to-display representation of material arguments, status, and expiry. Internal objects and private gate state are never returned.
4. **Forward an explicit decision:** accept approve/reject for one exact proposal ID and forward it through a host-owned adapter to the same existing approval gate. The surface does not execute the decision.
5. **Receive policy-approved notifications:** deliver notifications emitted by the runtime after a gate decision. A notification reports the actual approval source; it is not an execution command or human confirmation. The notification mechanism is not implemented.
6. **Read status and safe configuration:** expose only pre-allowlisted, non-secret runtime status and effective safe settings. This is not a general endpoint for reading configuration files or the process environment.

This list defines the logical contract. The first application contract for HTTP/JSON, request lifecycle, SSE events, errors, and idempotency is recorded in the [Client API v1 specification](./En_CLIENT_API_PROTOCOL_SPEC.md). It is a design contract, not implemented endpoints. Numeric limits, session bootstrap, and browser security controls must be finalized before implementation.

## What the Client API must not expose

The Client API does **not** provide:

- direct creation, update, or deletion of MemoryStore/WorkingMemoryStore data;
- direct ActionRegistry calls, arbitrary action execution, or a way to bypass the proposal flow;
- permission grants, revocation, or mutation;
- access to PermissionManager, ActionRegistry, MemoryStore, WorkingMemoryStore, the approval gate, approvalAuthorizer, permit mechanisms, private state, or internal audit objects;
- the ability to select, change, or disable approval policy;
- secrets, provider credentials, API keys, tokens, secret-storage contents, or arbitrary environment variables;
- arbitrary configuration reads or writes;
- a client-supplied actor as proof of identity or a trusted principal.

A surface does not receive gate internals even to render pending proposals. The host produces a separate safe projection for the UI.

## One decision point and confirmation

**The approval gate remains the sole decision point** for allowing consequential actions. The Client API does not create a second gate and does not decide permissions or policy.

Explicit approval/rejection from any surface addresses one exact proposal ID and is forwarded to the same runtime approval path. The gate remains responsible for expiry, proposal state, the trusted approval authorizer, audit, repeated schema and permission checks, and action dispatch. The API does not issue permits to surfaces or reveal the internal authorizer mechanism.

Before confirmation, the surface must show the user the action and material arguments. Ambiguous input, no response, timeout, an invalid ID, or a transport error is not consent: the proposal remains unapproved or expires under the gate's rules.

The read-only approval policy remains host-owned and is evaluated inside the gate. A surface cannot select a rule or expand the allowlist. A notification about a policy-approved action must clearly distinguish policy approval from human confirmation; it must not imply that the user pressed Approve. Policy notifications are not implemented.

The `actor` field remains a structural routing/audit label, not authentication, proof of identity, or proof of OS identity. A client-supplied actor is not trusted evidence; assigning the actor remains the responsibility of trusted host code.

## Local model: loopback only

The first target transport configuration is **HTTP bound to loopback only** for local single-user use:

- when implemented, the server must bind only to loopback interfaces (for example, `127.0.0.1` and/or `::1`);
- binding to `0.0.0.0`, public interfaces, or LAN addresses is prohibited;
- remote access, reverse-proxy exposure, and listening on external interfaces are outside the first phase;
- a bind-address validation error must fail server startup rather than broaden exposure.

Loopback limits network exposure but **is not authentication** and does not prove the identity of a local process. Local processes can reach loopback services. Before enabling a browser surface, origin/CSRF/session protections must be separately specified and reviewed; a browser does not become a trusted host.

Until the Client API is implemented, no server exists; this topology is a target constraint, not a current network capability.

## Validation, limits, and logging

The future Client API must:

- validate the type, schema, encoding, and allowed values of every input message;
- bound user-text size, serialized data, proposal IDs, request count/rate, and returned projections;
- reject malformed, oversized, unknown, and expired requests fail-closed;
- reject arbitrary action names, permissions, actor values, or internal context fields supplied by a surface;
- never log secrets, provider credentials, tokens, keys, authorization-header contents, or sensitive argument values;
- log only the minimum security metadata and outcomes needed for audit, preserving the approval gate as the source of the decision.

Concrete numeric limits and schemas will be defined in a separate implementation specification and tests; this ADR does not invent existing values.

## Remote and multi-user — deferred

Remote/multi-user operation is **outside the current implementation design**. The Client API must not be exposed on LAN/WAN or connected to remote users until a separate security review and the remaining Stage 4 requirements are satisfied:

- OS-level authentication and reliable establishment of a distinct principal;
- a secret vault for credentials and other secrets;
- TLS for the network channel;
- rate limiting and resource-exhaustion protection;
- separate review of authorization, sessions, audit, replay, and data isolation for multiple principals.

This ADR does not implement these measures. Loopback-only is not an interim permission for remote access. This decision does not declare Stage 4 fully complete; the existing agreed-scope hardening status remains unchanged, while the future requirements above remain open.

## Explicitly not implemented

- a universal Client API and its host-owned adapter;
- a loopback HTTP server, routes, wire schemas, and event transport;
- a Client API-backed TUI adapter;
- a web/browser surface;
- an Electron surface;
- an Android surface;
- policy-approved notification delivery;
- OS-level authentication, a secret vault, TLS, and rate limiting for remote/multi-user use;
- browser origin/CSRF/session controls.

The existing CLI/TUI surface is not evidence that a universal API has been implemented. This ADR does not change Stage 5 status (including deferred in-flight cancellation), Stage 7 (closed only within the agreed local Ollama/application-adapter scope), or Stage 10 (real STT/TTS and runtime integration are not implemented).

## Consequences

New surfaces can vary in presentation and transport while sharing one runtime, one approval gate, and common enforcement checks. This isolation requires a separate narrow API contract and host adapter before any new surface is connected. Until then, surfaces must not bypass the existing composition by directly accessing internal objects.
