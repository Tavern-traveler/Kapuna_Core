# Runtime Host and Client API v1 Threat Model

[Русская версия](../../../Ru/Technical/Security/Ru_RUNTIME_HOST_CLIENT_API_THREAT_MODEL_V1.md)


## Addendum dated 2026-12-26 — initial loopback boundary-check results

The initial Client API subset was locally tested on 127.0.0.1. A Host mismatch returned 403 HOST_REJECTED; an Origin mismatch returned 403 ORIGIN_REJECTED; a token supplied in the query string without an authorization header was rejected (401); a token from one session could not access another session (401). A body above the body limit returned 413, an incorrect Content-Type returned 415, and malformed JSON returned 400. Direct POST /memory/write is absent (404). Read rate limiting and the session cap returned 429 when exceeded.

These are positive checks of specific loopback HTTP boundary scenarios, not full threat-model acceptance. Not tested: header/URL/JSON-depth/response-byte limits, CSRF token/browser cookie model, DNS rebinding from a real browser origin, secrets across the full logging/error surface, SSE replay, idempotency/replay API, DoS/backpressure, Host lock/recovery, OS authentication, secret vault, TLS, and remote/multi-user. A capability token is not OS authentication. The Implementation Gate remains NOT PASSED.

## Addendum dated 2026-12-25 — v1 threat model

**Status:** design-time threat assessment and verification requirements; no implementation is added. This document consolidates the existing Runtime Host, Client API v1, local Web/Electron boundary, and approval-gate decisions. It does not select undecided mechanisms, accept candidate numeric limits, or claim that any checks have been completed.

## Purpose and scope

This model covers a local single-user Host exposed through loopback and the future Web and Electron surfaces. Scope includes Host launch and discovery, client bootstrap and sessions, HTTP/JSON/SSE, DTOs, Electron main/preload/renderer, action proposals, approval and rejection, logs, and resource limits.

The current CLI/TUI remains a separate integration through existing commands and the CLI approval bridge. It must not be described as already migrated to Client API. Remote, LAN, multi-user, background-service, plugin authentication, and voice/tactile approval are outside v1.

This model is not a source-code audit, security certification, or implementation authorization. Existing ADRs and specifications remain the sources of design contracts; any conflict requires explicit review rather than a silent decision change.

## Assets and security objectives

- **Execution integrity:** only registered actions, validated schemas, and permissions; consequential actions pass through the single host-owned approval gate.
- **Secrets:** provider credentials, bootstrap/session credentials, CSRF tokens, environment variables, secret-storage contents, and sensitive argument values.
- **User data:** persistent and working memory, conversation content, proposals, results, and diagnostic information.
- **Host state:** one instance per profile, correct lifecycle, session ownership, request state, proposal state, event buffers, and lock/discovery metadata.
- **Availability:** bounded CPU, memory, filesystem I/O, connections, queues, active requests, and logs.
- **UI integrity:** users must see the exact action and material arguments; policy approval must never be presented as human confirmation.

## Threat actors and assumptions

The following threat sources are considered:

1. A malicious or compromised website attempting to reach the loopback Host through the user's browser.
2. A local process running as the same OS user, scanning ports, calling the API, attempting credential theft, or exhausting resources.
3. A compromised or faulty renderer sending unexpected IPC data or attempting to obtain privileged capabilities.
4. Untrusted user input, external data, and model output, including forged tool proposals and arguments.
5. Accidental races, retries, disconnects, Host restarts, and serialization/logging failures.
6. An administrator/root-level attacker or full compromise of the user account.

V1 assumes one trusted OS user and one local profile. A same-user process can reach loopback and may be able to read files or process memory available to that user. An administrator/root attacker, OS compromise, physical access that bypasses protections, and malware with equivalent privileges are not considered preventable by Client API controls.

## Trust boundaries and data flows

- **Runtime Host:** trusted runtime owner, internal objects, provider credentials, PermissionManager, ActionRegistry, MemoryStore, and approval gate. External data remains untrusted even after transport validation.
- **Web browser:** untrusted surface. It receives only minimal serialized DTOs; browser origin and loopback do not prove OS identity.
- **Electron main:** trusted Host launch/attach and Client API adapter. Renderer data and IPC responses still require validation.
- **Electron preload:** narrow typed bridge with a fixed method allowlist; it exposes no generic IPC, Node API, or filesystem access.
- **Electron renderer:** untrusted presentation surface. It receives no Host bootstrap secret, provider credentials, permit, actor, permission manager, internal proposal objects, or MemoryStore access.
- **Model and tool proposals:** fully untrusted sources of intent. Action names, arguments, actor, permission, and model-supplied context are not authority.
- **Other local processes:** outside the application's trust boundary even when running under the same OS user.

Target flow: client → transport and session checks → DTO validation → host-owned orchestration → schema/permission checks → approval gate → action. Responses and events return as bounded DTOs. A client cannot skip any internal stage.

## Threat scenarios and required controls

### Origin spoofing, CSRF, and DNS rebinding

