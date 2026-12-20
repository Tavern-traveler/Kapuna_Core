# Preparation Changelog

[🇬🇧 English](CHANGELOG_PREP.en.md) | [🇷🇺 Русский](CHANGELOG_PREP.md)

## Preparation stage 1

- The CLI prompt now uses the assistant name from configuration.
- CommandRegistry keeps its command catalogue and permission-manager reference in private fields.
- Command names are validated before lookup and execution.
- Four regression tests were added.
- `.gitignore`, `AUDIT_REPORT.md`, and `PROJECT_ROADMAP.md` were added.
- The LLM readiness status was corrected: provider integration was deferred until the blockers were addressed.

## Data handling

Runtime files under `memory/` and `logs/` were not automatically rewritten. Memory history problems were not repaired by silently replacing user data.

## Stage 2 — intermediate increment

- Cascading relation deletion is now represented by separate `relation_deleted` history events.
- Event sequencing and hash-chain construction for multiple events in one delete operation were corrected.
- Two regression tests were added.
- Historical suite checkpoint: 359/359.
- Runtime memory files were not replaced; legacy-history compatibility remained a separate task.

## 2026-12-19 — MemoryStore v4

- Advanced the persisted memory format to v4.
- Added separate `legacyHistory` preservation and a checksummed `baseline` for pre-existing state not represented in modern history.
- Added safe v3 read behaviour: reading does not rewrite the file; conversion to v4 occurs on the next actual write.
- Reworked `verifyIntegrity()` to replay entry/relation transitions and compare replayed state with current state.
- Added `getLegacyHistory()` and integrity warnings for unverified legacy history/baseline state.
- Added tests for legacy compatibility, invalid transitions, restart lifecycle, and simulated rename failure.
- Historical suite checkpoint: 368/368; source syntax checks: 18/18.

## 2026-12-20 — LLM boundary hardening and memory writer protection

- Rejected prototype-sensitive provider identifiers (`__proto__`, `prototype`, `constructor`) and added negative configuration tests.
- Added an exclusive lock-file protocol for MemoryStore writes and a SHA-256 revision check under the lock.
- Stale MemoryStore instances now fail with `MEMORY_CONFLICT` instead of silently overwriting another process's committed state.
- Added a multi-process integration test; two independent Node.js processes load the same snapshot, one write succeeds, and the other receives a conflict.
- Repeated the multi-process test 10 times successfully.
- Added `ActionRegistry.validate()` for side-effect-free input validation without permission grants or handler execution.
- Added `LLMToolProposalValidator`, which validates model proposals against the trusted declared-tool allowlist and ActionRegistry schemas and returns immutable proposals that require approval.
- Historical test checkpoints: 447/447 before proposal validation; 451/451 after proposal validation.

## Trusted approval gate

- Added `LLMToolApprovalGate` with short-lived in-memory proposals, explicit approval, synchronous audit-before-execution, trusted `actor: user`, permission recheck, expiry, and one-time/replay protection.
- Added tests for audit failures, expiry, explicit confirmation, permission recheck, replay, and concurrent approval attempts.
- Added capacity limits: at most 128 pending proposals and 10,000 unique proposal IDs during the gate's lifetime.
- Hardened approval trust: the gate requires a host-supplied `approvalAuthorizer` callback and does not treat a caller-provided boolean as proof of consent.
- Hardened ActionRegistry execution context: caller-selected `assistant` and `system` actors are rejected.
- Historical test checkpoints: 460/460, 461/461, and 465/465 as the related hardening stages were completed.

## 2026-12-20 — CLI approval bridge

- Added `src/llm/cli-approval-bridge.js`, which keeps the approval gate behind a private closure and issues a one-use permit only for the exact proposal ID entered by a human in the CLI.
- Added CLI commands `предложения`, `подтвердить ID`, and `отклонить ID`.
- The pending list displays the exact action, arguments, required permission, and expiry.
- `initializeComponents()` wires the validator, gate, and CLI bridge while keeping staging and approval internals private.
- Added bridge and end-to-end integration tests for direct-call denial, one-use permits, exact IDs, concurrent requests, confirmation, replay rejection, and rejection without execution.
- Historical suite checkpoint: 470/470.
- The CLI confirmation is explicit human intent, not cryptographic OS identity verification. GUI confirmation remained future work.
- Removed the public `llmToolApproval.prepare()` facade; proposal staging remains behind trusted orchestration.

