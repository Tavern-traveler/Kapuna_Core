# Stage 2 Source Findings

**Updated / Обновлено:** 2026-12-22  
**Model / Модель:** `ministral-3:3b`  
**Runtime / Среда:** Ollama `0.32.6`; pinned llama.cpp revision `b10242`  
**Scope / Область:** diagnostic research only; no production tokenizer or LLM activation changes.

## 1. Confirmed branch-dependent terminal LF / Подтверждённый зависящий от ветки terminal LF

The exact Ollama template source returned by `ollama show ministral-3:3b --template` has SHA-256 `24c6226aca35b16350187fb9125e7cb4e746795c78edd3cb1de45654c7e77181` and ends with a literal LF. Go-template whitespace-trimming makes the rendered output branch-dependent: the explicit-System + User path ends with one LF, while the no-System model-fallback path has no terminal LF. Do not generalize the source file's final byte to every rendered branch. The user directly compared the four explicit-System prompts with and without the final LF:

| Scenario | Bytes | With LF | Without LF | Difference |
|---|---:|---:|---:|---:|
| Short primary | 166 | 29 | 28 | 1 |
| Short alternate | 152 | 25 | 24 | 1 |
| Long System | 1419 | 204 | 203 | 1 |
| Multi-line User | 595 | 113 | 112 | 1 |

With-LF counts match live Ollama `prompt_eval_count`; without-LF counts match Mistral Common chat counts. The four Mistral Common sequences already include BOS (first ID 1), so this is not an extra-BOS correction.

**Conclusion:** for these four exact explicit-System prompts and this exact template, the final rendered LF accounts for the +1 delta between Mistral Common and Ollama. This does not explain the separate production-JS excess on the long-System (+2) and multi-line-User (+7) cases. The no-System fallback is a different rendering branch with no final LF. Never add a universal +1 correction.

## 2. Effective Mistral 3 tokenizer selection / Фактический выбор токенизатора Mistral 3

Source inspection against Ollama `v0.32.6` and llama.cpp `b10242` established:

- Ollama's `handle_mistral3()` compatibility path changes `tokenizer.ggml.pre` to `tekken` when GGUF metadata is missing or says `default`.
- `/api/show` exposes the original GGUF metadata. Therefore `tokenizer.ggml.pre=default` in that response does not prove that the loaded runtime continues using the generic default path after Ollama compatibility handling.
- llama.cpp's Tekken path sets `clean_spaces=false`, `ignore_merges=true`, and `add_bos=true`.
- With `ignore_merges`, each pre-tokenized fragment is first checked as a complete vocabulary token. If present, it is emitted as one token; otherwise it is split into byte symbols and BPE proceeds.

## 3. GGUF merge table / Таблица merge из GGUF

The user-exported file was validated locally:

- File: `Tokenizer_Lab/ollama-ministral-3-3b-merges.json`
- Size: **3,680,903 bytes**
- SHA-256: `7663C1C25DB059ED473AB21D85BA53F3DF50C48747296737990F0CFABE58AE30`
- Records: **269,443**
- Malformed entries: **0**
- Duplicate parsed (left, right) pairs: **0**
- All decoded left operands, right operands, and concatenated results exist in the 131,072-entry Tekken vocabulary.
- Vocabulary rank equals merge-table index for only **4 / 269,443** records.
- Unique merged output byte strings: 129,816; 87,408 outputs have multiple pair decompositions; maximum decompositions for one output: 57.

In llama.cpp `b10242`, each GPT-2 merge string is parsed into a (left-byte-string, right-byte-string) pair and the original array index `i` is stored as its BPE priority. `find_bpe_rank(left, right)` queries this pair table. The vocabulary rank of the concatenated output token is a separate identifier and is not the merge priority.

**Asset handling:** the exact exported JSON byte stream is preserved in ordered parts under `Tokenizer_Lab/merge-table-parts/`. Run `node Tokenizer_Lab/assemble-merge-table.cjs` to restore the original 3,680,903-byte file and verify its original SHA-256. Provenance and license context are documented in `Tokenizer_Lab/MERGE_TABLE_PROVENANCE.md`. Do not silently substitute a regenerated export.

