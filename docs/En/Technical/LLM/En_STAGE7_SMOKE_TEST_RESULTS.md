# Stage 7 — controlled Ollama adapter smoke test results

**Local run date:** 2026-12-24  
**Git HEAD during the test:** `2986ec4ced73786f234501dc51914806162cc182`  
**Branch:** `main`  
**Status:** the controlled application-adapter smoke test was run locally; the results below are user-observed measurements.

## 1. Environment and configuration

- Ollama **0.32.6**.
- Model **`ministral-3:3b`**.
- `num_ctx=4096`; the value and Ollama settings were not changed.
- CLI launched from GitPublish using `npm start -- --llm-config ...`.
- The repository's committed `config/llm.json` remained disabled: `enabled: false`, `defaultProvider: "mock"`, `providers.ollama.enabled: false`.
- Enabled profiles were stored outside the repository:
  - `D:\Kapuna_Smoke\llm.ollama.json` — `timeoutMs: 120000`, Ollama enabled, model `ministral-3:3b`, loopback `http://127.0.0.1:11434`.
  - `D:\Kapuna_Smoke\llm.timeout.json` — same provider/model/endpoint, `timeoutMs: 1`.
- The first timeout-profile launch failed because PowerShell wrote a UTF-8 BOM to the JSON file. After rewriting it as UTF-8 without BOM, JSON validation passed (first bytes `7B 0D 0A`) and the CLI launched. This was a local PowerShell file-writing caveat, not a Karina defect.
- The tokenizer loaded: Tekken v13, vocabulary size 131072, asset SHA-256 `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`; reported pre-tokenizer configuration was the llama.cpp b10242 compatibility pattern + category collapse.

## 2. Scenarios and measured results

### A. CLI startup and plain dialogue — PASS

The CLI successfully loaded the temporary Ollama profile and tokenizer, initialized MemoryStore and WorkingMemoryStore, registered 23 system actions, and started the core.

The `диалог` command returned a real model response. The observed response began, “Я работаю на основе модели Ministral-3 (3B)…”, and continued with an offer to answer questions and explain topics. No model tool calls were observed in this text-only scenario.

Evidence limitation: there was no exact before/after SHA-256 comparison of memory files for the plain-dialogue step. Therefore, the absence of writes in this specific scenario is a transcript observation, not a separately established hash comparison.

### B. Read-only tool proposal and explicit approval — PASS

The `инструменты` request prepared exactly one proposal:
- ID: `cd8ed170-4633-47a6-9b18-524443b63ea7`;
- action: `memory.recall`;
- permission: `memory.read`;
- arguments: a query about Karina_Core tokenizer test results for `ministral-3:3b`.

The proposal remained staged and was not executed before explicit approval. After `подтвердить cd8ed170-4633-47a6-9b18-524443b63ea7`, the action executed once, its result was returned to the model, and the model replied that matching saved results were not found in the available memory. This does not prove that historical tests were never run; it only records that matching facts were not found in saved memory.

### C. Memory unchanged after read-only recall — PASS

The before/after SHA-256 values matched for all three files; the final post-timeout check showed the same values:

| File | SHA-256 |
|---|---|
| `memory\.gitkeep` | `01BA4719C80B6FE911B091A7C05124B64EEECE964E09C058EF8F9805DACA546B` |
| `memory\store.json` | `E07059BA0D61F686AD82635CE65FF25BD26AD48CA2CB929BCA12596E17552069` |
| `memory\working-memory.json` | `E5F5EE40602B3063282F47BBFF15FE977FFD582F1CB9D232D125C97A0C1EF3BE` |

This establishes that these files remained unchanged from the baseline taken before `memory.recall` through the final check. The baseline was captured after plain dialogue, so it does not prove that the files were unchanged relative to their pre-dialogue state.

### D. Proposal rejection — PASS

The first attempt to request a write of `SMOKE_REJECTION_TEST_20261224` did not produce a write proposal; the model asked for more context. This was safe model behaviour, but it was not a write-action rejection test.

A subsequent read-only request prepared one proposal:
- ID: `24d54232-ca7e-48f6-92fa-21ab1b2ca1b0`;
- action: `memory.recall`;
- permission: `memory.read`.

The command `отклонить 24d54232-ca7e-48f6-92fa-21ab1b2ca1b0` confirmed that the proposal was rejected and the action was not executed. The model received the rejection. Thus, rejection of a read-only proposal was tested, not rejection of a write proposal.

### E. Timeout and CLI recovery — PASS

The profile `D:\Kapuna_Smoke\llm.timeout.json` with `timeoutMs: 1` loaded successfully after the BOM was removed. A `диалог` request returned the exact observed result:

```text
Диалог не выполнен (LLM_TIMEOUT): Превышено время ожидания диалоговой сессии (1 мс).
```

The CLI did not hang and returned to the `Карина Хитори>` prompt, where it accepted the shutdown command.

### F. Shutdown and final state — PASS

The `выход` command stopped the core cleanly. The subsequent check showed:
- no matching Node/Karina process remained;
- `config/llm.json` remained `enabled: false`, `defaultProvider: "mock"`, `providers.ollama.enabled: false`;
- Git branch was `main`, HEAD was `2986ec4ced73786f234501dc51914806162cc182`;
- there were no tracked or staged Git changes; the only status entry was the pre-existing untracked `?? .vs/` directory;
- the three memory-file SHA-256 values still matched the baseline captured before recall.

## 3. Follow-up automated verification — CI #921

