## Addendum dated 2026-12-26 — manual local verification of the initial subset


## Addendum dated 2026-12-26 — expanded live verification of the initial subset

On source HEAD 0571dec20b6d7ae96f14f09a3e9facadaee67de1, the user tested the initial /session/... subset from Windows PowerShell with a temporary external Ollama ministral-3:3b profile. A real POST message returned a model response; in a separate scenario, the model created a memory.recall proposal, HTTP approve returned success, and the model continuation reported no matching memory records. HTTP reject also returned success, and the proposals list was empty after the decision. The raw tool payload was not separately captured.

Verified: Host/Origin 403, 70,000-byte body → 413, incorrect Content-Type → 415, malformed JSON → 400, token in query string → 401, direct POST /memory/write → 404, read rate limit (61st request → 429), 8-session cap (9th session → 429), 16,385-byte user text → 413, cross-session token isolation, and proposal ownership. Repeated GET status did not renew idle TTL; a message renewed session idle TTL while absolute TTL remained unchanged. Conversation idle TTL was not compared in that test.

Still untested: 10 message submissions/minute, header/URL/JSON-depth/response-byte limits, real-time TTL expiry, full LIF/CAP/LCK acceptance, full /api/v1/conversations/... protocol, history/pagination, request cancellation, SSE/reconnect, and idempotency. One HTTP 502 REQUEST_FAILED remains unexplained. Continuation returning new proposals remains an unconfirmed source-review candidate requiring a dedicated test/reproduction.

This entry corrects the earlier 2026-12-26 addendum, which recorded that the real LLM message path had not yet been tested. That entry remains as a historical initial-subset checkpoint. The full Runtime Host / Client API Implementation Gate remains NOT PASSED.

Manual verification from Windows PowerShell confirmed bootstrap, reading an empty proposal list, reading session status, closing a session, and rejection of authorization after close (HTTP 401). With the committed LLM configuration disabled, `POST /message` returned HTTP 503; source inspection identifies this branch as `LLM_DISABLED`. The project model is `ministral-3:3b`, but no real request to it was made through Client API in this run. Full report: [Client API local verification results](./En_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md).

This establishes only the listed manual scenarios for the initial loopback subset. HTTP approve/reject with real proposals, the LLM message path, LIF/CAP/LCK matrices, and the full target `/api/v1/conversations/...` protocol remain untested/unimplemented to the relevant extent. The Implementation Gate remains NOT PASSED.

# Client API v1 Specification — Local Surface Protocol

[Русская версия](../../../Ru/Technical/Architecture/Ru_CLIENT_API_PROTOCOL_SPEC.md)

## Addendum dated 2026-12-25 — target protocol mapping and initial subset

**Implemented initial subset:** `POST /session/bootstrap`, `POST /session/{id}/message`, `GET /session/{id}/proposals`, `POST /session/{id}/proposals/{proposalId}/approve`, `POST /session/{id}/proposals/{proposalId}/reject`, `GET /session/{id}/status`, `POST /session/{id}/close`. The server binds only to `127.0.0.1`; the token is carried only in a header.

| Target `/api/v1` resource | Initial-subset coverage |
|---|---|
| Health/status | Partial: session status only; no general Host health/status |
| Conversation create/read | Bootstrap creates one conversation; no separate GET |
| Conversation messages | POST message covered; GET history/pagination not covered |
| Requests/status/cancel | No separate request resource or cancel endpoint |
| Proposal list/decision | Covered within one session |
| SSE/events | Not covered |
| Idempotency/replay API | Not covered; proposal replay/expiry remain enforced by the gate |
| Web/Electron adapters | Not covered |

The full `/api/v1/conversations/...` protocol is **not implemented**. Limits and lifetimes are the approved DEC-01—DEC-05; the safe LLM config remains disabled.

## Addendum dated 2026-12-25 — v1 session, event, and limit contracts

