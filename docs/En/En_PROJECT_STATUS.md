## 2026-12-26 — Web UI manual browser smoke test completed

The user completed a manual browser check from Windows/PowerShell against the local Host at `127.0.0.1:3210`, after fast-forwarding the checkout to HEAD `3fd8427f6ee784d51960fb8e9081f5fd2bf0bd88`.

- Static page load and bootstrap of a new temporary session: PASS; the UI showed connection to the local Host and session/conversation expiry data.
- Manual status refresh: PASS.
- UTF-8 counter: the sample `Привет, Карина! ❄️` was displayed as 26 bytes.
- Send guard: at 27048/16384 bytes, the Send button was disabled. The text area itself does not truncate input; the send action is guarded.
- Sending an ordinary message with the committed LLM configuration disabled: the Host returned the expected `LLM_DISABLED`; no real model was called.
- Session close: PASS; the UI showed “Session closed on Host”, and actions requiring an active session became unavailable.
- Reconnect: PASS; the active “Retry connection” control created a new temporary session and the UI returned to “Connected to local Host”.
- Proposal-list refresh after reconnect: PASS; the list correctly displayed “No pending proposals”. No artificial proposals were created.

The listed local smoke scope is complete. This does not test a real LLM, approve/reject with a live proposal, every HTTP error/boundary, or the full Client API. No endpoints were expanded, and the Runtime Host / Client API Implementation Gate is not closed. Electron and the Client API follow-up were not started as part of this smoke test; the Implementation Gate remains **NOT PASSED**.

## 2026-12-26 — CI exact-head confirmation #1044

