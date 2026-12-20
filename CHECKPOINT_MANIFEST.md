# Checkpoint Manifest — Kapuna_Core

Date: 2026-12-20

## Canonical repository

- Main repository: https://github.com/Tavern-traveler/Kapuna_Core
- Baseline commit: `bc74e020b623e7d623320e53c9b426a3305cc544`
- Baseline branch: `backup/pre-work-2026-12-20`
- Working branch: `work/llm-readiness-2026-12-20`
- The canonical `main` branch was not changed during this work.
- Both named branches were checked against `main` and currently have the same baseline commit; no working changes have been pushed yet.

## Auxiliary private repository

- Repository: https://github.com/Tavern-traveler/Kapuna_Core_Dublicate_for_GTP
- The repository is private and was confirmed empty during the current session (`size: 0`; no README or source files could be fetched).
- It has **not** yet been populated with a verified backup. Do not treat it as a recovery point until files are uploaded and independently checked.
- The `backup/pre-work-2026-12-20` branch in the canonical repository currently points to the original baseline commit; the `work/llm-readiness-2026-12-20` branch also still points to that baseline. Local working changes have not been published to GitHub.
- The local full restore archive is currently the verified recovery point for the complete working copy, including ignored runtime data.

## Source archive fingerprints

- `Kapuna_Core(3).zip` SHA-256: `9ae2d6056b0b8187a41117a9dbeff7cbc039f688e2efea99304e01ee9be23fce`
- `AI_Donors.zip` SHA-256: `6759c4e499abad174cad18e84a62af88cffecb7ab6361a6174b8f72ed96fd9cc`
- Local pre-work checkpoint ZIP: `Kapuna_Core_pre_llm_ready_2026-12-20.zip`
- Checkpoint ZIP SHA-256: `e8ce116d191d9c65fa38360474586523008528e5ac8eb46429f7c0afc9b635d4`
- The original archives were not modified. The local checkpoint passed ZIP integrity validation.

## Test checkpoints

- Original Kapuna archive: 408/408 tests passed.
- Working copy after provider-independent LLM boundary v1: 445/445 tests passed.
- After provider-name hardening (`__proto__`, `prototype`, `constructor` rejection): 446/446 tests passed.
- After multi-process MemoryStore conflict protection and integration test: 447/447 tests passed.
- After ActionRegistry side-effect-free validation and LLM tool-proposal validation: 451/451 tests passed.
- After the explicit LLM tool approval gate, trusted host authorization callback, actor-context restrictions, replay/expiry/audit tests, and pending-capacity limit: 470/470 tests passed.
- No real LLM provider, API key, or network integration was added.
- Security-audit checkpoint before provider-name hardening: `Kapuna_Core_before_llm_security_audit.zip`; SHA-256 `92797902e8c27b66ab83b19a01e7ed47a41bff3e76c7344b69315b070b8ee465`; ZIP integrity verified.
- No package dependency or lockfile change was made.

## Data handling

The original archive contains local runtime memory and logs. They were preserved in the local checkpoint and were not uploaded to GitHub. The `.gitignore` keeps runtime data out of commits while preserving the `logs/` and `memory/` placeholder documentation.
- MemoryStore now uses an exclusive lock file and SHA-256 revision check to prevent stale instances from silently overwriting newer state. Conflicts fail closed; automatic merging and stale-lock deletion are intentionally not implemented.

## Trusted action context and approval boundary

- `LLMToolApprovalGate` no longer treats a caller-supplied boolean as proof of consent.
- Construction requires a trusted host `approvalAuthorizer` callback. It receives an immutable snapshot of the exact proposal (action name and arguments); only a positive callback result permits execution.
- The proposal is reserved while confirmation is pending, preventing concurrent confirmation races. Expiry is checked again after the callback returns.
- `ActionRegistry` accepts only `user` and `unknown` execution actor labels; caller-selected `assistant` and `system` labels are rejected.
- This is a process-internal trust boundary, not cryptographic authentication. A future host must keep the callback and registry away from model/provider code.
- Model-provided `actor` arguments are rejected by strict action schemas.

## Current implementation boundary

- LLM is disabled by default.
- Only a local mock provider is registered.
- Provider selection, request/response validation, timeout, cancellation and normalized errors are implemented.
- Tool calls are returned only as untrusted proposals and are not executed.
- Multi-task planning and real provider integration remain separate future stages.