**Status:** target wire contract; the initial `/session/...` subset is implemented and described in the addendum above. The full `/api/v1/conversations/...` protocol remains a target and is not implemented. DEC-01—DEC-05 values are approved for the initial subset.

### Bootstrap and client sessions

- The Host creates a short-lived client session separately from a conversation. A session binds a local client to its accessible conversations; a conversation ID is not a credential.
- Web bootstrap occurs only through a page served by the same Host/origin. The Host issues a host-only cookie with HttpOnly and SameSite=Strict; the session credential is never placed in a URL, fragment, localStorage, or sessionStorage.
- Web mutations use a separate random CSRF token in a custom header. The bootstrap page provides it and the UI keeps it in memory only. Neither the cookie nor CSRF token proves OS identity.
- For Electron, the bootstrap credential is passed only between trusted main and Host through a controlled launch IPC/stdin channel; it is never passed to renderer/preload or written to URLs or ordinary logs.
- Client sessions and conversations are temporary in-memory resources. A Host restart revokes all sessions and ends all conversations; automatic credential recovery or request replay after restart is prohibited.
- Client disconnection does not cancel a request in v1. Explicit cancellation uses only POST /requests/{id}/cancel.

### Concurrency and ownership

- Different conversations may be processed independently within shared Host resource limits.
- A conversation permits at most one active request. A second message submission returns 409 CONFLICT with safe current state.
- Multiple clients under one local profile may read one conversation. Approve/reject is resolved atomically by the gate; repeated or competing decisions cannot execute a proposal twice.
- A session does not allow a client to select a provider, change permissions, read persistent memory, or call an action directly.

### Idempotency-Key

- POST /conversations/{id}/messages and POST /proposals/{id}/decision require Idempotency-Key; POST /requests/{id}/cancel is idempotent by request ID.
- A key is scoped to the current client session and operation type. Repeating the same key with the same payload returns the original result; reusing it with a different payload returns 409 IDEMPOTENCY_CONFLICT.
- **Candidate:** 16–128 safe ASCII characters; retain the result record for 10 minutes in Host memory. The table is cleared on restart; requests are not replayed.
- Idempotency does not replace the approval gate or permit repeated execution of a side-effecting action.

### SSE reconnect and recovery

- eventId is unique within one Host instance and monotonic within the event stream; it is not a global or durable cursor.
- A reconnecting client sends Last-Event-ID. The Host replays events while the cursor remains in the bounded in-memory replay buffer.
- **Candidate:** up to 256 events per conversation; the buffer is cleared when the Host stops. On overflow, the oldest events are removed.
- If the cursor is missing/stale or belongs to another Host instance, the Host sends stream.reset with no private payload; the client fetches fresh conversation/request/proposal snapshots through GET.
- SSE is read-only. Decisions and cancellation use separate HTTP mutation requests. Losing SSE does not change request state.

### HTTP status and error mapping

| HTTP | Stable codes (examples) | Semantics |
|---|---|---|
| 400 | INVALID_INPUT, INVALID_IDEMPOTENCY_KEY | invalid schema/value |
| 401 | SESSION_REQUIRED, SESSION_EXPIRED | no valid client session |
| 403 | ORIGIN_REJECTED, CSRF_REJECTED | browser boundary rejected the request |
| 404 | NOT_FOUND | resource is absent or not accessible to this session |
| 409 | CONFLICT, IDEMPOTENCY_CONFLICT, PROPOSAL_ALREADY_RESOLVED | state conflict or repeated operation |
| 413 | BODY_TOO_LARGE | body limit exceeded |
| 415 | UNSUPPORTED_MEDIA_TYPE | unsupported Content-Type |
| 422 | PROPOSAL_EXPIRED, INVALID_DECISION | syntactically valid request cannot be accepted |
| 429 | RATE_LIMITED | rate limit exceeded; include Retry-After when available |
| 503 | HOST_STOPPING, HOST_NOT_READY | temporary Host unavailability |
| 500 | INTERNAL_ERROR | safe normalized internal error |

