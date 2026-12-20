# Изменения в подготовительном пакете

## Подготовительный этап 1

- CLI prompt теперь использует имя помощника из конфигурации.
- `CommandRegistry` скрывает внутренний каталог и менеджер разрешений в приватных полях.
- Добавлена проверка имени команды перед поиском и выполнением.
- Добавлены четыре регрессионных теста.
- Добавлены `.gitignore`, `AUDIT_REPORT.md` и `PROJECT_ROADMAP.md`.
- Исправлен статус `LLM_READINESS_REPORT.md`: подключение LLM отложено до устранения блокеров.

## Данные

Файлы в `memory/` и `logs/` сохранены без изменений относительно предоставленного архива. В частности, проблема истории MemoryStore намеренно не исправлялась автоматически.

## Этап 2 — промежуточный инкремент

- Каскадное удаление связанных отношений теперь отражается в истории отдельными событиями `relation_deleted`.
- Исправлено построение последовательности и хеш-цепочки для нескольких событий в рамках одной операции удаления.
- Добавлены два регрессионных теста.
- Полный набор тестов: 359/359.
- Пользовательские файлы `memory/store.json*` не изменялись; совместимость legacy-истории остаётся отдельной задачей.

## 2026-12-19 — Stage 2 MemoryStore increment 2

- Advanced the persisted memory format to v4.
- Added separate `legacyHistory` preservation and a checksummed `baseline` for pre-existing state not represented in modern history.
- Added safe v3 read behavior: no rewrite on read; conversion to v4 occurs on the next actual write.
- Reworked `verifyIntegrity()` to replay entry/relation transitions and compare the replayed state with the current state.
- Added `getLegacyHistory()` and integrity warnings for unverified legacy history/baseline state.
- Added tests for legacy compatibility, invalid transitions, restart lifecycle, and simulated rename failure.
- Full suite: 368/368 passed; source syntax checks: 18/18.
- The three archived memory files remained byte-for-byte unchanged during the analysis.

## 2026-12-20 — LLM boundary hardening and memory writer protection

- Rejected prototype-sensitive provider identifiers (`__proto__`, `prototype`, `constructor`) and added negative configuration tests.
- Added an exclusive lock-file protocol for MemoryStore writes and a SHA-256 revision check under the lock.
- Stale MemoryStore instances now fail with `MEMORY_CONFLICT` instead of silently overwriting another process's committed state.
- Added a multi-process integration test; two independent Node.js processes load the same snapshot, one write succeeds, and the other receives a conflict. The resulting file is reopened and integrity-checked.
- Repeated the multi-process test 10 times successfully.
- Updated MemoryStore, roadmap, LLM readiness, checkpoint and bilingual README documentation.
- Full suite before tool proposal validation: **447/447 passed** on Node.js 22.16.0 (Linux container).
- Original memory files, runtime logs, package-lock.json and source ZIPs remained byte-for-byte unchanged.
- Windows behavior of lock files and replacement rename remains pending CI confirmation.

- Added `ActionRegistry.validate()` for side-effect-free input validation without permission grants or handler execution.
- Added `LLMToolProposalValidator`: validates model proposals against the trusted declared-tool allowlist and ActionRegistry schemas; returns immutable `requiresApproval` proposals and never executes them.

- Full suite after proposal validation: **451/451 passed** on Node.js 22.16.0.

- Added `LLMToolApprovalGate` with short-lived in-memory proposals, explicit approval, synchronous audit-before-execution, trusted `actor: user`, permission recheck, expiry, and one-time/replay protection.
- The gate is intentionally not wired to the CLI/UI or exposed to provider adapters until a trusted confirmation surface is implemented.

- Added approval-gate tests for audit failures, expiry, explicit confirmation, permission recheck, replay, and concurrent approval attempts.
- Full suite after approval gate: **460/460 passed** on Node.js 22.16.0.

- Added fixed limits for pending proposals (128) and lifetime proposal IDs (10,000) to bound approval-gate memory use.
- Full suite after approval-gate capacity limits: **461/461 passed** on Node.js 22.16.0.


- Hardened approval trust: `LLMToolApprovalGate` now requires a host-supplied `approvalAuthorizer` callback and no longer treats a caller-provided boolean as proof of consent. The callback receives an immutable snapshot of the exact proposal; execution is blocked on rejection or callback failure, and concurrent confirmation attempts are reserved/rejected.
- Hardened `ActionRegistry` execution context: caller-selected `assistant` and `system` actors are rejected; only `user` and `unknown` are accepted. Model-supplied actor arguments remain rejected by strict action schemas.
- Added regression coverage for immutable confirmation snapshots, callback failures, concurrent confirmation, and actor impersonation.
- Full suite after trusted approval and actor-context hardening: **465/465 passed** on Node.js 22.16.0.

## 2026-12-20 — CLI approval bridge integration

- Added `src/llm/cli-approval-bridge.js`, which keeps the approval gate behind a private closure and issues a one-use permit only for the exact proposal ID explicitly entered by the human in the CLI.
- Added CLI commands `предложения`, `подтвердить ID`, and `отклонить ID`. The pending list displays the exact action, arguments, required permission, and expiry before the user decides.
- `initializeComponents()` creates and wires the proposal validator, approval gate, and CLI bridge, but keeps all proposal-staging and approval internals private. The staging API will remain unavailable until trusted orchestration can bind returned tool calls to the exact declarations sent in the originating request.
- Added bridge tests for direct-call denial, one-use permits, exact IDs, and concurrent requests; added an end-to-end integration test for staging, listing, confirming, replay rejection, and rejection without execution.
- Full suite: **470/470 passed** on Node.js 22.16.0; exact full restore archive independently extracted and retested at **470/470**.
- JavaScript syntax checks passed. Original memory files, runtime logs, `package-lock.json`, and `config/permissions.json` remained byte-for-byte unchanged.
- This is explicit human intent through the CLI, not cryptographic OS identity verification. GUI confirmation and Windows CI remain pending.

