# Runtime Host / Client API v1 Architecture Decision Register


## 2026-12-26 — partial technical validation of DEC-01 through DEC-04

The initial Client API /session/... subset is implemented inside the existing application process. Live checks confirmed the 8-session cap (the 9th session was rejected with HTTP 429), read rate 60/minute (the 61st request was rejected with HTTP 429), body and user-text limits (413), Host/Origin checks (403), query-token rejection (401), cross-session isolation, and basic session lifecycle.

DEC-01/02: repeated GET status did not renew idle TTL; a message renewed session idle TTL while absolute TTL remained unchanged. Real-time TTL expiry, all renewal paths, conversation idle TTL, restart/revocation matrix, and LIF acceptance remain untested. DEC-03/04: session cap and read rate are only partially verified; 10 message submissions/minute, Host-wide active-request cap, 64 conversations, 32 proposals/session, fairness/backpressure, and response-byte limits remain untested. DEC-05 history limits require separate verification.

This is partial runtime evidence, not closure of the DEC validation matrix. The full /api/v1, SSE, idempotency, standalone Runtime Host, and UI surfaces remain unimplemented. Stage 7 is closed only within the agreed local Ollama/application-adapter scope; the Implementation Gate remains NOT PASSED.

## 2026-12-25 — Approval of DEC-03, DEC-04, and DEC-05; capability token; initial implementation authorization

**Status: DEC-03/DEC-04/DEC-05 APPROVED AS PROJECT REQUIREMENTS v1.** The project owner authorized an initial Client API implementation on IPv4 loopback `127.0.0.1` only. This does not mean the overall Implementation Gate has passed and does not change Stage 4/5/7/10 status.

### DEC-03 — resource limits

- At most **8 sessions**, **64 conversations**, and **4 Host-wide active requests**.
- At most **32 pending proposals per session**; the existing approval-gate global cap of **128** remains.
- JSON request body: **64 KiB**; user text: **16 KiB UTF-8**.
- A Host-wide aggregate rate limit is not required for v1.

### DEC-04 — rate limits

- Up to **10 message submissions/minute/session**.
- Up to **60 read requests/minute/session**.
- Status and proposals GET requests consume the read budget; heartbeat/status/history reads do not renew idle TTL.

### DEC-05 — conversation history bounds

- `maxConversationHistoryChars = 80000`.
- `maxConversationHistoryBytes = 256 KiB UTF-8`.
- `maxConversationHistoryMessages = 40`.
- On exceed, fail closed: reject the new message with a clear error; never silently trim. The user must explicitly close/clear the conversation and bootstrap again. ContextManager and its schema/implementation remain unchanged.

### sessionToken clarification

- `sessionId` is carried in the URL; the token is carried only in `Authorization: Bearer` or `X-Session-Token`.
- The token is returned only in the bootstrap response; never in URLs or logs.
- Generate with `crypto.randomBytes(32)`; the Host stores only a SHA-256 hash and compares it in constant time.
- This is a capability, **not authentication** and not proof of OS identity. Loopback-only; close/expiry invalidates it. Merely presenting the token does not renew TTL.

### Initial implementation scope

- `/session/...` is the initial subset: bootstrap, message, proposals, approve/reject, status, close.
- `/api/v1/conversations/...` remains the target protocol; the full protocol is not implemented.
- DEC-01/02 lifetime and expiry rules remain mandatory: pending proposals are invalidated; in-flight results after expiry are discarded with an audit event.
- Remote/multi-user, OS authentication, vault, TLS, browser origin/CSRF, Web/Electron/Android, and policy UI are outside this scope.
- The committed safe configuration remains disabled; real LLM and read-only auto-approval are not enabled.


## 2026-12-25 — Project-owner approval of DEC-01 and DEC-02

**Status: DEC-01 and DEC-02 APPROVED AS PROJECT REQUIREMENTS v1; documentation only.** This approval applies only to the local loopback scenario at 127.0.0.1. Remote/multi-user operation is outside v1 and requires a separate review after OS authentication + vault (Stage 4 deferred). This decision does not authorize implementation or change committed settings.

### DEC-01 — Session TTL

