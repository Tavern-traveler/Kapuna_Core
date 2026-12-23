# Checkpoint Manifest

### 1. Current verification

- Verified branch: GitHub `main`. No branch was created or switched for this documentation work.
- Last CI-verified implementation/test HEAD before this documentation checkpoint: `eb2226bf847f9f81fa21c8987ea52e8047456f3c`.
- GitHub Actions [Tests #51289159765](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51289159765) completed successfully on 2026-12-23:
  - Windows / Node.js 22: **672/672 passed, 0 failed, 0 skipped**.
  - Ubuntu / Node.js 22: **672/672 passed, 0 failed, 0 skipped**.
- The Windows CI job's memory-storage replacement check passed. The Ubuntu job skips this Windows-specific step.
- The original Tekken 343-case token-ID parity diagnostic passed **343/343** on both CI platforms against the pinned Mistral Common reference.
- The native compatibility-regex differential is informational and configured with `continue-on-error: true`; it does not determine the workflow conclusion.
- This CI run verifies the implementation/test baseline at the stated HEAD. The Stage 2 local Windows checks below were run separately by the user.
- The latest completed CI at the time of this checkpoint: [Tests #51289159765](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51289159765).

### 2. Runtime and code boundaries

- Stage 1 is complete for the currently implemented CLI, approval-bridge, command, logger lifecycle, and controlled MemoryStore interruption/recovery scope.
- Stage 2 is complete for the documented backup/migration, persistence/recovery, target-volume replacement, concurrency, and stale-lock verification scope.
- MemoryStore and WorkingMemoryStore flush completed temporary snapshots with FileHandle.sync() and close the handle before rename. The parent directory is not separately synchronized after rename; complete power-loss durability is not claimed.
- An explicit-path backup validator uses isolated temporary copies, and bilingual backup/restore/migration procedures are provided. The validator does not modify source backup files.
- The user ran the target-volume Windows verification locally on the actual E: volume with Node.js v22.23.4. Both MemoryStore and WorkingMemoryStore replaced existing files, reopened, and passed integrity checks; no temporary or lock files remained.
- The user ran six targeted Windows test files: **35/35 passed, 0 failed, 0 skipped**, covering persistence lifecycle, multi-instance conflicts, backup validation, legacy compatibility, relation migration, and v3 baseline recovery.
- Separate manual Windows stale-lock checks passed for both MemoryStore and WorkingMemoryStore. Each store returned its own lock-timeout error, preserved the lock file, and left the memory file unchanged. Unknown/stale locks remain fail-closed; automatic deletion is not implemented.
- The logger has no rotation or explicit close API.
- Real LLM integration through the Kapuna_Core application remains deferred. The default LLM configuration is disabled.
- Multi-task planning/orchestration, streaming, embeddings, and native Anthropic/Gemini adapters remain deferred or unimplemented.
- Vision is an independent subsystem. Desktop capture is one-shot, user-initiated, and requires the explicit `desktop.capture` permission, which is not granted by default. Background capture and mouse/keyboard control are not implemented.

### 3. Tokenizer and context calibration

- Model/runtime used for the confirmed local comparison: `ministral-3:3b`, Ollama `0.32.6`, context size `num_ctx=4096`. Do not change this context size.
- The user's Tokenizer Lab comparison against the active Ollama llama.cpp runner achieved **343/343 exact token-ID matches** on the diagnostic corpus.
- Four explicit-System prompt fixtures also matched exactly against the active runner: **4/4** (29, 25, 204, 113 tokens).
- These direct user-run results are distinct from CI's 343-case Mistral Common reference comparison.
- Production prompt counting remains unresolved:
  - Short explicit-System fixtures match.
  - Long-System fixture: Karina JavaScript counter 206 vs Ollama 204 (+2).
  - Multiline-User fixture: Karina JavaScript counter 120 vs Ollama 113 (+7).
  - User-only fallback: the production counter fails closed without an explicit System message; Ollama inserts its model-level fallback and reports 563 tokens.
- The explicit-System template branch ends with a terminal LF; the no-System fallback branch does not.
- The production tokenizer has not been changed to conceal the remaining prompt-rendering/counting differences.
- Tekken asset SHA-256: `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`.
- GGUF merge-table SHA-256: `7663C1C25DB059ED473AB21D85BA53F3DF50C48747296737990F0CFABE58AE30`.
- The merge-table export contains 269,443 validated records. The exact diagnostic parity result does not establish universal parity for arbitrary prompts, tools, images, histories, model versions, or the full Kapuna_Core application path.

### 4. Prepared capabilities

- Provider-independent LLM boundary with Mock, Ollama, and OpenAI-compatible adapters.
- Native tool-call transport and response validation. Model proposals are untrusted and must pass the declared-tool allowlist, schema validation, permission checks, and explicit CLI approval before execution.
- ContextManager is connected to ordinary dialogue and the tool-request path. Runtime context exposes only bounded trusted configuration metadata.
- MemoryStore, WorkingMemoryStore, KnowledgeEngine, and KnowledgeContextBuilder remain separate components. The model does not receive unrestricted direct mutation access.
- Independent VisionService, provider registry, Ollama image-analysis adapter, and one-shot Windows desktop capture.
- Documentation includes the CLI command reference, provider guide, readiness report, roadmap, and Tokenizer Lab research records.

### 5. Data handling and publication gates

- Do not commit runtime memory stores, logs, local model weights, archives, credentials, secrets, or local provider profiles.
- Keep only safe configuration templates and documentation in the public repository. Do not commit `node_modules`, Python virtual environments, `__pycache__`, user memory stores, or local Ollama profiles.
- Preserve unique public documents already present on GitHub `main`.
- Before each publication update, inspect the current `main` HEAD and the exact target paths. Use the current blob SHA and expected branch SHA; do not overwrite concurrent changes.
- All changes must be committed directly to `main`. Do not create branches or pull requests for this workflow. Do not force-push.
- Run GitHub Actions against the exact resulting commit and record the actual result. A GitHub-hosted Windows job must not be described as a local Windows PowerShell test.
