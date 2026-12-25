# Runtime Host Single-instance Lock and Recovery Test Plan v1

[Русская версия](../../../Ru/Technical/Architecture/Ru_HOST_LOCK_RECOVERY_TEST_PLAN_V1.md)

## Addendum dated 2026-12-25 — lock/recovery test plan v1

**Status: TEST PLAN / DESIGN ONLY.** No lock primitive has been selected. This document defines how candidates should be compared and what evidence is required before selecting a mechanism. It does not authorize implementation, dependency additions, or runtime changes.

## 1. Goal and scope

Verify that no more than one Runtime Host owner exists for a user profile at a time, ownership is released correctly on graceful shutdown and crash, and damaged or leftover state cannot result in two active Hosts.

Testing must cover:
- Windows on a supported NTFS filesystem;
- Ubuntu on a supported local Linux filesystem;
- normal startup, concurrent startup, graceful shutdown, crash/kill, and restart;
- lock ownership separately from PID, port, descriptor, and health endpoint;
- ACL/permissions, symlink/reparse-point, and stale-state threats;
- desktop packaging if the selected mechanism depends on a native binding or runtime assets.

External/network filesystems, roaming profiles, and remote/multi-user deployment are outside the baseline v1 scope. They require a separate assessment and test profile if needed.

## 2. Acceptance invariants

Every candidate must satisfy all invariants:

1. **Exclusive ownership:** only one process owns the lock for a given profile at a time.
2. **Fail closed:** if ownership cannot be proven, the new Host does not serve requests.
3. **Atomic acquisition:** concurrent startups cannot both succeed.
4. **Ownership-bound release:** a process releases only the lock it owns; foreign state is never removed.
5. **Crash semantics:** after owner death, the mechanism can determine when the lock is actually released without trusting a PID alone.
6. **No PID-only recovery:** PID, file age, port, or an unresponsive health endpoint alone never authorizes lock deletion.
7. **Descriptor ordering:** publish the descriptor only after lock acquisition, bind, and readiness; remove/invalidate it on shutdown according to the lifecycle contract.
8. **Tamper resistance:** descriptor, lock metadata, symlink/reparse-point, or profile-directory substitution cannot cause another Host to be accepted.
9. **Bounded recovery:** recovery failure produces a diagnosable safe refusal, not automatic weakening of protection.
10. **Cross-platform evidence:** the same invariants are demonstrated on Windows and Ubuntu; platform differences are documented.

## 3. Candidates to compare

| Candidate | What the test must prove | Main risks |
|---|---|---|
| OS advisory lock / native binding | OS-backed exclusive lock and handle release when the process exits | Native build/packaging, API differences, handle lifecycle |
| Atomic mkdir | Atomic directory creation and safe ownership metadata | Directory remains after crash; stale recovery is difficult |
| Exclusive file create (wx/O_EXCL) | Exclusive marker-file creation | Stale file, deletion races, filesystem and ownership semantics |
| Cross-platform library | Actual guarantees of the selected version on both OSes | Hidden assumptions, dependencies, license, and maintenance |

A PID file, port, endpoint descriptor, or mutex-like metadata without an atomic ownership primitive is not a standalone lock candidate.

## 4. Test environment preparation

Record for every run:
- OS/version, filesystem, and application installation type;
- Node.js/runtime version, CPU architecture, and build type;
- exact commit, lock implementation/version, and test parameters;
- test profile identifier (no real user data);
- exit code, redacted logs, timestamps, and invariant results.

Use separate temporary profiles and test directories. Do not run experiments against a real user profile. Before each scenario, verify that processes from the previous scenario have exited.

## 5. Mandatory test matrix

