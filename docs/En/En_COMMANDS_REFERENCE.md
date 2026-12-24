# CLI Commands Reference

This document describes the registered user-facing CLI commands and the permissions checked by their actual handlers.

### General commands

| Command | What it does | Required permission | Implementation |
|---|---|---|---|
| помощь | Lists the registered CLI commands. | No command-specific permission. | src/commands/core-commands.js; src/commands/command-registry.js |
| статус | Shows application state and LLM configuration. It does not probe the provider over the network. | None. | src/commands/core-commands.js |
| system.status | Reads application status through the system action registry. | memory.read | src/commands/core-commands.js; src/actions/core-actions.js |
| действия | Lists registered actions and their required permissions. | None. | src/commands/core-commands.js; src/actions/action-registry.js |
| разрешения | Lists permissions granted in the current process. | None. | src/commands/core-commands.js; src/security/permission-manager.js |
| выход | Stops the application. | None. | src/commands/core-commands.js; src/core/application.js |

### Dialogue and tool proposals

| Command | What it does | Required permission | Implementation |
|---|---|---|---|
| диалог <message> | Sends ordinary text to a restricted session that declares no tools. Trusted context is supplemented with memory and knowledge reads. LLM must be enabled; it is disabled by default. | memory.read for context retrieval; an enabled and configured LLM is required. | src/commands/core-commands.js; src/llm/conversation-session.js |
| диалог очистить | Clears the current in-process dialogue history. | None. | src/commands/core-commands.js; src/llm/conversation-session.js |
| инструменты <message> | Sends a request through a restricted set of read and add actions. Read-only actions covered by a human-enabled policy may run without per-action confirmation; other proposals wait for an explicit decision. | memory.read for reads; memory.write for additions; write/delete/external actions require explicit human confirmation. | src/commands/core-commands.js; src/index.js; src/llm/cli-approval-bridge.js; src/llm/tool-approval-gate.js |
| предложения | Lists pending proposals as a 1-based numbered list. Each entry shows its short index, full UUID, action, arguments, permission, and expiry. | No separate permission to list pending proposals. | src/commands/core-commands.js; src/llm/cli-approval-bridge.js |
| подтвердить <index> | Approves a proposal not covered by the read-only policy by its 1-based index in the most recently displayed list. This is a short alias for `подтвердить <ID>` and resolves to the exact pending proposal UUID. | No separate CLI permission; the target action's permission is checked again at execution. For an add action, this is memory.write. | src/commands/core-commands.js; src/llm/cli-approval-bridge.js; src/actions/action-registry.js |
| отклонить <index> | Rejects a proposal by its 1-based index in the most recently displayed list. This is a short alias for `отклонить <ID>` and resolves to the exact pending proposal UUID without executing the action. | None. | src/commands/core-commands.js; src/llm/cli-approval-bridge.js |
| подтвердить <ID> | Approves exactly one proposal not covered by the read-only policy with the specified full UUID. This is explicit consent to execute that proposal; full-UUID input remains supported unchanged. | No separate CLI permission; the target action's permission is checked again at execution. For an add action, this is memory.write. | src/commands/core-commands.js; src/llm/cli-approval-bridge.js; src/actions/action-registry.js |
| отклонить <ID> | Rejects the proposal with the specified full UUID without executing the action; full-UUID input remains supported unchanged. | None. | src/commands/core-commands.js; src/llm/cli-approval-bridge.js |

An invalid, unknown, or expired index fails closed: no action is executed. A full UUID can be supplied directly to «подтвердить <ID>» or «отклонить <ID>».

Important: «подтвердить <ID>» approves a model proposal. It is not the same as «память подтвердить», which changes a memory entry's confidence and requires memory.confirm.

### Desktop viewing

