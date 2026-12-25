# Proposal: Host/Client API v1.1 resource limits and lifetimes

[Русская версия](../../../Ru/Technical/Architecture/Ru_HOST_CLIENT_RESOURCE_LIMITS_PROPOSAL_V1_1.md)

## 2026-12-25 — proposed values for review

**Status:** design documentation only. These are not accepted settings, runtime configuration, or implementation authorization. All numbers are starting candidates for review and Windows/Ubuntu validation. Stricter existing security boundaries take precedence.

### 1. Principles

1. Limits apply at resource, client, and Host-wide levels. A per-session limit never replaces a Host-wide cap.
2. Validate sizes before JSON parsing, DTO mapping, queueing, or runtime dispatch wherever technically possible.
3. On exhaustion, return a predictable 413, 429, 409, or 503; hidden retries are prohibited.
4. Heartbeats, polling, and reads must not extend user-facing TTLs indefinitely.
5. An active request is not cancelled merely because a session/conversation expires or a connection is lost. Cancellation and Host shutdown remain separate events.
6. Temporary data belongs to one Host instance and is cleared on shutdown. Automatic replay after restart is prohibited.

### 2. Proposed TTLs

| Resource | Proposed limit | Renewal rule |
|---|---:|---|
| Client session idle | 30 minutes | Only after successful user action; not heartbeat/polling |
| Client session absolute | 12 hours | Never extend; require a new bootstrap |
| Conversation idle | 60 minutes | After an accepted user message |
| Conversation absolute | 24 hours | Never extend; then end temporary conversation |
| Idempotency record | 10 minutes | Retries do not extend expiry |
| SSE connection idle | 2 minutes without useful exchange | Close stream; do not cancel request |
| Proposal expiry | Existing approval gate | Client API cannot extend it |

Session expiry rejects new mutations with 401 SESSION_EXPIRED; UI performs a new bootstrap. It is not cancellation or approval/rejection. If conversation viewing must survive bootstrap, ownership requires a separate explicit rule.

Conversation expiry rejects new messages, marks the resource for cleanup, and allows an active request to reach a terminal state within its Host-owned deadline. Then history and related temporary events are cleared. Request activity does not extend absolute TTL.

These are recommendations. Validate long conversations, idle tabs, multiple clients per profile, and active requests at the expiry boundary.

### 3. Proposed bounded-resource model

| Resource | Per client session | Per conversation | Host-wide |
|---|---:|---:|---:|
| Client sessions | — | — | 8 |
| Conversations | 16 | — | 64 |
| Active requests | 4 | 1 | 4 |
| Pending proposals | — | 8 | 32 |
| SSE streams | 4 | — | 16 |
| Replay events | — | 256 | 2,048 |
| Replay bytes | — | 1 MiB | 8 MiB |
| Conversation history | — | 4 MiB | 64 MiB |
| Idempotency records | 128 | — | 1,024 |

These are initial caps for load testing. Every collection also needs byte and individual-field limits; record count alone does not bound memory.

On overflow:
- Do not create a new session/conversation/request/proposal when a Host-wide cap is exhausted.
- No implicit request queue by default; express backpressure with explicit 503 HOST_CAPACITY or 429 RATE_LIMITED.
- Replay buffer evicts old events only under the declared policy; if a cursor is lost, send stream.reset and let the client fetch a snapshot.
- Never silently truncate history. At the cap, reject a new record or apply only a previously defined retention policy; expose an explicit UI state.
- Proposal overflow is fail-closed: no action executes outside the existing gate and exact proposal ID.

### 4. HTTP, JSON, and pagination — proposed limits

| Area | Candidate |
|---|---:|
| Request body | 64 KiB |
| User text UTF-8 | 16 KiB |
| Aggregate request headers | 16 KiB |
| URL/request target | 4 KiB |
| JSON nesting depth | 16 |
| JSON object fields | 64 per object |
| Normalized DTO response | 256 KiB |
| History page | up to 50 messages and 256 KiB |
| Safe proposal projection | 16 KiB per proposal |

Apply limits before runtime dispatch. Validate Content-Type and UTF-8 explicitly; reject unknown fields. Limit errors must not return request bodies, secrets, stack traces, or provider responses.

