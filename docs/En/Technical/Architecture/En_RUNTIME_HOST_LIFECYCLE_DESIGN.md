# ADR: Runtime Host Lifecycle

[Русская версия](../../../Ru/Technical/Architecture/Ru_RUNTIME_HOST_LIFECYCLE_DESIGN.md)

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

The Runtime Host, launcher, single-instance manager, Host process discovery, Client API server, session bootstrap, process supervision, Web server/UI, and Electron app are not implemented. This ADR changes no current runtime behaviour and does not permit remote/LAN access.

## Consequences

One Host provides one lifecycle, one memory, one approval gate, and one status source for all local surfaces. This separation requires a process contract, secure client bootstrap, and explicit Host shutdown management before Web or Electron is connected.
