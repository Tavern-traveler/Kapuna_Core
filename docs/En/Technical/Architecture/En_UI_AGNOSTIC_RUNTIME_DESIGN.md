# ADR: UI-agnostic runtime and pluggable client surfaces

[Русская версия](../../../Ru/Technical/Architecture/Ru_UI_AGNOSTIC_RUNTIME_DESIGN.md)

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

The CLI is the first implemented user-facing surface (terminal/TUI-style interaction). Dialogue, tool/proposal inspection, approval, and rejection commands are registered in `src/commands/core-commands.js`. Explicit approval/rejection passes through `src/llm/cli-approval-bridge.js` to `LLMToolApprovalGate`; the bridge is not passed to the LLM client or provider adapter. This is the existing CLI integration, not evidence that a GUI or a general public surface API is ready.

## Planned surfaces — not implemented

- **Electron desktop:** a future desktop client for chat, proposal review, explicit approve/reject, and later voice controls. Confirmation must be forwarded through the runtime approval path; Electron does not receive gate or permission-manager internals.
- **Web:** a future local server + browser client. The HTTP/service boundary requires separate review of authentication, authorization, sessions, and data disclosure before use; the browser does not become a trusted host.
- **Discord bot:** a future chat surface. Every consequential action must have an explicit, attributable, and auditable approval flow; a reaction, message, or Discord presence must not be treated as implicit approval. Remote/multi-user authentication review is required before real use.
- **Voice front-end:** a future separate speech surface. STT/TTS run as separate local services: STT (for example, Whisper) converts user speech to text for the runtime; the runtime returns text; TTS (for example, a local Chatterbox TTS Server exposing an OpenAI-compatible API) speaks only the runtime's text output. The voice service is not a GUI, does not decide permissions/approvals, and does not execute actions. Voice output may be generated only from content already produced by the runtime; the audio service receives no bypass to ActionRegistry or the approval gate.

These are target directions, not a claim that a final protocol, runtime API, network topology, or production-ready deployment has been selected.

## Shared trust and confirmation model

Future surfaces use the same baseline trust model as the CLI: a structural actor label + an explicit user confirmation action forwarded through the runtime approval gate. A surface may display the request and forward the user's choice, but it cannot approve a proposal by itself, assign an actor, or weaken gate rules.

Actor/context remains a structural label, not cryptographic authentication or proof of identity. CLI confirmation expresses explicit intent but does not verify OS identity. OS-level authentication is deferred to remote/multi-user scenarios. Therefore web and Discord, as well as plugin/service boundaries, must not be considered ready for real use solely because of this ADR: separate authentication/authorization review and accepted controls are required before connecting those boundaries. The approval gate does not establish the identity of a remote principal.

## Accessibility and safe use

Each surface must account for different user needs: adjustable text size, contrast, speech support, simple and predictable navigation, accessible pending/error states, and clear confirmation of consequential actions. Age-appropriateness and assistive-use requirements must be reviewed against the existing [accessibility documentation](../../../Guides/En_ACCESSIBILITY_AND_ASSISTIVE_USE.md) for each surface and scenario.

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

Stage 4 remains incomplete; Stage 5 planner implementation remains deferred. This ADR does not prove universal prompt parity or production token-ID parity and does not enable a real LLM provider.