Pagination: cursor is opaque to the client and scoped to the current conversation and Host instance; ordering is fixed and stable, oldest to newest. A cursor from another Host, malformed cursor, or expired cursor requires a fresh snapshot. limit cannot exceed 50. Unbounded full-history responses are prohibited.

### 5. SSE and rate limits — proposed limits

- Replay: maximum 256 events and 1 MiB per conversation; 8 MiB Host-wide.
- One event: maximum 16 KiB serialized UTF-8 payload.
- Heartbeat: every 25 seconds; it does not extend session/conversation TTL.
- Idle stream: close after 2 minutes without useful exchange; client may reconnect.
- Reconnect: no more than 6 attempts per 2 minutes per session; then back off and show an explicit UI message.
- Message submissions: 10/minute per session, burst 3; additionally 60/minute Host-wide.
- Read requests: 60/minute per session, burst 10; health/status receive a separate small budget.
- 429 includes Retry-After when recovery time is known.

Define the rate-limit algorithm; token bucket is preferred for bursts. Bound counters in memory and clear them on session expiry. Rate limiting must not block status/health so severely that clients cannot determine Host state.

### 6. Shutdown budget — 15-second candidate

| Stage | Budget |
|---|---:|
| Stop admission of new operations | 1 s |
| Close/finish SSE and listener admission | 2 s |
| Wait for active requests to reach terminal state | 9 s |
| Flush required logs and runtime cleanup | 2 s |
| Release lock and owner-only descriptor cleanup | 1 s |

These are slices of one total deadline. If it expires, the process exits as unclean; graceful shutdown must not be claimed. Do not relabel an unfinished request as cancelled, replay it after restart, or treat silence as consent.

### 7. Lock/discovery

- A PID file alone is not a lock.
- Locking provides atomic exclusive ownership through an OS primitive or vetted library.
- PID, process start time, instance ID, and profile fingerprint are owner-validation metadata; PID without start-time validation is insufficient.
- Publish the descriptor atomically after bind/readiness. It contains only instance ID, PID, start time, loopback address/port, and protocol major version.
- No session credentials, CSRF token, provider keys, or other secrets in the descriptor.
- Restrict directory and files to the current OS user through ACL/permissions.
- Ambiguous stale lock means fail-closed and manual recovery; age-only deletion is prohibited.

**Open blocker:** no concrete lock primitive/library is selected. A prototype and tests are required on Windows/NTFS and Ubuntu/Linux: crash, PID reuse, parallel startup, corrupted descriptor, ACL, and stale recovery.

### 8. Verification matrix

| Scenario | Expected result |
|---|---|
| Two simultaneous starts for one profile | One lock owner only; second attaches or safely fails |
| Crash between bind and descriptor publish | No false ready; descriptor is not trusted |
| PID reuse / stale descriptor | Instance handshake fails; fail-closed |
| Idle/absolute session expiry | New mutations rejected; no hidden cancel/approval |
| Conversation expiry during request | New messages rejected; active request not replayed |
| Host-wide cap reached | Predictable refusal; process remains manageable |
| Body/header/JSON depth exceeded | Rejected before runtime dispatch |
| Replay byte cap and stale Last-Event-ID | stream.reset and bounded snapshot |
| History pagination during new messages | No duplicates/gaps under cursor contract |
| Rate burst and multiple sessions | Fair limiting; health/status available |
| Shutdown with stuck provider/action | Deadline honored; unclean exit reported honestly |
| Windows/Ubuntu permissions | Descriptor and lock inaccessible to other OS users |

### 9. Remaining open decisions

1. Explicit owner acceptance or amendment of TTLs and numeric limits.
2. Concrete OS lock/library after a prototype.
3. Memory and latency measurements for selected caps.
4. Exact cursor format and retention during concurrent history append.
5. Host-wide rate limit and fairness for multiple local clients.
6. Security/threat model and implementation gate.

**Conclusion:** scattered gaps are now a testable set of starting proposals. The architecture review is not fully closed, and implementation is not authorized. No candidate is accepted until an explicit decision and tests.

This document does not change config/llm.json, approval policy, audio settings, Stage 7, or Stage 10. Runtime Host, Client API, Web, and Electron remain unimplemented.