| ID | Scenario | Method | PASS criterion |
|---|---|---|---|
| LCK-01 | First startup | Start one Host | Exactly one lock owner; descriptor appears after readiness |
| LCK-02 | Second startup | Start a second Host on the same profile | Second process does not become a serving Host or alter the first lock |
| LCK-03 | Concurrent startup | Start at least 8 processes simultaneously | Exactly one winner; all others receive a safe conflict/refusal |
| LCK-04 | Different profiles | Start one Host for each of two independent profiles | Independent ownership; no false conflict |
| LCK-05 | Graceful shutdown | Stop owner normally and start a new Host | Lock is released; new Host starts without manual cleanup |
| LCK-06 | Owner crash | Force-terminate without cleanup | OS-backed lock releases when handle closes; alternatives recover without false owner |
| LCK-07 | PID reuse / stale PID | Prepare metadata with reused/nonexistent PID | PID is never the sole basis for reclaim |
| LCK-08 | Old descriptor | Leave a descriptor from a previous run | Client rejects it without current instance/ownership/readiness validation |
| LCK-09 | Corrupted metadata | Truncate or modify lock metadata | Fail closed; foreign files/directories are not deleted |
| LCK-10 | Symlink / reparse point | Substitute a link at an expected path | No write/delete outside the trusted runtime directory |
| LCK-11 | ACL / permissions | Restrict runtime-directory access | Insufficient permissions cause safe refusal; permissions are not broadened automatically |
| LCK-12 | Repeated release | Release twice or from a non-owner | Safe idempotent result; foreign ownership remains intact |
| LCK-13 | Lock/port mismatch | Occupy port with another process or alter descriptor | Port does not prove Host identity; foreign process is not accepted |
| LCK-14 | Startup interruption | Interrupt after lock acquisition but before readiness | No ready descriptor is published; lock is released correctly or remains fail-closed |
| LCK-15 | Shutdown interruption | Interrupt shutdown at different stages | No second owner appears before actual lock release |
| LCK-16 | Packaged launch | Test installed build and runtime assets | Mechanism works without dev-only paths or undocumented manual steps |
| LCK-17 | Repeated cycles | Repeat start/stop/crash at least 100 times | No handle leaks, stale accumulation, or double ownership |
| LCK-18 | Unsupported filesystem | Test explicitly unsupported/unknown environment | Documented safe refusal or separate scope; no false guarantees |

For atomic mkdir and exclusive-create, also test stale recovery with multiple concurrent recovery attempts. Directory/file age, PID, and timestamp alone cannot authorize deletion. Recovery must rely on a mechanism that proves no live owner exists and excludes a race between checking and deletion. If that cannot be proven, require manual recovery with clear diagnostics.

## 6. Platform matrix

| Check | Windows | Ubuntu |
|---|---|---|
| Concurrent acquisition | Required | Required |
| Release after crash/kill | Required | Required |
| PID reuse and stale metadata | Required | Required |
| ACL / permissions | NTFS ACL | POSIX ownership/mode |
| Link/path substitution | Symlink and reparse point | Symlink |
| Packaged application | Installed desktop build | Installed desktop build |
| Repeated lifecycle cycles | Required | Required |
| Filesystem assumptions | Record NTFS semantics | Record selected local filesystem |

Results from one OS cannot be carried over to the other. The prototype must be built and tested on both platforms.

## 7. Evidence and report

Produce a separate result for each candidate:
- exact implementation/version and license;
- acquisition/release/recovery design;
- result for every matrix ID on each OS;
- reproducible logs and launch commands without secrets;
- known limitations and behaviour under uncertain state;
- impact on installer/package, native build, upgrade, and uninstall;
- dependency audit: source, license, release cadence, security advisories, transitive dependencies, and maintenance;
- outcome: PASS / FAIL / NOT TESTED with explanation.

Do not replace NOT TESTED with PASS based on code review or successful general CI. Unit tests are not sufficient substitutes for process-level crash/concurrency tests.

## 8. Selection rules

A candidate may be recommended only if it:
1. passes mandatory invariants and applicable tests on Windows and Ubuntu;
2. has a defined ownership and release model, including crash behaviour;
3. does not require unsafe PID-only or age-only stale cleanup;
4. is compatible with packaging and the supported runtime;
5. passes dependency audit if a third-party package/native binding is used;
6. has clear refusal diagnostics and a manual recovery procedure.

If no candidate passes, the blocker remains open. Do not select the "least bad" mechanism or enable Host in the runtime before a separate decision.

## 9. Current status

**NOT TESTED / NO LOCK SELECTED.** This document selects neither OS advisory lock, atomic mkdir, exclusive file create, nor a third-party library. Tests have not been run; no results are claimed. Dependency additions, package-file changes, and implementation remain unauthorized without separate approval.

Related documents:
- [Single-instance Host Lock Options](./Ru_HOST_SINGLE_INSTANCE_LOCK_OPTIONS_V1.md)
- [Runtime Host Lifecycle](./Ru_RUNTIME_HOST_LIFECYCLE_DESIGN.md)
- [Runtime Host and Client API Threat Model](../Security/Ru_RUNTIME_HOST_CLIENT_API_THREAT_MODEL_V1.md)
- [Implementation Gate](./Ru_RUNTIME_HOST_CLIENT_API_IMPLEMENTATION_GATE_V1.md)
