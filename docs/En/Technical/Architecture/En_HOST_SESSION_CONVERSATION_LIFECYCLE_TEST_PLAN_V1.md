# Host Session and Conversation Lifecycle Test Plan v1

[Русская версия](../../../Ru/Technical/Architecture/Ru_HOST_SESSION_CONVERSATION_LIFECYCLE_TEST_PLAN_V1.md)

## Addendum dated 2026-12-25 — test plan v1

**Status: TEST PLAN / DESIGN ONLY.** This document defines verifiable scenarios for a future implementation. It does not approve numeric TTL values, change runtime behaviour, or authorize implementation.

## 1. Purpose and scope

Verify that temporary client sessions and conversations have bounded lifetimes, expire and are cleaned up safely, do not mix data across clients, and do not cause duplicate request execution.

The plan covers:
- client-session idle and absolute TTL;
- conversation idle and absolute TTL;
- renewal only by permitted activity;
- expiry at the boundary of an active request;
- session revocation, re-bootstrap, and multiple client windows;
- temporary idempotency records and SSE streams;
- memory cleanup, Host restart, and state races;
- mandatory Windows and Ubuntu verification.

The scope is the future local single-user Runtime Host. Remote clients, LAN/WAN, multiple OS users, and distributed state are outside v1.

## 2. Recorded invariants

1. A session establishes a client surface's right to access the Host; it is not a conversation and does not replace permission checks.
2. Session lifetime and conversation lifetime are independent. Activity on one resource must not implicitly extend the other.
3. Heartbeats, polling, history reads, and request retries do not extend user-facing TTLs.
4. Session expiry or revocation blocks new operations from that session but does not by itself cancel an already accepted request.
5. Conversation expiry blocks new messages and starts controlled cleanup. An already active request follows a separate Host-owned deadline.
6. SSE/connection loss is not request cancellation. Cancel remains a separate operation addressed by request ID.
7. Sessions, conversations, requests, proposals, replay data, and idempotency state are temporary and belong to one Host instance.
8. After Host restart, previous temporary sessions and conversations are not restored; automatic replay is prohibited.
9. An error or unknown outcome must not become a successful action, approval, rejection, or fabricated terminal state.
10. Cleanup must not delete data owned by another profile, session, or new Host instance.

These are design requirements, not evidence that they have been implemented.

## 3. Candidate lifetimes for validation

The following values come from the paired v1.1 resource-limits proposal and remain candidates:

| Resource | Candidate | Renewal condition |
|---|---:|---|
| Session idle TTL | 30 minutes | Only after a successful user action |
| Session absolute TTL | 12 hours | Never extended |
| Conversation idle TTL | 60 minutes | After an accepted user message |
| Conversation absolute TTL | 24 hours | Never extended |
| Idempotency record | 10 minutes | A retry does not extend expiry |
| Idle SSE stream | 2 minutes | Close the stream; do not cancel the request |

These values are not accepted settings. Before adoption, validate long conversations, idle tabs, multiple local clients, and an active request at the expiry boundary. The resource-limits v1.1 proposal remains the source of candidate values; this test plan does not override them.

## 4. Time and renewal rules

The model under test must distinguish:
- resource creation time;
- last permitted activity;
- absolute deadline;
- time when expiry is actually detected;
- time when temporary data is cleaned up.

A monotonic time source is recommended for measuring durations within one process. Wall-clock UTC timestamps may be used for logs and diagnostics, but a system-clock jump must not extend or prematurely terminate a TTL.

Idle TTL renewal must occur only after an event explicitly listed in the accepted contract. Failed validation, authorization failure, heartbeat, polling, reads, idempotency retries, and an open SSE connection must not renew the deadline. Conversation idle TTL is renewed only after an accepted user message; model or tool execution does not extend the absolute TTL.

Before implementation, agree on the complete list of events that count as a successful user action for session idle TTL.

## 5. Expiry and active operations

### Session

After idle or absolute TTL expires, the Host must:
- reject new session operations with the agreed SESSION_EXPIRED code;
- accept no approve/reject decision from the expired session;
- require a new bootstrap for further access;
- not treat session expiry as cancellation of an already accepted request;
- not automatically issue a new session credential without bootstrap.

### Conversation

After TTL expiry, the Host must:
- reject new messages in the conversation;
- mark the conversation for controlled cleanup;
- not extend the absolute TTL because of an active request;
- allow an already accepted request to reach a terminal state only within a separate Host-owned deadline;
- after completion or deadline expiry, clean history and related temporary events under the accepted retention policy;
- never replay an unfinished request after restart.

### Unknown outcome