External messages never expose stack traces, absolute paths, internal arguments, provider response bodies, or secrets. Set retryable only according to the defined code semantics, not merely because the HTTP status is 5xx.

### Candidate initial v1 limits

| Resource | Candidate | Notes |
|---|---:|---|
| JSON request body | 64 KiB | before JSON parsing and runtime dispatch |
| User text | 16 KiB UTF-8 | separate from LLM maxInputChars; runtime may reject a lower effective limit |
| Conversations | 16 per client session | deletion/idle cleanup need a separate lifecycle contract |
| SSE streams | 4 per client session | close excess connections predictably |
| Replay buffer | 256 events per conversation | memory of one Host only |
| Message submissions | 10 per minute per client session | separate from provider timeout |
| Read requests | 60 per minute per client session | health/status may have a separate budget |

These are not active settings and are not values from config/llm.json. Before implementation, validate candidates on an ordinary desktop, Windows/Ubuntu, a slow provider, multiple conversations, and repeated reconnects. Limits may be configurable only through trusted Host configuration, never by the client.

### Deadlines and cleanup

- Proposal expiry remains owned by the existing approval gate; Client API does not extend TTL.
- Request deadline comes from host-owned runtime/provider policy; a client cannot increase it in the payload.
- Session idle TTL, conversation idle TTL, and exact cleanup policy remain open. Do not infer them from proposal TTL or Idempotency-Key retention.
- Message history snapshots require pagination and a finite page size before implementation; unbounded full-history responses are prohibited.

### Host shutdown and active request state

Host shutdown is a separate lifecycle operation, not equivalent to an explicit `POST /requests/{id}/cancel`. It must not be presented as user cancellation and is not consent to a proposal. The Host stops accepting new operations and completes or boundedly waits for active operations within the agreed shutdown deadline. Incomplete operations are never replayed after restart; prior client sessions and conversations become invalid. If a terminal result is available before the Host closes, it reflects the actual result or a safe shutdown error, never a substituted `cancelled` state. After a crash/forced termination, the client performs a new bootstrap and infers no outcome from disconnection alone.

### Contract tests before implementation

Required checks: bootstrap/session isolation; no credentials in URL/storage/logs; CSRF and Origin/Host rejection; session expiry/revocation; body/text limits; per-session rate limits; one active request per conversation; duplicate Idempotency-Key with same/different payload; concurrent approve/reject; cancel idempotency; SSE replay, stale cursor, and stream.reset; Host-restart invalidation; safe error mapping; no token streaming or private fields in DTOs.

## Status and scope

**Target specification; the full protocol remains a design target, while the initial `/session/...` subset is implemented separately.** This document expands the [Client API / host-boundary ADR](./En_CLIENT_API_HOST_BOUNDARY_DESIGN.md) and defines the first application contract for Web and Electron through one Runtime Host.

This specification adds no routes, server, transport code, sessions, UI, configuration, or tests. All routes and schemas below are target contracts, not currently available endpoints. Implementation requires a separately agreed stage and security review.

## 1. Core decisions

- Versioned prefix: `/api/v1`.
- HTTP + JSON for commands and state snapshots.
- Server-Sent Events (SSE) on a separate read-only event endpoint for state changes.
- In the first desktop/web configuration, the Web UI and API share one loopback origin. Wildcard CORS is not used.
- The Electron renderer does not call the API directly: Electron main uses the Client API and passes bounded data through an allowlisted preload/IPC bridge.
- One Runtime Host serves one user profile. All surfaces use one host-owned model for sessions, requests, and approval.
- No token-by-token streaming in v1: current provider adapters do not expose a shared streaming contract. The UI receives lifecycle state and final text; streamed fragments require a separate provider/API decision.

## 2. Resources and lifecycle

### Conversation

A Conversation is a temporary runtime session with its own message history and request state. The first version keeps history in Host memory; it is not the user's persistent memory. Restarting the Host ends all conversations. Persistent MemoryStore records remain a separate mechanism.

