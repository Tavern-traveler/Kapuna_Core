# Core modules

This file describes the main modules under `src/core/`. The current source code and tests define implementation details; obsolete observations from early audits are intentionally not repeated here.

### Application — `application.js`
Coordinates the application lifecycle: startup, status, shutdown, and safe logging. Main methods are `start()`, `getStatus()`, and `stop()`. Concurrent lifecycle calls are guarded against parallel initialization or shutdown. Application does not implement memory, knowledge, or permission policy; it coordinates components.

### CommandLine — `command-line.js`
Provides the interactive terminal interface. It reads a line, passes it to the parser, dispatches the parsed command to CommandRegistry, and handles interface shutdown. Business logic belongs in handlers and services.

### Command parser — `command-parser.js`
Converts an input line into a command name and argument string. Syntax parsing is not permission checking: CommandRegistry and ActionRegistry perform their own checks before invoking handlers.

### Error handler — `error-handler.js`
Converts exceptions into a common result and a safe message for the caller. Do not put secrets or personal data into error messages or logs.

### Logger — `logger.js`
Creates the application logger and handles records at different levels. Logs are local runtime data and may contain operational details. Do not commit real logs to Git or pass secrets or private memory in the details field.

### Result — `result.js`
Provides the common result format through `success()` and `failure()`, along with standard error codes. This is a component communication format, not an authorization mechanism.

### Boundaries
- The CLI must not bypass ActionRegistry and PermissionManager.
- The parser does not authorize an action.
- The logger must not receive secrets that are unnecessary for diagnostics.
- Initialization failure must not result in a partially configured application being started.
