# Project Status

**Documentation checkpoint:** 2026-12-25. **Branch:** GitHub `main`. Last CI-verified checkpoint before this synchronization: `db5758dda2962262b95c1a3150dfc40a2c7467e9`. GitHub Actions [Tests #912](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51738819759), Run ID `51738819759`, passed on the exact HEAD: Windows and Ubuntu jobs, including their Run tests steps, succeeded; Lab token-ID parity was **343/343** on both platforms. The available summary did not expose an aggregate individual test-case count, so none is claimed. This is GitHub-hosted CI, not a local PowerShell run.

## Surface architecture — design-only ADRs

The UI-agnostic runtime and bounded Client API ADRs are recorded. The Client API server and surface adapters are not implemented. A local web surface is selected as the first shared browser UI target for PC and Android, but access is same-device loopback only; the web server/UI and Android local host do not exist. Electron is selected over Tauri as the future desktop Client API client because its bundled Chromium environment is a more predictable foundation for future Web Speech API / `getUserMedia` work. The Electron app, renderer, preload, and IPC do not exist. No surface becomes a second runtime or receives direct access to internal objects. All confirmations use the same approval gate; actor is a structural label, not authentication.

STT/TTS remain separate local services under the Stage 10 ADR. Only placeholder contracts/skeletons exist; real STT/TTS, microphone capture, voice UI, and voice confirmation are not implemented. Always-on microphone access is not planned. OS-level authentication, a secret vault, and TLS are not implemented; remote/multi-user access remains deferred.

## Stage 13 — public-preparation audit status

The read-only F-01–F-06 audit is recorded as closed with accepted risks, but this is not public-release approval. Caveats remain: historical absolute paths in Git history; no tags existed at scan time (repeat the check if tags are created); pattern scanning cannot prove the absence of unknown secret formats; and the top-30 blob review was a sample, not a byte-for-byte review of all history.

**Current branch:** [main](https://github.com/Tavern-traveler/Kapuna_Core/tree/main). **Verified main HEAD:** `e129782db98abce384f6a9ac1a80866be1cc43ae`. **Exact-head CI:** [Tests #903](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51642195004), Run ID `51642195004` — success; Windows **767/767**, Ubuntu **767/767**, 0 failures, 0 skipped; Lab token-ID parity **343/343** on both platforms. This is GitHub-hosted CI, distinct from a local PowerShell run.

**Stage 1:** complete for the current CLI, approval-bridge, command, logger lifecycle, and controlled MemoryStore interruption/recovery scope. Stale/unknown locks remain fail-closed; the crash test performs owner-verified manual cleanup after confirming child-process termination. Logger rotation/close APIs are not implemented.

**Other open gates:** the Tokenizer Lab has 343/343 exact token-ID parity on the tested corpus, including the separately user-run comparison against the active Ollama runner. Production prompt counts match Ollama on four fixed fixtures (29/25/204/113); universal prompt parity is not claimed, and production token-ID parity is not claimed. Real LLM activation remains deferred; `config/llm.json` remains `enabled: false`.


## Stage 7 — local smoke test passed; full stage remains open

The controlled local smoke test through the CLI/application adapter passed with Ollama 0.32.6 and `ministral-3:3b`: startup, plain dialogue, read-only `memory.recall` with explicit approval, proposal rejection, and timeout recovery were exercised. This is a bounded local smoke test, not a benchmark or proof of full integration. Stage 7 remains open: a remote provider and GUI confirmation were not tested; in-flight cancellation through AbortSignal and provider-side HTTP cancellation are unproven; the complete write-proposal lifecycle with a real provider remains unverified. Lab token-ID parity `343/343` is a separate result; production token-ID parity and universal prompt parity are not claimed. `config/llm.json` remains `enabled: false`; approval policy and the audio template remain disabled.

## Stage 4 — agreed hardening scope

The agreed Stage 4 hardening scope is closed: paired trust-boundary and approval-policy ADRs, the entry-point inventory, and eight bypass regression tests are in place. CI #770 and #771 passed on their exact commit heads; the last documentation checkpoint before this synchronization was verified by CI #912; the Electron ADR adds only a design for a future desktop surface, and GUI confirmation remains unimplemented. Code review and the eight new tests found no actual permission/approval-gate bypass. The deferred components below remain unimplemented and are outside the closed scope.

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