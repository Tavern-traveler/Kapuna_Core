# ActionRegistry and core actions

### Purpose
`src/actions/action-registry.js` is the private registry and dispatcher for system actions. `src/actions/core-actions.js` registers the application's concrete operations. The user-facing command interface is separate and is implemented by CommandRegistry and the CLI.

### ActionRegistry
- `register()` — registers an action and its schema;
- `validate()` — validates input without running a handler or granting permission;
- `execute()` — revalidates input, checks permission, and only then invokes the handler;
- `getAll()` — returns safe metadata about registered actions without exposing handlers.

The action registry, PermissionManager, and services are held in private fields. Input schemas are validated and copied. The services object is only shallow-frozen; nested services are not automatically immutable.

Execution context is separate from action arguments. Allowed actors are `user` and `unknown`; `assistant` and `system` are rejected. An actor string is structural validation, not cryptographic authentication. The trusted application entry point is responsible for assigning the actor.

### Permissions and LLM boundary
The current action names and required permissions are maintained in the single user-facing reference `COMMANDS_REFERENCE_RU_EN.md`; do not duplicate its command/permission table here. The permission catalogue is defined in `src/security/permission-catalog.js`, while the initial grants are configured in `config/permissions.json`.

The model may be offered only a fixed allowlist for a specific request: bounded read operations and two narrowly scoped add actions (`memory.add`, `working-memory.add`). All model calls are proposals, not commands. Proposal validation does not grant permission or execute an action. Execution requires separate trusted approval; ActionRegistry checks the schema and permission again.

### Limitations
ActionRegistry is not a complete sandbox. Safety also depends on handlers, injected services, and trusted application composition. Do not expose private registries, the approval gate, or private callback contracts to provider adapters.
