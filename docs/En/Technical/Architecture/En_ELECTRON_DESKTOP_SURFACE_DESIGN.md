# ADR: Electron desktop surface

## 2026-12-25 — microphone boundary clarification

The microphone does not start when the application launches. Always-on listening, background recording, and wake-word mode are outside this design. Microphone access is available only for a specific explicit user action; operating-system permission does not replace the consent of other people being recorded. This clarification aligns the RU and EN documents and adds no audio implementation.

[Русская версия](../../../Ru/Technical/Architecture/Ru_ELECTRON_DESKTOP_SURFACE_DESIGN.md)

## Addendum dated 2026-12-25 — v1 desktop lifecycle, IPC, and window behaviour

**Status:** design expansion; documentation only. The Electron application, launcher, renderer, preload, and IPC are not implemented. This section clarifies component responsibilities without authorizing a Client API or approval-gate bypass.

### Process ownership

- Electron main is the sole owner of Runtime Host attach/spawn/stop decisions. Renderer and preload never spawn processes.
- On launch, main validates the Host discovery descriptor and performs a readiness/instance handshake. If a valid Host exists, main attaches to it. If no Host exists, main may launch only the controlled Host entrypoint shipped with the application and wait for readiness.
- Main does not use an arbitrary executable from PATH, accept executable paths/arguments/environment from the renderer, or fall back to an external bind after an error.
- The Host remains a separate process. Closing a window does not automatically stop it; v1 uses an explicit “Quit application and Host” action or a separate stop command that verifies instance ownership. The default policy is to leave the Host running when the last window closes.
- A subsequent application launch attaches to the existing Host; it does not create a second runtime. Single-instance and stale-lock recovery follow the Runtime Host ADR.
- Background services, login auto-start, remote control, and multi-user desktop sessions are outside v1.

### IPC contract

Preload exposes only named, typed operations mapped to specific Client API use cases, for example:
- host.getStatus() and host.reconnect();
- conversation.create(), conversation.getSnapshot(), conversation.listMessages(), conversation.sendMessage();
- request.getSnapshot() and request.cancel();
- proposal.listPending() and proposal.decide();
- events.subscribe() / events.unsubscribe() for bounded lifecycle events.

These are logical method names, not claims that functions exist or that the final API has been frozen. Preload prohibits generic send(channel, payload), arbitrary channel names, generic HTTP proxying, filesystem/shell methods, and access to Node/Electron internals.

For every operation, main:
1. validates the sender webContents, main frame, and expected local renderer;
2. validates operation schema, types, size, and rate;
3. obtains session/bootstrap context only from its own trusted state;
4. calls only a fixed Client API route;
5. returns a normalized DTO or stable error code.

The renderer cannot supply a URL, HTTP method, headers, Host address, session credential, executable path, actor, permission, action arguments beyond a safe proposal decision, or arbitrary object. Main validates everything again even if preload is typed.

### Window, reconnect, and request lifecycle

- At startup, the UI shows connecting; it becomes ready only after a successful Host instance/readiness handshake and Client API bootstrap.
- Loss of Client API/SSE moves the surface to disconnected/reconnecting, but does not cancel an active request. Main may reconnect the event stream and recover state through snapshots.
- A mutation retry reuses the original Idempotency-Key only for the same payload and operation; a new user submission receives a new key.
- Cancellation is a separate command for the exact request ID. The renderer shows cancelling until Host confirmation; window closure, renderer crash, or IPC disconnection is not cancellation.
- After a Host restart, all in-memory sessions/conversations are invalid; main performs a new bootstrap and the UI offers a new conversation. Automatic replay of messages, proposal decisions, or actions is prohibited.

### Window and update security

- Renderer requires contextIsolation: true, sandbox: true, and nodeIntegration: false; navigation and external protocols are denied by default and restricted through an allowlist.
- Only the packaged local renderer origin is allowed. Remote content, arbitrary loadURL, production devtools, and arbitrary child windows are not part of the release configuration.
- Main bounds IPC payload size/rate, removes secrets from errors/logs, and never passes internal Host/API objects to the renderer.
- Code signing, update channel, update verification, rollback, migration, and behaviour when updating a running Host remain a separate packaging/release ADR. Until then, auto-update and silent Host replacement are not assumed.
- Installation/updates must not change user config, secrets, memory data, or permission policy without a separate migration decision and explicit control.

### Closure and crashes

- Closing a window and quitting the application are different events. On ordinary last-window close, the Host keeps running until the user explicitly chooses to stop it.
- On explicit quit, main sends a graceful shutdown request to the Host and waits for acknowledgement within the Runtime Host ADR budget. Forced termination is never labelled graceful.
- If Electron main crashes, the Host may remain running; the next launch must discover and attach to it rather than create a new instance.
- If the Host crashes, the client loses all temporary sessions/conversations; no incomplete actions/proposals are replayed automatically.

