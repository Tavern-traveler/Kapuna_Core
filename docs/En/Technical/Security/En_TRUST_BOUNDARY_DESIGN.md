# ADR: trusted-host and action-execution boundary

[Русская версия](../../../Ru/Technical/Security/Ru_TRUST_BOUNDARY_DESIGN.md)

## Status and scope

Status: assessment of the current Stage 4 implementation. This document describes existing code and limitations; it introduces no authentication and changes no runtime behaviour.

## Trusted composition and untrusted parties

The **trusted host / composition root** is application code that assembles an instance. The current composition root is \`initializeComponents()\` in \`src/index.js\`. It creates PermissionManager, CommandRegistry, ActionRegistry, LLMToolApprovalGate, the CLI approval bridge, and LLMToolRequestOrchestrator; supplies the permission catalogue and fixed action allowlist; and connects the gate to the private CLI bridge.

The gate and CLI bridge are not returned in the public component object. Command handlers receive a restricted control interface, and the public orchestrator facade exposes only \`requestUserMessage()\`. However, initializeComponents() returns PermissionManager, ActionRegistry, and CommandRegistry to host code. These are trusted in-process APIs, not a sandbox. They must not be passed to the model, arbitrary plugins, or other untrusted code.

An **untrusted caller** includes user input, command arguments, external data, and any code not trusted to own internal host objects. A **model proposal** is untrusted data: a tool name, call ID, and arguments do not authorize execution or establish user intent.

### Actor/context is a label, not authentication

The \`actor\` field in ActionRegistry execution context is a structural label for internal context and audit. It is **not cryptographic authentication, proof of identity, or proof of who invoked the method**.

ActionRegistry accepts only \`user\` and \`unknown\`; \`assistant\` and \`system\` are rejected. However, caller code with direct access to ActionRegistry can pass \`{ actor: 'user' }\`. Therefore, the value \`user\` does not prove that a request came from a human. In the normal composition, the gate assigns \`actor: 'user'\` only after the trusted approvalAuthorizer succeeds; the model cannot set this field through tool arguments.

CommandRegistry does not authenticate the operating-system identity of its caller. The CLI receives lines from the current process, but the application establishes no separate cryptographic or OS-level operator identity.

## Where permissions and inputs are checked

1. **CommandRegistry.execute()** calls \`PermissionManager.require()\` before the handler when the command declares a \`permission\` field. Commands without that field do not receive a separate permission check in CommandRegistry.
2. **ActionRegistry.execute()** validates execution-context structure and input against the registered schema, then calls \`PermissionManager.require()\` before the handler when the action declares a \`permission\` field. A protected action is denied if the manager is unavailable or the permission is not granted.
3. **ActionRegistry.validate()** validates the action name and schema, but does not grant permission or execute the handler. Proposal pre-validation is not authorization.
4. **PermissionManager** validates identifiers against the trusted catalogue when loading initial permissions and during grant, revoke, isAllowed, and require. Unknown IDs are rejected.
5. **LLMToolRequestOrchestrator** receives its allowlist from host code, builds tool definitions from it, and passes the same list to proposal validation. A caller cannot replace it with an arbitrary array through request options.
6. **LLMToolProposalValidator** checks that a tool was declared for the request, names and arguments are valid and JSON-compatible, and ActionRegistry accepts the schema. This validates a proposal; it does not authorize execution.
7. **LLMToolApprovalGate.approve()** authorizes the proposal, rechecks expiry, marks it executing, synchronously records \`llm.tool.proposal_approved\`, and then calls ActionRegistry.execute(). The schema and permission are checked again on the execution path.

Permission checks apply only to commands and actions that declare a \`permission\` field at registration. There is no global default-deny rule for every registered item.

## Guarantees of the current approval gate

With the normal composition through initializeComponents() and the CLI approval bridge:

- Model proposals are staged as pending and are not executed during preparation.
- The gate constructor requires an \`approvalAuthorizer\` function; without it, the gate cannot be constructed.
- The CLI bridge grants a one-use permit only for the exact proposal ID during an explicit \`approveFromCli()\` call. Replay and concurrent calls are blocked.
- Expiry is checked before the authorizer and again after it returns. Default TTL is 60 seconds; the accepted range is 1–300 seconds.
- The authorizing/executing states prevent concurrent or repeated execution.
- Used IDs are not accepted again during the gate instance lifetime. Limits: 128 pending proposals and 10,000 used IDs.
- Before the handler, the gate synchronously records the approval event. An asynchronous auditLogger is rejected. Failure of the mandatory write blocks execution.
- The gate assigns \`actor: 'user'\` when calling ActionRegistry.execute(); this value is not read from model arguments.
- ActionRegistry rechecks the schema and permission immediately before the handler.

The final execution-result event is written after the action. Failure of that later write is caught because the approval event was already recorded before execution. This is not a guarantee of a cryptographically protected or tamper-proof audit log.

## What the implementation does not guarantee

- No cryptographic user identity, operating-system identity check, or signed actor token.
- The actor string is not proof of identity; code with direct access to ActionRegistry can construct the context itself.
- No isolation of the trusted host from arbitrary code in the same Node.js process.
- The CLI bridge is not a GUI or visual confirmation dialog; there is no cryptographic proof of a key press or a human's physical presence.
- No external authentication for future plugin, HTTP/API, or service entry points.
- AuditLogger is called synchronously, but the log is not cryptographically signed or protected from a filesystem administrator.
- Commands and actions without an explicitly assigned permission do not receive an automatic permission denial.
- An allowlist does not replace execution-time permission checks or prove user identity.

## Existing entry points

- **CLI:** \`src/core/command-line.js\` parses a line and dispatches the command to CommandRegistry.
- **CLI approval bridge:** \`src/llm/cli-approval-bridge.js\` connects an explicit CLI approval command to the gate.
- **CommandRegistry:** command dispatcher and permission check for declared permissions.
- **ActionRegistry:** action dispatcher and validation of execution context, schema, and declared permissions.
- **Tool request orchestrator:** \`src/llm/tool-request-orchestrator.js\` builds requests with a host-defined allowlist and routes proposals to the gate.
- **PermissionManager:** validates and stores permissions for the current process.

A GUI approval interface, plugin entry points, and external service/API entry points are not implemented. Vision actions are available through explicit CLI commands and the \`desktop.capture\` permission; this is not a GUI or remote entry point.

## Threats considered and limitations

- **Model-originated proposals:** untrusted; checked against the allowlist, schema, and approval gate.
- **Caller-supplied actor spoofing:** assistant/system are rejected, but user remains a label, not authentication.
- **Unknown permission IDs:** rejected by the trusted catalogue during grant and checks.
- **Stale locks:** stores fail closed on lock conflicts; automatically deleting an unknown stale lock is not recovery. This protects integrity/availability, not identity.
- **Concurrent approval and replay:** gate states and the CLI bridge one-use permit prevent repeated execution of the same proposal.
- **Audit failure:** failure to record the mandatory approval event blocks the action before its handler.

## Deferred

- OS-level authentication and establishing a trusted principal at the process boundary.
- A separate accessible GUI for confirming consequential actions.
- Authentication/authorization for future plugin, service, and HTTP/API entry points.
- Real LLM provider authentication review before enabling a real provider.
- Dedicated secret and credential storage.
- A renewed threat review and bypass tests whenever new entry points are added.

## Explicitly not implemented

Cryptographic operator authentication; OS identity binding; signed actor context; a process sandbox for host APIs; GUI approval; plugin/service authentication; a secret vault; real LLM provider authentication; automatic trust based on an actor name.

This ADR records the current boundary; it does not claim complete authentication. Stage 4 remains in continued hardening.
