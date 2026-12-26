# ADR Review: Runtime Host and Client API v1 — Decision and Gap Register

[Русская версия](../../../Ru/Technical/Architecture/Ru_ARCHITECTURE_DECISION_REVIEW_HOST_CLIENT_V1.md)


## Addendum dated 2026-12-26 — update after the authorized initial implementation

After DEC-03/04/05 were approved and the project owner separately authorized the initial implementation, the Client API /session/... subset was implemented inside the existing application process on 127.0.0.1. Live checks covered the real LLM message/proposal/approve/reject path, session isolation, and selected HTTP boundary/cap/rate scenarios. This is partial implementation evidence, not completion of the architecture track.

Open items include the standalone Runtime Host, launcher/single-instance lock/discovery/recovery, full /api/v1 protocol, SSE/reconnect, idempotency, cancellation, history pagination, browser session/CSRF controls, Web/Electron, full LIF/CAP/LCK acceptance, and several HTTP limits. One HTTP 502 remains unexplained; continuation returning new proposals is an unconfirmed source-review candidate. The Implementation Gate remains NOT PASSED. Candidate values not approved by DEC remain proposals; Stage 7 is closed only within the local Ollama/application-adapter scope.

## 2026-12-25 — Architecture Decision Review v1

**Status:** architecture decision review and implementation gate; documentation only. This review does not accept candidate values as final decisions or authorize implementation. It consolidates the Runtime Host, Client API, Web, Electron, and shared Client Surface ADRs.

### 1. Status labels

- **Recorded in design** — an existing architectural boundary, not proof of implementation.
- **Recommended position** — a proposed safe direction that still requires explicit acceptance.
- **Open blocker** — insufficient information exists for safe implementation.
- **Implementation verification** — compliance must be demonstrated by tests on Windows and Ubuntu.

### 2. Recorded architectural baseline

| Area | Current position | Boundary |
|---|---|---|
| Runtime ownership | One Runtime Host per user profile | Web/Electron do not create a second runtime |
| Network | Loopback only; baseline 127.0.0.1 | LAN/WAN and external-interface fallback prohibited |
| Port | OS-assigned ephemeral port | Publish endpoint only after bind/readiness |
| Trust | Host trusted; Web/renderer untrusted | DTO allowlist; secrets/internal objects stay in Host |
| Approval | One existing approval gate | Forward decisions only for the exact proposal ID |
| Concurrency | One active request per conversation | Duplicate/racing submission cannot run in parallel |
| Disconnect | Disconnect/SSE loss/window close is not cancellation | Cancel is a separate operation by request ID |
| Restart | Sessions/conversations are temporary and lost on Host restart | No replay or automatic credential recovery |
| Web | Host starts separately; browser attaches | UI and API share one Host/origin |
| Electron | Main owns spawn/attach; renderer never launches processes | Controlled packaged Host entrypoint only |
| Audio | No microphone activation at app startup | Explicit action only; always-on/wake-word/background recording excluded from v1 |

This is the documented architecture baseline, not evidence of implementation.

### 3. Candidate and open-decision register