**Clarification dated 2026-12-25:** explicit application-and-Host quit initiates process shutdown, not a series of user cancellation commands for every active request. The UI must not label those requests `cancelled` without Host confirmation for the exact request ID. Incomplete operations are not replayed after a new bootstrap; an outcome the Host did not confirm remains unknown, not cancelled or successfully completed.

### Electron admission tests

Before implementation, require tests for: single-instance attach/spawn; renderer cannot spawn/stop Host; preload API allowlist; IPC sender/frame/schema/size/rate validation; arbitrary URL/channel rejection; no secrets in renderer/IPC/logs; Host restart/reconnect; window close without cancellation; explicit shutdown and timeout; main crash with surviving Host; duplicate submission and Idempotency-Key; cancel race/late completion; approve/reject replay; navigation/new-window restrictions. This ADR does not claim these tests have passed.

Related specifications: [Runtime Host](./En_RUNTIME_HOST_LIFECYCLE_DESIGN.md), [Client API v1](./En_CLIENT_API_PROTOCOL_SPEC.md), [shared surface contract](./En_CLIENT_SURFACE_INTERACTION_CONTRACT.md).

## Decision status and scope

**Architectural decision recorded; design only, no implementation.** Electron is selected over Tauri for the first Kapuna_Core desktop GUI surface. Electron will be a client shell around the existing runtime, not a standalone application with duplicated business logic or a second runtime.

This ADR records the platform choice and requirements for a future integration. It adds no application, renderer, preload, IPC, Client API, audio capture, STT/TTS, configuration, commands, actions, tests, or new approval mechanism. It does not change the status of Stage 4, Stage 5, or Stage 7 and is not evidence that any of those stages is complete. Stage 10 remains incomplete.

## Decision: Electron over Tauri

**Electron is selected** for the first desktop surface.

Reasons within this project's requirements:

- Electron ships a consistent Chromium environment with the application. This provides a more predictable foundation for future browser audio capabilities, including the Web Speech API where supported and `getUserMedia` for explicitly user-initiated audio capture.
- The future voice surface benefits from the maturity of Chromium's web-audio stack, familiar Web APIs, and more consistent behaviour across supported desktop environments.
- Electron supports a separation between the main process, preload bridge, and renderer, allowing a narrow IPC boundary alongside a separate host-owned Client API.

Tauri remains lighter in application size and resource use. However, its WebView and audio behaviour depend more heavily on the system WebView and platform differences. For the current goal of reducing uncertainty around future audio input/output, this is considered a less suitable starting point. This is a project-specific design assessment, not a universal claim that Tauri cannot support audio.

**Tauri is not selected at this time.** It may be reconsidered later only through a separate ADR that evaluates current target platforms, WebView behaviour, audio scenarios, application size, performance, accessibility, and maintenance cost. This ADR does not prohibit a future reassessment.

## Electron's role and the runtime boundary

Electron is only a desktop surface/client. It does not contain separate copies of memory, conversation orchestration, ActionRegistry, PermissionManager, approval policy, or action execution.

In the target architecture, Electron communicates with the runtime **only through the bounded Client API** and receives no direct access to internal objects:

- MemoryStore and WorkingMemoryStore;
- ActionRegistry and CommandRegistry;
- PermissionManager;
- LLMToolApprovalGate, approvalAuthorizer, permits, and private gate state;
- the privileged composition object, internal audit objects, secrets, or provider credentials.

The Client API and its host adapter are not implemented yet. Until they exist, Electron must not connect to the runtime by directly importing internal modules or using bypass in-process references. Electron IPC is not a replacement for the Client API: IPC serves the renderer-to-main boundary inside the desktop application, while the main process communicates with the runtime through the Client API. The main process attaches to the single Runtime Host; if no Host exists, the desktop launcher may start it and wait for readiness. The Host remains a separate process and is not stopped merely because the window closes. Process lifecycle and discovery are defined by the [Runtime Host ADR](./En_RUNTIME_HOST_LIFECYCLE_DESIGN.md), while HTTP/JSON and SSE are defined by the [Client API v1 specification](./En_CLIENT_API_PROTOCOL_SPEC.md).

## Window and action approval

The desktop window presents the conversation, bounded runtime status, and a safe projection of pending proposals. The user must be able to review the action and its material arguments before deciding.

Explicit approve/reject decisions are forwarded for the **exact proposal ID** through the Client API to the existing runtime approval path and the same single approval gate. Electron does not create a second approval mechanism, issue permits, call handlers, or decide permissions or policy.

- No click, window close, lost connection, timeout, IPC/API error, unknown ID, or expired ID is consent.
- Replay protection and execution remain the responsibility of the approval gate and existing host path.
- Read-only auto-approval remains one host-wide policy set in advance by a human and evaluated inside the gate. Desktop cannot enable, modify, or broaden it.
- When a policy-approved read-only action executes without a separate confirmation, the surface must clearly label it **policy-approved**, not human-approved, and display the corresponding notice/audit marker when the runtime provides that notification.
- Write, delete, and external/side-effecting actions cannot be auto-approved by this policy and always require an explicit user decision through the same approval gate.