- Idle TTL: **30 minutes**.
- Absolute TTL: **12 hours** from creation; never extended.
- Idle TTL is renewed only after a successful explicit user action: submitting an accepted message/command, approving a proposal, or rejecting a proposal.
- Heartbeats, status polling, history reads, an open SSE connection, failed validation/authorization, and request retries do not renew idle TTL.
- After expiry, new operations are rejected and a new bootstrap is required. Expiry does not cancel an already accepted in-flight request.

### DEC-02 — Conversation TTL

- Idle TTL: **60 minutes**.
- Absolute TTL: **24 hours** from creation; never extended.
- Idle TTL is renewed only by an accepted user message. Model/tool execution and activity in other conversations do not renew it.
- After expiry, new messages are rejected and the conversation enters controlled cleanup.

### Shared expiry and approval rules

- Pending proposals immediately become non-executable when their parent session or conversation expires or is revoked. They are invalidated; a later approve/reject attempt cannot execute them.
- The **60-second proposal TTL** remains an independent upper bound. A proposal is valid only while its own TTL has not expired and both its parent session and conversation remain valid. Its effective expiry is the earliest of these deadlines; proposal TTL never extends a parent resource.
- An in-flight request is not automatically cancelled on expiry. If the session or conversation expires before completion, computation may finish within a separate Host-owned deadline, but the result is not delivered to the user; the Host records a minimal audit event that the result was discarded after expiry. New messages/operations remain prohibited after expiry.
- TTLs are configurable defaults for a future implementation. Configuration keys must be provided by the design, but the current committed configuration remains safe and does not enable new runtime mechanisms.
- Mandatory LIF verification on Windows and Ubuntu: create → idle → permitted extension → idle without activity → expiry → re-bootstrap; separately for session and conversation; expiry during an in-flight request; pending proposals at expiry; and the 60-second proposal-TTL boundary.

DEC-01/02 were approved by the project owner on **2026-12-25**. Technical validation remains **NOT TESTED** until the LIF scenarios run. The Implementation Gate remains **NOT PASSED**; implementation is not authorized.

[Русская версия](../../../Ru/Technical/Architecture/Ru_RUNTIME_HOST_ARCHITECTURE_DECISION_REGISTER_V1.md)

## 2026-12-25 — Decision Register v1

**Status: working register; documentation only.** It separates the recorded architecture baseline, project-owner decisions, and questions requiring technical evidence. It does not approve candidate values, change configuration, or authorize implementation.

### Purpose of the register

This document keeps future Host work ordered and verifiable. The architecture already records important boundaries: who owns state, which information may cross to a client, how actions are approved, and what happens after a lost connection or restart. Those rules should be preserved. Other questions remain open and must not be answered by guesswork: how long a login remains valid, when a conversation is cleared, how many concurrent operations are allowed, and how the application behaves under pressure.

The tables distinguish proposals from required evidence. A proposed number is a starting point for discussion, not a default setting. A limit that looks reasonable may be too restrictive for ordinary use or too permissive to protect memory and reliability. The project owner first selects the expected behaviour; technical validation then determines whether the selected option survives realistic conditions. If a test exposes a problem, the value returns for review rather than being changed silently.

User convenience and security guarantees must not be conflated. Extending a login must not accidentally extend a conversation. Losing a connection must not cancel work already accepted. Capacity exhaustion must not bypass approval. An unknown outcome must not be displayed as success. These distinctions affect several parts of the system, so they should be agreed before implementation and then verified on both supported desktop platforms.

The register also separates documentary readiness from demonstrated behaviour. A written design, a scenario table, or a successful general repository check does not prove that a future server can withstand concurrent startup, an abnormal exit, a slow client, or memory exhaustion. Such claims require dedicated tests with recorded conditions and observable results. Until that evidence exists, the relevant item remains open even if the documents are complete.

The current goal is therefore to remove ambiguity and preserve the project's safety boundaries, not to rush into code. The project owner decides expected product behaviour. Technical guarantees are established by prototypes and tests. Only then can implementation admission be reviewed separately; this register does not grant that admission.

### 1. Status definitions

- **Design baseline — preserve:** recorded in architecture documents; this does not prove implementation.
- **Project-owner decision required:** a product policy or numeric value needs explicit selection.
- **Prototype/test required:** measurements and Windows/Ubuntu validation are necessary.
- **Mixed status:** select the policy first, then demonstrate that it works.

No candidate from Resource Limits Proposal v1.1 becomes accepted merely by appearing here.