| Command | What it does | Required permission | Implementation |
|---|---|---|---|
| экран статус | Shows Vision configuration and the current capture-permission state. | None. | src/commands/core-commands.js; src/vision/desktop-capture.js |
| экран разрешить | Grants desktop.capture until the current process exits. This is temporary, not a persistent setting. | Explicit user command; no additional permission is required to issue the grant. | src/commands/core-commands.js; src/security/permission-manager.js |
| экран запретить | Revokes desktop.capture. | None. | src/commands/core-commands.js; src/security/permission-manager.js |
| экран посмотреть [question] | Takes one desktop screenshot, sends it to Vision for analysis, and passes the description to the active chat LLM. | desktop.capture. It is not granted by default. | src/commands/core-commands.js; src/vision/desktop-capture.js; src/vision/vision-service.js |

Capture is one-shot and user initiated. Background viewing and mouse/keyboard control are not implemented by these commands.

### Persistent memory: память command

Operation arguments use JSON. For mutations, provide the reason and source fields required by the action schema.

| Subcommand | Action | Required permission | Implementation |
|---|---|---|---|
| память список [JSON] | Lists memory entries. | memory.read | src/commands/core-commands.js; src/actions/core-actions.js |
| память поиск {JSON} | Searches memory entries. | memory.read | src/commands/core-commands.js; src/actions/core-actions.js |
| память добавить {JSON} | Adds an entry. | memory.write | src/commands/core-commands.js; src/actions/core-actions.js |
| память получить {JSON} | Retrieves one entry by ID. | memory.read | src/commands/core-commands.js; src/actions/core-actions.js |
| память история {JSON} | Shows an entry's change history. | memory.read | src/commands/core-commands.js; src/actions/core-actions.js |
| память изменить {JSON} | Updates an existing entry. | memory.write | src/commands/core-commands.js; src/actions/core-actions.js |
| память подтвердить {JSON} | Marks an entry as confirmed. | memory.confirm | src/commands/core-commands.js; src/actions/core-actions.js |
| память отклонить {JSON} | Marks an entry as rejected. | memory.confirm | src/commands/core-commands.js; src/actions/core-actions.js |
| память удалить {JSON} | Deletes an entry. | memory.delete | src/commands/core-commands.js; src/actions/core-actions.js |
| память дубликаты | Finds possible duplicates. | memory.read | src/commands/core-commands.js; src/actions/core-actions.js |
| память связать {JSON} | Creates a relation between two entries. | memory.write | src/commands/core-commands.js; src/actions/core-actions.js |
| память связи {JSON} | Lists relations for an entry. | memory.read | src/commands/core-commands.js; src/actions/core-actions.js |
| память отвязать {JSON} | Deletes a relation. | memory.delete | src/commands/core-commands.js; src/actions/core-actions.js |

### Generic system-action execution

«выполнить <action-name> <JSON>» executes a registered action through ActionRegistry. The command has no single global permission: ActionRegistry checks the permission required by the specific action before invoking it. For example, reading knowledge context requires memory.read, while adding a record requires memory.write.

Example: выполнить knowledge.context {"query":"topic","limit":8}

### System-action permission summary

| Actions | Required permission |
|---|---|
| system.status; memory.list; memory.search; memory.recall; memory.get; memory.history; memory.duplicates; memory.relations | memory.read |
| knowledge.analyze; knowledge.context | memory.read |
| working-memory.list; working-memory.history | memory.read |
| memory.add; memory.update; memory.link | memory.write |
| working-memory.add; working-memory.update; working-memory.complete | memory.write |
| memory.confirm; memory.reject | memory.confirm |
| memory.delete; memory.unlink | memory.delete |
| working-memory.cancel | memory.delete |

WorkingMemoryStore and KnowledgeEngine do not have separate top-level CLI commands. Their bounded read context is also supplied automatically to ordinary dialogue through trusted read actions; direct action execution is available through «выполнить» and through the restricted tool set when declared for a request.

## Permission notes

- config/permissions.json contains the default memory permissions: memory.read, memory.write, memory.delete, and memory.confirm. desktop.capture is intentionally not granted by default.
- CommandRegistry checks a command-level permission when one is registered. ActionRegistry independently validates inputs and checks the action's permission at execution time.
- The LLM tool allowlist is narrower than the complete action catalogue. The current request path offers bounded reads plus memory.add and working-memory.add; all proposed calls still require explicit CLI approval.
