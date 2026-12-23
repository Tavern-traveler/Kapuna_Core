# Runtime Memory

This directory is reserved for local runtime memory data.

Typical files:
- `store.json` — the persistent MemoryStore data.
- `store.json.backup` — a manually created backup, if the operator creates one. The application does not currently create backups automatically.
- `working-memory.json` — short-lived tasks, promises, reminders, and temporary context managed by WorkingMemoryStore.
- Temporary analysis and recovery files.

These files are local application state, not source files. They are intentionally excluded from Git to protect user data and prevent machine-specific state from entering the repository. Working-memory records use a separate history/hash-chain and write-lock mechanism. Expired records are hidden from ordinary listings but are not automatically deleted. See `src/memory/WorkingMemoryStore_info.md` and `src/memory/memory-store_info.md`.

Do not manually edit runtime memory while the application is running. Do not publish real memory files, backups, or temporary recovery data.
