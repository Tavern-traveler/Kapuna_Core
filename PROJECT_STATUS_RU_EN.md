# Kapuna_Core — Project status / Статус проекта



**Checkpoint / Контрольная точка:** 2026-12-22

**Publication base / База публикации:** `main` at `b92cbe23e66faf5c321b5d8ecd6968939f031223`

**Status / Статус:** documentation and calibration research update prepared for GitHub; production tokenizer parity remains open / обновление документации и исследований калибровки внесено в GitHub; эквивалентность production-токенизатора ещё не подтверждена.



## 1. Project identity / Идентичность проекта



**Kapuna_Core** is the independent experimental core for the personal assistant **Karina Hitori**. It remains separate from `Mukku_Core`; source code, configuration, memory, documentation, and history must not be mixed. / **Kapuna_Core** — независимое экспериментальное ядро персонального помощника **Карина Хитори**. Оно остаётся отдельным от `Mukku_Core`; исходники, конфигурации, память, документация и история не смешиваются.



The project is being prepared in JavaScript/Node.js. The current goal is to complete the non-LLM foundation and safety boundaries before any real LLM integration. / Проект развивается на JavaScript/Node.js. Текущая цель — завершить фундамент без реальной LLM и границы безопасности до её подключения.



## 2. Current verification / Текущая проверка



- **649/649 tests passed** under Node.js 22.16.0 in the Linux environment.

- **649/649 tests passed** under Node.js 22.16.0 in Windows PowerShell, directly in the publication copy.

- All 47 transferred code, test, and tokenizer files matched their source SHA-256 hashes.

- `Tokenizer_Lab/tekken.json` SHA-256: `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`.

- `git diff --check` reported no whitespace errors. LF/CRLF notices are line-ending conversion warnings.

- Fresh GitHub Actions for the current snapshot have not run. Historical CI for commit `469027f` (569/569 on Ubuntu and Windows) is not evidence for the current snapshot.



## 3. Implemented foundations / Реализованные основы



### Core, memory, knowledge, and security / Ядро, память, знания и безопасность

- Core lifecycle, command/action registries, permission checks, and security audit infrastructure.

- MemoryStore, WorkingMemoryStore, KnowledgeEngine, KnowledgeContextBuilder, and read-only memory recall.

- Model-originated operations remain proposals; model output does not receive direct access to internal actions or unrestricted memory mutations.



### LLM boundary and tool calling / Граница LLM и вызов инструментов

- Provider-independent `LLMClient` and provider registry.

- Mock, Ollama, and OpenAI-compatible adapters.

- Native tool-call transport for Ollama `/api/chat` and OpenAI-compatible `/v1/chat/completions`.

- Tool proposals are checked against the fixed allowlist and action schemas, then require permissions and explicit one-time CLI approval. No automatic execution.

- Standard configuration keeps global LLM activation disabled.



### Context management / Управление контекстом

- `ContextManager` is connected to ordinary dialogue and the tool-request path.

- `runtime-context.js` supplies bounded trusted provider/model-tag metadata without exposing secrets.

- `providers.ollama.contextWindowTokens` remains optional and unset by default; no active runtime window is inferred from model metadata.



### Vision / Зрение

- Independent `VisionService`, provider registry, and Ollama image-analysis adapter.

- One-shot Windows desktop capture is permission-gated (`desktop.capture`), temporary, and not granted by default.

- Visual descriptions are passed as untrusted ephemeral context to the active chat LLM. No background capture or mouse/keyboard control is implemented.

- Live interactive Windows capture and live Vision inference still require direct verification.



## 4. Tokenizer calibration is still open / Калибровка токенизатора ещё не завершена



The official Tekken v13 asset is included, but exact parity between Mistral Common, the production JavaScript counter, and Ollama is not established.



| Scenario | Mistral Common | Original Tekken pattern | Karina JS production | Ollama `prompt_eval_count` |

|---|---:|---:|---:|---:|

| Short System + User | 28 | 28 | 29 | 29 |

| Alternative User | 24 | 24 | 25 | 25 |

| Long System + User | 203 | 203 | 206 | 204 |

| System + multiline User | 112 | 112 | 120 | 113 |