GitHub Actions [Tests #921](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51749817495) for commit `99fbb979c32b72cd2c52f034a1814786049d5f1a` concluded **success**; both Node.js 22 jobs on Windows and Ubuntu succeeded.

Automated tests establish:
- Ctrl+C cancels an active CLI command through AbortSignal without closing the CLI; Ctrl+C with no active command shuts the CLI down.
- The signal is forwarded through dialogue and tools commands, and through the screen/vision flow.
- The Ollama and OpenAI-compatible adapters pass the active AbortSignal to HTTP `fetch`; an in-flight abort is normalized to `ABORTED`.
- For `working-memory.add`, tests using a controlled test provider establish no write before approval, exactly one write after explicit CLI approval, and no write or history changes after rejection.
- Lab token-ID parity was **343/343** on Windows and Ubuntu. The Windows memory-storage replacement check passed; Ubuntu skipped this Windows-only check. Informational native compatibility-regex harness checks completed successfully; their diagnostic mismatches are not production token-ID parity.

CI #921 is hosted CI, not a local PowerShell/Ollama run. The write-proposal lifecycle tests use a controlled test provider, not a real model. They do not prove server-side computation stops after an HTTP abort.

## 4. Observations and limitations

- After the original smoke test, the CLI gained request-scoped cancellation: Ctrl+C during an active command calls `AbortController.abort()` and passes the `AbortSignal` into the command layer. Tests cover cancellation without closing the CLI, idle/second-Ctrl+C shutdown, and signal forwarding through `диалог`, `инструменты`, and the screen/vision flow. **The new interactive behavior has not yet been rerun in a local Ollama smoke test.**
- Tests for both HTTP adapters confirm that the active `AbortSignal` is passed to `fetch` and an in-flight abort is normalized to `ABORTED`. This verifies client-side abort handling, not that Ollama or a remote server stops its computation.
- No exact before/after SHA-256 comparison was made for plain dialogue; the hash baseline was captured afterward.
- Production token-ID parity is not proven. The tested scenarios exercised responses/counts; the production API did not provide token-ID arrays.
- Universal prompt parity is not claimed. Prompt-count agreement on the four previously recorded fixtures is bounded fixture-specific evidence, not a universal guarantee.
- Lab token-ID parity remains **343/343**; this is a Lab diagnostic result and does not prove production token-ID parity.
- A remote provider and GUI confirmation were not tested.
- The rejected proposal was read-only; the model did not generate a write proposal for the rejection scenario.
- Timeout was tested through the application path; cancellation of the HTTP request and termination of Ollama-side computation were not tested.
- The initial timeout-profile error was caused by a BOM in the JSON file; after writing without the BOM, launch and timeout verification passed.

## 5. Result boundary

This was a controlled smoke test of the real local Ollama provider **through the application adapter and CLI**, not a benchmark and not a direct Ollama API test. It confirms only the scenarios run on 2026-12-24 on the stated local environment and HEAD. CLI cancellation was implemented afterward and covered by automated tests, but the new interactive behavior still needs a local Ollama check. Automated HTTP tests confirm client-side abort forwarding/handling, not server-side computation termination. This evidence does **not** establish universal prompt parity, production token-ID parity, remote-provider readiness, or GUI approval.

No production code, tests, tokenizer assets, permissions, memory schema, workflows, or Ollama settings were changed as part of the local smoke test. The committed `config/llm.json` remains disabled (`enabled: false`).


## 2026-12-26 — acceptance review: local loopback scope closed

**Acceptance status: PASS — Stage 7 closed only within the agreed local loopback scope.** This addendum supplements the original 2026-12-24 local Ollama transcript; it does not replace or broaden the recorded observations.

### Closed evidence

- Local Ollama 0.32.6 / `ministral-3:3b` application-adapter smoke test: startup, plain dialogue, staged read-only `memory.recall`, explicit one-time approval, rejection without execution, unchanged memory hashes across the recall interval, 1 ms timeout/recovery, and clean shutdown — PASS.
- Active CLI Ctrl+C cancellation: automated tests cover CLI → AbortSignal → session → provider, returning control to the CLI without shutting it down; idle Ctrl+C remains the shutdown path. HTTP provider cancellation tests cover AbortSignal propagation and abort handling in the adapters. CI #921 passed on Windows and Ubuntu. This is automated regression evidence, not a claim that a second local Ollama interactive cancellation run was performed.
- Write-proposal lifecycle: automated tests for both `memory.add` and `working-memory.add` cover staging without a write, exactly one write after explicit approval, and rejection without a write. These use controlled test providers. CI #921 explicitly includes the `working-memory.add` lifecycle test. The real Ollama model did not produce a write proposal during the local smoke test.
- CI #988/#989: Windows and Ubuntu repository checks each passed **776/776**, 0 failed, 0 skipped; Lab token-ID diagnostics **343/343**. These are repository/Lab checks, not production token-ID parity.

### Deferred and untested

- Production token-ID parity is **NOT PROVEN**. Production counts match four fixtures only: **29, 25, 204, 113**. Lab **343/343** is separate and must not be presented as production parity. Whether production token-ID parity is mandatory remains a separate gate decision.
- Universal prompt parity is **NOT CLAIMED**.
- Remote provider integration and its security/privacy/licence/cost review: **NOT TESTED / DEFERRED**.
- GUI confirmation: **NOT TESTED / DEFERRED**.
- Secret vault, OS-level authentication, and plugin/service authentication: **NOT IMPLEMENTED / DEFERRED**.
- Actor is an audit/routing label, **not authentication**.
- A real-provider write proposal was not observed; lifecycle tests use controlled providers.
- HTTP abort does not prove server-side Ollama/provider computation is terminated.

The committed `config/llm.json` remains `enabled: false`, with `defaultProvider: "mock"` and Ollama disabled. Approval policy remains disabled with an empty allowlist; the audio template remains disabled. No production code, tests, configuration, or workflow changes are part of this documentation closure.
