# Kapuna_Core LLM Readiness Report


## 2026-12-26 — Stage 7 and Client API scope clarification

Stage 7 is closed only within the agreed local Ollama/application-adapter scope, as recorded in the Stage 7 results. This closure does not cover a remote provider, GUI confirmation, production token-ID parity, or universal prompt parity.

Separately, the initial Client API /session/... subset has been implemented and verified inside the existing application process. Local checks covered a real request through Ollama ministral-3:3b, a memory.recall proposal, approval/rejection through the existing approval gate, session isolation, and selected HTTP security/limit cases. The full /api/v1/conversations/..., SSE/reconnect, idempotency, full LIF/CAP/LCK acceptance, standalone Runtime Host, Web, and Electron remain open. The Runtime Host / Client API Implementation Gate remains NOT PASSED.

On source HEAD 0571dec20b6d7ae96f14f09a3e9facadaee67de1, local tests passed 791/791 and Client API tests 15/15; GitHub Actions #1023 passed on Windows and Ubuntu. The committed config/llm.json remains disabled. Historical Stage 7 assessments below describe their own checkpoints and are not overwritten by this dated entry.

## 2026-12-26 — Stage 7 closure in the agreed local loopback scope

**Status: Stage 7 CLOSED within the agreed scope.** The controlled local Ollama integration through the CLI/application adapter and its associated automated cancellation and approval-lifecycle checks are accepted within the evidence recorded here. This is not a benchmark and does not establish remote-provider or GUI readiness.