The original Tekken pattern matched Mistral Common on the controlled scenarios and eight inspected text fragments. The current production JavaScript pre-tokenizer overcounts the four System-present cases. Ollama reports +1 relative to Mistral Common in those cases; a trailing-template-newline explanation remains a hypothesis, not a confirmed cause. The Mistral token-ID sequences begin with BOS ID 1 and end with ID 4, so the offset is not explained by a simple BOS addition.



For User-only input, Mistral Common reports 13 while Ollama reports 563. The inspected Ollama template contains a built-in long `SYSTEM_PROMPT` fallback when no SystemMessage is supplied. Exact token-by-token reproduction of this fallback remains pending. Template SHA-256: `24c6226aca35b16350187fb9125e7cb4e746795c78edd3cb1de45654c7e77181`.



**Do not treat tokenizer parity as solved. Do not modify the production pre-tokenizer or Ollama `num_ctx` until a reproducible test supports the change.** See `Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md`.



## 5. Deferred / Отложено



- Real LLM activation and live testing of the Kapuna_Core provider adapter.

- Multi-task planner and multi-agent orchestration.

- Native Anthropic/Gemini adapters, streaming, embeddings, automatic retries.

- Broader Vision model and interactive desktop validation.

- Full tokenizer/template parity and confirmation of the actual runtime context allocation.



Direct user tests of `ministral-3:3b` through Ollama are useful model/API diagnostics, but they are not equivalent to running the real model through the Kapuna_Core application.



## 6. Safe publication boundary / Безопасная граница публикации



The publication copy is based on GitHub `main` at the commit above. The transferred code/test/tokenizer files have been copied and hash-verified; documentation refresh is being prepared separately. Nothing in this checkpoint claims that GitHub has already been updated. The final publication must preserve GitHub-only community, accessibility, policy, and release documents; no force-push or mass deletion is permitted.



Do not publish `node_modules`, Python `.venv`, `__pycache__`, runtime logs, memory stores, local model weights, archives, secrets, credentials, or private Ollama profiles.



## 7. Next gates / Следующие рубежи



1. Finish documentation reconciliation and verify all internal links and file-index entries.

2. Review `.gitignore` and the complete Git diff, especially deletions and any local-only files.

3. Stage and commit only after the user reviews the final change summary.

4. Push to `main` and run GitHub Actions on the exact new commit.

5. Keep real LLM integration deferred until tokenizer/context calibration and the remaining preparation gates are explicitly closed.


## 2026-12-22 — latest tokenizer calibration / Последняя калибровка токенизатора

The terminal LF in the exact Ollama template is confirmed to account for the +1 prompt-count delta over Mistral Common in the four controlled explicit-System cases. Ollama v0.32.6 may change GGUF `default` to effective Tekken selection in its Mistral 3 compatibility handler. llama.cpp b10242 uses the original merge-table pair index as BPE priority, not the output token's vocabulary rank.

The current JS implementation still has a confirmed algorithmic mismatch in its pair-priority lookup and lacks Tekken's whole-fragment vocabulary check. The next work is laboratory-only: implement and test the pair table, whole-fragment lookup, BPE tie/stale handling, and Unicode pre-tokenizer parity. Production tokenizer and real LLM integration remain untouched. See `Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md` and `Tokenizer_Lab/STAGE2_SOURCE_FINDINGS_RU_EN.md`.


## GitHub Actions verification — 2026-12-22

The follow-up commit `01fd5978af7dad838a0832c35684bba9ec1a5d60` passed the full GitHub Actions matrix after adding the path-specific `.gitattributes` rule for `Tokenizer_Lab/tekken.json`: **649/649 passed, 0 failed on Windows; 649/649 passed, 0 failed on Ubuntu**. Workflow run: [Tests #257](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51001202241). This confirms the Windows line-ending conversion was the cause of the tokenizer asset SHA mismatch in the earlier run.


## Final GitHub Actions verification — 2026-12-22

The complete research-data commit `02df573375b834d70cdc5c8e6fc21ef432fe2da3` passed the GitHub Actions matrix: **649/649 passed, 0 failed on Ubuntu; 649/649 passed, 0 failed on Windows**. Workflow run: [Tests #258](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51001803641). The byte-exact merge-table parts, restoration script, provenance note, and documentation updates are included in this tested commit.
