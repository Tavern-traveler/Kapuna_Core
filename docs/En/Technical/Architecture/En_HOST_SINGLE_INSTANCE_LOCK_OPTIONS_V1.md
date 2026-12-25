# Runtime Host single-instance lock options analysis

[Русская версия](../../../Ru/Technical/Architecture/Ru_HOST_SINGLE_INSTANCE_LOCK_OPTIONS_V1.md)

## 2026-12-25 — option comparison before mechanism selection

**Status:** architecture analysis, documentation only. No concrete mechanism is selected; implementation and dependency additions are not authorized. Runtime requires one Host per user profile. A PID file, port, or endpoint descriptor alone does not provide exclusive ownership.

### 1. Context and required properties

The mechanism must provide:
- atomic exclusive ownership for one profile when multiple processes start concurrently;
- automatic release after handle closure/process termination, where supported by the selected primitive;
- no false lock release due to process delay, temporary load, or stale metadata;
- instance identity validation separate from lock ownership;
- safe operation on Windows and Ubuntu in a local per-user runtime directory;
- predictable behavior after crash, power loss, metadata corruption, and PID reuse;
- no network, external service, or remote lock server dependency.

### 2. Approach comparison

| Approach | Advantages | Risks and limitations | Status |
|---|---|---|---|
| OS advisory lock through native binding | OS releases lock when handle closes/process terminates; ownership is separate from metadata | Requires native addon/build matrix; flock/fcntl and Windows LockFileEx differ; handle lifecycle and packaging must be tested | Candidate |
| Atomic mkdir lock directory | Can use Node.js filesystem API without native addon; directory creation is atomic on supported local filesystems | Crash leaves directory; stale recovery is difficult; never delete only by age or missing PID | Candidate |
| Exclusive file create (O_EXCL / wx) | Simple atomic file creation attempt; no separate service required | Crash leaves file; stale deletion races; filesystem semantics vary; file creation does not hold an OS lock for process lifetime | Candidate |
| Cross-platform lock library | May encapsulate OS differences and maintenance | Requires audit of implementation, maintenance, transitive dependencies, stale policy, and Windows guarantees; library name is not proof of correctness | Candidate |

### 3. Preliminary assessment

**OS-backed advisory lock** best matches automatic ownership release when the handle closes, but adds native build and packaging risk.

**Atomic mkdir** is the simplest Node-only path for a local filesystem, but safe stale recovery must be conservative. If owner death and absence of a held lock cannot be proven, a second Host must not start until manual recovery.

**Exclusive file create** provides atomic creation but not full ownership for the process lifetime. It is insufficient alone without a separate lease/heartbeat protocol and provable recovery; age-only leases are unsuitable.

**External lock services** and network coordinators are out of scope for local v1: they add failure surface and are unnecessary for a single-user desktop mode.

### 4. Recommended evaluation order

1. First test OS-backed locking in target Windows/Ubuntu builds and assess native packaging cost.
2. If native binding is unacceptable, test atomic mkdir on local NTFS and ext4/XFS; use fail-closed/manual recovery for ambiguous stale state.
3. Do not select exclusive file creation as a standalone single-instance guarantee.
4. Do not add a package before reviewing source, license, release cadence, open security issues, transitive dependencies, and real Windows/Linux tests.
5. Record a concrete mechanism in a separate ADR only after a prototype. PID metadata never replaces the lock.

This is an evaluation order, not an accepted selection.

### 5. Prototype verification matrix

| Test | Success condition |
|---|---|
| Two or more concurrent starts | Exactly one process obtains ownership |
| Normal shutdown | Lock is released; next process can obtain ownership |
| Forced process termination | OS lock is released automatically for an OS primitive; file-based recovery fails closed |
| Crash during metadata creation | No partially published trusted descriptor |
| PID reuse | PID without process start time/instance identity is not accepted as owner |
| Old descriptor and new process | Instance handshake detects mismatch |
| Two processes perform stale recovery | Only one can safely recover ownership |
| Corrupted metadata | Startup is rejected; no age-only lock deletion |
| Windows ACL / Linux permissions | Other OS users cannot read or modify runtime lock/descriptor |
| Restart after power loss | No automatic takeover based on timestamp alone |
| Packaged application | Native addon, if used, loads from controlled distribution, not PATH |

Tests must run on Windows and Ubuntu using real local filesystems, not only a mock filesystem. Also test concurrent stress and repeated crash/restart cycles.

### 6. Acceptance criteria

A mechanism can be selected only if:
- exclusive ownership is proven under concurrent startup;
- process-exit and crash behavior are documented and tested;
- stale recovery cannot remove an active lock;
- metadata/descriptor are protected by ACL/permissions and atomically published;
- Windows and Ubuntu demonstrate the same safe failure model;
- packaging, licensing, and maintenance are acceptable;
- tests cover restart, PID reuse, file corruption, and recovery races.

**Decision:** single-instance locking remains an open architecture blocker. The current repository has no lock-related direct or transitive dependencies in package-lock.json; this is not evidence in favor of any particular option. Nothing was installed or implemented.

This document does not change config/llm.json, approval policy, audio settings, Stage 7, or Stage 10. Runtime Host, Client API, Web, and Electron remain design-only.