The `actor` field remains a structural routing/audit label assigned by trusted host code. It is not authentication, proof of identity, or OS identity. A renderer or IPC call cannot turn actor into a user credential.

## Voice and audio controls

Electron may eventually provide only the user-facing audio surface: visible record/stop controls, microphone-state indicator, device selection, playback controls, and an explicit request to speak a response. The presence of Electron or Chromium APIs does not mean voice features already exist.

STT and TTS remain **separate optional local services** under the Stage 10 ADR:

- STT receives audio only after an explicit user action and forwards recognized text to the runtime as ordinary untrusted user input.
- TTS receives only runtime response text that the user explicitly requested to hear, or uses a voice-replies mode separately enabled by the user.
- Electron does not embed models or audio engines in the core and receives no access to memory, actions, permissions, or approval internals.
- The microphone does not start when the application launches; continuous listening, background recording, and wake-word mode are outside this design.
- Microphone permission must be tied to a specific, explicit recording action. Consent from other people is required before recording them; an operating-system microphone permission prompt does not replace participant consent.
- STT and TTS are enabled and disabled independently. Both remain disabled by default; the audio template remains disabled and is not loaded automatically.

Voice input is not approval. If a separate future ADR permits voice confirmation for a consequential action, the audio and accessibility ADR requirements apply: communicate the exact action and arguments before the decision; request a separate predefined phrase unambiguously tied to one proposal; enforce a timeout; and record the confirmation method and actual STT confidence in the audit. Uncertain or ambiguous recognition, missing usable confidence, timeout, or no response means **no consent**. A typed ID remains the more reliable reference; a second channel may be required for write/delete/external actions and must be decided separately before implementation. Voice must not weaken gate, schema, permission, audit, or replay guarantees.

Neither Electron nor this ADR implements microphone access, STT, TTS, voice UI, or voice confirmation. Stage 10 is not complete.

## Electron security

A future implementation must preserve a narrow, reviewable boundary between the renderer, preload, and main process:

- `contextIsolation: true`;
- `sandbox: true` for the renderer;
- `nodeIntegration: false` for the renderer;
- the renderer receives no Node.js APIs, Electron internals, filesystem, arbitrary shell, or secrets;
- preload exposes only a minimal allowlisted API through `contextBridge`; a generic IPC bridge or arbitrary channel-name forwarding is prohibited;
- IPC payloads are schema-validated, size/rate bounded, and do not accept arbitrary executable objects;
- the main process validates the sender, frame/origin, operation type, and authority of every IPC call; unknown channels and malformed messages fail closed;
- errors, URLs, renderer state, and diagnostic logs must not disclose provider credentials, API keys, access tokens, or other secrets;
- remote origins and remote content are not loaded by default; navigation, new windows, and external protocols are restricted by an allowlist and safe handling;
- microphone/media access is requested only for an explicit action and only within the expected local renderer origin.

The main process communicates with the runtime through the loopback Client API; external binds, LAN/WAN, and remote Client API access are prohibited for the first desktop surface. Loopback reduces network exposure but is not authentication and does not protect against every local process or malicious page. Separate Host/Origin, CSRF, CORS, session, DNS-rebinding, and request-limit checks are required before implementation. CORS is not a standalone defence. Wildcard origins and arbitrary remote origins must not be enabled.

Secrets and provider credentials must never be passed to the renderer, preload API, URLs, query/fragment, browser storage, or IPC payloads. If a secret is required by the runtime, only the trusted host side may handle it under a separate secret-management design; this ADR does not implement a secret vault. OS-level authentication and a vault remain deferred requirements for the relevant scenarios. Neither loopback nor actor replaces them.

## Accessibility and safe use

The desktop UI should provide adjustable text size and zoom, sufficient contrast, simple predictable navigation, keyboard operation, visible focus, clear labels, and accessible pending/error/approval states. Voice input and output are optional additions, never the only way to interact or approve. Consequential actions and their arguments must remain available in text form.

Voice-confirmation requirements are governed by the audio and accessibility ADRs; the UI must not treat a generic “yes”, silence, or ambiguous speech as consent. No child-facing mode is claimed safe for unsupervised use without a dedicated safety, privacy, and age-appropriateness review.

## Not implemented

- the Electron desktop app and its packaging/update lifecycle;
- renderer, preload, and IPC contract/implementation;
- standalone Runtime Host integration and the Electron-to-runtime connection through the Client API;
- chat window, proposal-review UI, and policy-approved notices;
- voice UI, microphone/audio controls, and getUserMedia integration;
- real STT/TTS services, audio capture, audio processing, speech synthesis, and runtime integration;
- voice confirmation;
- OS-level authentication, secret vault, TLS, and remote/multi-user access.

This ADR records only the Electron choice and future requirements. It does not claim that a desktop surface, voice capabilities, or Stage 10 have been implemented.
