# ADR: local loopback web surface as the first shared UI

[Русская версия](../../../Ru/Technical/Architecture/Ru_WEB_SURFACE_DESIGN.md)

Related specifications: [Runtime Host](./En_RUNTIME_HOST_LIFECYCLE_DESIGN.md), [Client API v1](./En_CLIENT_API_PROTOCOL_SPEC.md).

## Decision status and scope

**Architectural decision recorded; design only, no implementation.** A local web surface is the first shared browser-UI target for PC and Android browsers. It must use the bounded Client API and operate locally through loopback only.

This ADR refines the [Client API / host-boundary ADR](./En_CLIENT_API_HOST_BOUNDARY_DESIGN.md). The application contract for routes, JSON, request lifecycle, and SSE is described in the [Client API v1 specification](./En_CLIENT_API_PROTOCOL_SPEC.md); process lifecycle is described in the [Runtime Host ADR](./En_RUNTIME_HOST_LIFECYCLE_DESIGN.md). These remain design-only: no server, UI, endpoints, or Android integration are implemented. It does not redefine Stages 4, 5, 7, or 10.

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

**Not implemented:** Runtime Host; Client API server/endpoints and SSE; Conversation Service/session registry; web server/UI; Android browser integration and local Android host/runtime; browser session/CSRF/CORS/origin controls; OS-level authentication; secret vault; TLS and remote/multi-user access.

This ADR does not claim that a web surface or Android integration exists. Stage 4 is closed only within its previously agreed scope; OS authentication, the vault, and TLS are not implemented. Stage 5 is not expanded and in-flight cancellation remains deferred. Stage 7 remains open. Stage 10 is not complete; real STT/TTS and runtime integration are not implemented.

## Consequences and next specification

“Shared” means a shared UI contract, not remote Android access to a PC loopback service. Before implementation, decisions are still required for Runtime Host discovery/bootstrap, browser security/session controls, numeric API limits, UI states, accessibility, and a local Android host. The baseline Client API v1 protocol is now documented but still requires contract tests and security review before code. Implementation must pass security review and tests for access boundaries, CSRF/CORS/origin, request limits, approval/rejection, and policy audit.
