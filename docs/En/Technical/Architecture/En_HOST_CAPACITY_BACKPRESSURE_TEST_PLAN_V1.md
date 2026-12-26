# Runtime Host Capacity, Backpressure, and Rate-Limit Test Plan v1

[Русская версия](../../../Ru/Technical/Architecture/Ru_HOST_CAPACITY_BACKPRESSURE_TEST_PLAN_V1.md)


## Addendum dated 2026-12-26 — partial capacity and rate-limit verification

Live HTTP checks of the initial Client API confirmed: 8 concurrent sessions were accepted and the 9th was rejected with HTTP 429; the read rate limit allowed 60 requests in the window and the 61st returned HTTP 429; a 70,000-byte body was rejected with HTTP 413; 16,385 UTF-8 bytes of user text were rejected with HTTP 413. This confirms only these specific boundaries and is not a load test.

Not tested: 10 message submissions/minute, 64 conversations, 4 Host-wide active requests, 32 proposals/session, response-byte caps, JSON-depth/header/URL limits, fairness, slow-client backpressure, memory pressure, recovery under load, and cross-platform load. CAP acceptance remains partial / NOT PASSED; proposal values must not be treated as fully validated.

## Addendum dated 2026-12-25 — test plan v1

**Status: TEST PLAN / DESIGN ONLY.** This document defines a future verification matrix. It does not approve limits, change runtime/configuration, or authorize implementation or load testing on a user environment.

## 1. Purpose and scope

Define how to verify bounded resource use and predictable overload behaviour in the local single-user Runtime Host. The primary goals are to prevent unbounded memory growth, hidden queues/retries, starvation between sessions, and loss of Host manageability under load.

The plan covers:
- caps at client-session, conversation, and Host levels;
- concurrency and fairness between sessions;
- pending proposals, active requests, and SSE streams;
- replay, history, and idempotency stores by both count and bytes;
- HTTP body/header/URL, JSON depth/field, and DTO response limits;
- rate limits, bursts, Retry-After, and a separate health/status budget;
- backpressure, safe errors, and recovery after resources are released;
- shutdown while saturated;
- separate Windows and Ubuntu verification.

Out of scope: remote/LAN clients, multi-user servers, distributed queues, autoscaling, and production load testing. These require separate architecture and threat review.

## 2. Principles and invariants

1. Limits apply simultaneously at resource, session, and Host levels. A per-session cap does not replace a Host-wide cap.
2. Size checks occur before expensive parsing, DTO mapping, queue admission, or runtime dispatch wherever technically possible.
3. At a limit, the Host returns an explicit agreed rejection: 413, 429, 409, or 503. Hidden queues, infinite retries, and limit bypass are prohibited.
4. A capacity rejection must not partially execute an action or create a proposal/request that appears accepted to the client.
5. One saturated client must not starve other sessions or block health/status.
6. Every temporary collection is bounded by record count, individual item size, and aggregate bytes.
7. Replay overflow must not silently lose events; agreed reset/snapshot semantics apply.
8. History is never silently truncated; the client receives an explicit status and agreed retention behaviour.
9. Rate limits and capacity limits are separate mechanisms; a larger rate budget does not override active-resource caps.
10. Releasing a resource returns the Host to service without restart where the contract permits.
11. Errors, timeouts, overload, and unknown outcomes are not success, cancellation, or consent.
12. No test uses real user memory, credentials, or a production profile.

These are requirements for a future implementation, not evidence that they are already enforced.

## 3. Candidate values

All values below come from the Host/Client API Resource Limits Proposal v1.1 and remain candidates:

| Resource | Candidate |
|---|---:|
| Client sessions per Host | 8 |
| Conversations per session / Host | 16 / 64 |
| Active requests per conversation / Host | 1 / 4 |
| Pending proposals per conversation / Host | 8 / 32 |
| SSE streams per session / Host | 4 / 16 |
| Replay events per conversation / Host | 256 / 2,048 |
| Replay bytes per conversation / Host | 1 MiB / 8 MiB |
| Conversation history per conversation / Host | 4 MiB / 64 MiB |
| Idempotency records per session / Host | 128 / 1,024 |
| Request body | 64 KiB |
| User text UTF-8 | 16 KiB |
| Aggregate request headers | 16 KiB |
| URL/request target | 4 KiB |
| JSON nesting depth | 16 |
| JSON object fields | 64 per object |
| Normalized DTO response | 256 KiB |
| History page | Up to 50 messages and 256 KiB |
| Safe proposal projection | 16 KiB per proposal |
| Message submissions | 10/minute/session, burst 3; 60/minute Host-wide |
| Read requests | 60/minute/session, burst 10 |
| SSE event payload | 16 KiB |
| Reconnect | No more than 6 attempts per 2 minutes per session |

