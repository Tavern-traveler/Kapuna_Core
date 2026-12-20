# Runtime memory

This directory is reserved for local runtime memory data.

Typical runtime-generated files may include:
- `store.json` — the active memory store.
- `store.json.backup` — a backup created by the application.
- temporary analysis and recovery files.

These files are local application state, not source files. They are intentionally excluded from Git to protect user data and prevent machine-specific state from entering the repository. The empty `.gitkeep` file keeps this directory visible.


`working-memory.json` — отдельное локальное хранилище краткосрочных задач, обещаний и напоминаний. Оно создаётся при штатном запуске приложения, исключено из Git, имеет собственную hash-chain историю и блокировку записи. Истёкшие записи скрываются из обычного списка, но не удаляются автоматически. См. `src/memory/WorkingMemoryStore_info.txt`.
