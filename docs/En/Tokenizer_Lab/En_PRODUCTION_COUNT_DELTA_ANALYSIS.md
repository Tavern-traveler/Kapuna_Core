# Production countText() delta analysis — read-only

**Date:** 2026-12-23. **Base:** GitHub main \`ee750aa3c16569be9da94a97875f753d8586bbec\`. **Control:** Ollama 0.32.6, ministral-3:3b, llama.cpp b10242.

## Result and breakdown correction

Lab token IDs matched the active Ollama runner: long System 204/204, multiline User 113/113. Production prompt counts are 206 (+2) and 120 (+7). Lab IDs are a verified proxy for these fixtures, not production IDs: production exposes counts only.

**Correction to the previous interpretation:** production \`countOllamaMinistral3Prompt()\` counts BOS \`<s>\` and four control tokens (SYSTEM open/close, INST open/close), i.e. five framing tokens. It does not append terminal LF. Therefore “lab framing 5 / production framing 4” was incorrect: −1 belongs to the terminal LF missing from production prompt assembly, not special framing. A separate \`countText("\\n")\` call returns 1, but that independent call does not put LF into the prompt total.

Known body measurements: long System 188 lab / 191 production (+3), User 10/10; multiline System 13/14 (+1), User 94/101 (+7). Special framing is 5 in both paths; the missing production terminal LF contributes −1 relative to lab.

## Production implementation (read-only)

Source: \`src/llm/tokenizers/tekken-v13.js\`, constructor, \`splitGpt2Custom\`, \`#countPiece\`, \`countText\`, \`#countRenderedText\`, \`countOllamaMinistral3Prompt\`.

- Production does not execute \`data.config.pattern\`. The constructor defines a staged default pipeline: Unicode punctuation/symbol regex \`/[\\p{P}$+<=>^~|]+/gu\`, then \`/\\p{N}+/gu\`, then ASCII digit triplets \`/[0-9]{3}/gu\`.
- Between stages it applies \`splitGpt2Custom()\`: \`Array.from\` code points, JS Unicode property escapes for Letter/Number/White_Space, contraction suffix handling, and custom GPT-2 whitespace/non-word grouping.
- Input is UTF-8 round-tripped through Buffer; pieces must reassemble losslessly. BPE runs independently per piece and cannot cross pre-tokenizer boundaries.
- \`#ranks\` maps raw token bytes to ordinary vocabulary rank. \`#countPiece()\` starts from individual UTF-8 bytes; the heap selects a pair by the rank of the merged byte string, then by left index; stale candidates are rejected using alive/link/generation checks.
- Production has no whole-fragment vocabulary lookup before byte-level BPE. It does not load a separate merge-table pair-priority map.
- \`#countRenderedText()\` recognizes special spellings and counts each as one token. Prompt assembly explicitly counts BOS + four control special tokens, but does not append terminal LF.

## Lab reference differences

Sources: \`Tokenizer_Lab/tekken-bpe-lab.cjs\` and Stage 2 source findings.

- Lab builds pair (left bytes, right bytes) → original merge-table record index (269,443 records); heap priority is this index, not the vocabulary rank of the resulting token.
- Lab \`#encodePiece()\` first looks up the complete pre-tokenized fragment in the vocabulary and returns one ID when present; only then does byte-level BPE run.
- Ordinary lab token ID = vocabulary rank + special-token offset 1,000. The offset changes IDs, not token counts.
- \`tekken-bpe-lab.cjs\` applies pinned \`TEKKEN_LLAMA_CPP_PATTERN\` through JavaScript RegExp. A separate native pre-tokenizer diagnostic path performs Unicode category collapse using pinned b10242 tables and executes the transformed expression with platform C++ \`std::regex\`. Do not conflate these: the native harness is a separate pre-tokenizer semantics check, not production code.
- Stage 2 findings record native harness 308/343 on its corpus; this is not live-runner parity. The current lab ↔ live runner control returned 343/343, and the two complete prompt fixtures matched at 204/204 and 113/113.

## Ranked candidate causes (hypotheses, not findings)

Ranked by proximity to the counting mechanism; causality is not yet proven.

1. **BPE priority source.** Source confirms production uses vocabulary rank of the merged token; lab uses merge-table pair index. Different merge ordering can change final token count. Its contribution to +3/+7 has not yet been measured chunk by chunk.
2. **Missing whole-fragment lookup.** Lab checks the complete fragment before byte BPE; production does not. This may produce multiple tokens instead of one for a particular vocabulary fragment. It must be demonstrated on a chunk.
3. **Pre-tokenizer boundaries.** Production uses staged default regexes plus a custom JS splitter; lab uses the pinned compatibility expression, while the separate native path uses category collapse + C++ std::regex. Boundaries change the region available to BPE. This is especially relevant to multiline text, but exact production pieces are not currently observable.
4. **Unicode/whitespace/punctuation grouping.** Newlines, list markers, Cyrillic, ё, em dash, euro and emoji are areas to inspect, not proof of a defect by themselves.
5. **Special-token accounting.** It does not explain the remaining delta: framing count 5/5 is confirmed; −1 is the terminal LF missing from production prompt assembly.

## Confirmed vs hypothesis

**Confirmed:** lab ↔ live runner exact IDs 204/204 and 113/113; production prompt counts 206 and 120; production staged pre-tokenizer, vocabulary-rank merge priority and missing whole-fragment lookup are visible in source; prompt assembly counts five framing tokens and omits LF; \`countText("\\n")\` independently returns 1; production exposes no token-ID array.

**Not proven:** which exact chunks and algorithmic differences create +3/+7; the independent contribution of priority, whole-fragment lookup and segmentation.

## Chunk diagnostic

\`Tokenizer_Lab/analyze_production_count_delta.py\` compares lab and production \`countText(chunk)\` locally for line-level and lexical chunks, printing the first positive delta and surrounding context. It does not call Ollama, generate tokens, change num_ctx, or write production source. Chunk boundaries reset tokenization, so chunk-count sums need not equal whole-body counts: this is a localization aid, not additive proof.

## Why production was not changed

Structural differences are confirmed, but chunk evidence does not yet link a specific step to each excess token. A premature fix could hide +2/+7 and break 29/25/204/113 or 343/343. Next: user-run chunk diagnostic, then minimal regression fixtures. Production tokenizer unchanged; \`config/llm.json\` remains \`enabled: false\`.

## References

- \`src/llm/tokenizers/tekken-v13.js\`
- \`Tokenizer_Lab/tekken-bpe-lab.cjs\`
- \`Tokenizer_Lab/diagnose_production_prompt_delta.py\`
- \`docs/Ru/Tokenizer_Lab/Ru_STAGE2_SOURCE_FINDINGS.md\` / \`docs/En/Tokenizer_Lab/En_STAGE2_SOURCE_FINDINGS.md\`
- llama.cpp b10242: https://github.com/ggml-org/llama.cpp/blob/b10242/src/llama-vocab.cpp and https://github.com/ggml-org/llama.cpp/blob/b10242/src/unicode.cpp