These are not approved defaults and must not be copied into runtime configuration before a separate decision. Stricter existing security boundaries take precedence.

## 4. Load model and measurements

The future implementation must be measured across separate dimensions:
- count: number of objects;
- bytes: serialized and retained size;
- concurrency: number of simultaneous operations;
- rate: operations per interval and burst;
- latency: response time under normal load and overload;
- fairness: whether an independent session can continue operating;
- recovery: behaviour after a resource is released.

For every test, record commit, OS, runtime version, profile, parameters, input load, peak count/bytes, latency, HTTP/error code, number of executed side effects, and safely redacted logs. The load generator must be deterministic and use no real user data.

## 5. Mandatory test matrix

| ID | Scenario | PASS criterion |
|---|---|---|
| CAP-01 | Host-wide session cap | At the cap, a new session is rejected; existing sessions remain usable |
| CAP-02 | Per-session conversation cap | One session cannot consume all Host capacity |
| CAP-03 | Host-wide conversation cap | A new conversation is predictably rejected without partial creation |
| CAP-04 | Per-conversation active request cap | A second concurrent request is rejected/conflicted; no duplicate execution occurs |
| CAP-05 | Host-wide active request cap | New requests receive the agreed rejection when the global cap is exhausted |
| CAP-06 | Fairness between sessions | A saturated session does not block permitted operations from another session |
| CAP-07 | Pending proposal cap | Overflow fails closed; no action executes and the approval gate is not bypassed |
| CAP-08 | SSE stream caps | Exceeding session/Host caps rejects or closes only the excess stream |
| CAP-09 | Replay event-count cap | Agreed reset/snapshot behaviour applies; memory does not grow beyond the cap |
| CAP-10 | Replay byte cap | Byte cap is enforced even with a small number of large events |
| CAP-11 | Maximum SSE event | An event above the payload cap is rejected or safely handled without meaning-changing truncation |
| CAP-12 | Per-conversation/Host history bytes | New writes cannot cause unbounded growth; behaviour is explicitly reported to the client |
| CAP-13 | Idempotency record caps | Per-session and Host-wide caps are enforced; retries do not create side effects |
| CAP-14 | Request body boundary | A body within the limit is accepted; an oversized body receives 413 before runtime dispatch |
| CAP-15 | User text UTF-8 boundary | UTF-8 byte size, not character count, is checked; oversized input is rejected |
| CAP-16 | Headers and URL boundary | Oversized aggregate headers or request target are rejected before processing |
| CAP-17 | JSON structural limits | Depth/field overflow is rejected before DTO/runtime dispatch; the parser does not crash the process |
| CAP-18 | DTO/proposal response cap | Oversized response/projection receives the agreed safe rejection; errors reveal no secrets |
| CAP-19 | History pagination | Page count and response bytes are enforced; cursor ordering produces no duplicates or gaps |
| CAP-20 | Message rate and burst | Limit and burst follow the agreed algorithm; excess receives 429/Retry-After |
| CAP-21 | Read rate and burst | Read budget is separately bounded; health/status are not displaced by ordinary reads |
| CAP-22 | Reconnect rate | Exceeding the reconnect budget triggers backoff/explicit state, not endless connections |
| CAP-23 | Recovery after capacity release | After a resource is released, a permitted new request succeeds without Host restart |
| CAP-24 | Overload and shutdown | Host stops admission and follows the accepted shutdown contract; unknown operations are not reported as successful |
| CAP-25 | Cross-platform repeatability | Applicable checks pass separately on Windows and Ubuntu, with platform differences recorded |

## 6. Backpressure and rejection behaviour

