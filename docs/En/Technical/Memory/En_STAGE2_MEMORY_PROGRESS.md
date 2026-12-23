# Stage 2

This document records the implementation direction and engineering checks for the memory-store stage. It intentionally excludes private user memory contents and machine-specific data.

### Implemented design

1. `verifyIntegrity()` replays the modern history as a sequence of state transitions for entries and relations.
2. It validates `before` state, duplicate creation, deletion of missing relations, relation endpoints at creation time, and cascading relation deletion.
3. It checks the hash chain, event sequence, unique event IDs, and consistency between replayed and current state.
4. The current storage format is v4.
5. `legacyHistory` preserves older events without inventing missing transitions.
6. `baseline` records pre-existing entries and relations not represented in modern history and has a SHA-256 checksum.
7. Reading v3 data does not rewrite it; migration to v4 occurs on a later actual write.
8. Mixed legacy/current histories are rejected rather than silently merged.
9. `getLegacyHistory()` exposes preserved legacy history; integrity verification reports legacy/baseline warnings separately.

### Concurrent writer protection

Two MemoryStore instances can load the same revision. Without coordination, a later write could silently overwrite an earlier one. The implementation uses:
- an exclusive lock file created with exclusive file creation;
- a SHA-256 revision comparison while holding the lock;
- `MEMORY_CONFLICT` for stale writers;
- ownership tokens so a process removes only its own lock;
- fail-closed behaviour for unknown or stale locks.

A multi-process integration test checks that one writer succeeds and a stale writer receives a conflict, then reopens the resulting store and verifies integrity. Automatic merging is not implemented. A stale instance must be replaced with a fresh one before a deliberate retry. A lock left after a crash requires manual inspection.

### Limitations and remaining work

- Windows-specific replacement, locking, and durability behaviour must be tested on the target platform.
- Recovery and migration of real user data require a separate documented procedure and backup.
- Backups and temporary files must never be selected automatically.
- Historical events must never be fabricated.
- A hash chain detects certain changes but is not a digital signature against an attacker able to rewrite the complete store.

### Verification history

Test counts in older entries referred to their own checkpoints and are not current totals. The later CI checkpoint at commit `cb33f9d` passed 520/520 tests on both Ubuntu and Windows. Subsequent documentation changes require a fresh CI run before merge.

## Stage 2 current implementation checkpoint

- Stage 1 was closed on 2026-12-22. Its code/test commit `48cec0783b1769e3581d14b4b9b8a80135c44cd1` passed GitHub Actions #438 with 660/660 tests on Windows and Ubuntu.
- MemoryStore persistence now flushes the completed temporary snapshot with `FileHandle.sync()` before renaming it over the primary file. The temporary handle is closed before rename.
- This improves the durability boundary for file contents, but does not sync the containing directory after rename and must not be described as a complete power-loss guarantee.
- Deterministic tests cover sync-before-close-before-rename ordering and a sync failure that preserves the previous snapshot, cleans temporary/lock files, and allows a later write.
- Windows-specific validation on the user's target volume is still required. Do not simulate physical power loss or risk real runtime memory during calibration.
- The backup/migration/restore procedure remains open. No automatic backup creator or automatic backup selection has been implemented.

## Stage 2 update after MemoryStore snapshot flush

