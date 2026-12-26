# Host Session and Conversation Lifecycle Test Plan v1

## Addendum dated 2026-12-26 — LIF-21c result (Windows)

LIF-21c was exercised on a fresh local session through the current `/session/...` API. An authenticated repeat GET status did not change any of the four deadlines: session idle `2026-12-26T13:42:10.174Z`, session absolute `2026-12-27T01:12:10.174Z`, conversation idle `2026-12-26T14:12:10.174Z`, and conversation absolute `2026-12-27T13:12:10.174Z`. GET status without Authorization returned HTTP `401`. POST message with valid Bearer/CSRF headers and an empty `text` returned HTTP `400`; after it, all four deadlines still matched the initial values. Source inspection confirms that empty text is rejected before the orchestrator call and TTL renewal occurs only after successful message processing.

**LIF-21c: PASS for these three cases on Windows.** This does not close Ubuntu, a full 30-minute observation interval, the remaining LIF scenarios, or the overall Implementation Gate. **The Implementation Gate remains NOT PASSED.** No code, tests, routes, or committed configuration changed.

[Русская версия](../../../Ru/Technical/Architecture/Ru_HOST_SESSION_CONVERSATION_LIFECYCLE_TEST_PLAN_V1.md)

## Addendum dated 2026-12-26 — proposal-TTL evidence (LIF-24, Windows)

A local Windows run through the current `/session/...` API created one `memory.search` / `memory.read` proposal with `expiresAt=2026-12-26T13:01:39.568Z`. At the status snapshot, all parent deadlines were later: session idle `13:30:39.570Z`, session absolute `2026-12-27T00:59:00.130Z`, conversation idle `14:00:39.570Z`, and conversation absolute `2026-12-27T12:59:00.130Z`. After waiting 21 seconds beyond the proposal deadline, GET proposals returned an empty array, `proposalsPending=false`, and all parent deadlines remained unchanged; POST approve returned HTTP `404`. The proposal was not approved and no memory search was executed.

**LIF-24: PARTIAL PASS.** Only the branch where the proposal's own TTL is the earliest deadline was verified. Session/conversation expiry before proposal TTL, a parent absolute expiry as the earliest deadline, and a concurrent race at the deadline boundary remain untested. HTTP 404 does not independently prove an internal `expired` state transition rather than removal/cleanup. Windows evidence does not establish Ubuntu behaviour. The overall Implementation Gate remains **NOT PASSED**.

This addendum narrows earlier blanket statements that LIF-24 had not been run: one limited expiry branch has now been exercised, but the full scenario remains open.



## Addendum dated 2026-12-26 — partial live observations; LIF acceptance remains open

The initial Client API /session/... subset was used to verify bootstrap, status, close, post-close access rejection (401), isolation between two sessions, and proposal ownership. Repeated GET status after a short interval did not renew session idle TTL. An accepted message renewed session idle TTL while absolute TTL remained unchanged. Conversation idle TTL was not measured in that comparison; real-time idle/absolute expiry was not awaited or tested.

These checks apply to the initial API inside the existing application process. They do not establish restart invalidation, expiry during an in-flight request, all renewal paths, cleanup races, graceful shutdown, Host lock/recovery, or Ubuntu behaviour. All LIF scenarios remain NOT TESTED until the full matrix is run on Windows and Ubuntu with controlled clocks and a safe temporary environment.

## Addendum dated 2026-12-25 — approved TTL policy and expanded LIF plan

**Status: APPROVED POLICY / TEST PLAN ONLY.** DEC-01/02 are approved as v1 project requirements for local loopback at 127.0.0.1 only. Remote/multi-user operation is excluded; reconsideration is deferred until OS authentication + vault (Stage 4 deferred). Implementation is not authorized; runtime and committed configuration remain unchanged. Technical validation is NOT TESTED.

### Approved lifetimes

| Resource | Idle TTL | Absolute TTL | Renewal |
|---|---:|---:|---|
| Session | 30 minutes | 12 hours from creation | Successful explicit user action only |
| Conversation | 60 minutes | 24 hours from creation | Accepted user message only |

For session idle TTL, permitted actions are limited to: submitting an accepted message/command, approving a proposal, and rejecting a proposal. Heartbeats, status polling, history reads, SSE, failed validation/authorization, and retries do not renew it. For conversations, only an accepted user message renews idle TTL; model/tool execution does not. Absolute TTL is never extended.

### Expiry, proposals, and in-flight requests

- Session/conversation expiry blocks new operations/messages for the affected resource and starts the defined cleanup process.
- Pending proposals are invalidated when their parent session or conversation expires or is revoked. The 60-second proposal TTL is an independent maximum; a proposal is executable only while its own TTL and both parents remain valid. The earliest expiry wins.
- An in-flight request is not automatically cancelled. If its session or conversation expires before completion, its result is discarded and not delivered to the user; a minimal audit event records the post-expiry discard. New messages/operations remain blocked.
- TTLs are configurable defaults for future implementation; configuration keys must be provided. No new mechanisms are enabled in the current configuration.

### Mandatory scenarios