## 4. Consequences for the JavaScript implementation / Последствия для JS

The inspected `src/llm/tokenizers/tekken-v13.js` implementation uses the vocabulary rank of `left + right` as the priority of a candidate BPE merge. That does not match llama.cpp's pair-index priority table. It also lacks the Tekken `ignore_merges` early whole-fragment vocabulary lookup.

The lab implementation needs two independent indexes:

1. token byte string → token ID/rank, for vocabulary membership and final token resolution;
2. (left byte string, right byte string) → original merge-table index, for BPE priority.

The pair key must be unambiguous; do not concatenate arbitrary byte strings with an unescaped separator. Before accepting a lab implementation, compare heap ordering/tie handling, stale-pair checks, and Unicode pre-tokenizer behavior against llama.cpp.

## 5. Template and tool serialization / Шаблон и сериализация инструментов

The inspected Ollama `v0.32.6` template:

- inserts a built-in long `SYSTEM_PROMPT` when no explicit System message exists;
- inserts `[AVAILABLE_TOOLS]...` into the last User message when tools are present;
- renders User messages as `[INST]...[/INST]`;
- renders tool calls under `[TOOL_CALLS]` and tool results under `[TOOL_RESULTS]`;
- preserves the final template LF for the tested explicit-System path.

Ollama's template execution passes `convertToolsForTemplate(v.Tools)`; `templateTools.String()` serializes compact JSON with `json.Marshal`. Tool-call function arguments use an ordered map and serialize as compact JSON, preserving insertion order. This closes the earlier uncertainty about whitespace and key ordering in these template fields.

The User-only count (Mistral Common 13; Ollama 563) is a separate fallback-template case. The large embedded system prompt explains why the requests are not equivalent, but exact token-by-token reproduction of the complete fallback remains pending.

## 6. Calibration status / Статус калибровки

**Confirmed:**
- terminal LF explains the +1 delta for the four controlled explicit-System prompts;
- Ollama's Mistral 3 compatibility handler can switch GGUF `default` to effective Tekken selection;
- GGUF merge-table indices, not vocabulary ranks, are BPE pair priorities;
- the inspected JS priority lookup and missing whole-fragment check do not reproduce those llama.cpp semantics;
- merge-table structure and vocabulary references passed the validation listed above.

**Not yet established:**
- exact token-ID parity of a corrected JS implementation across a broad corpus;
- all Unicode/pre-tokenizer edge cases and BPE tie conditions;
- complete prompt parity for every role, history shape, tool schema, and fallback case;
- actual context allocated by the running Ollama process.

## 7. Required next steps / Следующие шаги

1. Keep changes laboratory-only; do not patch production yet.
2. Build the pair-priority lookup from the validated merge table and implement Tekken whole-fragment lookup.
3. Compare BPE heap/tie/stale-node behavior with llama.cpp.
4. Build differential fixtures for punctuation, Unicode letters, digits, whitespace, CR/LF, and multiline text.
5. Compare exact token IDs, not only counts, against a trusted reference and the pinned llama.cpp behavior.
6. Re-run the four prompt scenarios, retaining the final LF, and add regression fixtures.
7. Keep real LLM integration deferred until tokenizer/context calibration and preparation gates are explicitly complete.

## 8. Source references / Исходники

- Ollama `v0.32.6`: `llama/compat/llama-ollama-compat.cpp` — Mistral 3 compatibility and Tekken selection.
- Ollama `v0.32.6`: `template/template.go` — template execution and tool serialization.
- Ollama `v0.32.6`: `api/types.go` — ordered tool-call arguments and JSON serialization.
- llama.cpp `b10242`: `src/llama-vocab.cpp` — Tekken selection, merge parsing, pair priorities, whole-fragment lookup.
- llama.cpp `b10242`: `src/unicode.cpp` — Unicode pre-tokenizer splitting.

No production source code, model configuration, Ollama `num_ctx`, or real LLM activation was changed by this research.


