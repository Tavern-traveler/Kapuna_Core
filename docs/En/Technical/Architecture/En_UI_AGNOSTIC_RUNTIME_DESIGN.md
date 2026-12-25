# ADR: UI-agnostic runtime and pluggable client surfaces

[Русская версия](../../../Ru/Technical/Architecture/Ru_UI_AGNOSTIC_RUNTIME_DESIGN.md)

Shared surface behaviour: [Client Surface Interaction Contract](./En_CLIENT_SURFACE_INTERACTION_CONTRACT.md). Target-boundary details: [Runtime Host](./En_RUNTIME_HOST_LIFECYCLE_DESIGN.md), [Client API v1 protocol](./En_CLIENT_API_PROTOCOL_SPEC.md).

## Decision status and scope

**Architectural decision recorded; no implementation is included.** Kapuna_Core treats its runtime as a core independent of user interface. This ADR defines the boundary between the runtime and client surfaces. It does not introduce a runtime API, GUI, server, bot, voice service, command, action, configuration, or approval policy. None of the future surfaces listed below is claimed to be implemented.

## Decision

The Kapuna_Core runtime is **UI-agnostic**. It includes core/application services, MemoryStore and working memory, the LLM boundary and conversation/context handling, ActionRegistry, PermissionManager, the approval gate, and audit. User-facing surfaces — CLI/TUI, future Electron desktop, web, Discord bot, and voice front-end — are pluggable clients of the same runtime. They submit input to the runtime and present its results; they do not create separate copies of core logic or bypass the approval gate.

A surface is a client that:
1. accepts user input and submits it to the runtime;
2. receives and displays the runtime's text response;
3. displays pending action proposals and their relevant details;
4. forwards the user's explicit approve/reject decision to the designated runtime approval path;
5. displays the execution result or denial returned by the runtime.

A surface is **not** a second runtime, a place where permissions are decided, or a source of actor identity. It does not assign an actor, establish a trusted principal, execute actions directly, or treat a model proposal as permission. Actor assignment remains in runtime/trusted host code; permissions, proposal validation, approval, audit, and execution-time checks remain in the runtime.

## Surface/runtime boundary

A surface must call a constrained runtime-facing interface/methods. It must not own or directly receive internal **MemoryStore, WorkingMemoryStore, ActionRegistry, PermissionManager, or approval-gate** objects, their private state, or internal authorizer/permit mechanisms. A surface does not perform its own permission checks in place of the runtime. The runtime rechecks schemas and permissions on the execution path and allows consequential actions only through the approval gate.

The current composition in `src/index.js` creates runtime components through `initializeComponents()`, registers commands through `registerCoreCommands()`, and wires `CommandLine`. The gate and CLI approval bridge remain private inside command closures; the public tool-request orchestrator facade is limited to `requestUserMessage()`. However, the current privileged composition object also returns internal stores/registries to host code. That object is a trusted in-process composition API, **not** an interface for arbitrary surfaces or untrusted clients. Before new surfaces are connected, they will need a constrained client-facing adapter/API; this ADR does not claim that a universal API already exists.

## Current state: CLI / terminal surface

The CLI is the first implemented user-facing surface (terminal/TUI-style interaction). The minimal TUI displays pending proposals as a 1-based numbered list with each full UUID, action, arguments, permission, and expiry. `подтвердить <index>` / `отклонить <index>` are short addresses within the current list; full-UUID commands remain supported. The index resolves to the exact proposal ID to which the gate binds its decision. Dialogue, tool/proposal inspection, approval, and rejection commands are registered in `src/commands/core-commands.js`. Explicit approval/rejection passes through `src/llm/cli-approval-bridge.js` to `LLMToolApprovalGate`; the bridge is not passed to the LLM client or provider adapter. This is the existing CLI/TUI integration, not evidence that a GUI/window surface or a general public surface API is ready.

## Planned surfaces — not implemented

The Runtime Host and Client API define the shared process and transport contract for these surfaces; neither is implemented. See the [Runtime Host ADR](./En_RUNTIME_HOST_LIFECYCLE_DESIGN.md) and [Client API v1 specification](./En_CLIENT_API_PROTOCOL_SPEC.md).

- **Electron desktop:** a future desktop client for chat, proposal review, explicit approve/reject, and later voice controls. Confirmation must be forwarded through the runtime approval path; Electron does not receive gate or permission-manager internals.
- **Web:** a future local server + browser client. The HTTP/service boundary requires separate review of authentication, authorization, sessions, and data disclosure before use; the browser does not become a trusted host.
- **Discord bot:** a future chat surface. Every consequential action must have an explicit, attributable, and auditable approval flow; a reaction, message, or Discord presence must not be treated as implicit approval. Remote/multi-user authentication review is required before real use.
- **Voice front-end:** a future separate speech surface. STT/TTS run as separate local services: STT (for example, Whisper) converts user speech to text for the runtime; the runtime returns text; TTS (for example, a local Chatterbox TTS Server exposing an OpenAI-compatible API) speaks only the runtime's text output. The voice service is not a GUI, does not decide permissions/approvals, and does not execute actions. Voice output may be generated only from content already produced by the runtime; the audio service receives no bypass to ActionRegistry or the approval gate.

These are target directions, not a claim that a final protocol, runtime API, network topology, or production-ready deployment has been selected.

## Shared trust and confirmation model

Future surfaces use the same baseline trust model as the CLI: a structural actor label + an explicit user confirmation action forwarded through the runtime approval gate. A surface may display the request and forward the user's choice, but it cannot approve a proposal by itself, assign an actor, or weaken gate rules.

