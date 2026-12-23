# Preparation Status Update

> Historical snapshot. Commit hashes, branch inventory, and CI totals below describe 2026-12-22 and are not claims about the current repository HEAD.

### Repository and verification

- The verified runtime/source/test baseline was `ff718147f4c3ed909dc1562c19133a7e0d12c94c`. GitHub Actions [Tests #421](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51108178925) passed 657/657 on Windows and Ubuntu, with zero failures and skips. PR #13 had been merged into `main`; #330, #366, and #390 are historical checkpoints.
- At that checkpoint, the remote branch inventory contained `main`, `docs/public-readiness-refresh`, `docs/stage1-documentation-reconciliation`, and `fix/karina-khitory-name`. PR #13 had merged the documentation branch into `main`; the remote branch remained present. Other non-main branches were not merged or deleted.
- GitHub reported `main` as protected, but detailed protection rules could not be read with the available integration permissions. Full-history secret scanning had not been performed.
- The user independently ran 649/649 tests in Windows PowerShell from `Kapuna_Core_GitPublish`; the Linux environment also passed 649/649 under Node.js 22.16.0. All 47 transferred code/test/tokenizer files matched their source SHA-256 hashes. `git diff --check` reported no whitespace errors. Fresh CI for that 649-test snapshot had not run; the older 569/569 result for commit `469027f` is historical.

### Architecture and safety

Kapuna_Core uses a provider-independent `LLMClient`; provider selection remains trusted host configuration. Prepared adapters were:
- `mock`: deterministic local tests, no network.
- `ollama`: `/api/chat` for compatible locally installed text models selected by exact tag; numeric loopback HTTP only.
- `openai-compatible`: `/v1/chat/completions` for compatible local servers and HTTPS endpoints; remote HTTP rejected; API key values read from an environment variable.

Real providers remained disabled by default; adapter registration made no network request. Native Anthropic/Gemini adapters, streaming, and embeddings were not implemented. Native tool calls, where supported, remained untrusted proposals requiring allowlist, schema, permission checks, and explicit one-time CLI approval. No real LLM had been connected or invoked through the application.

### Context, Vision, and tokenizer

- `ContextManager` was connected to ordinary dialogue and tool requests. `providers.ollama.contextWindowTokens` remained unset by default; Ollama `num_ctx` was not changed.
- Vision included `VisionService`, a provider registry, an Ollama image adapter, and permission-gated one-shot Windows desktop capture. Visual output was untrusted temporary context. Live Windows capture and live Vision inference still required direct verification.
- The Tekken v13 asset SHA-256 was `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`. The separate Tokenizer Lab matched 343/343 token IDs against the active Ollama 0.32.6 runner on the tested corpus.
- The explicit-System template branch ended with LF; the no-System fallback branch did not. Production prompt counting still differed by +2 for long System and +7 for multi-line User. The user-only fallback was intentionally fail-closed in production JavaScript while Ollama reported 563 tokens. Laboratory parity did not certify universal prompt/template parity or production counter correctness. See `Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md`.

### Stage 1 closure and deferred work

GitHub Actions #438 passed 660/660 on Windows and Ubuntu. `Application.stop()` awaited logger flush; tests covered pending writes, flush waiting, and flush-error propagation. A controlled child-process interruption test checked the persistence boundary before rename, preserved the old snapshot, verified lock ownership, and confirmed recovery and a subsequent write.

Stale/unknown MemoryStore locks remained fail-closed and were not automatically deleted. Logger rotation/close APIs remained unimplemented. The multi-task planner, multi-agent orchestration, real LLM activation, live application-adapter tests, broader model benchmarking, native Anthropic/Gemini adapters, streaming, embeddings, automatic retries, and automatic execution of model tool calls remained deferred or unimplemented.

### Accessibility and intended audiences

The project was experimental and had not been designed or evaluated for independent child use; no child mode existed. Any future child-facing mode required age-appropriate design, guardian/teacher safeguards, data minimisation, and a dedicated safety/privacy review. Older adults and veterans were intended audiences for future accessible interaction, but no dedicated mode had been implemented or user-tested. The assistant was not a substitute for medical, legal, financial, emergency, or other professional services.