If the connection is lost or the Host stops before publishing a terminal result, the client must not treat the request as successful or cancelled. Automatic resubmission is prohibited. The exact status available after re-bootstrap and how long it is retained remain separate decisions.

## 6. Mandatory test matrix

| ID | Scenario | PASS criterion |
|---|---|---|
| LIF-01 | Session idle TTL | New operations are rejected after expiry; permitted activity works before expiry |
| LIF-02 | Session absolute TTL | Successful activity does not move the absolute deadline |
| LIF-03 | Session renewal | Only an agreed successful action renews the idle deadline |
| LIF-04 | Heartbeat and polling | Frequent heartbeats/polling do not keep the session alive |
| LIF-05 | Failed requests | Validation/authorization failure does not renew TTL |
| LIF-06 | Conversation idle TTL | An idle conversation expires independently of activity in other conversations |
| LIF-07 | Conversation absolute TTL | New messages do not move the absolute deadline |
| LIF-08 | Conversation renewal | Only an accepted user message renews the idle deadline |
| LIF-09 | Active request at conversation expiry | New messages are blocked; the active operation is not replayed and follows its separate deadline |
| LIF-10 | Session expiry during request | New operations are blocked; expiry is not represented as cancellation |
| LIF-11 | Explicit logout/revoke | Session is revoked; further access is blocked; active-request behaviour follows the accepted contract |
| LIF-12 | Re-bootstrap | A new credential is issued only under bootstrap rules; the old credential is rejected |
| LIF-13 | Multiple tabs/clients | Ownership and renewal are deterministic; client data is not mixed |
| LIF-14 | Idempotency expiry | An expired record cannot trigger duplicate execution; a retry does not extend the original expiry |
| LIF-15 | Idle SSE stream | An idle stream is closed; the request follows its own lifecycle |
| LIF-16 | Host restart | Old sessions/conversations/replay/idempotency are not restored or replayed |
| LIF-17 | Expiry races | Concurrent expiry, submit, approve/reject, and request completion produce one consistent state without duplicate execution |
| LIF-18 | System-clock jump | A wall-clock change does not unexpectedly extend or terminate a TTL |
| LIF-19 | Cleanup and isolation | Cleanup is owner-scoped and does not affect foreign profiles or new Host instances |
| LIF-20 | Platform verification | Every applicable invariant is verified separately on Windows and Ubuntu |

Tests must use separate temporary profiles and controlled clocks. Cleanup tests must never run against real user memory. Record the exact commit, OS, runtime version, parameters, outcome, and safely redacted logs for every scenario.

## 7. Open decisions

Explicit decisions are required before implementation:

1. Accept or change the candidate idle/absolute TTL values.
2. Define exactly which events renew session idle TTL.
3. Decide whether conversation access survives a new bootstrap and how ownership is verified.
4. Define multi-tab and multiple-local-client semantics: shared or separate sessions.
5. Specify what happens to an active request on logout/revoke and session TTL expiry.
6. Approve the deadline for an active request at conversation expiry and behaviour when it is exceeded.
7. Define safe state presentation after connection loss or Host restart.
8. Agree on cleanup batching, retention, and temporary-memory caps.
9. Verify races with the single approval gate without creating a second decision mechanism.

Until these points are agreed, candidate values and behaviours are not normative.

## 8. Evidence and reporting criteria

Report every LIF scenario separately:
- **PASS** — the criterion was reproducibly met;
- **FAIL** — an invariant was violated;
- **NOT TESTED** — the scenario was not run or sufficient evidence is unavailable.

General CI, static analysis, or document review cannot replace time, concurrency, and process-lifecycle tests. Windows results cannot be carried over to Ubuntu, or vice versa. Load measurements and process-level tests may run only after separate implementation authorization and preparation of a safe test environment.

## 9. Current status and related documents

**NOT TESTED / IMPLEMENTATION NOT AUTHORIZED.** This is a future verification plan. No LIF scenario is claimed as executed; TTL values remain candidates; Runtime Host and Client API are not implemented.

Related documents:
- [Host/Client API v1.1 resource-limits proposal](./En_HOST_CLIENT_RESOURCE_LIMITS_PROPOSAL_V1_1.md)
- [Runtime Host Lifecycle](./En_RUNTIME_HOST_LIFECYCLE_DESIGN.md)
- [Runtime Host and Client API threat model](../Security/En_RUNTIME_HOST_CLIENT_API_THREAT_MODEL_V1.md)
- [Runtime Host / Client API Implementation Gate](./En_RUNTIME_HOST_CLIENT_API_IMPLEMENTATION_GATE_V1.md)
- [Host Lock Recovery Test Plan](./En_HOST_LOCK_RECOVERY_TEST_PLAN_V1.md)
