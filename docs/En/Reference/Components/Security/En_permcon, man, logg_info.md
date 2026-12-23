# Security components

### Permission configuration
`src/security/permission-config.js` loads `config/permissions.json`. It validates the JSON structure, `permissions` array, identifier format, duplicates, and membership in the trusted `permission-catalog.js`. Unknown permissions are rejected.

### PermissionManager
File: `src/security/permission-manager.js`.

The manager stores active permissions in a private Set and provides:
- `grant(permission)` — grant a permission;
- `revoke(permission)` — revoke a permission;
- `isAllowed(permission)` and `has(permission)` — check a permission;
- `require(permission)` — throw when a permission is missing;
- `getAll()`, `size`, and `isEmpty` — read state safely.

Permission names are normalized to lowercase. The manager stores the trusted catalogue and active grants in private fields; unknown permissions are rejected during loading, grant, revoke, and checks. The initial JSON set is loaded during application initialization. `desktop.capture` is in the catalogue but is not granted by the default configuration.

When an auditLogger is supplied, grant/revoke events are written synchronously before state changes. If audit writing fails, the operation is blocked. Promise-based/asynchronous auditLogger implementations are unsupported and cause the operation to fail.

### SecurityLogger
File: `src/security/security-logger.js`.

`writeSecurityLog(event, details, logFile)` synchronously appends a JSONL record to `logs/security.log` (or an explicitly supplied path). The directory is created when necessary. The event name and file path must be non-empty strings.

The `details` field is not deeply sanitized or redacted for secrets. Calling code must never pass passwords, API keys, tokens, personal information, or memory contents. Logs may contain sensitive operational information and are excluded from Git.

### Boundaries and remaining work
- PermissionManager is not a role-based access-control system and does not bind permissions to individual users.
- `desktop.capture` permits only one-shot capture through an explicit CLI command; it does not grant mouse or keyboard control.
- A string actor context is not cryptographic authentication.
- These components do not replace operating-system process and account isolation.
