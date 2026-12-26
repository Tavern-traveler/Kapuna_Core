# ADR: Runtime Host Lifecycle

[Русская версия](../../../Ru/Technical/Architecture/Ru_RUNTIME_HOST_LIFECYCLE_DESIGN.md)


## Addendum dated 2026-12-26 — distinction between the current API and Runtime Host

The initial Client API /session/... subset is now implemented as an HTTP server and ClientApiConversationService inside the existing application process. It listens only on 127.0.0.1. This does not mean that a separate Runtime Host exists: the current process is started by the existing application, not by a new Host launcher/lifecycle manager.

Accordingly, references to an unimplemented API server in the Explicitly not implemented section mean the standalone Host-owned server in the target architecture and the full /api/v1 protocol, not the existing initial /session subset. A standalone Host process, launcher/discovery, single-instance manager/lock, process supervision, agreed graceful-shutdown lifecycle, SSE, Web server/UI, and Electron app remain absent.

Partial session/status/close and HTTP boundary checks do not replace LIF/CAP/LCK acceptance. Runtime Host lifecycle and the Implementation Gate remain NOT PASSED.

## Addendum dated 2026-12-25 — implementation gate v1

**Status:** design expansion of this ADR; this addendum does not authorize implementation. The recommendations below are the proposed baseline for the next review. Any item marked “candidate” must be validated on Windows and Ubuntu before it becomes normative.

### Launch and ownership model

- The Runtime Host starts independently of a Web/Electron window and remains the sole runtime owner for one user profile.
- In the first local version, the Web client does not spawn processes: the user starts the Host through a trusted launcher/CLI, then opens the UI served by that same Host.
- Electron main may discover an existing Host or launch one. The renderer cannot spawn processes or choose an arbitrary executable.
- Closing a tab/window does not stop the Host or cancel an active request. Host shutdown is a separate user command/action or normal process termination.
- A background OS service, login auto-start, and remote control are outside v1.

### Single-instance lock and discovery

Recommended pre-implementation design:

1. Use a separate runtime directory for each user profile under the OS-standard per-user data/runtime location; restrict directory and file access to the current user.
2. Enforce ownership with an OS-backed exclusive lock or a vetted cross-platform locking library. A plain PID file is not a lock.
3. Lock metadata contains diagnostic fields only: host instance ID, PID, process start time, protocol version, and profile fingerprint. Validate PID together with process start time/identity to account for PID reuse.
4. Publish the endpoint descriptor atomically only after bind and readiness checks. It contains instance ID, PID, start time, actual loopback address, port, and major protocol version; never store secrets or session credentials in it.
5. A client validates the descriptor and performs a health/readiness handshake against the expected instance ID. File presence or an open port alone does not prove Host readiness or identity.
6. Do not automatically delete an unknown stale lock based only on age or a missing PID. If ownership cannot be safely verified/recovered, fail closed and report that manual recovery is required.

If a dependable OS-backed lock is unavailable on a target platform, do not launch a second Host until an alternative has been selected and tested.

### Bind address and port

- Proposed v1 baseline: an OS-assigned ephemeral port bound only to 127.0.0.1; publish the actual address and port only after successful bind.
- Binding to 0.0.0.0, LAN/WAN, or automatic fallback to an external interface is prohibited.
- IPv6 loopback (::1) may be added only as a separately tested configuration; do not assume dual-stack binding without testing port conflicts.
- The endpoint descriptor is not a credential. Browser session bootstrap and Electron main bootstrap are defined by the Client API protocol; the port is not a secret.

### Multiple clients and isolation

- Multiple local surfaces may attach to one Host within one user profile.
- Different conversations are independent; only one active request is allowed within a conversation.
- A repeated message submission must not create a parallel request: use a state conflict and the Client API v1 Idempotency-Key contract.
- Client/SSE disconnection does not cancel a request. Cancellation requires an explicit operation addressed to the request ID.
- Two clients may view one conversation, but approval/rejection of a proposal is atomic through the single approval gate; at most one decision may be accepted.
- This remains a local single-user mode, not a model for multiple OS principals or remote users.