**Threat:** a foreign website causes requests to the local API, abuses browser cookie attachment, or rebinds a hostname to loopback.

**Required before Web implementation:**
- bind only to loopback; validate the actual authority against an exact allowlist;
- validate Host and Origin on every browser request; reject unexpected values and cross-site mutations;
- do not enable wildcard CORS; do not treat CORS as a standalone CSRF defense;
- use a host-only HttpOnly SameSite=Strict cookie and a separate random CSRF token in a custom header for mutations;
- check Fetch Metadata as an additional signal, never the only defense;
- provide bootstrap only from a page served by the same Host/origin;
- never place credentials in URLs, fragments, localStorage, sessionStorage, referrers, or diagnostic messages.

**Residual risk:** browser controls do not protect against a same-user local process and do not provide OS-level authentication.

### Session theft and request replay

**Threat:** stolen session credentials, replay of an old request, credential transfer between Host instances, or attempts to continue a session after restart.

**Controls:**
- a session credential is scoped to one client session and one Host instance; a conversation ID is not a credential;
- Web credentials use only the specified cookie; Electron credentials are available only to main and Host through a controlled launch channel;
- secrets never reach renderer/preload, URLs, descriptors, or logs;
- after Host restart, all temporary sessions/conversations are revoked; automatic credential recovery and replay of unfinished requests are prohibited;
- Idempotency-Key is scoped to the session and operation type; reusing the same key with a different payload returns a conflict;
- unknown, expired, or foreign sessions are rejected fail-closed.

Candidate Idempotency-Key format and retention remain candidates in the Client API specification; this model does not approve them.

### Approve/reject races and replay

**Threat:** two clients approve and reject one proposal concurrently, retry after a timeout, or attempt to replace the proposal ID or arguments.

**Controls:**
- a decision targets the exact proposal ID; the client submits only the decision and required transport metadata;
- actor, action name, arguments, permission, context, and permit are assigned/checked by the trusted Host, not the client;
- proposal-state transition is atomic inside the single approval gate;
- repeated or competing decisions cannot execute the action more than once; an idempotent response does not bypass the gate;
- expiry, permission, schema, and current state are checked immediately before execution;
- timeout, disconnect, no response, and transport failure are not approval;
- the UI shows a safe action representation and material arguments before a decision; policy-approved read-only actions are clearly distinguished from human confirmation.

### Secret leakage through DTOs, IPC, errors, and logs

**Threat:** privileged internal objects or secrets leak into the renderer, browser, IPC, JSON response, stack trace, SSE, URL, or log.

**Controls:**
- DTOs are built from an explicit field allowlist, not by serializing internal objects;
- provider credentials, environment, filesystem paths, internal registries/stores, permits, authorizer state, and full execution contexts are prohibited;
- errors are normalized to stable safe codes; stack traces and internal paths are not returned to clients;
- authorization headers, cookies, CSRF/session credentials, keys, and sensitive arguments are redacted before logging;
- SSE carries only bounded events and safe snapshots; no mutation is performed through SSE;
- preload exports fixed operations; the renderer cannot select arbitrary URLs, HTTP methods, headers, or IPC channels.

### Local processes and loopback trust

**Threat:** another user process discovers the port and calls the API directly, reads a descriptor, or attempts to use a bootstrap endpoint.

**Controls:**
- loopback limits network exposure but is never treated as authentication;
- descriptors contain diagnostic instance metadata only and no session/bootstrap secrets;
- bootstrap credentials use a controlled channel and are not printed to stdout/stderr;
- session validation, origin checks, CSRF, and rate/resource limits are mandatory; a random port is not a secret;
- runtime directory and lock/discovery files are restricted to the current OS user; the concrete lock primitive remains open pending a prototype;
- remote/LAN and multi-user modes are prohibited until a separate principal model, OS authentication, secret vault, TLS, and new threat assessment exist.

**Residual risk:** a malicious same-user process remains a material threat. Session/CSRF controls do not create a sandbox and do not protect against full compromise of the user account.

### Denial of service and resource exhaustion

**Threat:** excessive HTTP bodies/headers/URLs, many sessions, conversations, requests, proposals, SSE streams, reconnect loops, slow clients, or log growth exhaust Host resources.

**Controls:**
- enforce agreed size limits before fully reading/parsing bodies; reject unsupported media types and malformed input;
- cap sessions, conversations, active requests, pending proposals, SSE streams, and replay-buffer events;
- use rate limits with bounded memory and defined overflow behavior;
- require pagination and hard bounds for lists and snapshots;
- use timeouts and backpressure to constrain slow clients and long-running operations;
- apply Host-wide limits together with per-conversation limits, not only per-connection limits;
- shutdown and cleanup release resources owned by the current instance and do not replay side effects.

Numeric values in Resource Limits Proposal v1.1 are candidates, not accepted settings. Load and boundary tests on Windows and Ubuntu are required before acceptance.

### Host lock, discovery, and instance spoofing

**Threat:** two Hosts start for one profile, a stale descriptor points to another process/port, a PID is reused, or an endpoint is spoofed.