- Current main code/test commit: `2a467d153438abd1e57c24bb381c592cce99b542`.
- GitHub Actions [Tests #440](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51133922443) completed successfully: **662/662 on Windows and 662/662 on Ubuntu**, 0 failures, 0 skipped.
- MemoryStore now calls `FileHandle.sync()` on the completed temporary snapshot before rename. This flushes file contents but does not sync the containing directory after replacement; do not describe it as a complete power-loss guarantee.
- WorkingMemoryStore still writes its temporary data file with `fs.writeFile()` and renames it without a separate data-file sync. Its lock metadata is synced. Decide whether to apply the same file-content flush contract after reviewing its lifecycle and short-lived data requirements.
- `memory/README.md` previously described `store.json.backup` as application-created. No automatic backup creator exists in the source; the documentation is being corrected to describe manual backups only.
- Remaining Stage 2 work: target-volume Windows validation, backup/restore/migration procedure, and the explicit hash-chain-not-signature security note in user-facing memory documentation.

## 2026-12-23 — latest full-suite verification

The documentation checkpoint `f5d3fc2f6bc2ab664c3d59814f8f4299a4209fe5` passed GitHub Actions [Tests #491](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51258238886): **664/664 on Windows and 664/664 on Ubuntu**, with zero failures and skipped tests. The original Tekken/Mistral Common 343-case token-ID diagnostic passed 343/343 on both platforms. This full-suite result does not replace the pending target-volume Windows durability check or establish power-loss durability.
## 2026-12-23 update — WorkingMemoryStore flush and operational tooling

- `WorkingMemoryStore.#persist()` now writes the temporary snapshot, opens it through `FileHandle`, calls `sync()`, closes the handle, and only then calls `rename()`. This aligns file-content flush ordering with `MemoryStore` and respects the Windows requirement to close a file before replacement.
- Added tests for `sync → close → rename` ordering and for a `sync` failure that preserves the previous snapshot, cleans temporary/lock files, and allows a successful retry.
- Added `scripts/validate-memory-backup.js` and `npm run memory:backup:verify`. The tool requires explicit paths to both files, copies them into an isolated temporary directory, validates both histories, and does not modify the source backups. Any legacy MemoryStore migration needed during initialization occurs only on the temporary copy.
- Added `scripts/verify-windows-memory-storage.js` and `npm run memory:windows:verify`. It creates only its own test directory on an existing target Windows volume, performs replacement writes, restarts both stores, checks integrity, and removes only its own test directory.
- Added matching Russian and English guides for backup, validation, restore, and migration. They document the prohibition on automatic backup/lock/temp selection, preservation of a rollback copy, MemoryStore v1/v2/v3 migration differences, and hash-chain limitations.
- Updated WorkingMemoryStore documentation: temporary file contents are flushed before replacement, but the parent directory is not separately synchronized after `rename()`.

**Remaining Stage 2 evidence gates:**
- Run `npm run memory:windows:verify -- "<directory on the target Windows volume>"` on the user's actual volume and retain the output. A GitHub-hosted Windows runner is not a substitute.
- Run the full CI against the exact final HEAD after all changes and record the actual Windows/Ubuntu test counts.
- Do not claim complete power-loss durability: physical power loss is not simulated, and parent-directory synchronization after rename is not implemented.
## Additional WorkingMemoryStore recovery tests

- Added a partial temporary-snapshot write test: after a simulated failure, the primary file and in-memory state remain unchanged, the temporary file and lock are cleaned, and a retry succeeds.
- Added a controlled child-process termination test after the temporary snapshot has been written and synced but before rename(). It verifies the unchanged primary file, lock ownership by the terminated child, the presence of an orphan snapshot, and the snapshot's valid structure.
- The test removes the lock and orphan snapshot only after confirming child termination and checking the owner's PID/hostname. It then reopens the store, confirms that only previously committed data exists, performs a new write, and checks that no temporary or lock files remain.
- GitHub Actions [Tests #51281262972](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51281262972) passed for code and tests at HEAD f31550939e86cd0f1acc44930dd7371310554212: **671/671 on Windows and 671/671 on Ubuntu**, 0 failures and 0 skips. Tekken token-ID parity was 343/343 on both platforms.
- The workflow now includes a separate safe file-replacement check on the Windows runner. It uses RUNNER_TEMP; this validates the script in CI but does not replace execution on the user's actual storage volume.
## Final Windows-runner and CI verification — 2026-12-23

- GitHub Actions [Tests #51283112047](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51283112047) completed successfully at HEAD c566a4c4fb94da3394e63011906cd0f9f32cbea0.
- Windows / Node.js 22: **671/671**, 0 failures, 0 skips.
- Ubuntu / Node.js 22: **671/671**, 0 failures, 0 skips.
- The separate Windows step, Verify memory storage replacement on Windows runner, passed: both stores replaced existing files, reopened, and passed integrity checks; no .tmp or .lock files remained.
- Tekken token-ID parity: **343/343** on both platforms.
- Verification on the user's actual E: volume has not yet been run. Stage 2 remains open until that local check succeeds.