### Shutdown and recovery

The recommended sequence is: reject new operations → close/complete SSE streams → cancel or boundedly wait for active requests → close listener → Application.stop() and required audit flush → release lock → remove the endpoint descriptor only if it belongs to the current instance ID.

**Candidate for validation:** a 15-second overall graceful-shutdown deadline. Before adoption, define per-stage budgets and test a stuck provider/action on Windows and Ubuntu. After the deadline, a supervisor may force-terminate the process only after recording an unclean shutdown; it must not report graceful success. Incomplete requests/proposals after a crash are never automatically replayed.

**Lifecycle clarification dated 2026-12-25 — Host shutdown is not request cancellation:** Host shutdown is a separate administrative process operation, not a user-issued cancel command for each active request. A client must not automatically interpret shutdown as `cancelled`; shutdown is not consent to a proposal and must not fabricate cancellation confirmation. The Host stops admitting new operations, closes/completes event streams, and waits for active operations within the shutdown deadline. Any operation that does not complete before shutdown is never replayed after a new Host starts; prior sessions/conversations become invalid. If the Host can publish a terminal result, it reports the actual result or a safe shutdown error, never a user-issued `cancelled` state. Forced termination is not reported as graceful shutdown.


### Electron packaging boundary

- Electron main is the sole owner of Host spawn/attach/stop integration.
- The Host is shipped as a controlled Node.js runtime/entrypoint with the desktop distribution; using an arbitrary Node.js executable from PATH is not a safe default fallback.
- The executable path, arguments, environment allowlist, and working directory are built by trusted main-process code. The renderer cannot supply arbitrary launch commands.
- Packaging, updates, code signing, and behavior when Electron closes before the Host exits remain separate implementation decisions.

### Decisions requiring confirmation before code

| Topic | Recommended position | What to validate/agree |
|---|---|---|
| Lock | OS-backed exclusive lock; PID is metadata only | primitive/library and recovery on Windows + Ubuntu |
| Port | ephemeral port, 127.0.0.1 | conflicts, descriptor permissions, health handshake |
| Web launch | Host starts separately; UI served by Host | launch UX and reconnect |
| Electron launch | main spawn-or-attach | ownership and app-close behavior |
| Shutdown | 15 s candidate | budgets, stuck provider/action, forced-stop semantics |
| Clients | multiple clients; one active request per conversation | client and SSE limits |
| Data directory | private per-user runtime/data directories | platform paths, ACLs/permissions, cleanup |

Until these items and the contract/security tests are agreed, the Runtime Host remains design-only.

## Status and scope

**Architecture decision recorded; design only, no implementation.** This ADR defines one Runtime Host process that owns a single Kapuna_Core runtime instance and exposes a bounded Client API to local user-facing surfaces.

This document adds no server, process launcher, session manager, IPC, configuration, commands, tests, or system service. It does not change the status of Stages 4, 5, 7, or 10.

## Decision: one host, one runtime

The Runtime Host is a separate trusted Node.js process and the sole runtime composition root for connected client surfaces.

The Host owns:
- configuration loading and validation;
- creation of one Application instance and the runtime components;
- MemoryStore and WorkingMemoryStore;
- the LLM boundary, conversation services, ActionRegistry, PermissionManager, and the single approval gate;
- the bounded Client API server and its host-owned adapter;
- request lifecycle, local sessions, and logging.

Web and Electron are clients of the Host. They do not create their own runtime, load internal core modules, or receive the privileged composition object. In Electron, the main process communicates with the Host; the renderer receives only a narrow allowlisted preload API.

The current `initializeComponents()` function creates components inside the caller's process. That is the existing composition mechanism, not an implemented Runtime Host or a public UI API.

## Process ownership and surface attachment