- Security hardening: removed the public `llmToolApproval.prepare()` facade. The current component API cannot stage proposals; the gate and CLI commands remain wired internally for the future trusted orchestration layer.

- After removing the public proposal-staging facade and adding provider-boundary isolation coverage: **470/470 tests passed** on Node.js 22.16.0.


## 2026-12-20 — first text-only mock conversation scenario

- Added `src/llm/conversation-session.js` with a fixed trusted system prompt, bounded in-memory turn history, serialized sends, safe clear behavior, and strict text-only requests.
- The session does not declare tools and has no references to MemoryStore, ActionRegistry, PermissionManager, or approval internals. Tool-call responses are rejected; failed requests do not modify history.
- Exposed the narrow `llmConversationSession` interface from `initializeComponents()` and exported the session class for isolated tests.
- Added unit and integration coverage for successful mock dialogue, failures, tool-call rejection, concurrent sends, history limits, and clear behavior during requests.
- Full suite: **477/477 passed** on Node.js 22.16.0 (Linux container); all source JavaScript syntax checks passed.
- No real provider, network access, API keys, new dependencies, or package-lock changes.


## 2026-12-20 — safe CLI entry point for the mock dialogue

- Added the `диалог <сообщение>` command, which delegates only to `llmConversationSession`; `диалог очистить` clears the in-memory session history.
- When LLM is disabled (the default), the command reports `LLM_DISABLED` without invoking the provider.
- Added integration tests for the enabled mock dialogue path, history clearing, and disabled-by-default behavior.
- Full suite after CLI wiring: **481/481 passed** on Node.js 22.16.0 (Linux container).
- The command has no tool, memory, permission, or approval-gate access.


## Kuni/Mara research adaptation: lexical recall and working memory

- Preserved the supplied Kuni/Mara archive and recorded its SHA-256 provenance.
- Added a source/license and architecture audit. The supplied archive has no project-wide LICENSE/COPYING/NOTICE file; no donor source code was copied.
- Documented safe adaptations (bounded recall, provenance, separate short-term working memory, consolidation dry-run) and rejected unsafe patterns (silent tool execution, automatic model-driven memory replacement).
- Added independent `MemoryRecallEngine`: bounded lexical ranking over confirmed/unverified records only, explicit match reasons, no embeddings/network/LLM, read-only behavior.
- Added permission-checked `memory.recall` action under `memory.read`.

- Added `LLMToolRequestOrchestrator`: derives a fixed read-only tool allowlist from ActionRegistry and sends the exact immutable declaration list to both LLMClient and the private approval gate. The caller cannot supply tools or override the system prompt. Model tool calls are staged as proposals only.
- Added CLI command `инструменты <сообщение>` for the bounded read-only proposal workflow.
- Added an explicit local-only Mock profile (`config/llm.mock.json`, `npm run start:mock`); the default profile remains disabled and no real provider/network adapter is present.
- Fixed default permission-config loading in the real application startup path (`null` now falls back to the standard config path); added a regression test and successfully smoke-tested the full CLI using the opt-in Mock profile. Restored working logs from the prior checkpoint after the smoke test and verified their hashes.
- Latest full suite after trusted tool orchestration, JSON Schema conversion, opt-in Mock startup, and default permission-path regression fix: **520/520 passed** on Node.js 22.16.0 (Linux container); all source JS files passed `node --check`.

- Added `WorkingMemoryStore` as a separate short-term layer for tasks, promises, reminders, responsibilities, and temporary context. It has deterministic expiry (3 days by default), status transitions without deletion, a SHA-256 hash-chained before/after history, revision locking, and fail-closed stale-writer conflict detection.
- Added permission-checked `working-memory.list/add/update/complete/cancel/history` actions. Only `working-memory.list` is advertised to the model; all mutations require user/system host context and memory permissions. Assistant actor writes are rejected.
- Added 11 WorkingMemoryStore unit tests and 4 action integration tests; the separate-process conflict test passed 5/5 repeated runs.
- Latest full suite after WorkingMemoryStore integration: **520/520 passed** on Node.js 22.16.0 (Linux container).
- Added end-to-end integration coverage for the full Mock tool proposal path against `working-memory.list`, proving no read occurs before approval and replay cannot execute twice. Latest full suite: **520/520 passed**.


## Public source-tree preparation

- Removed local diagnostic output, encoding-audit snapshots containing absolute workstation paths, backup copies of test files, and the diagnostic `test-actual-text.js` helper from the publishable source tree.
- `test-actual-text.js` had been auto-discovered by `node --test` due to its filename, despite containing no test assertions. Its removal changes the reported suite count from 520 to 519 without removing a real test.
- Added `config/README.md` documenting the non-secret configuration files and the rule that provider credentials must never be stored in tracked JSON.
- Preserved `logs/README.md` and `memory/README.md` plus `.gitkeep` placeholders; runtime logs and memory state are excluded.
- Re-ran the cleaned source tree on Node.js 22.16.0: **519/519 passed**, 0 failures, 0 skipped; all source JavaScript files passed `node --check`.
