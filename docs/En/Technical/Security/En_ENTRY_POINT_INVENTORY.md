# Entry-point and security-check inventory

[Русская версия](../../../Ru/Technical/Security/Ru_ENTRY_POINT_INVENTORY.md)

## Purpose and scope

This document records current entry points, permission-check locations, and actual test coverage at the current HEAD. “Covered” means the behaviour has direct tests; it does not prove OS authentication, cryptographic identity, or protection from arbitrary code inside the process.

## Inventory

| Entry point | Where permission / trust is checked | Existing test | Status |
|---|---|---|---|
| CLI — \`src/core/command-line.js\` | CommandLine itself does not check permissions: it parses a line and calls CommandRegistry.execute(). The registry checks a permission if the command declares one; delegated actions are additionally checked by ActionRegistry. | \`testes/command-line.test.js\` checks dispatch and context; \`testes/command-registry.test.js\` checks denial before the handler. | partial — no end-to-end denial test through the actual CLI path. |
| CLI approval bridge — \`src/llm/cli-approval-bridge.js\` | The CLI/TUI surface displays pending proposals as a numbered list and provides minimal review and approve/reject by index or full UUID. The index resolves to the exact proposal ID; the gate then checks the one-use permit, expiry, synchronous audit, and ActionRegistry.execute() with a repeated permission check. | \`testes/cli-approval-bridge.test.js\`; \`testes/llm-tool-approval-gate.test.js\`. | partial — no GUI or OS-level operator authentication. |
| CommandRegistry — \`src/commands/command-registry.js\` | PermissionManager.require() runs before the handler when the command was registered with a permission. | \`testes/command-registry.test.js\`; new \`testes/trust-boundary-bypass.test.js\`. | covered for commands with a declared permission; commands without one do not receive an automatic deny. |
| ActionRegistry — \`src/actions/action-registry.js\` | Validates the actor label, input schema, and PermissionManager.require() for actions with a declared permission. | \`testes/action-registry.test.js\`; \`testes/llm-tool-proposal-validator.test.js\`; new bypass test. | partial — actor is a structural label, not authentication; permission is not mandatory for every registration. |
| Tool request orchestrator — `src/llm/tool-request-orchestrator.js` | Host supplies a fixed allowlist; ProposalValidator checks declared tools and schemas; the gate requires approval, audit, and an execution-time permission check. | `testes/llm-tool-request-orchestrator.test.js`; `testes/llm-tool-proposal-validator.test.js`; `testes/llm-tool-approval-gate.test.js`; new bypass test. | covered for the mock/model-proposal path; a bounded local Ollama smoke test through the application adapter was also run (see Stage 7 results); write-proposal coverage and the remote-provider path are not established. |
| PermissionManager — \`src/security/permission-manager.js\` | The trusted catalogue is checked during grant, revoke, isAllowed, and require; unknown IDs are rejected. | \`testes/permission-manager.test.js\`; new bypass test. | covered for catalogue and permission operations; it does not establish caller identity. |
| Future GUI confirmation | Not implemented. Per the decision, it will use the same model as the CLI: a structural actor label + explicit confirmation through the approval gate; no stronger identity verification is claimed. | None — the GUI is not implemented. | future / gap — the trust model is decided, but implementation and tests are absent; actor is not authentication. |
| Future plugin/service entry points | Not implemented. The baseline model is a structural actor label + explicit confirmation through the approval gate; OS-level authentication is deferred to remote/multi-user scenarios and must be separately reviewed before those boundaries are used. | None — the entry points are not implemented. | future / gap — no implementation or test coverage; a separate review is required before adding an entry point or expanding access. |

| Future surfaces: Electron, web, Discord, and voice | Not implemented. Per the architecture decision, they are clients of the same runtime; input, output, and explicit approve/reject decisions are forwarded through the shared runtime path and approval gate. A surface does not own stores/registries or assign an actor. Remote/multi-user boundaries require a separate authentication/authorization review. | None — clients are not implemented. | future / gap — no implementation or test coverage; no universal client-facing API is claimed. |

## Future voice and tactile entry points

Voice and tactile surfaces are considered future entry points. They must forward user decisions through the same runtime and the same approval path; no separate gate bypass is allowed. Voice confirmation, vibration/Morse, and Braille support are not implemented. Braille and vibration/Morse are distinct interaction methods; this inventory entry does not imply test coverage, readiness, or universal accessibility. These future entry points have no implementation or test coverage.

## Future surfaces

The CLI remains the first implemented terminal surface. Electron, web, Discord, and voice are future entry points, not existing coverage. Each client must use one runtime and the same approval path; it must not directly access MemoryStore, ActionRegistry, PermissionManager, or approval-gate internals. Model proposals do not become execution permissions. Web/Discord and other remote/multi-user boundaries require a separate review before real use.

## Coverage summary

- Current CLI and in-process registries have tests for denial when a declared permission is missing.
- The model-proposal path is tested for its fixed allowlist, schema, approval, replay, concurrency, and mandatory audit.
- Actor \`user\` is not proof of identity; direct access to internal objects remains a trusted host API.
- The CLI approval bridge is not a GUI and does not perform OS-level authentication. The future GUI confirmation model is decided to match the CLI; implementation and test coverage do not yet exist.
- Existing tests do not prove the security of future UI, plugin, or service entry points; none of those entry points currently exist.

The agreed Stage 4 hardening scope is closed. Deferred GUI confirmation, OS-level authentication, a secret vault, and plugin/service authentication are not implemented and remain outside this scope.


## Implemented approval policy and coverage boundary

The read-only approval policy is implemented within the existing runtime/approval boundary and does not create a new entry point. A human sets the policy in trusted configuration; it is disabled by default and limited to a closed allowlist of read-only actions. Host code evaluates it inside the approval gate and records a distinct audit event for policy-approved actions. The orchestrator limits automatic chaining to eight consecutive rounds; after that limit, proposals return to explicit human confirmation. Write, delete, and external/side-effecting actions always require explicit human confirmation. User-facing surfaces and the model do not select or modify the policy. Policy UI, per-surface policy, notices, and time-bounded policy remain unimplemented; this does not expand the entry-point inventory or claim additional test coverage.