Each conversation has an opaque random ID. The client does not assign internal session IDs or submit host objects.

### Request

Each accepted message creates a request with a unique request ID. Target states:
- `accepted` — accepted by the Host and waiting for processing to start;
- `running` — being processed;
- `awaiting_approval` — proposals are waiting for a decision;
- `cancelling` — cancellation was requested but is not yet confirmed;
- `completed` — a final response was received;
- `cancelled` — the Host confirmed cancellation;
- `timed_out` — the deadline expired;
- `failed` — the request ended with a normalized error.

At most one request may be active in a conversation. A second message while a request is active receives a state conflict rather than hidden parallel processing. Messages are not queued automatically.

### Proposal

A Proposal is an untrusted model suggestion that passed host-side validation and awaits a decision. The client receives only a safe projection: proposal ID, display action name, approved-to-display material arguments, status, and expiry. Internal call IDs, permits, authorizer state, tool schemas, and private objects are not exposed.

## 3. Target endpoints

| Method and path | Purpose | Result |
|---|---|---|
| `GET /api/v1/health` | Minimal process availability check | `ok`, protocol version, readiness without secrets |
| `GET /api/v1/status` | Safe runtime status | allowlisted state, uptime, and safe capability flags |
| `POST /api/v1/conversations` | Create a temporary conversation | `conversationId`, `createdAt`, `state` |
| `GET /api/v1/conversations/{id}` | Read conversation metadata | state and timestamps |
| `GET /api/v1/conversations/{id}/messages` | Read bounded current conversation history | ordered user/assistant messages |
| `POST /api/v1/conversations/{id}/messages` | Submit user text | `202 Accepted`, `requestId`, initial state |
| `GET /api/v1/requests/{id}` | Read a request snapshot | state and available final result/error |
| `POST /api/v1/requests/{id}/cancel` | Request cancellation of an active request | acknowledgement that cancellation was requested |
| `GET /api/v1/conversations/{id}/proposals` | List pending proposals | safe proposal projections |
| `POST /api/v1/proposals/{id}/decision` | Submit an explicit decision for one proposal | result of processing through the host gate |
| `GET /api/v1/events?conversationId={id}` | Receive lifecycle events | SSE event stream |

`POST /messages` accepts JSON such as `{"text":"..."}`. Empty text, unknown fields, invalid encoding, and values beyond configured limits are rejected before invoking the runtime.

A proposal decision accepts only `{"decision":"approve"}` or `{"decision":"reject"}`. Additional fields, including actor, permission, action name, arguments, and execution result, are prohibited.

`POST /requests/{id}/cancel` does not mean the request is already cancelled. The client receives a separate terminal state through a request snapshot or event. If the request has already completed, the API returns its actual state and does not retroactively change the result.

## 4. SSE events

Initial event contract:
- `request.accepted`;
- `request.started`;
- `request.awaiting_approval`;
- `proposal.created`;
- `proposal.resolved`;
- `request.completed`;
- `request.cancelled`;
- `request.timed_out`;
- `request.failed`;
- `runtime.status_changed`.

Each event contains `eventId`, `type`, `occurredAt`, optional `conversationId` and `requestId`, and a minimal type-specific payload. Events never contain system prompts, hidden context, chain-of-thought, provider credentials, internal objects, or sensitive arguments.

SSE is for state and completed results, not tokens. After reconnect, a client can recover current state through GET endpoints. Replay across a Host restart is not guaranteed; in-memory event history has an implementation-defined bound.

## 5. Shared conversation and tool-proposal model

Implementation requires a host-owned Conversation Service that coordinates:
- independent temporary history for each conversation;
- text requests to the LLM;
- the bounded tool-request flow;
- association between requests and pending proposals;
- conversation continuation after approve/reject;
- cancellation and timeout;
- safe event and projection generation.

The current `LLMConversationSession` and `LLMToolRequestOrchestrator` are separate components with different history models. The current composition creates one `LLMConversationSession`, while the orchestrator starts a tool-request turn with its own message set. This is not a ready multi-client conversation service. Web/Electron must not connect directly to these objects or assume their histories are already unified.