### 2. Recorded baseline — do not reopen without a separate ADR

| ID | Area | Recorded position | Boundary |
|---|---|---|---|
| BASE-01 | Runtime ownership | One Host per user profile | Web/Electron attach to it; no second runtime |
| BASE-02 | Network | Loopback only; baseline bind 127.0.0.1, OS-assigned port | LAN/WAN and external-interface fallback prohibited |
| BASE-03 | Trust | Host owns internal objects; clients receive allowlisted DTOs | Renderer/browser/model receive no credentials, permissions, or direct registry access |
| BASE-04 | Approval | One Host-owned approval gate and exact proposal ID | Error, timeout, disconnect, expiry, or no response is not consent |
| BASE-05 | Request | One active request per conversation | Disconnect/SSE loss/window close is not cancellation; cancel is separate by request ID |
| BASE-06 | Restart | Sessions/conversations belong to one Host instance | Invalidated after restart; automatic replay prohibited |
| BASE-07 | Desktop | Electron selected; main owns spawn/attach, renderer isolated | Do not reopen Electron/Tauri comparison; packaging remains a separate decision |
| BASE-08 | Audio | Microphone is not activated at launch | Always-on, wake-word, background recording excluded from v1 |

### 3. Project-owner decisions

Options below come from existing documents. This is not a vote and does not automatically accept recommendations.

| ID | Question | Candidate / recommendation | What must be recorded |
|---|---|---|---|
| DEC-01 | Session TTL | 30 min idle / 12 h absolute | Approve or replace values; define idle-renewing actions |
| DEC-02 | Conversation TTL | 60 min idle / 24 h absolute | Approve or replace values; define ownership after re-bootstrap |
| DEC-03 | Count caps | 8 sessions, 64 conversations, 4 Host-wide active requests, 32 proposals, 16 SSE streams | Approve initial caps or a measurable range |
| DEC-04 | Rate limit | Token bucket for bursts; 10 messages/min and 60 reads/min per session | Approve algorithm, burst/window, Host-wide and health/status budgets |
| DEC-05 | HTTP/JSON | 64 KiB body, 16 KiB UTF-8 text, 16 KiB headers, 4 KiB URL, depth 16 | Approve boundaries, unknown-field and content-type policy |
| DEC-06 | Pagination | Up to 50 messages and 256 KiB/page | Approve max page size, cursor semantics, retention |
| DEC-07 | Idempotency | 16–128 ASCII chars, 10 min retention | Approve key scope, payload equality, record cap, restart semantics |
| DEC-08 | Proposal capacity | 8 per conversation / 32 Host-wide | Approve caps; overflow remains fail-closed |
| DEC-09 | Shutdown | 15 s total with proposed stage allocation | Approve deadline and expiry consequences |
| DEC-10 | Error contract | 409 / 413 / 429 / 503 and SESSION_EXPIRED proposed | Approve code catalogue, HTTP mapping, safe DTOs |
| DEC-11 | Retry-After | For 429 when recovery time is known | Approve format and client behaviour when timing is unknown |
| DEC-12 | IPv6 | ::1 as a separate option after validation | Decide whether IPv6 is in v1; no default dual-stack |
| DEC-13 | Web launch | Launch Host separately and connect browser | Approve launch, discovery, reconnect UX |
| DEC-14 | Electron lifecycle | Main spawn-or-attach; orphan-Host behaviour open | Approve window close, renderer crash, quit, update behaviour |
| DEC-15 | Ownership | Multiple local clients may connect to Host | Decide same-profile conversation sharing and bootstrap access |

DEC-01/02 are approved project requirements for local-only v1. DEC-03—DEC-09 values remain candidates from Resource Limits Proposal v1.1. Approval of TTL policy does not prove the selected values safe under load.

### 4. Items requiring prototypes or measurements