GitHub Actions [Tests #1044](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51926012647), Run ID `51926012647`, verified exact HEAD `3fd8427f6ee784d51960fb8e9081f5fd2bf0bd88`: success. Windows and Ubuntu: **793/793**, 0 failures, 0 skipped on each platform; Lab token-ID parity **343/343** on both. Windows memory-storage replacement passed; the corresponding Windows-only step was skipped on Ubuntu as expected. This CI verifies the preceding documentation HEAD, not the subsequent documentation-only update.

# Project Status

## 2026-12-26 — Web UI base-scope CI checkpoint

The base loopback Web UI improvements live in `src/client-api/web/` and remain limited to the existing `/session/...` subset. Exact HEAD `0e9370d6cf7f3f10df1ea705df83a9c19c7de7be` passed GitHub Actions [Tests #1043](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51925737795), Run ID `51925737795`: Windows **793/793**, Ubuntu **793/793**, 0 failures and 0 skips on each platform; Lab token-ID parity **343/343** on both. The Windows memory-storage replacement check passed; the Windows-only step was skipped on Ubuntu as expected.

The UI includes manual reconnect and status refresh, a 16 KiB UTF-8 input guard, duplicate proposal-decision click protection, same-origin requests, and safe error handling. A real-browser smoke check remains pending. The full `/api/v1/conversations/...`, SSE, idempotency, history pagination, request resources/cancellation, standalone Runtime Host, Electron, and Android remain outside this stage. Client API follows Web UI acceptance; the Implementation Gate remains NOT PASSED.


## 2026-12-26 — checkpoint after the remaining documentation audit

Exact documentation CI checkpoint: HEAD f66f3a572897a4b0a0f6b682f6a1f9656fb5584d, GitHub Actions Tests #1037 (Run ID 51919767822) — success. Windows and Ubuntu jobs completed successfully; test steps and the 343-case Lab token-ID diagnostic passed on both platforms. The Windows memory-storage replacement check passed; Ubuntu skipped the Windows-only step. No aggregate individual test-case count is claimed.

Verified runtime source baseline for the live Client API checks: 0571dec20b6d7ae96f14f09a3e9facadaee67de1; GitHub Actions #1023 on that baseline also passed on Windows and Ubuntu. Locally on the source HEAD, the user confirmed 791/791 npm tests and 15/15 Client API tests.

Stage 7 is closed only within the agreed local Ollama/application-adapter scope. The initial Client API /session/... subset is implemented inside the existing application process and was tested with real Ollama ministral-3:3b; the full /api/v1, SSE, idempotency, standalone Runtime Host, Web, and Electron remain unimplemented. The full Runtime Host / Client API Implementation Gate remains NOT PASSED.

The current tree contains 194 Markdown files: 93 RU and 93 EN, all 93 pairs match by relative path, plus 8 root files. This sync changes documentation only; source, tests, config, and workflows were not changed.


## 2026-12-26 — current checkpoint after local Client API verification

Source baseline for the local runtime checks: 0571dec20b6d7ae96f14f09a3e9facadaee67de1; subsequent changes in this sync are documentation-only. The tree contains 194 Markdown files: 93 under docs/Ru, 93 under docs/En (all 93 pairs match by relative path), and 8 at repository root.

Exact source verification: source HEAD 0571dec20b6d7ae96f14f09a3e9facadaee67de1; GitHub Actions Tests #1023, Run ID 51914654538, completed successfully: Windows and Ubuntu jobs, test steps, and the 343-case Lab token-ID diagnostic passed. This is CI for the source HEAD, not full Client API acceptance. Locally on this source HEAD, the user confirmed npm test 791/791 and testes/client-api.test.js 15/15.

Stage 7 is closed only within the agreed local Ollama/application-adapter scope. This does not establish remote-provider readiness, GUI readiness, production token-ID parity, or universal prompt parity.

Client API: the initial loopback /session/... subset is implemented inside the existing application process. Verified scenarios include the real message path through Ollama ministral-3:3b, a memory.recall proposal, approval through the shared gate, rejection, session isolation, session close/revocation, Host/Origin checks, body/content-type/JSON validation, query-token rejection, read rate limiting, and session capacity. This evidence does not establish full protocol readiness.

Open: 10/min message rate; header/URL/JSON-depth/response-byte limits; raw capture for the unexplained HTTP 502; continuation returning new proposals (currently only an unconfirmed source-review candidate); full /api/v1/conversations/..., SSE/reconnect, idempotency, full LIF/CAP/LCK acceptance, standalone Runtime Host, Web, and Electron. The Implementation Gate remains NOT PASSED.

CI #1032 for the current documentation HEAD 4c6c34e... was pending when this entry was prepared. The committed config/llm.json was not changed and remains enabled:false; the working Ollama profile was outside the repository. Historical checkpoints below are preserved.

## 2026-12-25 — Markdown inventory count correction

Count clarification: `docs/Ru` and `docs/En` contain 164 Markdown files — 82 RU and 82 EN; all 82 pairs match by relative path and filename after removing the language prefix. The repository root contains 7 Markdown files, so the inspected total is **171 Markdown files**, not 172. The preceding entry's count of 8 root files was an arithmetic error; historical checkpoints and CI results are unchanged.

## 2026-12-25 — new documentation and architecture checkpoint

**Current verified HEAD:** `f1fb6c81541ab4f434e1086483dd232606a56572` on `main`. GitHub Actions [Tests #925](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51779551171), Run ID `51779551171`, completed successfully on the exact HEAD. The Node.js 22 jobs on Windows and Ubuntu succeeded; the test and 343-case Lab token-ID verification steps passed on both platforms. The Windows memory-storage replacement check passed; Ubuntu skipped the Windows-only check. No aggregate individual test-case count is claimed. The informational native compatibility-regex diagnostic is not production token-ID parity.

The paired Runtime Host lifecycle ADR and Client API v1 specification now extend the existing host-boundary, Web, and Electron decisions. These are design-only documents: the Runtime Host, Conversation Service/session registry, Client API server, SSE transport, Web UI, and Electron app are not implemented. The target order remains: secure launch of the single Host → Conversation Service and Client API → local Web UI → Electron client through the same API.

The `docs/Ru` and `docs/En` trees contain 164 Markdown files: 82 Russian and 82 English, forming 82 pairs by relative path. Together with 8 root Markdown files, the inspected tree contains 172 Markdown files.

This entry does not redefine stage status: Stage 4 is closed only within its agreed hardening scope; Stage 5 is complete within its agreed initial scope; Stage 7 remains open; Stage 10 is incomplete; Stage 13 continues. The committed LLM configuration remains disabled; the approval policy and audio template remain disabled.

*This is a new checkpoint; historical results and earlier checkpoints below are preserved.*


**Documentation checkpoint:** 2026-12-25. **Branch:** GitHub `main`. **Latest verified CI checkpoint:** `ac4becf23d2e7d762839fc7e4f7fec61a4336c39`, GitHub Actions [Tests #924](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51778977749), Run ID `51778977749` — success on the exact HEAD. The Node.js 22 jobs on Windows and Ubuntu both succeeded. The available summary does not support a claim about the aggregate number of individual test cases. This is GitHub-hosted CI, not a local PowerShell run.

## Surface architecture — design-only ADRs

Paired ADRs record the UI-agnostic runtime, Client API host boundary, local web surface, and Electron. The architecture package now includes separate design-only documents for the [Runtime Host](Technical/Architecture/En_RUNTIME_HOST_LIFECYCLE_DESIGN.md) and [Client API v1 protocol](Technical/Architecture/En_CLIENT_API_PROTOCOL_SPEC.md). They define one host process, an HTTP/JSON API, SSE events, request lifecycle, safe proposal projections, and the shared approval path. The Runtime Host, Conversation Service/session registry, Client API server/endpoints, Web server/UI, Electron app/renderer/preload/IPC, and Host launcher are not implemented. Implementation order: Host lifecycle and secure bootstrap → Conversation Service and Client API adapter → minimal Web UI → Electron client. All surfaces remain clients of one runtime and one approval gate; actor is a structural label, not authentication.

STT/TTS remain separate local services under the Stage 10 ADR. Only placeholder contracts/skeletons exist; real STT/TTS, microphone capture, voice UI, and voice confirmation are not implemented. Always-on microphone access is not planned. OS-level authentication, a secret vault, and TLS are not implemented; remote/multi-user access remains deferred.

## Stage 13 — public-preparation audit status

The read-only F-01–F-06 audit is recorded as closed with accepted risks, but this is not public-release approval. Caveats remain: historical absolute paths in Git history; no tags existed at scan time (repeat the check if tags are created); pattern scanning cannot prove the absence of unknown secret formats; and the top-30 blob review was a sample, not a byte-for-byte review of all history.

**Stage 1:** complete for the current CLI, approval-bridge, command, logger lifecycle, and controlled MemoryStore interruption/recovery scope. Stale/unknown locks remain fail-closed; the crash test performs owner-verified manual cleanup after confirming child-process termination. Logger rotation/close APIs are not implemented.

**Other open gates:** the Tokenizer Lab has 343/343 exact token-ID parity on the tested corpus, including the separately user-run comparison against the active Ollama runner. Production prompt counts match Ollama on four fixed fixtures (29/25/204/113); universal prompt parity is not claimed, and production token-ID parity is not claimed. Real LLM activation remains deferred; `config/llm.json` remains `enabled: false`.


## Stage 7 — local smoke test passed; full stage remains open

The controlled local smoke test through the CLI/application adapter passed with Ollama 0.32.6 and `ministral-3:3b`: startup, plain dialogue, read-only `memory.recall` with explicit approval, proposal rejection, and timeout recovery were exercised. This is a bounded local smoke test, not a benchmark or proof of full integration. Stage 7 remains open: a remote provider and GUI confirmation were not tested; in-flight cancellation through AbortSignal and provider-side HTTP cancellation are unproven; the complete write-proposal lifecycle with a real provider remains unverified. Lab token-ID parity `343/343` is a separate result; production token-ID parity and universal prompt parity are not claimed. `config/llm.json` remains `enabled: false`; approval policy and the audio template remain disabled.

## Stage 4 — agreed hardening scope

The agreed Stage 4 hardening scope is closed: paired trust-boundary and approval-policy ADRs, the entry-point inventory, and eight bypass regression tests are in place. CI #770 and #771 passed on their exact commit heads; the last documentation checkpoint before this synchronization was verified by CI #913; the Electron ADR adds only a design for a future desktop surface, and GUI confirmation remains unimplemented. Code review and the eight new tests found no actual permission/approval-gate bypass. The deferred components below remain unimplemented and are outside the closed scope.

Future work remains: GUI confirmation for consequential actions; OS-level authentication and a trusted principal; authentication/authorization for future plugin/service entry points; and a secret vault. `actor`/`context` is a structural label, not authentication. `config/llm.json` remains `enabled: false`. Production prompt counts match Ollama on four fixed fixtures (29/25/204/113); universal prompt parity and production token-ID parity are not claimed. The 343/343 Tokenizer Lab result is not production token-ID parity.

## 1. Project identity



**Kapuna_Core** is the independent experimental core for the personal assistant **Karina Hitori**. It remains separate from `Mukku_Core`; source code, configuration, memory, documentation, and history must not be mixed.



The project is being prepared in JavaScript/Node.js. The current goal is to complete the non-LLM foundation and safety boundaries before any real LLM integration.



## 2. Current verification

- Code/test HEAD `aec72e06255acd460b851e917fa2c9a9480f0cce`: [GitHub Actions Tests #51312463092](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51312463092) — **success**, 680/680 on Windows and Ubuntu, 0 failures, 0 skipped. The user's separate local Windows run also passed 680/680.
- The 343-case original Tekken/Mistral Common token-ID diagnostic also passed 343/343 on both CI platforms. The separate user-run comparison against the active Ollama runner is a distinct local result.
- Workflow uses the Node.js 22 matrix, installs dependencies with `npm ci`, compiles the pinned C++ regex harness on each OS, runs Python syntax checks, runs `npm test`, and runs the original Tekken 343-case Mistral Common parity diagnostic.
- The CI 343-case diagnostic is against Mistral Common/original Tekken pattern. The separate user-run 343/343 comparison against the active Ollama llama.cpp runner was performed locally and is recorded in the Tokenizer Lab; it is not an Ollama-backed CI test.
- `Tokenizer_Lab/tekken.json` SHA-256: `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`.
- The production prompt counter matches Ollama on two short explicit-System fixtures (29 and 25), but differs by +2 on the long-System fixture (206 JS vs 204 Ollama) and +7 on the multiline-User fixture (120 JS vs 113 Ollama). User-only fallback is rejected by the production counter while Ollama reports 563.
- Runtime tested by the user: Ollama 0.32.6, `ministral-3:3b`, `num_ctx=4096`; do not change context size.
- The informational native compatibility-regex differential step is configured with `continue-on-error: true`; its non-zero diagnostic result does not change the successful workflow conclusion. See the audit report for scope and limitations.
- Earlier local transfer checks (47 source/test/tokenizer file hashes and `git diff --check`) are historical checks of the publication-copy transfer, not fresh verification of every file in the current GitHub tree.

## 3. Implemented foundations



### Core, memory, knowledge, and security

- Core lifecycle, command/action registries, permission checks, and security audit infrastructure.

- MemoryStore, WorkingMemoryStore, KnowledgeEngine, KnowledgeContextBuilder, and read-only memory recall.

- Model-originated operations remain proposals; model output does not receive direct access to internal actions or unrestricted memory mutations.

### Stage 3 — provenance and vetted knowledge

- The provenance design is complete as an infrastructure milestone: the source-string convention, confidence semantics, record timestamps, and external-source trust/validity gaps are documented in the paired ADR; the MemoryStore v4 schema is unchanged.
- A separate read-only `src/knowledge/vetted/` skeleton provides local loading and lexical retrieval. It is not connected to runtime context, uses no network or embeddings, and is separate from MemoryStore.
- The dataset contains only a PLACEHOLDER fixture. No real medical text, reviewed source, or approved licence is included. This is not a working first-aid assistant.



### LLM boundary and tool calling

- Provider-independent `LLMClient` and provider registry. Provider/model selection remains a trusted host-configuration decision, not a value selected or overridden by model output. Calibration against `ministral-3:3b` is a diagnostic checkpoint only; it does not bind the core to that model. Supported providers/models remain selectable through trusted configuration.

- Mock, Ollama, and OpenAI-compatible adapters.

- Native tool-call transport for Ollama `/api/chat` and OpenAI-compatible `/v1/chat/completions`.

- Tool proposals are checked against the fixed allowlist and action schemas, then require permissions and explicit one-time CLI approval. No automatic execution.

- Standard configuration keeps global LLM activation disabled.



### Context management

- `ContextManager` is connected to ordinary dialogue and the tool-request path.
- Due reminder context is assembled by host code through permission-checked `working-memory.list` with trusted `actor: user`; a denied/failed read omits reminders without failing the dialogue.
- Only active reminders/promises with `expiresAt <= now` are selected; all future deadlines are excluded. Results are sorted by `expiresAt`, capped at 10 items and 500 characters each; completed/cancelled records are excluded. Reminders are separate from active working memory and share the 12,000-character context cap.
- Karina may announce a due reminder only. Creating, changing, and completing reminders remain proposals requiring separate explicit approval; no automatic execution is added.

- `runtime-context.js` supplies bounded trusted provider/model-tag metadata without exposing secrets.

- `providers.ollama.contextWindowTokens` remains optional and unset by default; no active runtime window is inferred from model metadata.



### Vision

- Independent `VisionService`, provider registry, and Ollama image-analysis adapter.

- One-shot Windows desktop capture is permission-gated (`desktop.capture`), temporary, and not granted by default.

- Visual descriptions are passed as untrusted ephemeral context to the active chat LLM. No background capture or mouse/keyboard control is implemented.

- Live interactive Windows capture and live Vision inference still require direct verification.



## 4. Tokenizer calibration

**Stage 2 tokenization parity gate: PASS for the tested corpus and runtime configuration.**

On 2026-12-22, the user ran the laboratory diagnostics against the active Ollama 0.32.6 llama.cpp runner for ministral-3:3b:
- Four controlled explicit-System prompt fixtures: **4/4 exact token-ID matches** (29, 25, 204, 113).
- Full diagnostic corpus: **343/343 exact token-ID matches; 0 mismatches**.
- Direct runner endpoint: POST /tokenize; the full corpus used add_special=false, parse_special=true.
- Native compatibility splitter compiled with MSVC cl 19.52.37032.
- Runtime context remained 4096; no Ollama num_ctx change was made.
- Tekken asset SHA-256: 600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843.
- Merge table SHA-256: 7663c1c25db059ed473ab21d85ba53f3df50c48747296737990f0cfabe58ae30.

This confirms the Tokenizer Lab implementation against the tested 343-case corpus and four prompt fixtures on this pinned runtime. It does **not** establish universal parity, full fallback-system/tool/image/multi-turn template parity, or live execution through the Kapuna_Core application.

The production JavaScript tokenizer has **not** been modified. The successful lab result is not authorization to replace production code without a separate integration/regression review. Real LLM activation remains deferred. Full details and exact command outputs are recorded in Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md and Tokenizer_Lab/STAGE2_SOURCE_FINDINGS_RU_EN.md.

## 5. Deferred



- Real LLM activation and live testing of the Kapuna_Core provider adapter.

- Multi-agent orchestration (separate future scope; the Stage 5 planner is implemented within its agreed initial scope).

- Native Anthropic/Gemini adapters, streaming, embeddings, automatic retries.

- Broader Vision model and interactive desktop validation.

- Remaining prompt-template cases: fallback system prompt, tool payloads, image payloads, and broader multi-turn histories; confirm actual runtime context allocation separately.



Direct user tests of `ministral-3:3b` through Ollama are useful model/API diagnostics, but they are not equivalent to running the real model through the Kapuna_Core application.



## 6. Safe publication boundary



The local synchronization was verified for checkpoint `77c4a435a442bebb17a4251770cb2edad907edd0`: GitPublish is on `main` at the same HEAD, with clean tracked worktree and staged diffs; the only untracked item is the local `.vs/` directory. GitUpload was checked against 303 files from the GitHub ZIP: no files were missing, 291 matched byte-for-byte, and the remaining 12 matched after CRLF/LF normalization. Local `npm test` in GitUpload passed **700/700**; `Tokenizer_Lab/.venv` was temporarily moved outside the repository tree for that run and then restored. Excluded local directories (`.vs`, `node_modules`, `logs`, `memory`, `.venv`) are not claimed to be byte-for-byte verified. Preserve GitHub-only community, accessibility, policy, and release documents; no force-push or mass deletion is permitted.



Do not publish `node_modules`, Python `.venv`, `__pycache__`, runtime logs, memory stores, local model weights, archives, secrets, credentials, or private Ollama profiles.



## 7. Next gates

1. Stage 5 multi-task planning and sequential execution is complete within the agreed initial scope. Cooperative AbortSignal cancellation for an already-running handler remains a future enhancement; see the Planner ADR and `PROJECT_ROADMAP.md`.
2. Preserve the remaining Stage 4 work: GUI confirmation, OS-level authentication, authentication/authorization review for future plugin/service entry points, and a secret vault.
3. Localize the production prompt-counter +2/+7 deltas; the 343/343 laboratory result does not close this work.
4. Keep `config/llm.json` at `enabled: false` until prompt calibration and the remaining preparation/security/provider gates are explicitly closed.
5. Start real LLM integration only after the applicable Roadmap gates are explicitly closed.

## 2026-12-22 — latest tokenizer calibration

The terminal LF in the exact Ollama template is confirmed to account for the +1 prompt-count delta over Mistral Common in the four controlled explicit-System cases. Ollama v0.32.6 may change GGUF `default` to effective Tekken selection in its Mistral 3 compatibility handler. llama.cpp b10242 uses the original merge-table pair index as BPE priority, not the output token's vocabulary rank.

The production JavaScript tokenizer remains unchanged and is not certified as equivalent to the lab implementation. The separate Tokenizer Lab implementation has already corrected merge-table pair priorities, whole-fragment lookup, and the pinned compatibility path, then passed 343/343 exact token-ID comparison against the active Ollama runner. The remaining work is no longer the initial BPE implementation: it is exact prompt rendering/token-ID localization for the production counter's +2 long-System and +7 multi-line-User deltas. Real LLM integration remains deferred. See `Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md` and `Tokenizer_Lab/STAGE2_SOURCE_FINDINGS_RU_EN.md`.


## GitHub Actions verification — 2026-12-22

The follow-up commit `01fd5978af7dad838a0832c35684bba9ec1a5d60` passed the full GitHub Actions matrix after adding the path-specific `.gitattributes` rule for `Tokenizer_Lab/tekken.json`: **649/649 passed, 0 failed on Windows; 649/649 passed, 0 failed on Ubuntu**. Workflow run: [Tests #257](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51001202241). This confirms the Windows line-ending conversion was the cause of the tokenizer asset SHA mismatch in the earlier run.


## Final GitHub Actions verification — 2026-12-22

The complete research-data commit `02df573375b834d70cdc5c8e6fc21ef432fe2da3` passed the GitHub Actions matrix: **649/649 passed, 0 failed on Ubuntu; 649/649 passed, 0 failed on Windows**. Workflow run: [Tests #258](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51001803641). The byte-exact merge-table parts, restoration script, provenance note, and documentation updates are included in this tested commit.


## 2026-12-22 — Tokenizer Lab Stage 2 update

**Confirmed laboratory result:** `diagnose_llama_runner_343_parity.py --runner-port 62345` returned 343 cases, 343 exact token-ID matches, and 0 mismatches against the active Ollama 0.32.6 llama.cpp runner `/tokenize` endpoint. The tested model was `ministral-3:3b`; the Tekken asset SHA-256 was `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`; merge-table SHA-256 was `7663c1c25db059ed473ab21d85ba53f3df50c48747296737990f0cfabe58ae30`. This confirms parity for the tested corpus and runtime, not universal input coverage.

**New production prompt-count result:** a live five-case `diagnose_prompt_parity.py` run showed exact JS/Ollama counts on the two short explicit-System cases (29/29 and 25/25), but differences on the long-System case (JS 206, Ollama 204) and multi-line-User case (JS 120, Ollama 113). The user-only fallback control returned 563 from Ollama while the production counter failed closed because no explicit System message was supplied.

**Readiness:** Stage 2 laboratory token-ID parity is confirmed for the 343-case corpus. Production prompt-count calibration is still open. Do not describe the production counter as fully calibrated and do not begin the real LLM integration gate yet. The next task is exact rendered-template and token-ID differential analysis; no production tokenizer changes are authorized before localization.



## 2026-12-24 — verified Stage 5 code/test checkpoint

- Verified Stage 5 code/test HEAD: `23f0efd6ad98a23fe22d4696c088014224a34fdc`; the documentation-only closure sync follows directly on `main`.
- GitHub Actions [Tests #894](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51581515301), Run ID `51581515301`, exact code/test HEAD: **757/757 on Windows and 757/757 on Ubuntu**, 0 failures and 0 skipped; Lab token-ID parity **343/343** on both platforms.
- Stage 5 is complete within its agreed initial scope: sequential executor, per-step CLI approval, fail-closed lifecycle, pending-step cancellation, and bounded arguments/results. Stage 4 hardening remains closed only within its agreed scope; GUI confirmation, OS-level authentication, plugin/service authentication, and a secret vault remain future work.
- `actor`/`context` is a structural label, not authentication. `config/llm.json` remains `enabled: false`; production prompt-counter differences (+2 on long System and +7 on multi-line User) remain open. The laboratory 343/343 result does not close production prompt-counter calibration.
- Stage 3 remains closed as a provenance-infrastructure design milestone. The separate read-only vetted pilot contains only PLACEHOLDER data and is not wired into runtime; no real medical content or approved sources are present.