The Conversation Service must use the existing approval gate. An explicit client decision is forwarded for the exact proposal ID through a host-owned facade; only the gate rechecks expiry, state, schema, permission, and execution eligibility. The Client API does not execute actions itself.

## 6. Cancellation and concurrent operations

Cancellation is addressed by request ID and owned by the Host. Repeated cancel requests must be safe and idempotent. A proposal decision received after expiry or resolution must not execute the action again. Concurrent approve/reject attempts for one ID must produce at most one accepted decision through the existing gate.

Cancellation does not roll back an action that has already completed. The API must distinguish `cancelling`, `cancelled`, and `completed`; absence of terminal confirmation is not treated as successful cancellation. Guarantees about stopping provider computation or action side effects are defined by their own contracts and tests.

## 7. Response and error format

A successful synchronous response uses the envelope `{"ok":true,"data":{...}}`. An error uses `{"ok":false,"error":{"code":"...","message":"...","retryable":false}}`. Asynchronous request acceptance returns HTTP 202 and a request ID.

Error codes must be stable and machine-readable, for example `INVALID_INPUT`, `NOT_FOUND`, `CONFLICT`, `PROPOSAL_EXPIRED`, `PROPOSAL_ALREADY_RESOLVED`, `RATE_LIMITED`, `HOST_STOPPING`, `REQUEST_CANCELLED`, `REQUEST_TIMEOUT`, and `INTERNAL_ERROR`. External responses do not expose stack traces, absolute paths, internal arguments, provider error bodies, or secrets.

Repeatable POST operations use `Idempotency-Key`. Repeating a message key returns the original request rather than creating a second generation. Repeating an approve/reject key returns the original result and does not repeat execution.

## 8. Security and constraints

- Loopback only; LAN/WAN and external binding are prohibited.
- Web UI and API share one origin; wildcard CORS is prohibited.
- Host and Origin are validated; requests that do not match the local UI origin are rejected.
- CSRF and session bootstrap must be defined before implementation. Session secrets must not be placed in URLs, query strings, fragments, or localStorage.
- Loopback and a session token are not OS-level authentication and do not prove the identity of a local process.
- All bodies, headers, IDs, strings, history, proposal counts, and request rates have finite limits. Exact values must be selected and tested before implementation rather than implied by this ADR.
- Cookies, session/CSRF tokens, Authorization headers, secrets, provider credentials, and sensitive argument values are never logged.
- A client cannot select a provider, change configuration, grant permissions, invoke an action, or directly read/write persistent memory.

## 9. Compatibility and first-version boundaries

The first version targets local text dialogue and tool-proposal review/approve/reject. It does not include:
- durable conversation transcript storage;
- history synchronization across devices;
- remote/multi-user access;
- file or image uploads;
- Vision capture or desktop control;
- STT/TTS, microphone capture, voice UI, or voice approval;
- streaming token deltas;
- arbitrary actions or direct MemoryStore/ActionRegistry APIs.

Future capabilities are added through a new version or a compatible contract extension, not by silently changing v1 semantics.

## 10. Conditions before implementation

Before implementation, the following must be ready:
1. Runtime Host lifecycle ADR and secure discovery/bootstrap decision.
2. Conversation Service/session registry and multi-client rules.
3. Browser origin/CSRF/session threat model.
4. Numeric limits, rate limits, and shutdown deadline.
5. Contract tests for request lifecycle, cancellation, proposals, idempotency, reconnect, and fail-closed errors.
6. Security review confirming that no surface receives direct access to runtime internals.

## Explicitly not implemented

The full target /api/v1 endpoint set, SSE, standalone Runtime Host, Web/Electron adapters, and complete UI contract remain design targets. The initial /session/... subset (bootstrap, message, proposals, approve/reject, status, close) is implemented inside the existing application. Current CLI commands continue to use the existing composition and have not migrated to the Client API.