The closed scope includes the 2026-12-24 local Ollama smoke test: startup, plain dialogue, staging/explicit approval/rejection of read-only `memory.recall`, memory-file integrity across the recall interval, timeout/recovery, and clean shutdown. Automated tests additionally cover Ctrl+C cancellation through CLI → AbortSignal → session → provider, HTTP provider abort handling (CI #921), and the write lifecycle for `memory.add` and `working-memory.add` (staged without a write, exactly one write after approval, no write after rejection; controlled test providers).

Caveats remain explicit: production token-ID parity is not proven; counts **29/25/204/113** match only four fixtures; Lab parity **343/343** is separate laboratory evidence. Universal prompt parity is not claimed. A remote provider and GUI confirmation were not tested. Secret vault, OS authentication, and plugin/service authentication are not implemented. Actor is an audit/routing label, not authentication. The real model did not produce a write proposal; write-lifecycle coverage uses controlled providers. HTTP abort does not prove termination of server-side computation.

Repository CI #988/#989 passed on Windows and Ubuntu: **776/776**, 0 failed, 0 skipped; Lab token-ID diagnostics **343/343**. These figures do not prove production token-ID parity. Committed `config/llm.json` remains `enabled: false`; approval policy remains disabled; audio template remains disabled. Stage 4/5/10 statuses are unchanged. See the [Stage 7 results](Technical/LLM/En_STAGE7_SMOKE_TEST_RESULTS.md) for details and evidence boundaries.

Deferred: decide whether production token-ID parity is a separate mandatory gate; universal prompt parity; remote provider and security/privacy/licence/cost review; GUI confirmation; secret vault; OS-level authentication; plugin/service authentication. Stage 7 closure does not authorize enabling the real LLM in committed configuration.

## 2026-12-25 — current CI and architecture checkpoint

**Latest verified CI checkpoint:** `f1fb6c81541ab4f434e1086483dd232606a56572` on `main`; GitHub Actions [Tests #925](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51779551171), Run ID `51779551171`, completed successfully on the exact HEAD. The Node.js 22 jobs on Windows and Ubuntu succeeded; tests and the 343-case Lab token-ID parity step passed on both platforms. The Windows storage replacement check passed; Ubuntu skipped the Windows-only check. No aggregate individual test-case count is claimed. This is GitHub-hosted CI, not a local PowerShell/Ollama run.

The architecture package now includes paired Runtime Host lifecycle and Client API v1 protocol specifications alongside the host-boundary, Web, and Electron ADRs. All remain design-only. Before implementation, secure Host discovery/bootstrap, a Conversation Service and session registry, a browser session/CSRF threat model, numeric limits, contract tests, and security review are still required. Web and Electron remain clients of one runtime; direct access by surfaces to internal objects is prohibited.

Stage 7 remains open; this entry adds no new manual-test results and does not redefine previously recorded evidence. Stage 10 remains incomplete: real STT/TTS, microphone capture, voice UI, and runtime integration are not implemented. `config/llm.json` remains `enabled: false`; the approval policy and audio template remain disabled.

*Historical results and earlier checkpoints below are preserved without rewriting.*


## 2026-12-25 — current documentation and architecture checkpoint

**Latest verified CI checkpoint:** `ac4becf23d2e7d762839fc7e4f7fec61a4336c39`, GitHub Actions [Tests #924](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51778977749), Run ID `51778977749` — success on the exact HEAD. The Node.js 22 jobs on Windows and Ubuntu both succeeded. The available summary does not support a claim about the aggregate number of individual test cases. This is GitHub-hosted CI, not a local PowerShell/Ollama run.

The bounded Client API, local web-surface, and Electron ADRs describe future clients of one runtime and remain design-only. Stage 7 remains open: after the original local Ollama smoke test, regression tests for CLI cancellation, HTTP AbortSignal propagation, and the `working-memory.add` lifecycle were added and passed CI; the new interactive Ctrl+C behavior still requires a local Ollama check. `config/llm.json` remains `enabled: false`.

Electron was selected over Tauri as the future desktop surface because its bundled Chromium environment is a more predictable basis for potential Web Speech API / `getUserMedia` use; this does not mean voice features are available. STT/TTS remain separate Stage 10 services; only placeholder contracts/skeletons exist. Real STT/TTS, microphone capture, voice UI, and voice confirmation are not implemented; Stage 10 is incomplete. The approval policy and audio template remain disabled.

*Earlier checkpoints below are retained as historical records and do not replace this current summary.*

## 2026-12-24 — controlled live smoke test of the local Ollama adapter

On a local Windows checkout of `main`, HEAD `2986ec4ced73786f234501dc51914806162cc182`, the user ran the Stage 7 smoke test through the CLI and application adapter with Ollama **0.32.6** and model `ministral-3:3b`. `num_ctx=4096` and Ollama settings were unchanged. Enabled profiles were kept outside the repository: `D:\Kapuna_Smoke\llm.ollama.json` (120000 ms timeout) and `D:\Kapuna_Smoke\llm.timeout.json` (1 ms timeout).

- CLI launch — PASS; tokenizer, stores, and core initialized.
- Plain `диалог` — PASS: a real model response was received and no model tool calls were observed. No exact before/after memory hash comparison was made for this dialogue.
- `инструменты` → `memory.recall` — PASS: exactly one proposal with `memory.read` permission was staged and not executed before approval. After explicit `подтвердить ID`, it executed once and its result was returned to the model; the model reported that matching facts were not found in saved memory.
- Rejection — PASS for a read-only `memory.recall` proposal: it was rejected by ID and not executed. An earlier request for a write proposal did not produce one; the model asked for context, so rejection of a write action was not tested.
- Read-only memory verification — PASS: SHA-256 values for `memory/.gitkeep`, `memory/store.json`, and `memory/working-memory.json` matched before/after recall and at final verification. The baseline was captured after plain dialogue.
- Timeout — PASS: the temporary `timeoutMs=1` profile returned `LLM_TIMEOUT` with the message “Превышено время ожидания диалоговой сессии (1 мс)”; the CLI recovered its prompt without hanging.
- Shutdown — PASS: `выход` stopped the core cleanly; no matching Node process remained at final verification. The committed `config/llm.json` remained `enabled: false`, with `mock` as default provider.

Detailed transcript summaries, proposal IDs, SHA-256 values, and caveats are recorded in the [Stage 7 results](Technical/LLM/En_STAGE7_SMOKE_TEST_RESULTS.md). The first timeout-profile launch failed because PowerShell wrote a UTF-8 BOM; rewriting the JSON without a BOM resolved this local file-writing issue.

Historical limitation at the time of the 2026-12-24 smoke test: CLI Ctrl+C did not yet cancel an active request. Subsequent CLI changes addressed this and CI #921 covers it; a local Ollama retest is pending. Provider-side termination of computation remains unproven. Production token-ID parity is not established; universal prompt parity is not claimed. Lab token-ID parity remains 343/343 and is not production parity. A remote provider and GUI confirmation were not tested. This was a controlled application-adapter smoke test, not a benchmark. The committed `config/llm.json` continues to keep the real LLM disabled.


**Current checkpoint / 2026-12-24:** branch [main](https://github.com/Tavern-traveler/Kapuna_Core/tree/main), latest CI-verified documentation HEAD at audit start `db37627b062355166789b98175a858a3f5ad3f38`. GitHub Actions [Tests #897](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51633826107), Run ID `51633826107`, passed on the exact HEAD: **757/757 on Windows and 757/757 on Ubuntu**, 0 failures, 0 skipped; Lab token-ID parity **343/343** on both platforms. This is GitHub-hosted CI, not a local PowerShell run. The Stage 5 code/test checkpoint `23f0efd6ad98a23fe22d4696c088014224a34fdc` was separately verified by Tests #894.


[🇬🇧 English](En_LLM_READINESS_REPORT.md) | [🇷🇺 Русский](../Ru/Ru_LLM_READINESS_REPORT.md)

Checkpoint date: 2026-12-23
Status: **The provider-independent LLM boundary and native tool-call transport are implemented. A controlled local smoke test of real Ollama through the CLI/application adapter passed only within its recorded scope; Stage 7 remains open.** The committed configuration still keeps the real LLM disabled; remote-provider use, GUI confirmation, and full production parity are not established. Automated Windows CI has passed.**

## Verified environment

- Node.js 22.16.0
- npm 10.9.2
- At the earlier integration checkpoint, the user's local Windows run passed **569/569**, with 0 failures and 0 skipped (user-provided PowerShell/Node.js test-runner output). `npm ci` completed successfully and installed 2 packages from the lockfile. An independent run of the same prepared archive in the Linux environment also passed **569/569**. GitHub Actions had not yet run for that historical checkpoint at the time.
- Test count is not code coverage.
- Original archives and user memory files were not modified.

## Implemented

- Provider-independent request/response contract.
- Private provider registry and capability declarations.
- Local Mock adapter; it does not call external services.
- Strict configuration, request, and response validation.
- Input/output size limits, timeout, and AbortSignal cancellation.
- Normalized error categories.
- Tool calls are returned only as untrusted proposals; LLMClient does not execute them.
- `LLMToolProposalValidator` checks proposals against the request allowlist and ActionRegistry schemas.
- `LLMToolApprovalGate` manages short-lived pending proposals, explicit trusted-host approval, synchronous audit before execution, one-time execution, expiry, replay protection, and permission rechecking through ActionRegistry.
- LLM is disabled by default. Mock, Ollama, and OpenAI-compatible adapters are registered, but network providers remain disabled in the default configuration and have no selected model.
- Provider identifiers `__proto__`, `prototype`, and `constructor` are rejected.
- `runtime-context.js` supplies trusted provider/model-tag metadata without exposing secrets and prevents inferring developer or architecture from the adapter name.
- `LLMConversationSession` provides the first text-only dialogue: in-memory history, fixed system instruction, bounded history, serialized sends, no declared tools, and rejection of tool-call responses.
- CLI `диалог <message>` uses only this safe session; `диалог очистить` clears history. With `enabled: false`, no provider is called.
- The first integration dialogue was tested with the local Mock provider; no real model or network was used.
- `MemoryRecallEngine` provides read-only lexical recall over confirmed and unverified records; rejected records are excluded, matches are explained, and no embeddings or network are used.
- A separate `WorkingMemoryStore` stores short-term tasks, promises, reminders, and context with expiry, status, hash-chain history, before/after state, and multi-process protection. The model cannot execute mutations directly; `working-memory.list` is exposed for reads and `working-memory.add` only as an approval-gated proposal. Update, complete, and cancel are not advertised.
- The `memory.recall` action requires `memory.read`.
- `LLMToolRequestOrchestrator` builds a fixed allowlist from ActionRegistry (bounded reads plus `memory.add` and `working-memory.add`) and reuses the same immutable declarations for request and response validation. Callers cannot supply their own tools or replace the system instruction.
- CLI `инструменты <message>` stages model calls as proposals. Only the two narrow add actions are declared alongside reads; update/confirm/reject/delete/link/unlink are not declared. Execution requires the one-time CLI approval path.
- `config/llm.mock.json` and `npm run start:mock` provide an explicit local Mock profile. Ordinary `npm start` keeps `enabled: false`.
- A full Mock CLI smoke test verified core startup, storage, permissions, CLI, and a Mock request. A default-path initialization bug was fixed and covered by a regression test.
- No new npm dependencies or package-lock changes were required.

## Remaining checks for broader model/provider support

1. The initial actor-context review is complete: CLI assigns `user`, model arguments cannot replace the actor, and `assistant`/`system` are rejected. Final authentication remains the responsibility of the trusted host/composition root; a string label is not cryptographic proof.
2. The CLI approval bridge and a minimal TUI confirmation interface are implemented: `предложения` shows a 1-based numbered list with the full UUID, action, arguments, permission, and expiry; `подтвердить <index>` and `отклонить <index>` are short aliases for the full-UUID commands, which remain supported. An invalid, unknown, or expired index fails closed without executing an action. Approval still requires the explicit CLI confirmation handler and a one-time internal permit. GUI/window confirmation and accessible interactive dialogs for the GUI remain future work.
3. The full suite passed locally on Windows and Linux (569/569 in each environment); tests include temporary-write failures, rename failures, cleanup after lock-metadata creation failure, and process concurrency. This does not replace verification on every target filesystem.
4. The earlier documentation checkpoint passed GitHub Actions [Tests #491](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51258238886), 664/664 on Windows and Ubuntu; this remains a historical result. The current HEAD verification is recorded above. A local Windows PowerShell run remains a separate check and is not inferred from the hosted Windows runner.
5. Complete the trusted-host authentication review and define accessible interactive dialogs for the future GUI; the minimal CLI/TUI confirmation interface is already implemented.
6. Define backup, recovery, and user-data migration procedures.
7. Review additional real providers only through a separate decision, including secret storage and network-access policy.

## Tool proposal validation and approval

`LLMToolProposalValidator` receives tool calls and an allowlist created by trusted code from the original request. It checks call IDs and names, duplicates, allowlist membership, and argument validity through `ActionRegistry.validate()`. It returns frozen proposals marked `requiresApproval: true`.

`LLMToolApprovalGate` stores pending proposals in memory with a TTL. It requires `approve(proposalId)` through a trusted `approvalAuthorizer`, writes a synchronous audit event before execution, assigns `actor: "user"` only inside trusted code, and passes the action to ActionRegistry for another schema and permission check. Caller-selected `assistant` and `system` actors are rejected. Concurrent and replayed approvals are rejected. Audit failure blocks execution. Pending proposals are not persisted and disappear on restart. The gate holds at most 128 pending proposals and 10,000 unique proposal IDs during its lifetime.

The gate is connected to the CLI through `src/llm/cli-approval-bridge.js`. The minimal TUI surface displays pending proposals as a 1-based numbered list with each full UUID, exact action, arguments, permission, and expiry. `подтвердить <index>` and `отклонить <index>` resolve to the exact UUID in the current pending list; full-UUID commands remain supported. An invalid, unknown, or expired index fails closed without executing an action. The gate binds the decision to the exact proposal ID and retains one-time approval, expiry, synchronous audit, execution-time permission recheck, and replay protection. The gate and callback are not exposed to the model or provider adapters. This is explicit user confirmation, not OS-level cryptographic authentication.

## Multi-process MemoryStore protection

Two processes with a stale snapshot can no longer silently overwrite each other's changes. Writes use an exclusive lock file and SHA-256 revision comparison. A second writer receives `MEMORY_CONFLICT`; there is no automatic merge. A lock left after a crash is not removed automatically. A dedicated two-process Node.js test covers this behaviour.

## Intentionally not implemented

- Native Anthropic/Gemini adapters.
- Automatic execution of tool calls without user approval.
- Automatic request retries.
- Streaming and embeddings. Vision is implemented as a separate subsystem; the chat LLM adapters remain text-only.
- Automatic LLM consolidation of long-term memory; a future implementation must use a proposal/diff with owner approval and rollback.
- Multi-agent orchestration.

## Additional security review

Historical test checkpoints: provider-configuration validation — 9/9; memory writer protection, tool proposal validation, and approval gate — 470/470; text-only session, MemoryRecallEngine, trusted tool orchestration, and WorkingMemoryStore — 519/519; documentation guard — 520/520; later historical checkpoints reached 569/569, 649/649, 657/657, and **664/664**. The 664/664 result was confirmed by GitHub Actions Tests #491 on Windows and Ubuntu for its exact historical HEAD. The current 707/707 result is recorded in the checkpoint section above. Do not treat earlier counts as the current test status.

Provider adapters receive only a frozen normalized request and an internal AbortSignal.

## Conclusion

Kapuna_Core has a provider-independent LLM boundary, native tool-call transport in the Ollama and OpenAI-compatible adapters, and a trusted multi-turn proposal/approval cycle. Model tool calls are never executed automatically. A controlled local Ollama smoke test through the CLI/application adapter passed within the limited scope recorded above; Stage 7 remains open. The committed `config/llm.json` keeps the real LLM disabled. Lab token-ID parity 343/343 does not establish universal prompt parity or production token-ID parity; a remote provider and GUI confirmation were not tested. Default `config/llm.json` remains disabled, and real provider use requires an explicitly selected profile.

## Public source-tree cleanup

The historical source-tree cleanup removed diagnostic `test-actual-text.js`, which Node.js auto-discovered as a test file despite containing no assertions. This did not remove a functional test. Subsequent tests and fixes expanded the suite to 569 functional tests.


## Free software, providers, and future media modules

Kapuna_Core is intended to remain free to use, self-host, inspect, modify, and improve under Apache License 2.0. The core must not require a paid subscription, account, cloud service, or feature unlock. A real model provider is a separate adapter chosen by the user. Provider fees, model-weight licences, hardware requirements, and hosting costs are not controlled by Kapuna_Core and must be disclosed separately. Text, image, audio, and video generation are future optional modules, not current capabilities. Each module needs its own model/licence review, privacy controls, resource limits, safety tests, and explicit user consent before external processing.

## Permission configuration audit after documentation review

A full cross-check found that the `memory.confirm` and `memory.reject` actions require the `memory.confirm` permission, which was missing from the initial `config/permissions.json`. It was added to the default set and covered by a regression test that checks the complete permission set and verifies that PermissionManager loads `memory.confirm`. GitHub Actions at commit `5719a65` passed **521/521 on Ubuntu and 521/521 on Windows**, with no failures or skipped tests. Only Markdown documentation changed in the pull request after that tested source/configuration state.

The trusted permission catalogue is enforced by PermissionManager during initial loading, grant, revoke, and permission checks. Unknown and duplicate configured permissions are rejected; the permission set, catalogue, and audit logger are held in private fields. Audit logging is synchronous and must succeed before a grant or revocation is applied. Trusted-host authentication and future UI entry points require separate review.

## 2026-12-21 — native tool-calling integration checkpoint

The Ollama `/api/chat` and OpenAI-compatible `/v1/chat/completions` adapters now transport native function tools, normalize returned calls, and preserve assistant tool-call/tool-result messages for follow-up turns. Missing Ollama call IDs receive local correlation IDs. Explicit model/server rejection maps to `LLM_CAPABILITY_UNSUPPORTED`.

`LLMToolRequestOrchestrator` now completes the approval round trip: model calls are validated against the fixed allowlist, staged in the private Gate, and never executed by adapters or the model. Each proposal requires a one-use CLI confirmation. After all proposals in a batch are approved or rejected, bounded results are returned to the model; it can then produce a final answer or another approval-gated batch. Only `memory.add` and `working-memory.add` are exposed as narrowly scoped mutations; other mutation/confirmation/deletion actions remain unavailable to the model. Pending orchestration state is in-process only and short-lived.

At that intermediate integration checkpoint, the automated suite passed **605/605** in the Node.js 22.16.0 Linux container; this historical count is superseded by the current 657/657 GitHub Actions result above. These are deterministic adapter, client, orchestrator, and integration tests. The user directly tested Ministral 3:3B through Ollama, including structured tool calls and a complete manual round trip; the application adapter still needs a live test. Windows PowerShell verification and fresh GitHub Actions remain pending. Real-provider defaults remain disabled in `config/llm.json`.

## Current addendum — archive review and fixes (2026-12-21)

The current `repo_canonical(1).zip` archive was reviewed as one working copy. The original ZIP was not modified; user memory files and runtime logs were not edited. The baseline `npm test` passed 591/591. After the changes below, the current suite passes **605/605** under Node.js 22.16.0 in the Linux container.

This pass fixes and tests:
- Ollama `/api/chat`: tool results are now serialized with the native `tool_name` field. The shared `toolCallId` is validated at the common boundary and is not incorrectly mapped to an OpenAI-only field.
- Ordinary dialogue: memory/knowledge context is now a separate user-level message rather than a second system message. Session history still stores only actual user input and model replies; context is refreshed each turn.
- Conversation timeout and AbortSignal cover context retrieval as well as the LLM request; a pre-aborted request does not start memory reads, and cancellation during retrieval stops waiting before the model is called.
- Orchestration: replayed proposal results now consistently return `LLM_TOOL_PROPOSAL_ALREADY_USED`, including after batch completion, within a short TTL.
- The aggregate tool-result limit is now enforced across the entire batch by reserving a minimum result budget for every unresolved call.
- Gate: rejecting an expired proposal returns `LLM_TOOL_PROPOSAL_EXPIRED` rather than treating it as an ordinary rejection.
- Provider names and `defaultProvider` require canonical lower-case identifiers; custom provider adapter registration remains supported.
- CLI identity messages use the configured assistant name rather than hard-coded Micky references.

A deterministic end-to-end test now exercises `LLMClient`, the Ollama adapter, approval gate, CLI bridge, action execution, and model continuation. It uses a mocked HTTP transport and is **not a live test of the user's Ollama instance**.
A source-only coverage run (`node --test --experimental-test-coverage --test-coverage-include='src/**/*.js'`) reported 88.33% line, 80.96% branch, and 94.17% function coverage. This is diagnostic rather than a readiness gate; the most visible remaining gaps are in CLI handlers and some failure branches.

### User-performed direct Ministral/Ollama tests

`ministral-3:3b` is the selected model for the next diagnostic stage; Qwen3 remains available for comparison. The user's `ollama show` output identifies architecture `mistral3`, 3.8B parameters, context length 262144, Q4_K_M quantization, and declared `completion`, `vision`, and `tools` capabilities. The user directly tested a prompt, a structured tool call, and a complete manually orchestrated tool round trip through Ollama. This verifies the model/API path for direct requests, but does not yet verify the running Kapuna_Core application path.

Basic Russian comprehension was demonstrated, while strict one-word instruction following was inconsistent. Russian quality is therefore not considered fully evaluated. The user's installed Ollama version is 0.32.6; compatibility with parameters from later releases is not assumed. Thinking remains disabled and deferred as a future configuration option. Vision is declared by the model, but the current Ollama adapter remains text-only.

### Still unverified

- Live Ministral execution through the Kapuna_Core adapter on the user's machine.
- A fresh Windows PowerShell `npm test` run and GitHub Actions for this state.
- Current Ollama 0.32.6 behavior across all payload, timeout, and cancellation boundaries.
- Prompt-template diagnostics: the user's short direct prompts consumed an unusually high number of input tokens. This needs a separate template investigation; it is not yet evidence of a model defect.

## 2026-12-21 — separate Vision subsystem (superseding the earlier text-only note)

The chat LLM adapters remain text-only, but the application now has a separate provider-independent Vision service. `config/vision.json` configures a local Ollama image-analysis model independently from the active chat LLM. `DesktopCapture` performs one-shot Windows virtual-desktop capture only after explicit CLI permission. Vision returns a bounded textual description which is passed as ephemeral untrusted supplemental context to the active chat LLM; switching the conversational provider does not require changing the Vision provider. Screenshots are temporary and are not written to memory or logs. Background capture and mouse/keyboard control are not implemented. Current automated suite: **625/625** in Node.js 22.16.0 Linux. Live Windows capture and live Ollama Vision inference remain unverified.

## 2026-12-21 — Tekken v13 and ContextManager calibration (current diagnostic status)

The official Tekken v13 asset for `ministral-3:3b` is included and its SHA-256 is `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`. The dependency-free JavaScript counter and `ContextManager` are integrated into ordinary dialogue and tool-request paths. `providers.ollama.contextWindowTokens` remains optional and unset by default; no runtime context length is inferred from the model's advertised maximum, and Ollama `num_ctx` was not changed.

Tokenizer parity is not yet complete. In four controlled System-present scenarios, Mistral Common chat counts were 28, 24, 203, and 112. The original Tekken pre-tokenizer pattern matched those values. The current production JavaScript counter returned 29, 25, 206, and 120; Ollama 0.32.6 `prompt_eval_count` returned 29, 25, 204, and 113. All four Mistral token-ID sequences begin with BOS ID 1 and end with ID 4, so a simple BOS addition does not explain the offset. A trailing template newline is one hypothesis under investigation, not a confirmed fix.

For a User-only request, Mistral Common counted 13 while Ollama reported 563. The inspected Ollama template contains a built-in long `SYSTEM_PROMPT` fallback when no SystemMessage is supplied. This explains why the two requests are not equivalent, but exact token-by-token reproduction of the fallback is still pending. Template SHA-256: `24c6226aca35b16350187fb9125e7cb4e746795c78edd3cb1de45654c7e77181`.

The unchanged runtime/source/test baseline `ff718147f4c3ed909dc1562c19133a7e0d12c94c` passed GitHub Actions [Tests #421](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51108178925): **657/657 on Ubuntu and 657/657 on Windows**, with no failures or skips. This replaces the earlier exact-head checkpoint #390 for the current code/test tree. Live Ollama `prompt_eval_count` has been measured for five cases: production JS matches the two short controls (29 and 25), differs by +2 for long System and +7 for multi-line User, and intentionally fails closed without explicit System while Ollama reports 563 for its fallback. The lab implementation separately passed 343/343 exact token-ID comparisons against the active Ollama runner. Do not change production tokenizer/count logic until the divergent token sequences are localized.

## 2026-12-22 tokenizer calibration update

The exact final LF in the Ollama template is confirmed to explain the +1 delta for the four controlled explicit-System prompts. Ollama v0.32.6 Mistral 3 compatibility handling can change the effective pre-tokenizer from GGUF `default` to Tekken. llama.cpp b10242 uses the original merge-table pair index as BPE priority, not the output vocabulary rank.

The production JS tokenizer remains unchanged and is not yet proven to match the calibrated lab implementation on all prompt paths. The lab implementation has corrected merge priority and whole-fragment lookup and passed 343/343 exact token-ID comparisons against the active Ollama runner for the diagnostic corpus. Production prompt counting remains open because the live long-System and multi-line-User cases still differ by +2 and +7. See `Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md` and `Tokenizer_Lab/STAGE2_SOURCE_FINDINGS_RU_EN.md`.


## GitHub Actions verification — 2026-12-22

Follow-up commit `01fd5978af7dad838a0832c35684bba9ec1a5d60` passed the full GitHub Actions matrix after adding the path-specific `.gitattributes` rule for `Tokenizer_Lab/tekken.json`: **649/649 passed, 0 failed on Windows; 649/649 passed, 0 failed on Ubuntu**. Workflow run: [Tests #257](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51001202241). This confirms that Windows line-ending conversion caused the tokenizer asset SHA mismatch in the earlier run.


## Final GitHub Actions verification — 2026-12-22

The complete research-data commit `02df573375b834d70cdc5c8e6fc21ef432fe2da3` passed the GitHub Actions matrix: **649/649 passed, 0 failed on Ubuntu; 649/649 passed, 0 failed on Windows**. Workflow run: [Tests #258](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51001803641). The byte-exact merge-table parts, restoration script, provenance note, and documentation updates are included in this tested commit.

## 2026-12-22 — Stage 2 live tokenizer parity

**PASS: 343/343 exact token-ID matches, 0 mismatches** against the active Ollama 0.32.6 llama.cpp runner for ministral-3:3b. The full 343-case diagnostic used POST /tokenize with add_special=false and parse_special=true; native compatibility code compiled with MSVC cl 19.52.37032. The runner listened at 127.0.0.1:62345 during this run (dynamic port).

Four separate explicit-System prompt fixtures also matched exactly (29, 25, 204, and 113 token IDs) using add_special=true and parse_special=true. Verified Tekken SHA-256: 600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843. Verified merge-table SHA-256: 7663c1c25db059ed473ab21d85ba53f3df50c48747296737990f0cfabe58ae30.

This closes the Stage 2 tokenization parity gate only for the tested corpus and pinned runtime configuration. It does not prove universal input parity, full fallback-system/tool/image/multi-turn chat-template parity, or live execution through the Kapuna_Core application. The production tokenizer remains unchanged; real LLM activation remains deferred; runtime context stayed 4096 and num_ctx was not changed. See Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md and Tokenizer_Lab/STAGE2_SOURCE_FINDINGS_RU_EN.md.


## 2026-12-22 — Readiness gate update

The laboratory Tekken implementation passed exact token-ID comparison for all 343 diagnostic cases against the active Ollama 0.32.6 llama.cpp runner. This is evidence for the tested corpus and runtime only.

Production prompt counting remains an open readiness gate. The live Ollama comparison matched the two short explicit-System cases exactly (29 and 25 tokens), while the production JS counter returned 206 vs Ollama 204 for the long-System case and 120 vs Ollama 113 for the multi-line-User case. The user-only fallback path returned 563 tokens in Ollama and is intentionally rejected by the production counter when no explicit System message exists.

**Decision:** do not claim complete production prompt parity and do not begin real LLM integration. The next step is exact template rendering plus full token-ID differential comparison for the divergent cases. Keep `num_ctx=4096`; do not modify production tokenizer/count logic until the cause is isolated.



## 2026-12-23 — current documentation and CI checkpoint

Documentation commit `f5d3fc2f6bc2ab664c3d59814f8f4299a4209fe5` passed GitHub Actions [Tests #491](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51258238886): **664/664 on Windows and 664/664 on Ubuntu**, with no failures or skipped tests. The original Tekken/Mistral Common 343-case token-ID diagnostic also passed 343/343 on both platforms. The user's separate 343/343 comparison against the active Ollama runner remains a distinct local result. Production prompt counting still has +2/+7 differences; real LLM integration remains disabled.