| Topic | Current state | Next step | Status |
|---|---|---|---|
| Single-instance lock | OS-backed lock or vetted cross-platform library | Select concrete primitive after Node/Electron/Windows/Ubuntu validation; PID is metadata only | Blocker |
| Stale lock | No deletion based only on age/missing PID | Fail closed and document manual recovery | Baseline recorded; test required |
| Endpoint descriptor | Atomic publication after readiness | Private per-user runtime directory, no credentials, instance-ID handshake | Implementation verification |
| Bind | 127.0.0.1 + ephemeral port | Retain; IPv6 ::1 requires separate decision and tests | Candidate |
| Web launch | Host separate from browser | Agree launcher/CLI and reconnect UX | Acceptance required |
| Electron launch | Main spawn-or-attach | Agree packaged runtime and orphan-Host behaviour | Acceptance required |
| Shutdown | Sequence defined; 15 seconds is a candidate | Define stage budgets and test stuck provider/action before acceptance | Blocker |
| Session TTL | Idle TTL undefined | Agree idle/absolute TTL, rotation, revoke/logout, and multi-client semantics | Blocker |
| Conversation TTL | Idle TTL/cleanup undefined | Agree expiry, maximum lifetime, and active-request expiry behaviour | Blocker |
| Idempotency | 16–128 ASCII; 10 minutes is a candidate | Agree format, scope, record cap, and cleanup | Candidate |
| SSE replay | 256 events/conversation is a candidate | Add byte cap, event payload cap, heartbeat, idle timeout, and overflow semantics | Blocker |
| HTTP limits | 64 KiB body and 16 KiB UTF-8 text are candidates | Define header/URL/JSON-depth/response-byte limits | Candidate/blocker |
| Session limits | 16 conversations and 4 SSE streams/session are candidates | Add Host-wide caps and validate load | Candidate |
| Rate limits | 10 messages/min and 60 reads/min/session are candidates | Agree burst/window algorithm, Retry-After, and separate health/events budgets | Candidate |
| History pagination | Required; page size undefined | Define cursor, ordering, maximum page size, and response cap | Blocker |
| Proposal limits | No global pending-proposal/argument cap | Define per-request/conversation count and byte caps; fail closed on overflow | Blocker |
| Global concurrency | No Host-wide active-request cap | Define cap, fairness, and backpressure | Blocker |
| Request deadlines | Host-owned runtime/provider policy | Agree API deadline, provider timeout, and cancellation grace | Requires agreement |
| Android | PC loopback is not reachable from a separate Android device | Local Android Host or separate future architecture only; no LAN workaround | Boundary recorded |

### 4. Contracts required before implementation

1. **Session lifecycle:** idle TTL, absolute TTL, rotation, revoke/logout, multiple tabs/clients, and restart.
2. **Conversation lifecycle:** idle TTL, maximum age, cleanup, per-session cap, and expiry during an active request.
3. **Bounded memory:** Host-wide limits for sessions, conversations, requests, pending proposals, replay events, and aggregate history.
4. **Pagination:** cursor semantics, ordering, page size, response-byte cap, and history changes between pages.
5. **SSE:** maximum event size, total replay-buffer byte cap, heartbeat, idle timeout, reconnect limit, and overflow/reset.
6. **HTTP boundary:** header/URL limits, JSON depth/field count, DTO response bytes, content type/encoding, and rejection before JSON parsing.
7. **Concurrency:** Host-wide/per-session active-request caps, no hidden queue by default, fairness, and backpressure.
8. **Shutdown:** stage budgets, stuck provider/action, audit-flush failure, and clean/unclean exit.
9. **Lock/discovery:** concrete library/OS primitive, process identity validation, atomic descriptor replacement, ACL/permissions, and manual recovery.
10. **Electron ownership:** orphan Host on crash/quit/update, controlled runtime packaging, and prevention of a second instance.
11. **Security verification:** Origin/Host/CSRF/DNS-rebinding, session fixation/rotation, secret leakage, DTO allowlist, IPC sender/frame validation, and abuse/rate tests.

### 5. Closure sequence

1. Accept or reject TTL, API limits, replay bounds, and shutdown deadline; do not promote candidates to normative values without a decision.
2. Define bounded-resource rules for the whole Host, not only per session.
3. Complete lock/discovery and endpoint descriptor.
4. Complete pagination/SSE/HTTP byte limits and backpressure.
5. Complete session/conversation expiry and request/shutdown race semantics.
6. Prepare the threat model and Windows/Ubuntu test matrix.
7. Then run a separate implementation gate.

### 6. Overall status

**Architecture review partially closed; implementation gate NOT passed.** Architectural boundaries and trust/approval/lifecycle invariants are documented. The concrete lock primitive, TTLs, Host-wide memory/concurrency caps, exact HTTP/SSE/history limits, and shutdown budgets remain blockers. Candidate numbers are not accepted settings.

This document does not change config/llm.json, approval policy, audio settings, Stage 7, or Stage 10. Runtime Host, Client API, Web, and Electron are not implemented.