On Windows and Ubuntu separately, run the full create → idle → permitted extension → idle without activity → expiry → re-bootstrap sequence for sessions and conversations; additionally verify expiry during an in-flight request, pending-proposal invalidation, the 60-second proposal TTL, and audit recording when a result is discarded.

**This addendum supersedes earlier statements in this document that DEC-01/02 were candidate/unapproved decisions.**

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

## 3. Approved lifetimes and related temporal limits

DEC-01/02 were approved by the project owner on 2026-12-25 for local-only v1. The values below are project requirements but have not yet been technically validated:

| Resource | Candidate | Renewal condition |
|---|---:|---|
| Session idle TTL | 30 minutes | Only after a successful user action |
| Session absolute TTL | 12 hours | Never extended |
| Conversation idle TTL | 60 minutes | After an accepted user message |
| Conversation absolute TTL | 24 hours | Never extended |
| Idempotency record | 10 minutes | A retry does not extend expiry |
| Idle SSE stream | 2 minutes | Close the stream; do not cancel the request |

The 30 min / 12 h and 60 min / 24 h TTLs are approved project requirements, but are not implemented and have not passed LIF validation. The 10-minute idempotency-record TTL and 2-minute idle SSE-stream timeout remain separate candidate values from Resource Limits Proposal v1.1; this decision does not approve them.

## 4. Time and renewal rules

The model under test must distinguish:
- resource creation time;
- last permitted activity;
- absolute deadline;
- time when expiry is actually detected;
- time when temporary data is cleaned up.

A monotonic time source is recommended for measuring durations within one process. Wall-clock UTC timestamps may be used for logs and diagnostics, but a system-clock jump must not extend or prematurely terminate a TTL.

Idle TTL renewal must occur only after an event explicitly listed in the accepted contract. Failed validation, authorization failure, heartbeat, polling, reads, idempotency retries, and an open SSE connection must not renew the deadline. Conversation idle TTL is renewed only after an accepted user message; model or tool execution does not extend the absolute TTL.

The session idle-TTL event list is fixed: accepted message/command, proposal approval, and proposal rejection. No other event renews the deadline unless a separate owner decision changes the contract.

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
| LIF-21 | Explicit session idle-renewal actions | Only an accepted message/command, proposal approval, or proposal rejection renews idle; all other events do not |
| LIF-22 | Pending proposals at parent expiry/revocation | A proposal is immediately invalidated when its session or conversation expires/is revoked and cannot execute |
| LIF-23 | In-flight result after expiry | The request is not cancelled; its result is not delivered to the user and a minimal discard audit event is recorded |
| LIF-24 | Race between 60-second proposal TTL and parent TTL | Execution is allowed only before the earliest deadline; expiry of either parent blocks execution |
| LIF-25 | Full TTL and re-bootstrap lifecycle | Session and conversation independently run create → idle → permitted extension → idle without activity → expiry → re-bootstrap; repeat on Windows and Ubuntu |

Tests must use separate temporary profiles and controlled clocks. Cleanup tests must never run against real user memory. Record the exact commit, OS, runtime version, parameters, outcome, and safely redacted logs for every scenario.

## 7. Open decisions

The following questions remain open before implementation:

1. Whether conversation access survives a new bootstrap and how ownership is verified.
2. The semantics for multiple tabs and local clients: shared or separate sessions.
3. Handling of an active request on explicit logout/revocation (distinct from TTL expiry, for which result discard is already approved).
4. The separate Host-owned deadline for computation after expiry and behaviour when that deadline is exceeded.
5. Safe state presentation after connection loss or Host restart.
6. Cleanup batching, retention, and temporary-memory caps.
7. How to verify races with the single approval gate without creating a second decision mechanism.

DEC-01/02 and the renewal/expiry/proposal/in-flight rules in the addendum are approved. The questions above remain open and do not reopen the accepted TTLs.

## 8. Evidence and reporting criteria

Report every LIF scenario separately:
- **PASS** — the criterion was reproducibly met;
- **FAIL** — an invariant was violated;
- **NOT TESTED** — the scenario was not run or sufficient evidence is unavailable.

General CI, static analysis, or document review cannot replace time, concurrency, and process-lifecycle tests. Windows results cannot be carried over to Ubuntu, or vice versa. Load measurements and process-level tests may run only after separate implementation authorization and preparation of a safe test environment.

## 9. Current status and related documents

**NOT TESTED / IMPLEMENTATION NOT AUTHORIZED.** DEC-01/02 are approved for local-only v1; all LIF scenarios remain unexecuted. TTL policy is approved but not validated or implemented; Runtime Host and Client API are not implemented.

Related documents:
- [Host/Client API v1.1 resource-limits proposal](./En_HOST_CLIENT_RESOURCE_LIMITS_PROPOSAL_V1_1.md)
- [Runtime Host Lifecycle](./En_RUNTIME_HOST_LIFECYCLE_DESIGN.md)
- [Runtime Host and Client API threat model](../Security/En_RUNTIME_HOST_CLIENT_API_THREAT_MODEL_V1.md)
- [Runtime Host / Client API Implementation Gate](./En_RUNTIME_HOST_CLIENT_API_IMPLEMENTATION_GATE_V1.md)
- [Host Lock Recovery Test Plan](./En_HOST_LOCK_RECOVERY_TEST_PLAN_V1.md)