## 9. Merge-table asset preservation / Сохранение merge-таблицы

The complete original merge-table export is committed as byte-exact ordered parts. The assembly script verifies SHA-256 `7663C1C25DB059ED473AB21D85BA53F3DF50C48747296737990F0CFABE58AE30` and 269,443 records before writing the reconstructed JSON. See [MERGE_TABLE_PROVENANCE.md](En_MERGE_TABLE_PROVENANCE.md).

## 10. First isolated lab implementation / Первая изолированная лабораторная реализация

A separate lab-only implementation was added as Tokenizer_Lab/tekken-bpe-lab.cjs; the production tokenizer under src/llm/tokenizers/tekken-v13.js remains unchanged. The lab loader verifies both pinned asset SHA-256 values before building indexes.

The implementation builds two independent indexes:
- raw token bytes → vocabulary token ID;
- decoded (left bytes, right bytes) pair → original merge-table array index.

Merge records are decoded through the GPT-2 byte alphabet and split using the same first-space-from-offset-one rule as llama.cpp b10242. Pair keys use JSON-encoded tuples so arbitrary byte strings cannot collide through a separator. The BPE heap orders by merge-table priority and then left-symbol index, matching the pinned comparator. Stale candidates are rejected using live-symbol and concatenated-text checks. The Tekken compatibility pre-tokenizer expression is taken from the pinned llama.cpp b10242 source (src/llama-vocab.cpp, LLAMA_VOCAB_PRE_TYPE_TEKKEN), rather than assuming that the original tokenizer.json expression is the runtime expression. The complete pre-tokenized fragment is checked against the vocabulary before BPE, matching ignore_merges=true.

Initial Node tests cover asset integrity, the known pair (" ", "a") (merge priority 7 versus output vocabulary ID 261), whole-fragment lookup, and byte-preserving round trips across ASCII, Cyrillic, punctuation, digits, whitespace, CR/LF, combining marks, emoji, Arabic, and CJK.

Scope limitation: this is a first lab implementation and its tests are internal consistency checks, not yet proof of exact token-ID parity with llama.cpp or live Ollama. In particular, JavaScript's Unicode regular-expression engine must still be differentially checked against llama.cpp's custom Unicode splitter. No production source, model configuration, or Ollama settings were changed.


## 11. Independent token-ID differential harness / Дифференциальная проверка token ID

Added Tokenizer_Lab/diagnose_token_id_parity.py. It compares the complete token-ID sequence from the isolated JavaScript lab implementation against the raw Tekken tokenizer exposed by Mistral Common, with BOS and EOS disabled on both sides. The deterministic corpus covers English and Russian, punctuation, digit runs, tabs, repeated spaces, LF/CRLF, combining marks, multiple scripts, emoji, symbols, and seeded mixed strings.

This diagnostic does not contact Ollama. It is intended to establish or reject exact tokenizer-level parity against the independently installed Mistral Common reference before the separate live-runtime prompt checks. Any mismatch is reported with the input and leading token IDs; a non-zero exit code prevents a false pass.

The first lab implementation and its tests passed the repository Node.js 22 CI matrix on both ubuntu-latest and windows-latest (workflow run 263, commit 553bdcd). This CI result verifies the repository test suite and cross-platform execution, not exact parity with the external reference.


## 12. Pinned Tekken pre-tokenizer correction / Уточнение pre-tokenizer по закреплённому исходнику

A source re-check found that llama.cpp b10242 does not execute the original Tekken tokenizer.json regex verbatim. Its LLAMA_VOCAB_PRE_TYPE_TEKKEN branch installs a compatibility expression in src/llama-vocab.cpp. The isolated lab was corrected to use that exact pinned expression. The original tokenizer.json pattern is still structurally validated as part of the asset, but it is not treated as the effective llama.cpp runtime regex.

The JavaScript Unicode-regex engine is still only a candidate port of the pinned C++ regex behavior. Exact segmentation and token-ID parity remain subject to the independent differential run; this correction does not itself establish parity.


## 13. Correct Tekken token-ID offset / Поправка смещения ID обычных токенов