## Latest working checkpoint — 2026-12-20

- Current full restore archive: `Kapuna_Core_LLM_Ready_FULL_2026-12-20_r2.zip` (includes local runtime state; keep private).
- Current source-only archive: `Kapuna_Core_LLM_Ready_SOURCE_2026-12-20_r2.zip` (excludes runtime memory contents, log contents, `node_modules`, local archives, and local donor source).
- SHA-256 values are recorded in the accompanying `Kapuna_Core_LLM_Ready_SHA256SUMS_2026-12-20_r2.txt` file.
- Current full test suite: **470/470 passed** on Node.js 22.16.0 in the Linux container.
- Multi-process MemoryStore conflict protection and the tool approval modules are included in this checkpoint.
- The exact full restore archive was extracted into a separate directory and its `npm test` run passed **470/470**; this verifies the archive is restorable, not merely that the working directory passes.
- The source-only archive passed ZIP integrity and exclusion checks for runtime memory contents (including backups and temporary analysis files), log contents, and `node_modules`.
- Windows CI is still required.

## CLI approval bridge

- `src/llm/cli-approval-bridge.js` holds the gate behind a private closure and issues a one-use permit only while the explicit `подтвердить ID` command handler is processing the exact proposal ID.
- `предложения` prints the exact action, arguments, permission, and expiry; `отклонить ID` rejects without execution.
- `initializeComponents()` does not expose the proposal-staging API, gate, CLI bridge, approval method, or authorizer. Proposal staging remains disabled at the component boundary until trusted orchestration can bind tool calls to the exact outbound request declarations.
- Integration tests verify no write occurs before confirmation, the CLI command performs exactly one execution, and replay is rejected.
- This is explicit human intent through the CLI, not OS-level cryptographic identity verification.


## Latest working checkpoint — 2026-12-20 r4 (text-only mock dialogue)

- Added `src/llm/conversation-session.js` and `testes/llm-conversation-session.test.js`.
- `initializeComponents()` exposes `llmConversationSession`, a text-only in-memory conversation interface. It declares no tools and has no access to memory/actions/permissions.
- First mock dialogue integration test passes; this is not a real LLM provider connection.
- Current full test suite: **481/481 passed** on Node.js 22.16.0 in the Linux container.
- All source JavaScript syntax checks passed. Windows CI and MemoryStore Windows behavior remain unverified.
- No real provider, API key, network call, new npm dependency, or package-lock change.


## Latest working checkpoint — 2026-12-20 r4

- Full restore archive: `Kapuna_Core_LLM_Ready_FULL_2026-12-20_r4.zip` (contains local runtime state and dependencies; keep private).
- Source-only archive: `Kapuna_Core_LLM_Ready_SOURCE_2026-12-20_r4.zip` (excludes runtime memory contents, log contents, `node_modules`, and local donor/archive material).
- SHA-256 values are in `Kapuna_Core_LLM_Ready_SHA256SUMS_2026-12-20_r4.txt`.
- Full suite: **481/481 passed** on Node.js 22.16.0 in the Linux container.
- The first text-only mock dialogue scenario is covered by unit and integration tests. No real provider or network access was added.
- Windows CI and Windows-specific MemoryStore replacement/locking behavior remain unverified.


## Latest working checkpoint — 2026-12-20 r5 (safe CLI dialogue)

- Added the `диалог <сообщение>` CLI command and `диалог очистить`; both use only the text-only in-memory conversation session.
- With default `enabled: false`, the command returns `LLM_DISABLED` and does not call the provider.
- Full suite: **481/481 passed** on Node.js 22.16.0 in the Linux container.
- No real provider, network access, API keys, new dependencies, or package-lock changes.


## Latest working checkpoint — 2026-12-20 r6 (Kuni research adaptation and trusted tool orchestration)

