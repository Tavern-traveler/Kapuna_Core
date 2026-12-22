# Runtime Memory / Рабочая память

## English

This directory is reserved for local runtime memory data.

Typical files:
- `store.json` — the persistent MemoryStore data.
- `store.json.backup` — a manually created backup, if the operator creates one. The application does not currently create backups automatically.
- `working-memory.json` — short-lived tasks, promises, reminders, and temporary context managed by WorkingMemoryStore.
- Temporary analysis and recovery files.

These files are local application state, not source files. They are intentionally excluded from Git to protect user data and prevent machine-specific state from entering the repository. Working-memory records use a separate history/hash-chain and write-lock mechanism. Expired records are hidden from ordinary listings but are not automatically deleted. See `src/memory/WorkingMemoryStore_info.txt` and `src/memory/memory-store_info.txt`.

Do not manually edit runtime memory while the application is running. Do not publish real memory files, backups, or temporary recovery data.

## Русский

Эта директория предназначена для локальных данных памяти, создаваемых во время работы приложения.

Типичные файлы:
- `store.json` — постоянные данные MemoryStore.
- `store.json.backup` — резервная копия, созданная вручную оператором. Приложение пока не создаёт резервные копии автоматически.
- `working-memory.json` — краткосрочные задачи, обещания, напоминания и временный контекст, которыми управляет WorkingMemoryStore.
- Временные файлы анализа и восстановления.

Эти файлы являются локальным состоянием приложения, а не исходным кодом. Они намеренно исключены из Git для защиты пользовательских данных и предотвращения попадания данных конкретного компьютера в репозиторий. Записи рабочей памяти используют отдельную историю/hash-chain и механизм блокировки записи. Истёкшие записи скрываются из обычного списка, но автоматически не удаляются. См. `src/memory/WorkingMemoryStore_info.txt` и `src/memory/memory-store_info.txt`.

Не редактируйте рабочие файлы памяти вручную во время работы приложения. Не публикуйте реальные файлы памяти, резервные копии или временные данные восстановления.
