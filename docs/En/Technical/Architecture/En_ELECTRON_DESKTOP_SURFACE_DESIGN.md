# ADR: Electron desktop surface

[Русская версия](../../../Ru/Technical/Architecture/Ru_ELECTRON_DESKTOP_SURFACE_DESIGN.md)

Related specifications: [Runtime Host](./En_RUNTIME_HOST_LIFECYCLE_DESIGN.md), [Client API v1](./En_CLIENT_API_PROTOCOL_SPEC.md).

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
- Client API server/host adapter and Electron-to-runtime connection;
- chat window, proposal-review UI, and policy-approved notices;
- voice UI, microphone/audio controls, and getUserMedia integration;
- real STT/TTS services, audio capture, audio processing, speech synthesis, and runtime integration;
- voice confirmation;
- OS-level authentication, secret vault, TLS, and remote/multi-user access.

This ADR records only the Electron choice and future requirements. It does not claim that a desktop surface, voice capabilities, or Stage 10 have been implemented.