- Added `research/donors/Kuni/Kuni_Architecture_Audit.md` and `Kuni_Adaptation_Plan.md`. Original donor archive and extracted research snapshot remain preserved. The supplied archive has no project-wide license file; no Kuni/Mara source code was copied.
- Added read-only lexical `MemoryRecallEngine` and permission-checked `memory.recall` action. It loads only confirmed/unverified records, never requests rejected records, and returns match reasons.
- Added `LLMToolRequestOrchestrator`. It creates its own fixed system/user messages, derives a fixed read-only allowlist from ActionRegistry, and passes the exact same immutable declarations to LLMClient and proposal validation.
- Added CLI command `инструменты <сообщение>`. Model tool calls are staged as proposals only; no write/delete action is advertised and no model call executes an action. Explicit CLI confirmation remains required.
- Full suite: **520/520 passed**, 0 failed, 0 skipped on Node.js 22.16.0 in the Linux container.
- No real LLM provider, API key, HTTP client, network call, or new npm dependency added. `config/llm.json` remains disabled by default.
- Windows CI and Windows-specific MemoryStore/WorkingMemoryStore locking and rename behavior remain unverified.
- Added an explicit opt-in local Mock startup profile; default `npm start` still loads the disabled configuration.
- Fixed the startup default-permissions path bug and added a regression test. A full `npm run start:mock` CLI smoke test completed successfully; working logs were restored from r5 afterward and SHA-256 checked against that checkpoint.

- Added `WorkingMemoryStore` and its permission-checked actions. It uses a separate `memory/working-memory.json`, deterministic expiry, audit history/hash chain, and multi-process revision protection. The model can only read via `working-memory.list`; it cannot write/update/complete/cancel.
- Working-memory process-level conflict test passed in 5 repeated runs.
- Latest full suite after this addition: **520/520 passed** on Node.js 22.16.0 in the Linux container.
- Added end-to-end composition-root coverage: Mock tool request → exact read-only `working-memory.list` declaration → pending proposal → no action before confirmation → one CLI approval → replay rejection.

## Release candidate — 2026-12-20 r6

- Full restore archive: `Kapuna_Core_LLM_Ready_FULL_2026-12-20_r6.zip` (includes local runtime state, `node_modules`, and the preserved Kuni research snapshot; keep private).
- Source-only archive: `Kapuna_Core_LLM_Ready_SOURCE_2026-12-20_r6.zip` (excludes runtime memory contents, log contents, `node_modules`, local archives, and the Kuni source snapshot because the supplied donor archive has no project-wide license file; includes only Kuni audit/plan/notes).
- External checksum file: `Kapuna_Core_LLM_Ready_SHA256SUMS_2026-12-20_r6.txt`.
- Release candidate test count: **520/520 passed** on Node.js 22.16.0 in the Linux container; source JS syntax checks passed.
- Ordinary `npm start` was smoke-tested with the default disabled LLM profile and returned `LLM_DISABLED` without provider execution. `npm run start:mock` was smoke-tested separately in an isolated copy; working-memory actions and text/tool CLI commands operated locally without network access.
- Original MemoryStore files, backups, logs, `package-lock.json`, and `config/permissions.json` match the previous r5 checkpoint byte-for-byte. The Kuni archive SHA-256 remains unchanged.
- Windows CI and Windows-specific file replacement/locking behavior remain unverified; no GitHub branch was updated in this work session.
- The exact r6 FULL archive was extracted into a separate verification directory and its `npm test` run passed **520/520**. SOURCE archive ZIP integrity passed; it contains 176 entries and excludes all Kuni donor source/archive files, runtime memory JSON, log contents, `node_modules`, and local archives.

## Clean public source candidate — 2026-12-20 r7

- Prepared a cleaned source tree with 133 files (excluding dependencies, runtime state, generated audit snapshots with absolute workstation paths, test-output captures, and obsolete backup copies).
- Preserved the explanatory placeholders `logs/README.md`, `logs/.gitkeep`, `memory/README.md`, and `memory/.gitkeep`; added `config/README.md` to document the secret-handling boundary.
- Removed the diagnostic `test-actual-text.js` helper because Node.js auto-discovered it by filename and counted it as a test despite there being no assertions. No functional test was removed; the clean suite contains 519 actual tests.
- Clean-tree verification on Node.js 22.16.0: **519/519 passed**, 0 failures, 0 skipped; all source JavaScript files passed `node --check`; ZIP integrity and the exclusion scan passed.
- The GitHub repository was rechecked: `main`, `backup/pre-work-2026-12-20`, and `work/llm-readiness-2026-12-20` still point to baseline `bc74e020b623e7d623320e53c9b426a3305cc544`. No project changes have been published yet. The available GitHub connector supports Git object creation but does not provide a local-file/bulk-directory upload path; the prepared source archive therefore remains a verified local release candidate until a supported transfer route is available.