A second source check against llama.cpp b10242 gguf-py/gguf/vocab.py established that GGUF token IDs place the 1,000 Tekken special tokens first, followed by ordinary mergeable tokens. The JSON vocabulary rank is therefore not the final GGUF token ID: ordinary token ID = vocabulary rank + num_special_tokens (1,000 for this asset). The lab implementation now applies this offset when returning token IDs and retains a separate vocabulary-rank accessor for diagnostics.

The regression fixture explicitly checks the known pair (" ", "a"): merge priority 7, ordinary vocabulary rank 261, final GGUF token ID 1261. This distinction is essential for exact token-ID comparison; earlier lab-only return values before this correction were ranks, not model token IDs.


## 14. Corrected four-fixture Ollama token-ID probe / Исправленная проверка четырёх prompt fixtures

An earlier version of `diagnose_ollama_token_id_parity.py` incorrectly treated `context[:prompt_eval_count]` from `/api/generate` as the original prompt token sequence. That approach was invalid because Ollama v0.32.6 rebuilds the deprecated `context` field by re-tokenizing prompt plus generated response. The current checked-in version of `diagnose_ollama_token_id_parity.py` has been corrected: it discovers the active runner and calls its `/tokenize` endpoint directly with `add_special=true` and `parse_special=true` for the four calibrated explicit-System fixtures. The separate `diagnose_llama_runner_343_parity.py` extends the direct-runner comparison to all 343 corpus cases. Both corrected diagnostics avoid the deprecated `context` field and do not change `num_ctx`.


## 15. Cross-platform lab test status / Статус кроссплатформенных тестов

Historical CI checkpoint: the Node.js 22 workflow completed on both ubuntu-latest and windows-latest for commit 6cd759144e17d82fa578005cfe4d0a41fc0019dd (run 270). At that earlier point the Python differential diagnostics and local Ollama comparisons were still pending. Later current evidence is recorded in Sections 19 and 21.


The Ollama token-ID probe now performs a strict preflight before sending generation requests: it requires Ollama v0.32.6 and the exact model-template SHA-256 recorded during calibration. It refuses to compare if either differs, preventing a template or runtime change from being mistaken for a tokenizer regression.


## 16. Controlled prompt-count regression fixtures / Контрольные регрессионные сценарии prompt

Added four prompt-ID encoder regression fixtures using the exact message strings from the user's Windows calibration. Expected full-prompt counts include the terminal LF and are the previously observed live Ollama values: 29, 25, 204, and 113. These fixtures remain part of the cross-platform Node test suite. The live Windows Ollama probe was subsequently completed; see Section 19 and the 2026-12-22 runtime result.


The repository CI workflow now also runs Python 3.11 syntax compilation for both tokenizer diagnostic scripts on Ubuntu and Windows before the Node.js test suite. This checks diagnostic source integrity without installing Mistral Common or contacting Ollama.


## 17. Exact llama.cpp b10242 Tekken regex execution path / Точный путь исполнения Tekken regex в llama.cpp b10242

