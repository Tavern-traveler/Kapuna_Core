# Application entry point

The root `src/index.js` is the application composition root. It loads assistant, permission, memory, LLM, and Vision configuration; creates services and registries; and wires the approval bridge, CLI, and Application together.

This file is a short navigation guide. Detailed initialization order, component relationships, LLM/Vision boundaries, and security limitations are documented in `src/index_info.md`. The user-facing CLI command reference is `COMMANDS_REFERENCE_RU_EN.md`.

The composition root wires components together; it should not become the place where individual modules implement their business logic. Do not expose its internal objects to untrusted adapters.