| ID | Area | What must be demonstrated | Plan |
|---|---|---|---|
| TEST-01 | Single-instance lock | Exclusive ownership, crash release, PID reuse, atomic recovery, ACL, symlink/reparse safety, packaged launch | LCK-01—LCK-18 |
| TEST-02 | Runtime directory/descriptor | Private per-user permissions, atomic publish, instance identity, owner-only cleanup | LCK + threat model |
| TEST-03 | TTL and clocks | Monotonic measurement, expiry races, cleanup, independent idle/absolute deadlines | LIF-01—LIF-20 |
| TEST-04 | Resource accounting | Actual UTF-8/JSON/DTO/history/replay sizes and count + byte caps | CAP-01—CAP-25 |
| TEST-05 | Fairness/concurrency | No starvation, per-session/Host-wide caps, bounded admission | CAP-01—CAP-25 |
| TEST-06 | Rate limiting | Concurrent bursts, multiple clients, bounded counters, health/status availability | CAP-01—CAP-25 |
| TEST-07 | SSE replay/snapshot | Lost cursor, byte/event overflow, slow client, reset, no gaps/duplicates | CAP-01—CAP-25 |
| TEST-08 | History pagination | Stable cursor during concurrent append, foreign/stale cursor, bounded response | CAP-01—CAP-25 |
| TEST-09 | Shutdown | Stuck provider/action, flush, lock release, one deadline, truthful unclean exit | CAP + LIF |
| TEST-10 | Packaging | Lock, permissions, runtime assets, packaged launch on Windows/Ubuntu | LCK-16 + platform matrix |

Documentation CI does not close TEST-*. Closure requires results from the corresponding scenarios, commit/build identity, platform, conditions, and observable PASS criteria.

### 5. Closure sequence

1. The project owner accepts or changes TTLs, caps, rate-limit policy, error contract, and shutdown deadline.
2. Lock, resource-accounting, fairness, replay, and shutdown prototypes demonstrate feasibility.
3. Complete pagination/cursor, DTO/error schema, idempotency scope, expiry, and ownership contracts.
4. Repeat checks on Windows and Ubuntu, then packaged Electron for applicable scenarios.
5. Update the Implementation Gate with explicit decisions and evidence links; only then may a separate admission review occur.

If a prototype disproves a candidate, return it to the project owner. A test does not authorize independently weakening a security policy.

### 6. Evidence and current status

| Source | Establishes | Does not establish |
|---|---|---|
| Architecture Decision Review v1 | Baseline and open questions | Does not accept candidates |
| Resource Limits Proposal v1.1 | Proposed values and bounded-resource model | Is not accepted configuration |
| Lock Recovery Test Plan | 18 future LCK scenarios | Does not select a lock or report executed tests |
| Session/Conversation Lifecycle Test Plan | 20 future LIF scenarios | Does not approve TTLs or prove implementation |
| Capacity/Backpressure Test Plan | 25 future CAP scenarios | Is not a load-test result |
| CI #951 | Repository checks passed on Windows/Ubuntu for commit 94ef035243717d77d26591bea947350c915b1b70 | Does not execute LCK/LIF/CAP or validate Runtime Host |
| Implementation Gate v1 | Admission criteria and blockers | Remains NOT PASSED |

**Outcome as of 2026-12-25:** the baseline is recorded; DEC-01/02 are approved for local-only v1; DEC-03—DEC-15 await separate decisions; TEST-* await prototypes and evidence. The Implementation Gate remains **NOT PASSED**. Runtime Host, Client API, Web, and Electron integration are not claimed to be implemented. Stage 7 remains open. No implementation starts without separate explicit authorization.

### 7. Related documents

- [Architecture Decision Review](./En_ARCHITECTURE_DECISION_REVIEW_HOST_CLIENT_V1.md)
- [Implementation Gate](./En_RUNTIME_HOST_CLIENT_API_IMPLEMENTATION_GATE_V1.md)
- [Resource Limits Proposal v1.1](./En_HOST_CLIENT_RESOURCE_LIMITS_PROPOSAL_V1_1.md)
- [Lock Recovery Test Plan](./En_HOST_LOCK_RECOVERY_TEST_PLAN_V1.md)
- [Session/Conversation Lifecycle Test Plan](./En_HOST_SESSION_CONVERSATION_LIFECYCLE_TEST_PLAN_V1.md)
- [Capacity/Backpressure Test Plan](./En_HOST_CAPACITY_BACKPRESSURE_TEST_PLAN_V1.md)
- [Runtime Host Threat Model](../Security/En_RUNTIME_HOST_CLIENT_API_THREAT_MODEL_V1.md)
- [Electron Desktop Surface Design](./En_ELECTRON_DESKTOP_SURFACE_DESIGN.md)