A source-level follow-up against the pinned \`b10242\` revision corrected an important interpretation. The \`LLAMA_VOCAB_PRE_TYPE_TEKKEN\` branch in \`src/llama-vocab.cpp\` installs the compatibility regex stored in \`TEKKEN_LLAMA_CPP_PATTERN\`. That expression is not handled by a dedicated hand-written Tekken splitter in \`src/unicode.cpp\`.

The generic \`unicode_regex_split_custom()\` dispatcher has specialized implementations for several exact patterns (including GPT-2, Llama 3, Qwen2/Qwen3.5, Kimi K2, and others), but no matching Tekken case. The Tekken expression therefore falls through to \`unicode_regex_split()\`.

For regexes containing Unicode property classes, the pinned implementation:
1. decodes the input into Unicode code points;
2. creates a one-byte-per-code-point collapsed string, preserving ASCII unchanged;
3. maps non-ASCII whitespace to vertical tab (\`0x0B\`), and maps Unicode categories to marker bytes (Letter \`0xD2\`, Number \`0xD1\`, Mark \`0xD4\`, with other categories assigned their own markers or fallback);
4. rewrites each \`\\p{...}\` property in the regex into the corresponding marker plus the relevant ASCII range (for example, \`\\p{L}\` becomes a class containing the Letter marker and \`A-Za-z\`);
5. applies the transformed expression through C++ \`std::regex\` with ECMAScript syntax.

This means a JavaScript regex applied directly to the original Unicode string is not a faithful reproduction of the pinned implementation, even if it uses JavaScript Unicode property escapes. The new \`diagnose_pretokenizer_collapsed.py\` diagnostic emulates the category-collapse and property-rewrite stages before running the transformed pattern in JavaScript. It compares both the pinned pattern and the experimental combining-mark lookahead variant against Mistral Common.

A separate manual case-split implementation found in current \`master\`, \`unicode_split_flint_words()\`, belongs to the Flint pre-tokenizer, not Tekken. It must not be used as a Tekken implementation. Likewise, the current-master regex DSL is a newer implementation path and must not be conflated with the pinned \`b10242\` compatibility path used for this calibration.

**Limitations:** the diagnostic uses JavaScript Unicode property tables and JavaScript's ECMAScript regex engine as an approximation of the pinned C++ Unicode table and \`std::regex\`. Exact parity still requires the differential result and, ultimately, comparison with the actual pinned C++ runtime or live Ollama token IDs. No production tokenizer, Ollama model, or \`num_ctx\` setting was changed.

**Источники / Sources:**
- llama.cpp \`b10242/src/llama-vocab.cpp\`: Tekken regex selection — https://github.com/ggml-org/llama.cpp/blob/b10242/src/llama-vocab.cpp
- llama.cpp \`b10242/src/unicode.cpp\`: \`unicode_regex_split_custom\`, category collapse, regex rewriting and fallback to \`std::regex\` — https://github.com/ggml-org/llama.cpp/blob/b10242/src/unicode.cpp
- llama.cpp current \`master/src/unicode.cpp\`: \`unicode_split_flint_words\` is explicitly Flint-specific — https://github.com/ggml-org/llama.cpp/blob/master/src/unicode.cpp


## 18. Native category collapse with pinned Unicode data / Нативное сворачивание категорий по pinned Unicode-таблице

The native diagnostic was strengthened to avoid JavaScript's Unicode property database during category collapse. The lab now carries the generated Unicode category tables from llama.cpp revision `b10242` (`src/unicode-data.h` and `src/unicode-data.cpp`) under explicit pinned filenames. The C++ harness decodes the original UTF-8 input, applies the same category flags and whitespace set, collapses each code point to the corresponding one-byte marker, and then runs the platform-specific `std::regex` branch used by the pinned source (MSVC ECMAScript; non-MSVC optimize|nosubs).

This removes the JS Unicode-property classification approximation from the native path. The Python script now sends raw UTF-8 bytes (hex encoded) and the transformed regex; C++ performs the Unicode collapse itself. The JS implementation is still used only to translate the known pinned regex's Unicode property escapes into the marker-byte expression. The native diagnostic must be run on the user's Windows machine to establish MSVC behavior against the complete 343-case corpus; CI compilation alone does not establish token-ID parity.

Pinned upstream inputs:
- `https://github.com/ggml-org/llama.cpp/blob/b10242/src/unicode-data.h`
- `https://github.com/ggml-org/llama.cpp/blob/b10242/src/unicode-data.cpp`


## 19. Native differential result on both compiler families / Нативный результат на обеих платформах

The full 343-case native diagnostic was executed in GitHub Actions with the pinned Unicode tables and native compiler paths:
- Ubuntu runner: `clang++`, `std::regex_constants::optimize | nosubs` — **308/343 exact**, 35 mismatches.
- Windows runner: MSVC `cl`, `std::regex_constants::ECMAScript` — **308/343 exact**, 35 mismatches.