Actor/context remains a structural label, not cryptographic authentication or proof of identity. CLI confirmation expresses explicit intent but does not verify OS identity. OS-level authentication is deferred to remote/multi-user scenarios. Therefore web and Discord, as well as plugin/service boundaries, must not be considered ready for real use solely because of this ADR: separate authentication/authorization review and accepted controls are required before connecting those boundaries. The approval gate does not establish the identity of a remote principal.

## Accessibility and confirmation

The approval gate requires explicit confirmation through a trusted `approvalAuthorizer`, but it does not require the user to type a CLI ID. The current CLI/TUI surface presents pending proposals as a numbered list with a short index and full UUID. The index is a short address within the currently displayed pending list; full UUID addressing remains supported. The bridge resolves the index to the exact proposal ID, and the gate binds the decision to that exact ID. This is a CLI bridge detail, not a mandatory confirmation format for the gate. Other surfaces may present the same proposal differently and obtain explicit confirmation in their own way, for example through a button, a spoken phrase, or a tactile signal. Regardless of the input method, the decision must pass through the same runtime approval path and approval gate.

Confirmation must be explicit, auditable, and unambiguously tied to one exact proposal: the specific action and its arguments. Before confirmation, a surface must display or otherwise communicate the action and its material arguments in an accessible form. The confirmation and its audit evidence must be bound to the exact proposal ID and make it possible to establish the action name and arguments that were confirmed (or an immutable, verifiable representation of them). Silence, no response, ambiguous speech, or a generic “yes” that could refer to a different proposal must never count as consent. The current approval audit event records the proposal ID and action name, but does not store the arguments; the requirement to audit the exact proposal contents is recorded here as a requirement for a future flow, not as a description of an existing guarantee.

Voice confirmation is weaker than entering the exact ID in the CLI: STT may misrecognize words; a voice may be recorded or synthesized; there may be ambient noise, multiple speakers, or someone other than the user speaking. For consequential actions — writes, deletions, and external actions — a future voice flow must at minimum:
- read back the exact action and arguments before confirmation;
- ask the user to speak a short, separate confirmation phrase unambiguously tied to that proposal;
- enforce a timeout and reject confirmation received after it;
- record in the audit that confirmation was voice-based and the actual STT confidence value;
- consider a second independent confirmation channel for writes and deletions.

Ambiguous recognition, lack of a usable confidence value, or expiry must not be converted into consent: the action remains unapproved. The voice channel must not weaken proposal validation, permission checks, or execution checks.

Tactile surfaces are future options, not implemented features. They use the same runtime and the same approval gate and do not bypass confirmation. Braille consists of tactile dots (a 6-dot or 8-dot system), not vibration; it requires a braille display or a person who can read Braille. Vibration using Morse code is a separate channel and requires a person trained in Morse. These methods are distinct, neither is implemented, and neither is claimed to be universal for all deafblind users.

Deafblind users may require tactile surfaces; this is a separate design problem that is not automatically solved by a GUI or voice. It is recorded here as a requirement to consider in future work, not as an existing capability.

Android is the first planned mobile surface. iOS is not in scope for the project at this time; possible cross-platform mobile support remains future work and is not promised.

All surfaces should aim to support adjustable text size, contrast, speech output, simple navigation, and repeatable instructions. Age-appropriateness and assistive use must be reviewed against the existing accessibility guides for each surface and scenario. No child-facing mode is claimed to be safe for unsupervised use without a dedicated review.

**Explicitly not implemented or decided:** voice confirmation; tactile surfaces; Braille support; an Android mobile surface; iOS support; policy UI, per-surface policy, and time-bounded policy; GUI confirmation. This section records design requirements and limitations; it adds no implementation and does not change the trust model: actor/context remains a structural label, not authentication.

## Accessibility and safe use

Each surface must account for different user needs: adjustable text size, contrast, speech support, simple and predictable navigation, accessible pending/error states, and clear confirmation of consequential actions. Age-appropriateness and assistive-use requirements must be reviewed against the existing [accessibility documentation](../../Guides/En_ACCESSIBILITY_AND_ASSISTIVE_USE.md) for each surface and scenario.

No child-facing mode is claimed to be safe for unsupervised use without a dedicated safety, privacy, and age-appropriateness review; adding voice, Discord, or another interface does not change this requirement.

## Why record this boundary now

Separating runtime from surfaces before building new clients prevents duplicated core logic and divergent permission/approval behaviour. It establishes one shared path for improving CLI/TUI confirmation and later adding Electron desktop, web/Discord, and a voice front-end. New surfaces should add presentation and transport, not alternate implementations of memory, tools, permissions, or execution.

## Explicitly not implemented or decided

- Electron desktop, web server/browser client, and Discord bot.
- Voice front-end, STT/TTS services, their deployment, and API configuration.
- A universal public client-facing runtime API/adapter.
- GUI confirmation and any changes to approval policy.
- OS-level authentication, remote/multi-user principal establishment, and secret vault.
- Plugin/service authentication and authorization implementation.
- New commands, actions, configuration, or environment variables for the listed surfaces.

The agreed Stage 4 hardening scope is closed; the Stage 5 planner is implemented within its agreed initial scope. Cooperative AbortSignal cancellation for an already-running handler remains a deferred enhancement. This ADR does not prove universal prompt parity or production token-ID parity and does not enable a real LLM provider.

