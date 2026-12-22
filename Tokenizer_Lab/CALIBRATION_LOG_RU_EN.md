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


## 2026-12-22 — Confirmed template LF and source-level BPE findings / Подтверждённый LF шаблона и анализ BPE по исходникам

This update supersedes earlier entries in this log that described the final-newline explanation as unproven. For the four controlled explicit-System prompts, the user directly compared the same rendered bytes with and without the final LF. The counts were 29/28 (166 bytes), 25/24 (152 bytes), 204/203 (1419 bytes), and 113/112 (595 bytes). Every rendered prompt ended with LF; removing only that LF reduced the count by exactly one. With-LF counts match live Ollama; without-LF counts match Mistral Common. The template SHA-256 is `24c6226aca35b16350187fb9125e7cb4e746795c78edd3cb1de45654c7e77181`. This is a template-specific formatting token, not a universal tokenizer correction.

Пользователь напрямую сравнил четыре одинаковых rendered prompt с завершающим LF и без него. Получены пары 29/28, 25/24, 204/203 и 113/112. Во всех случаях удаление только конечного LF уменьшило подсчёт ровно на один токен. Значения с LF совпадают с Ollama, без LF — с Mistral Common. Это особенность конкретного шаблона, а не универсальная поправка токенизатора.

Source inspection against Ollama `v0.32.6` and its pinned llama.cpp `b10242` established that Ollama's Mistral 3 compatibility handler can replace GGUF `tokenizer.ggml.pre=default` with `tekken` before tokenizer loading. Thus `/api/show` metadata alone does not identify the effective loaded pre-tokenizer. The Tekken path uses `clean_spaces=false`, `ignore_merges=true`, and `add_bos=true`; it checks whether a complete pre-tokenized fragment is already a vocabulary token before byte-level BPE.

Проверка исходников показала, что compatibility handler Ollama для Mistral 3 может заменить GGUF `default` на `tekken` до загрузки токенизатора. Поэтому метаданные `/api/show` сами по себе не показывают фактически выбранный runtime pre-tokenizer. Tekken path использует `clean_spaces=false`, `ignore_merges=true`, `add_bos=true` и сначала проверяет целый pre-tokenized fragment в словаре.

The exported merge table contains 269,443 well-formed unique pairs (3,680,903 bytes; SHA-256 `7663C1C25DB059ED473AB21D85BA53F3DF50C48747296737990F0CFABE58AE30`). Every decoded operand and merged output exists in the 131,072-entry Tekken vocabulary. In llama.cpp, the original merge-array index is the BPE pair priority. Vocabulary token rank is a separate identifier; equality was found for only 4 of 269,443 records. The inspected JS implementation currently uses output-token vocabulary rank as pair priority and lacks the Tekken whole-fragment lookup. These are concrete lab implementation gaps, not permission to patch production without regression evidence.

Экспортированная merge-таблица содержит 269 443 корректные уникальные пары; все декодированные операнды и результаты присутствуют в словаре Tekken из 131 072 записи. В llama.cpp приоритет пары — исходный индекс в merge-массиве. Rank итогового токена — отдельный идентификатор; совпадение найдено только у 4 из 269 443 записей. Проверенная JS-реализация использует rank итогового токена как приоритет и не выполняет раннюю проверку целого фрагмента. Исправления пока относятся только к лабораторной реализации.

See [STAGE2_SOURCE_FINDINGS_RU_EN.md](STAGE2_SOURCE_FINDINGS_RU_EN.md) for detailed source findings, validation statistics, and next steps. Production tokenizer, Ollama configuration, `num_ctx`, and real LLM activation remain unchanged.
