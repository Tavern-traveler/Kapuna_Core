# Client API v1 Specification — Local Surface Protocol

[Русская версия](../../../Ru/Technical/Architecture/Ru_CLIENT_API_PROTOCOL_SPEC.md)

## Status and scope

**Design specification; documentation only, no implementation.** This document expands the [Client API / host-boundary ADR](./En_CLIENT_API_HOST_BOUNDARY_DESIGN.md) and defines the first application contract for Web and Electron through one Runtime Host.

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

All listed endpoints, SSE, Conversation Service, session registry, host adapter, and UI contract remain design only. Current CLI commands continue to use the existing composition and have not migrated to the Client API.
