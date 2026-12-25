# ADR: shared client-surface interaction contract

[Русская версия](../../../Ru/Technical/Architecture/Ru_CLIENT_SURFACE_INTERACTION_CONTRACT.md)

Related specifications: [Client API v1](./En_CLIENT_API_PROTOCOL_SPEC.md), [Runtime Host](./En_RUNTIME_HOST_LIFECYCLE_DESIGN.md), [UI-agnostic runtime](./En_UI_AGNOSTIC_RUNTIME_DESIGN.md), [Web Surface](./En_WEB_SURFACE_DESIGN.md), [Electron Desktop](./En_ELECTRON_DESKTOP_SURFACE_DESIGN.md).

## Addendum dated 2026-12-25 — v1 baseline contract

**Status:** design decision, documentation only. It implements no UI, Client API, events, or new approval mechanism. This is the shared user-facing contract for CLI/TUI and future Web/Electron; wire schemas remain defined by Client API v1.

### Purpose and boundary

All user-facing surfaces must provide the same semantics for conversation, request lifecycle, cancellation, and approval, even when their visual design and input methods differ.

- Runtime Host and Client API own state and are the source of truth.
- A surface displays safe snapshots/events and submits bounded user operations.
- UI does not calculate execution state, assign actor, choose permissions, or execute actions.
- CLI/TUI remains the existing surface; Web and Electron are design targets, not implemented clients.
- Discord and Voice remain separate future directions. This contract does not authorize remote/multi-user access or voice approval.

### Canonical states

| Area | States | Shared meaning |
|---|---|---|
| Host connection | disconnected, connecting, ready, stopping, unavailable | Host connection and readiness |
| Conversation | active, ended, unavailable | temporary conversation within the current Host instance |
| Request | accepted, running, awaiting_approval, cancelling, completed, cancelled, timed_out, failed | lifecycle of one submission |
| Proposal | pending, approved, rejected, expired | state of one proposal through the approval gate |
| Policy notice | policy-approved | host policy allowed an eligible read-only action without a separate confirmation at that moment |

A surface must distinguish a request from a proposal: a pending proposal is not a separate request and does not mean the whole request has completed. If several proposals are pending, each is displayed and decided separately by its exact proposal ID.

States come from Host snapshots/events. Local animation, timers, an open tab, a focused window, or a connected SSE stream are not sources of truth. Unknown state is shown safely as unavailable/unknown, never guessed.

### Shared user operations

- **Send message:** submits specific text to a specific conversation. A new user submission receives a new Idempotency-Key. A retry of the same operation with the same payload reuses its original key.
- **Cancel request:** a separate explicit operation addressed to the request ID. Show cancelling first; show cancelled only after Host confirmation.
- **Approve / reject:** a separate explicit decision for the exact proposal ID. Repeated clicks, duplicate submissions, or concurrent decisions cannot execute a proposal twice.
- **Reconnect / refresh:** recovers state through Client API snapshots and available events; it does not replay mutations.
- **Create conversation:** creates a new temporary conversation; it does not promise recovery of the previous one after Host restart.

Closing a tab/window, quitting the application, reload, network loss, SSE disconnect, IPC disconnect, UI timeout, and no response are neither request cancellation nor consent to a proposal.

### Result and progress presentation

Client API v1 does not promise token-by-token streaming. While a request is active, a surface displays only real lifecycle/status updates and a clear waiting state. Final text is presented as the result only after terminal state completed. UI must not fake streaming output or report “cancelled” before Host confirmation.

For failed and timed_out states, show a safe stable error code and a clear next action. Do not display provider response bodies, stack traces, absolute paths, internal arguments, secrets, or private data.

### Approval and policy

- Human approval and policy-approved are different events and must be distinguished visually and textually.
- For human approval, the surface displays a safe projection of the action and material arguments, then waits for a separate user decision.
- A policy-approved notice reports that a preconfigured host policy made the decision; it must not be presented as a user click.
- No response, disconnect, expiry, unknown ID, error, and timeout always mean no consent.
- Actor is a structural routing/audit label, not an identity or credential. A client cannot assign or elevate actor.

### Data and recovery

Host shutdown is a separate lifecycle operation, not user cancellation of a request. It does not automatically move a request to `cancelled` and is not consent to a proposal. If the Host exits before a terminal result is available, the client does not replay the request or infer its outcome from disconnection after a new bootstrap; prior sessions/conversations are invalid.

### Data and recovery

- Conversation history in v1 is temporary Host in-memory state, not persistent MemoryStore.
- After Host restart, client sessions and conversations become invalid; the surface performs a new bootstrap and offers a new conversation.
- An unsent text draft may remain locally in the active UI's memory. It is not automatically submitted after reconnect/restart.
- Sent mutations, proposal decisions, and actions are never automatically replayed after an error or restart.
- History is requested in bounded pages; UI never requests unbounded transcripts or internal memory.
- Session credentials, CSRF tokens, provider credentials, permits, and internal objects are never stored in UI state, web storage, renderer, or ordinary logs.

### Accessibility and consistency

Semantics must remain the same for mouse, keyboard, touch, and assistive technologies:
- all meaningful actions have text labels and accessible names;
- states are never encoded only by colour, icon, sound, or animation;
- pending/approved/rejected/expired, cancelling/cancelled, and policy-approved are textually distinguishable;
- focus after submission, cancellation, and decision moves predictably;
- important changes are announced to screen readers through restrained live announcements;
- approve/reject actions and their material arguments are available before the decision;
- the interface never requires voice input or speech output as the only interaction method.

Voice input and TTS may become separate optional input/output capabilities after Stage 10 and a separate review. A spoken phrase is not approval for a consequential action in v1. This ADR does not authorize voice approval.

### Surface matrix and boundaries

| Surface | Status | Permitted role |
|---|---|---|
| CLI/TUI | current integration implemented | commands, text dialogue, proposal list, explicit decision through the existing gate |
| Web | design-only | local browser client through Client API on the same device |
| Electron | design-only | desktop client; main calls Client API, renderer uses only a narrow preload |
| Discord | future / not in v1 | separate remote/multi-user threat model and approval design required |
| Voice front-end | future / not in v1 | separate STT/TTS and consent/accessibility decisions; not a separate runtime |

### Admission conditions for implementation

Before Web/Electron implementation, agree and test:
- Client API wire contract, DTO allowlist, error mapping, session/bootstrap, limits, and pagination;
- shared snapshots/events for the listed states;
- cancellation races and late completion; duplicate submission and Idempotency-Key;
- concurrent approve/reject, proposal expiry, and replay protection;
- Host restart, reconnect, stale SSE cursor, and stream.reset;
- no secrets/internal objects in UI state, DOM, IPC, storage, or logs;
- keyboard, screen-reader, touch, responsive layout, and clear distinction between policy/human approval;
- browser Origin/Host/CSRF security and Electron IPC allowlist.

This ADR does not claim that these checks have passed and does not authorize an implementation stage. Stage 7 remains a separate open stage; CLI test status is not a substitute for Web/Desktop readiness.

## Decision history

### 2026-12-25
Created the shared UI interaction contract to align Web and Electron with Client API v1. Existing ADRs and historical checkpoints are not rewritten.