The two platform branches produced the same exact-match count on this corpus. The first mismatches include Arabic and Devanagari combining-mark sequences, followed by mixed-script/case-boundary examples. This confirms that the 308/343 result is not caused by the former JavaScript Unicode-category approximation: the native harness now uses the pinned generated Unicode category/whitespace tables and executes native `std::regex`.

The separate original Tekken tokenizer pattern remains **343/343** against Mistral Common 1.12.0. These are different pre-tokenizer definitions and must remain separately labelled. Do not claim that 308/343 is an implementation failure or change the pinned llama.cpp expression to force 343/343. The decisive runtime reference for the model is still the user's local Ollama token-ID diagnostic; source-level parity with llama.cpp and parity with Mistral Common are separate claims.


## 20. Correct live Ollama token-ID oracle / Корректный эталон точных token ID в работающей Ollama

The earlier `diagnose_ollama_token_id_parity.py` compared the lab prompt IDs with `context[:prompt_eval_count]` returned by `/api/generate`. This was methodologically invalid for exact prompt-ID parity and has been replaced.

In Ollama `v0.32.6`, the `/api/generate` route builds the deprecated response `context` by calling `r.Tokenize(prompt + generated response)`. The runner's `Tokenize` method calls its internal llama-server `/tokenize` endpoint with `add_special=false`. Thus the returned context is a fresh tokenization of the combined prompt and generated text, not the exact token sequence evaluated by the model. Slicing it to `prompt_eval_count` does not turn it into the original prompt token sequence; it also omits automatic BOS behavior. The previous four reported ID mismatches are therefore invalid as tokenizer-failure evidence.

The corrected diagnostic discovers the active local Ollama runner process on Windows, extracts its `--port`, and calls the runner's own `/tokenize` endpoint directly. It submits the explicit system/user prompt rendered by the pinned Ministral template (including its terminal LF) and requests `add_special=true` and `parse_special=true`. The lab encoder's output is then compared against the returned token IDs. It retains strict preflight checks for Ollama version `0.32.6` and the calibrated template SHA-256. It does not invoke generation and does not change `num_ctx`.

This is a materially better runtime oracle because it uses the same loaded llama.cpp runner and vocabulary as the active model. The runner endpoint is local and is not exposed as a public Ollama API; port discovery is therefore performed from the Windows process command line. If discovery is ambiguous, the script fails closed and accepts an explicit `--runner-port`.

**Important remaining validation:** the corrected diagnostic has been committed, but its live execution must be performed on the user's Windows machine while `ministral-3:3b` is loaded. A passing result will establish exact ID parity for the four controlled explicit-system/user prompt fixtures against that running runner. It will not, by itself, establish parity for fallback system prompts, tools, images, multi-turn histories, every 343 tokenizer corpus case, or other Ollama versions. The deprecated `context` field is no longer used as an ID oracle.

**Sources:**
- Ollama `v0.32.6/api/types.go`: `GenerateResponse.Context` is described as an encoding of the conversation — https://github.com/ollama/ollama/blob/v0.32.6/api/types.go
- Ollama `v0.32.6/server/routes.go`: `/api/generate` retokenizes `prompt + generated response` to populate `res.Context` — https://github.com/ollama/ollama/blob/v0.32.6/server/routes.go
- Ollama `v0.32.6/llm/llama_server.go`: runner `Tokenize` uses `/tokenize` with `add_special=false`; direct runner port is launched with `--port` — https://github.com/ollama/ollama/blob/v0.32.6/llm/llama_server.go
- llama.cpp server `/tokenize` endpoint semantics: `add_special` controls BOS/EOS insertion and `parse_special` controls recognition of special-token spellings — https://github.com/ggml-org/llama.cpp/blob/b10242/tools/server/README.md


## 21. Full-corpus live runner differential / Полное сравнение корпуса с работающим runner

