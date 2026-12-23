# Memory Backup, Validation, Restore, and Migration

This guide covers Kapuna_Core's local user data:
- `memory/store.json` — persistent MemoryStore data;
- `memory/working-memory.json` — short-term WorkingMemoryStore data.

Real memory files, backups, temporary files, and logs must never be committed to Git or included in public reports. Do not send them in chat or publish them: they may contain personal information.

## 1. Before creating a backup

1. Shut down Kapuna_Core cleanly.
2. Confirm that the application process has exited and no other instance is using either store.
3. Do not copy files while the application is running: both files must represent one consistent checkpoint.
4. Never delete `.lock` or `.tmp` files automatically. If any remain after the application has stopped, pause and investigate; a lock may belong to another live process.
5. Copy both files to a separate protected directory outside the repository. Preserve their original names and record the checkpoint date. Do not include lock or temporary files in the backup.

Example PowerShell commands (the destination must exist and be access-controlled):

```powershell
$backup = "D:\Kapuna_Backups\2026-12-23"
if (Test-Path $backup) { throw "Backup directory already exists; choose a new checkpoint path." }
New-Item -ItemType Directory -Path $backup | Out-Null
Copy-Item ".\memory\store.json" $backup
Copy-Item ".\memory\working-memory.json" $backup
Get-FileHash "$backup\store.json" -Algorithm SHA256
Get-FileHash "$backup\working-memory.json" -Algorithm SHA256
```

Use the actual date and a distinct directory for every checkpoint. Keep backups on a separate physical device or protected backup location; encrypt them when the storage location may be accessible to others.

## 2. Validate a backup

Validation requires explicit paths to both files. The tool does not search for or automatically select backups.

```powershell
npm run memory:backup:verify -- --memory "D:\Kapuna_Backups\2026-12-23\store.json" --working-memory "D:\Kapuna_Backups\2026-12-23\working-memory.json"
```

The validator:
- requires two explicitly selected regular files;
- creates isolated temporary copies and operates only on those copies;
- validates the structure, history, and integrity of both stores;
- reports legacy/baseline warnings;
- removes only its own temporary directory;
- does not repair, migrate, or overwrite the source backup files.

Exit code 0 means both files passed validation. A non-zero exit code means the backup must not be treated as validated. Legacy/baseline warnings are not integrity errors, but should be retained in the backup record. Store checksums with the backup record, separately from the user data itself.

If a file is missing, corrupt, changes while being copied, or fails validation, do not restore it or substitute another file arbitrarily. Preserve all original material and investigate separately.

## 3. Restore

Restore is performed only by an explicit user/operator decision. The application never automatically selects a backup, `.tmp`, or lock file.

1. Stop every Kapuna_Core instance completely.
2. Before replacing anything, copy the current `store.json` and `working-memory.json` into a separate `pre-restore` directory. Do not overwrite this rollback copy.
3. Validate the selected backup using section 2.
4. Prepare both validated files in a separate staging directory on the same volume as the `memory` directory.
5. Confirm that staging contains exactly the selected `store.json` and `working-memory.json`; do not move `.lock`, `.tmp`, or files from a different backup set.
6. Replace both files in `memory` from staging while the application remains stopped. These two replacements are not one atomic transaction. If either copy/replacement fails, do not start the application: restore both original files from `pre-restore` and validate them.
7. After both replacements succeed, start the application and inspect logs and memory state. Keep the rollback copy until startup and validation are confirmed.
8. Create and validate a fresh backup after recovery.

Do not copy lock files from a backup. Do not remove an unknown lock to “repair” a store: first establish whether its owning process has exited and which file the lock belongs to.

## 4. Format migration

### MemoryStore

- Input formats v1, v2, and v3 are supported; the current format is v4.
- v1/v2 are converted during initialization. v3 is read without rewriting; conversion to v4 occurs on the next actual write.
- Legacy events are preserved in `legacyHistory` as original data. No historical transitions are invented.
- State not represented by verifiable modern history is preserved in `baseline`; history is not fabricated retroactively.
- Mixed legacy/modern history and a corrupted modern hash chain are rejected. No automatic repair is attempted.

### WorkingMemoryStore

- The currently supported format is v1.
- Unknown future or unsupported formats are not automatically migrated.
- Do not manually move entries between the two stores or edit their JSON files.

Before the first application launch after restoring an older format, preserve the original copy. Migration is performed by the application against the working copy; if validation fails, stop and return to the preserved original file. Never attempt to reconstruct history manually.

## 5. Guarantee boundaries

- `FileHandle.sync()` flushes the temporary file contents before `rename()`; the handle is closed before replacement, which is important for Windows compatibility.
- The parent directory is not separately synchronized after `rename()`. This is not a complete guarantee against sudden power loss or storage failure.
- A hash chain helps detect inconsistencies, but is not a digital signature and does not protect against an attacker able to rewrite the complete store and recalculate its hashes.
- Backups must be stored separately from the working directory. A copy on the same physical disk does not protect against that disk failing.
- Integrity validation does not establish that entries are true or that a backup contains the latest possible data.

## 6. Validation on the target Windows volume

GitHub Actions validates behaviour on a Windows runner, but that does not replace testing on the volume where the user stores Kapuna_Core.

Run the safe check in an existing directory on the target volume:

```powershell
npm run memory:windows:verify -- "<path to a directory on the target Windows volume>"
```

The check creates a unique temporary subdirectory inside the selected directory, creates test stores, performs replacement writes over existing files, closes and reopens the stores, verifies integrity, and checks that no `.tmp`/`.lock` files remain. It then removes only its own test subdirectory. Real user memory files are never opened or modified.

A successful result confirms ordinary file-replacement behaviour on the specified volume at the time of the check. It does not simulate physical power loss or prove directory-metadata durability after power loss.
