# Tokenizer calibration log / Журнал калибровки токенизатора



**Date / Дата:** 2026-12-21

**Model tag / Тег модели:** `ministral-3:3b`

**Ollama version / Версия Ollama:** `0.32.6`

**Status / Статус:** diagnostic investigation; parity not yet established / диагностическое исследование; совместимость ещё не подтверждена.



## Asset integrity / Целостность asset



The repository includes the Tekken v13 tokenizer asset for Ministral 3 3B Instruct.



- File: `Tokenizer_Lab/tekken.json`

- SHA-256: `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`

- The asset hash matches the verified official asset used for this diagnostic.

- The JavaScript runtime counter uses the asset without requiring a Python virtual environment.



## Compared paths / Сравниваемые пути



1. **Mistral Common chat** — reference counts and token IDs from the Mistral Common implementation.

2. **Original Tekken pre-tokenizer pattern** — isolated pre-tokenizer path tested against the reference.

3. **Karina production JavaScript counter** — the current application-side implementation.

4. **Ollama `prompt_eval_count`** — runtime count reported by the user's Ollama 0.32.6 instance.



These paths must not be conflated: matching a pre-tokenizer pattern on selected text fragments does not prove complete chat-template or runtime parity.



## Four controlled System-present scenarios / Четыре контролируемых сценария с System



| Scenario / Сценарий | Mistral Common chat | Original Tekken pattern | Karina JS production | Ollama `prompt_eval_count` |

|---|---:|---:|---:|---:|

| Short System + User / Короткий System + User | 28 | 28 | 29 | 29 |

| Alternative User / Альтернативный User | 24 | 24 | 25 | 25 |

| Long System + User / Длинный System + User | 203 | 203 | 206 | 204 |

| System + multiline User / System + многострочный User | 112 | 112 | 120 | 113 |



### Observations / Наблюдения



- The original Tekken pattern matched Mistral Common on all four controlled scenarios.

- It also matched Mistral Common on eight inspected text fragments.

- The current production JavaScript counter overcounted the four System-present cases by 1, 1, 3, and 8 respectively.

- Ollama reported 1, 1, 1, and 1 more token than Mistral Common in these four cases.

- The four Mistral token-ID sequences begin with BOS ID 1 and end with ID 4. Therefore, a simple explanation that Ollama's +1 is only an extra BOS token is not supported.

- The hypothesis that a final newline in the rendered Ollama template explains the stable +1 is being tested; it is not yet proven.



## User-only fallback case / Сценарий только с User



- Mistral Common chat: **13**

- Ollama `prompt_eval_count`: **563**



The inspected Ollama template contains a built-in long `SYSTEM_PROMPT` that is supplied when no SystemMessage exists. This means the User-only request is not equivalent to a bare User message in Mistral Common. The fallback explains the scale and direction of the discrepancy, but exact token-by-token reproduction of all fallback text and template framing remains pending.



Template SHA-256: `24c6226aca35b16350187fb9125e7cb4e746795c78edd3cb1de45654c7e77181`.



## What is and is not established / Что подтверждено и что нет



**Established / Подтверждено**

- The Tekken v13 asset integrity hash.

- The reference counts for the four controlled System-present scenarios.

- Original Tekken-pattern agreement with Mistral Common on the inspected fragments.

- The presence of the fallback `SYSTEM_PROMPT` in the inspected Ollama template.

- The current JavaScript production counter does not yet match the reference counts in the four System-present cases.



**Not established / Не подтверждено**

- Full parity between the production JavaScript counter and Mistral Common.

- Full parity between the JavaScript prompt renderer and Ollama runtime.

- Exact token-by-token reproduction of the User-only fallback.

- The final-newline hypothesis as the complete explanation for Ollama's +1.

- The actual context window allocated by the running Ollama process.



## Guardrails / Ограничения



- Do not change production pre-tokenization based only on these partial comparisons.

- Do not add a blanket `+1` correction; observed production JS errors vary by scenario.

- Do not infer the active runtime context window from the model's advertised maximum.

- Do not change Ollama `num_ctx` during this calibration unless the user explicitly requests a separate experiment.

- Keep diagnostic scripts and production tokenizer responsibilities separate.

- Keep real LLM integration deferred until the calibration and preparation gates are complete.



## Next reproducible checks / Следующие воспроизводимые проверки



1. Isolate and test the exact rendered template's final newline with before/after token-ID sequences.

2. Reproduce the Ollama fallback `SYSTEM_PROMPT` byte-for-byte and tokenize the complete rendered request.

3. Compare original Tekken regex and candidate pre-tokenizer paths on a broader corpus, including punctuation, digits, whitespace, and multiline text.

4. Determine why the production JavaScript path differs from the original Tekken pattern on the same controlled input.

5. Repeat the four controlled scenarios against the exact local Ollama tag/version and retain the complete raw diagnostic output.

6. Only after the differences are explained, decide whether a production change is warranted and add regression fixtures for every confirmed case.