## 2026-12-20 — text-only Mock conversation

- Added `src/llm/conversation-session.js` with a fixed trusted system prompt, bounded in-memory history, serialized sends, safe clear behaviour, and text-only requests.
- The session does not declare tools and has no references to MemoryStore, ActionRegistry, PermissionManager, or approval internals.
- Tool-call responses are rejected; failed requests do not modify history.
- Added unit and integration coverage for successful Mock dialogue, failures, tool-call rejection, concurrent sends, history limits, and clearing history during requests.
- Historical suite checkpoint: 477/477 on Node.js 22.16.0.

## 2026-12-20 — safe CLI dialogue entry point

- Added `диалог <message>`, which delegates only to `llmConversationSession`; `диалог очистить` clears the in-memory session history.
- When LLM is disabled by default, the command reports `LLM_DISABLED` without invoking a provider.
- Added integration tests for enabled Mock dialogue, history clearing, and disabled-by-default behaviour.
- Historical suite checkpoint after CLI wiring: 481/481.
- The command has no tool, memory, permission, or approval-gate access.

## Public source-tree preparation

- Removed local diagnostic output, encoding-audit snapshots containing absolute workstation paths, backup copies of test files, and the diagnostic `test-actual-text.js` helper.
- The diagnostic helper had been auto-discovered by `node --test` despite containing no test assertions. Its removal did not remove a functional test.
- Added configuration documentation and preserved `logs/README.md`, `memory/README.md`, and empty directory placeholders.
- Runtime logs and memory state remain excluded from Git.
- The cleaned source tree had 519 functional tests. A bilingual-documentation guard was subsequently added.
- GitHub Actions at checkpoint commit `cb33f9d` passed **520/520 tests on Ubuntu and Windows**. Later documentation commits require a fresh CI run before merge.

Historical test counts above describe their own checkpoints and must not be interpreted as the current count.

## 2026-12-20 — Public documentation and permission audit

- Added bilingual public-project policy covering free use, self-hosting, third-party models, and privacy.
- Expanded the roadmap with separate future modules for text, image, audio, and video generation, plus learning and accessible interaction.
- Replaced stale guides for MemoryStore v4, ActionRegistry, CommandRegistry, core modules, knowledge, and security.
- Removed internal research references from current project files and from `.gitignore`.
- A cross-check of registered actions found that the initial permission set was missing `memory.confirm`; it was added to `config/permissions.json` and a regression test was added.
- GitHub Actions at commit `5719a65` confirmed 521/521 on Ubuntu and 521/521 on Windows, with no failures or skipped tests. Only Markdown documentation was changed in the PR after that run.


## 2026-12-20 — FOC × THHO charter and contributor policies

- Added bilingual FOC × THHO Community Charter and Names and Identity Policy.
- Added a separate FOC × THHO background and philosophy overview to preserve creative context without conflating it with the software licence.
- Explicitly stated that FOC × THHO documents are not legal software licences and do not amend Apache License 2.0.
- Added an explanatory licensing policy, DCO contribution process, young contributors safeguards, and third-party materials review policy.
- Added a bilingual release and security process describing GitHub Releases, SHA-256 checksums, and Security Advisories when available.
- Updated README, CONTRIBUTING, and SECURITY with links and clarifications. Distinguished unsupervised use of the assistant by children from young people's participation as contributors.
- LICENSE.txt, source code, and configuration were not changed as part of this documentation update.


## 2026-12-20 — Public documentation refresh

- Updated the READMEs and status documents: CI for commit `469027f` confirmed 569/569 tests on Ubuntu and Windows.
- Replaced the checkpoint manifest and public-repository checklist so they no longer describe the repository as private or current CI as pending.
- Clarified the difference between the LLM Ready infrastructure milestone and actual connection of a real model.
- Strengthened bilingual statements on child safety and future accessibility for older adults: these remain design goals, not implemented features.
- Removed the obsolete root `README.txt`, which described an unrelated old patch archive.
- These changes affect documentation only; source code and configuration were not changed.
