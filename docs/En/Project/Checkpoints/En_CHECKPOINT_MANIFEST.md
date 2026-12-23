# Checkpoint Manifest

### 1. Current verification

- Verified branch: GitHub `main`. No branch was created or switched for this documentation work.
- Last CI-verified code, test, and documentation HEAD: `2fd5e31023c96593e7f9f109871526fc5f8949a3`.
- GitHub Actions Tests #51283727535 completed successfully on 2026-12-23:
  - Windows / Node.js 22: **671/671 passed, 0 failed, 0 skipped**.
  - Ubuntu / Node.js 22: **671/671 passed, 0 failed, 0 skipped**.
- The Windows storage smoke check passed as a separate CI step: both stores replaced existing files, reopened, and passed integrity checks; no temporary or lock files remained.
- The original Tekken 343-case token-ID parity diagnostic passed **343/343** on both CI platforms against the pinned Mistral Common reference.
- The native compatibility-regex differential is informational and configured with `continue-on-error: true`; it does not determine the workflow conclusion.
- The CI result is from GitHub-hosted Windows/Linux runners. It does not validate the user's actual storage volume.
- The latest CI: [Tests #51283727535](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51283727535).

### 2. Runtime and code boundaries

- Stage 1 is complete for the currently implemented CLI, approval-bridge, command, logger lifecycle, and controlled MemoryStore interruption/recovery scope.
- Stage 2 remains in progress.
- MemoryStore and WorkingMemoryStore flush completed temporary snapshots with FileHandle.sync() and close the handle before rename. The parent directory is not separately synchronized after rename; complete power-loss durability is not claimed.
- An explicit-path backup validator uses isolated temporary copies, and bilingual backup/restore/migration procedures are provided. The validator does not modify source backup files.
- A safe target-volume Windows check is available. Its local execution on the user's actual volume is still pending.
- Stale or unknown MemoryStore locks remain fail-closed. Automatic deletion of such locks is not implemented.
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