The Host exists independently of any one client window:
- The Web client attaches to an already-running Host through same-device loopback.
- The Electron main process may launch the Host if it is not running, or attach to an existing instance.
- Closing a window or browser tab does not automatically stop the Host.
- Host shutdown is a separate explicit user action or normal process termination.
- No surface may create a second runtime for the same user profile.

The first local mode permits one active Host per user profile. The single-instance lock, existing-process discovery, and secure delivery of the endpoint/session must be selected before implementation. A PID file alone is insufficient without validating process ownership and the actual endpoint.

## Lifecycle states

The Host exposes bounded states:
- `stopped` — the process is not serving clients;
- `starting` — configuration, runtime, and API are being initialized;
- `ready` — the runtime is started and the loopback API accepts requests;
- `degraded` — the Host is reachable, but an optional capability is unavailable;
- `stopping` — new requests are rejected while controlled shutdown runs;
- `failed` — startup or operation failed and requires intervention or a new launch.

The Host must not report `ready` merely because a TCP port is open: the application, host adapter, and API must pass their readiness checks.

## Startup

Target order:
1. Validate the safe profile and permitted startup options.
2. Acquire single-instance ownership for the user profile.
3. Create runtime components exactly once.
4. Start Application and required host-owned services.
5. Start the Client API on loopback only.
6. Verify the actual bind address and API readiness.
7. Publish safe connection information to the client.

On any failure, the Host rolls back components already started, closes the listener, releases the lock, and never falls back to an external interface. A failed bind or port conflict must not trigger automatic LAN/WAN binding.

## Graceful shutdown and failure

During graceful shutdown, the Host:
1. enters `stopping` and stops accepting new operations;
2. stops accepting new user messages and proposal decisions;
3. closes or completes event streams;
4. cancels or waits a bounded time for active requests under an agreed shutdown deadline;
5. closes the API listener;
6. calls Application.stop() and waits for its required shutdown and log-flush work;
7. releases single-instance ownership.

The shutdown deadline and behaviour when it expires must be defined before implementation. The Host must not report successful shutdown until required steps have completed.

After an unexpected process exit:
- in-memory conversation sessions, unfinished requests, and pending proposals are considered lost;
- the Host does not automatically replay requests or side-effecting actions;
- persistent memory is recovered through the existing MemoryStore guarantees;
- a new Host starts with fresh runtime state and revalidates configuration.

## Network and security

- The first Host is loopback-only; LAN/WAN, reverse proxies, and remote/multi-user use are outside this decision.
- Loopback is not authentication and does not prove the identity of a local process.
- Browser origin, Host header, CSRF/session controls, and DNS-rebinding protection must be specified before enabling the Web UI.
- The Electron renderer receives no Node.js API, secrets, internal runtime objects, or direct local-file access.
- The Host does not accept a client-supplied actor as proof of identity.
- Secrets and provider credentials remain in the trusted host layer; secure storage requires a separate decision.
- Safe defaults remain: the committed real-LLM profile is disabled, approval policy is disabled, and audio is disabled.

## Decisions required before implementation

Before code is written, specify:
- the single-instance lock and Host discovery mechanism;
- secure bootstrap for local browser/Electron sessions without putting tokens in URLs or browser storage;
- loopback port configuration and port-conflict behaviour;
- the shutdown deadline and handling of stuck requests;
- multiple-client policy and active-request exclusivity;
- Node.js runtime packaging and Host distribution for Electron;
- user-data locations and access permissions.

## Explicitly not implemented

The standalone Runtime Host, launcher, single-instance manager, Host process discovery, Host process supervision, full /api/v1 protocol, SSE, Web server/UI, and Electron app are not implemented. The initial /session/... subset runs inside the existing application and is not a separate Runtime Host. This ADR changes no current runtime behaviour and does not permit remote/LAN access.

## Consequences

One Host provides one lifecycle, one memory, one approval gate, and one status source for all local surfaces. This separation requires a process contract, secure client bootstrap, and explicit Host shutdown management before Web or Electron is connected.