Added `diagnose_llama_runner_343_parity.py`. It reuses the native compatibility-regex pipeline and submits every one of the 343 diagnostic texts to the active Ollama llama.cpp runner's `/tokenize` endpoint. The direct requests use `add_special=false` and `parse_special=true`, matching the Ollama v0.32.6 runner's own `Tokenize(content)` call (`add_special=false`, with the runner's default special-token parsing). The returned IDs are compared exactly with the lab IDs assembled from pinned b10242 Unicode collapse, native platform `std::regex`, and the calibrated Tekken BPE tables.

This test is the missing discriminator for the 308/343 observation:
- If it returns **343/343**, the native lab compatibility path matches the active runtime on the complete corpus. The 308/343 difference is then solely the expected difference from Mistral Common's original Tekken pattern.
- If it returns fewer matches, the mismatch report identifies case, token counts, first differing position, nearby IDs, and native lab pre-tokenized pieces. That will isolate a remaining compatibility/BPE/runtime discrepancy rather than conflating two pre-tokenizers.

The script requires the model to be loaded in Ollama, the matching local runner to be active, a Windows PowerShell process query (or an explicit `--runner-port`), and a C++17 compiler. It uses a bounded worker pool for local requests and does not invoke generation or alter `num_ctx`. CI compiles this script but does not run it because GitHub-hosted CI cannot access the user's local Ollama runner.

**Completed result (2026-12-22):** the user ran `diagnose_llama_runner_343_parity.py --runner-port 62345` against the active Windows llama.cpp runner for `ministral-3:3b`, Ollama 0.32.6. Result: **343 cases, 343 exact token-ID matches, 0 mismatches**. The four explicit-System prompt-ID fixtures also matched exactly (29, 25, 204, 113). The runner port was dynamic and must be rediscovered for any future run. This closes the Stage 2 lab token-ID parity gate for the tested corpus/runtime, not production prompt-count parity or every template branch.


## 22. Audit of the native Tekken splitter against b10242 / Сверка нативного splitter с b10242

A line-by-line audit of `tekken-std-regex-harness.cpp` and `diagnose_pretokenizer_cpp_std_regex.py` against the pinned `src/unicode.cpp` and `src/llama-vocab.cpp` confirms the harness models the relevant single-regex Tekken path:

- `llama-vocab.cpp` assigns Tekken exactly one compatibility regex expression and sets `clean_spaces=false`, `ignore_merges=true`, and `add_bos=true`.
- `unicode_regex_split()` starts with one offset covering the complete code-point sequence. Tekken's expression contains `\\p{L}` and `\\p{N}` (plus `\\s`), so the source builds the one-byte-per-code-point collapsed text, maps non-ASCII whitespace to VT, maps Letter to `0xD2`, Number to `0xD1`, and other categories to `0xD0`.
- The source rewrites the Letter and Number property classes to the corresponding marker plus ASCII ranges. The diagnostic performs the same transformation for the properties actually present in the pinned Tekken compatibility expression. It does not need to implement unrelated Punctuation/Symbol/Mark rewrites for this exact expression.
- `unicode_regex_split_stl()` applies the platform-specific `std::regex` flags, iterates regex matches within each existing offset, and emits unmatched gaps plus match lengths. The C++ harness does the same for Tekken's one initial full-text offset; its collapsed byte length equals the Unicode code-point count, so emitted lengths reconstruct exact original code-point boundaries.
- The lab then maps those boundaries back to original UTF-8 fragments and applies the calibrated Tekken BPE. The runtime 343-case diagnostic compares those IDs directly with the active runner, avoiding any assumption that Mistral Common's original regex is the llama.cpp compatibility reference.

This audit establishes a faithful isolated port of the relevant b10242 splitting path for the pinned Tekken expression, not a claim that the harness links the full llama.cpp binary. The direct live-runner comparison remains the decisive verification of runtime behavior.

## 23. Live runner result — Stage 2 parity gate passed / Результат live runner — рубеж Stage 2 пройден

On 2026-12-22 the user executed both runtime diagnostics against the active Windows Ollama runner for ministral-3:3b (Ollama 0.32.6).

**Controlled prompt diagnostic:** diagnose_ollama_token_id_parity.py --runner-port 62345 passed all four explicit-System fixtures with exact token-ID arrays: 29, 25, 204, and 113 tokens respectively. The request used runner POST /tokenize with add_special=true and parse_special=true. Preflight confirmed the calibrated template SHA-256 24c6226aca35b16350187fb9125e7cb4e746795c78edd3cb1de45654c7e77181.

**Full diagnostic corpus:** diagnose_llama_runner_343_parity.py --runner-port 62345 passed:

    cases: 343
    exact_token_id_matches: 343
    mismatches: 0
    runner_endpoint: http://127.0.0.1:62345/tokenize
    native_compiler: cl

The runner health endpoint returned status=ok. The native harness was compiled using MSVC cl, compiler version 19.52.37032, from Visual Studio 2026 Developer Command Prompt. The loaded model was ministral-3:3b; the active server command retained -c 4096. No generation was used by the direct tokenization diagnostic and num_ctx was not changed.

Pinned assets verified by the diagnostic:
- tekken.json: SHA-256 600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843.
- Merge table: SHA-256 7663c1c25db059ed473ab21d85ba53f3df50c48747296737990f0cfabe58ae30.

**Interpretation:** this closes the Stage 2 tokenization parity gate for the exact 343-case diagnostic corpus and four controlled prompt fixtures against this specific Ollama 0.32.6 / Ministral 3 runner configuration. It does not establish universal parity for arbitrary text, all runtime versions, fallback-system rendering, tools, images, or arbitrary multi-turn conversations. It does not prove full chat-template parity or the full Kapuna_Core application integration path. The earlier 308/343 comparison against Mistral Common remains a comparison between distinct original-Tekken and llama.cpp compatibility pre-tokenizer paths; it is not a live-runner failure.

**No production tokenizer changes were made.** Real LLM activation remains deferred. Runtime context remained 4096. Port 62345 was assigned dynamically and is not a stable configuration value.


## 24. 2026-12-22 — Production prompt counter follow-up / Проверка production prompt counter

A fresh user-run `diagnose_prompt_parity.py` call against the real Ollama `/api/chat` endpoint returned the following authoritative runtime `prompt_eval_count` values for `ministral-3:3b` on Ollama `0.32.6`:

| Case | Mistral Common | Karina JS | Ollama |
|---|---:|---:|---:|
| Short explicit System + primary User | 28 | 29 | **29** |
| Short explicit System + alternate User | 24 | 25 | **25** |
| Long explicit System + User | 203 | 206 | **204** |
| Explicit System + multi-line User | 112 | 120 | **113** |
| User only (model fallback) | 13 | fail-closed | **563** |

The production counter is exact on the two short controls, but differs by +2 on the long-System case and +7 on the multi-line-User case. The raw JS/Mistral Common breakdown points to long System text and multi-line User text as diagnostic targets. It is not yet proof of a particular whitespace or newline bug.

The fallback case is deliberately rejected by production JS because there is no explicit System message and the exact model-level fallback is not yet represented. Ollama's 563-token count confirms that this is a materially different prompt path.

**Important separation of evidence:** the laboratory implementation's 343/343 exact token-ID parity against the active Ollama runner remains valid for its 343-case corpus. It does not certify the production prompt counter or all chat-template branches.

**Next gate:** obtain the exact rendered prompt for each fixture using the pinned Ollama Go template; compare rendered bytes and full token-ID arrays with the active runner's `/tokenize` endpoint. Keep production tokenizer/count code unchanged until the first divergent byte/token is identified. Explicit-System template output has a terminal LF; the no-System fallback branch does not. Do not generalize one branch's whitespace behavior to the other.




## 2026-12-23 — documentation checkpoint CI

The documentation checkpoint at `f5d3fc2f6bc2ab664c3d59814f8f4299a4209fe5` passed GitHub Actions [Tests #491](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51258238886): **664/664 on Windows and 664/664 on Ubuntu**, with zero failures or skipped tests. The original Tekken/Mistral Common 343-case diagnostic passed 343/343 on both CI platforms. This CI reference comparison is distinct from the user's direct 343/343 test against the active Ollama runner. The source findings and lab token-ID parity remain valid for the pinned versions and tested corpus only; production prompt counting still has the separate +2/+7 differences described in section 24.