**Controls:**
- one Host per profile; the lock must be a real exclusive mechanism, as a PID file alone is insufficient;
- publish the descriptor atomically only after bind and readiness checks; include instance ID and actual loopback authority;
- clients verify the instance ID and perform a health/readiness handshake; an open port or existing file does not prove Host identity;
- only the owner of the current instance ID may remove the descriptor/release the lock;
- stale locks are not automatically removed only because of age or a missing PID; unresolved uncertainty fails closed;
- lock selection remains open pending a prototype, crash-recovery work, and Windows/Ubuntu tests.

## Risk register and residual limitations

| Risk | Pre-verification priority | Primary control | Residual risk |
|---|---|---|---|
| CSRF / DNS rebinding | High | exact Host/Origin allowlist, CSRF, same-origin bootstrap | local process bypasses browser boundary |
| Session credential theft | High | host-only cookie / main-only secret, bounded session, redaction | process/account compromise |
| Approval replay/race | Critical | atomic gate, exact proposal ID, idempotency | implementation defect or unsafe action handler |
| DTO/IPC/log leakage | High | DTO allowlist, narrow preload, safe errors and redaction | unreviewed field/new channel |
| Same-user local process | High | restricted bootstrap, sessions, limits, ACL | loopback does not isolate same-user processes |
| DoS/resource exhaustion | High | caps, rate limiting, backpressure, pagination | suitable limits are not yet measured |
| Host/lock descriptor spoofing | High | exclusive lock, atomic descriptor, instance handshake | lock primitive and recovery are not selected |

Priorities are qualitative planning judgments, not quantitative likelihood/impact scores or evidence that a risk is acceptable.

## Required verification matrix

| Check | Expected result | Status |
|---|---|---|
| Cross-origin form/fetch mutation | rejected before state change | Not run; test required |
| Host/Origin mismatch and DNS rebinding | fail-closed; listener does not widen bind | Not run; test required |
| Missing/mismatched/expired cookie or CSRF | request rejected | Not run; test required |
| Session theft/replay across Host restart | old session invalid; no replay | Not run; test required |
| Idempotency same key/same payload | original result without repeated side effect | Not run; test required |
| Idempotency same key/different payload | 409 conflict | Not run; test required |
| Concurrent approve vs reject | exactly one atomic decision; at most one execution | Not run; test required |
| Expired/unknown/foreign proposal ID | rejected without execution | Not run; test required |
| DTO/IPC/error/log secret scan | no secrets or internal objects | Not run; test required |
| Renderer IPC abuse | unknown channel/argument rejected by main/preload | Not run; test required |
| Oversized body/header/URL and slow client | bounded rejection without resource growth | Not run; test required |
| Session/request/proposal/SSE floods | caps enforced and Host remains available | Not run; load test required |
| Concurrent Host startup/crash/stale lock | one owner; safe fail-closed recovery | Not run; test required |
| Windows and Ubuntu parity | same security invariants on both platforms | Not run; test required |

Tests must cover positive and negative cases, concurrency, restart, size boundaries, and real platform behavior. Passing general unit tests does not replace browser/Electron/Host integration tests.

## Admission conditions and open decisions

Before implementing Host/Client API/Web/Electron:
1. Approve exact TTLs and limits after measurement; do not accept proposed values automatically.
2. Select and validate single-instance lock, discovery, ACL, and stale recovery on Windows and Ubuntu.
3. Freeze the exact bootstrap/session lifecycle and secure credential handling for Web and Electron.
4. Approve DTO schemas, error mapping, log redaction, SSE event allowlist, and HTTP limits.
5. Verify approval atomicity, idempotency, and no repeated execution through a real Host adapter.
6. Implement and pass the browser, Electron IPC, DoS, lock/recovery, and cross-platform security test matrix.
7. Repeat the threat review after a concrete implementation exists and before enabling any new surface.

**Conclusion:** the design baseline establishes strong Host and approval-gate boundaries, but it does not eliminate same-user local-process risk or prove the security of a future transport. Until the checks pass, this threat model remains open and the implementation gate remains not passed.

## Related documents

- [Client API and Host boundary](../Architecture/En_CLIENT_API_HOST_BOUNDARY_DESIGN.md)
- [Client API v1 specification](../Architecture/En_CLIENT_API_PROTOCOL_SPEC.md)
- [Runtime Host lifecycle](../Architecture/En_RUNTIME_HOST_LIFECYCLE_DESIGN.md)
- [Host/Client API v1.1 resource-limits proposal](../Architecture/En_HOST_CLIENT_RESOURCE_LIMITS_PROPOSAL_V1_1.md)
- [Single-instance Host lock options](../Architecture/En_HOST_SINGLE_INSTANCE_LOCK_OPTIONS_V1.md)
- [Approval policy](./En_APPROVAL_POLICY_DESIGN.md)
- [Host trust boundary and action execution](./En_TRUST_BOUNDARY_DESIGN.md)
- [Entry-point inventory](./En_ENTRY_POINT_INVENTORY.md)