Before implementation, agree for each resource:
- exact status and stable error code;
- whether rejection is immediate or a bounded queue is allowed;
- whether a request can be retried and what signal permits it;
- how the client learns that no request/proposal was created;
- whether partially allocated resources are released;
- what health/status reports during degradation;
- which resources remain reserved for Host management.

Baseline requirement: no queue by default. If a specific queue is separately approved, it must have hard count/byte caps, a deadline, and a fairness policy. Invisible waiting without a visible state is prohibited.

Overload errors must be normalized and must not contain request bodies, credentials, stack traces, provider responses, or internal paths. Retry-After is supplied only when the server can reasonably state an interval; the client must not turn 429/503 into an aggressive retry loop.

## 7. Rate-limiting and fairness algorithm — open decisions

The Resource Limits Proposal v1.1 suggests token bucket for bursts, but the algorithm is not yet approved. Before implementation, decide:
1. monotonic clock and time-window precision;
2. token bucket or another algorithm for each operation class;
3. separate budgets for health/status, reads, message submission, reconnect, and SSE;
4. how concurrent requests and multiple tabs in one session are counted;
5. isolation keys and fairness between sessions;
6. counter behaviour on Host restart and cleanup;
7. Retry-After rounding and prohibition of hidden client retries;
8. protection against bypass through parallel connections.

Tests must verify the semantics, not force an unapproved algorithm.

## 8. Safe test procedure

- Use separate temporary profiles and synthetic data.
- Run load only after separate authorization and on an isolated test machine.
- Do not use production provider credentials, user memory, or real proposals.
- Set an external time, CPU, and memory ceiling for the test process itself.
- Verify that the load generator and its child processes stop after every scenario.
- Do not treat a successful HTTP response as proof that no extra side effects occurred: inspect request/proposal/action counts.
- Record Windows and Ubuntu results separately.
- On failure, retain a minimal safe diagnostic package without secrets or request bodies.

## 9. Decisions required before implementation

1. Accept or change count/byte caps at each level.
2. Approve exact error codes and retry semantics for each rejection.
3. Approve the rate-limiting and fairness algorithm.
4. Define reserved capacity for health/status, shutdown, and management operations.
5. Approve replay overflow and snapshot consistency policy.
6. Approve history behaviour at the byte cap: reject, retain, or archive.
7. Approve pending-proposal overflow behaviour without bypassing the approval gate.
8. Define which resources and counters reset on Host restart.
9. Define which metrics status may expose without leaking internal details.
10. Align capacity limits with TTL/cleanup and the lifecycle test plan.
11. Approve minimum test-machine characteristics and a repeatable load methodology.
12. Confirm separate Windows/Ubuntu acceptance criteria.

## 10. Evidence and current status

Report every CAP scenario separately:
- **PASS** — the criterion was reproducibly met;
- **FAIL** — a violation was recorded;
- **NOT TESTED** — no run or sufficient evidence exists.

**Current status: NOT TESTED / IMPLEMENTATION NOT AUTHORIZED.** This is a future test plan. No CAP scenario has been run; numeric limits remain candidates; the Host/Client API runtime is not implemented. Repository CI does not replace capacity/load testing.

Related documents:
- [Host/Client API resource-limits proposal v1.1](./En_HOST_CLIENT_RESOURCE_LIMITS_PROPOSAL_V1_1.md)
- [Client API Protocol Specification v1](./En_CLIENT_API_PROTOCOL_SPEC.md)
- [Client Surface Interaction Contract](./En_CLIENT_SURFACE_INTERACTION_CONTRACT.md)
- [Host Session and Conversation Lifecycle Test Plan v1](./En_HOST_SESSION_CONVERSATION_LIFECYCLE_TEST_PLAN_V1.md)
- [Host Lock Recovery Test Plan v1](./En_HOST_LOCK_RECOVERY_TEST_PLAN_V1.md)
- [Runtime Host and Client API threat model v1](../Security/En_RUNTIME_HOST_CLIENT_API_THREAT_MODEL_V1.md)
- [Runtime Host / Client API Implementation Gate v1](./En_RUNTIME_HOST_CLIENT_API_IMPLEMENTATION_GATE_V1.md)
