# Анализ расхождения production countText() — read-only

**Дата:** 23.12.2026. **База:** GitHub main \`ee750aa3c16569be9da94a97875f753d8586bbec\`. **Контроль:** Ollama 0.32.6, ministral-3:3b, llama.cpp b10242.

## Итог и уточнение breakdown

Lab token IDs совпали с активным Ollama runner: long System 204/204, multiline User 113/113. Production prompt counts — 206 (+2) и 120 (+7). Lab IDs — проверенный proxy для этих fixtures, не production IDs: production API предоставляет counts only.

**Исправление предыдущей интерпретации:** production \`countOllamaMinistral3Prompt()\` считает BOS \`<s>\` и четыре control tokens (SYSTEM open/close, INST open/close), то есть пять framing tokens. Метод не добавляет terminal LF. Следовательно, прежнее «lab framing 5 / production framing 4» неверно: −1 относится к terminal LF, отсутствующему в production prompt assembly, а не к special framing. Отдельный \`countText("\\n")\` возвращает 1, но этот отдельный вызов не включает LF в prompt total.

Известные body measurements: long System 188 lab / 191 production (+3), User 10/10; multiline System 13/14 (+1), User 94/101 (+7). Special framing — 5 в обеих схемах; отсутствующий production terminal LF даёт −1 относительно lab.

## Production implementation (read-only)

Источник: \`src/llm/tokenizers/tekken-v13.js\`, constructor, \`splitGpt2Custom\`, \`#countPiece\`, \`countText\`, \`#countRenderedText\`, \`countOllamaMinistral3Prompt\`.

- Production не исполняет \`data.config.pattern\`. Constructor задаёт staged default pipeline: Unicode punctuation/symbol regex \`/[\\p{P}$+<=>^~|]+/gu\`, затем \`/\\p{N}+/gu\`, затем ASCII digit triplets \`/[0-9]{3}/gu\`.
- Между стадиями применяется \`splitGpt2Custom()\`: \`Array.from\` code points, JS Unicode property escapes для Letter/Number/White_Space, contraction suffix handling и custom GPT-2 whitespace/non-word grouping.
- Вход проходит UTF-8 round-trip через Buffer; pieces обязаны losslessly reassemble. BPE выполняется отдельно на каждом piece, не пересекая границы pre-tokenizer.
- \`#ranks\` — raw token bytes → обычный vocabulary rank. \`#countPiece()\` начинает с отдельных UTF-8 bytes; heap выбирает пару по rank объединённого byte string, затем по левому индексу; stale candidates отбрасываются по alive/link/generation.
- В production нет whole-fragment vocabulary lookup перед byte-level BPE. Отдельная merge-table pair-priority map не загружается.
- \`#countRenderedText()\` распознаёт special spellings и считает каждое как один токен. Prompt assembly явно считает BOS + четыре управляющих special tokens, но terminal LF не добавляет.

## Lab reference differences

Источник: \`Tokenizer_Lab/tekken-bpe-lab.cjs\` и Stage 2 source findings.

- Lab строит pair (left bytes, right bytes) → исходный индекс записи merge table (269,443 records); heap priority — этот индекс, не vocabulary rank результирующего token.
- Lab \`#encodePiece()\` сначала ищет целый pre-tokenized fragment в vocabulary и возвращает один ID при наличии; только затем запускает byte BPE.
- Обычный lab token ID = vocabulary rank + special-token offset 1,000. Offset меняет ID, не token count.
- \`tekken-bpe-lab.cjs\` применяет pinned \`TEKKEN_LLAMA_CPP_PATTERN\` через JavaScript RegExp. Отдельный native pre-tokenizer diagnostic path выполняет Unicode category collapse по pinned b10242 tables и platform C++ \`std::regex\`. Не смешивать: native harness — отдельная проверка pre-tokenizer semantics, не код production.
- Stage 2 findings фиксируют native harness 308/343 на корпусе; это не live-runner parity. Текущий lab ↔ live runner контроль дал 343/343, а два полных prompt fixtures — 204/204 и 113/113.

## Ranked candidate causes (hypotheses, not findings)

Ранжирование по близости к механизму count; причинность ещё не доказана.

1. **BPE priority source.** Код подтверждает: production uses vocabulary rank of merged token; lab uses merge-table pair index. Разный порядок слияний может менять конечное число токенов. Вклад в +3/+7 ещё не измерен по chunks.
2. **Missing whole-fragment lookup.** Lab checks complete fragment before byte BPE; production does not. Это может давать несколько токенов вместо одного для конкретного vocab fragment. Нужно показать на chunk.
3. **Pre-tokenizer boundaries.** Production staged default regex + custom JS splitter; lab pinned compatibility expression, отдельный native path — category collapse + C++ std::regex. Границы меняют область BPE. Особенно релевантно multiline, но конкретные production pieces пока не наблюдаются.
4. **Unicode/whitespace/punctuation grouping.** Newlines, list markers, Cyrillic, ё, em dash, euro and emoji — зоны для проверки, не доказательство ошибки сами по себе.
5. **Special-token accounting.** Не объясняет остаточный delta: framing count 5/5 подтверждён; −1 — отсутствующий terminal LF в production prompt assembly.

## Confirmed vs hypothesis

**Confirmed:** lab ↔ live runner exact IDs 204/204 и 113/113; production prompt counts 206 и 120; production staged pre-tokenizer, vocabulary-rank merge priority и отсутствие whole-fragment lookup видны в коде; prompt assembly считает пять framing tokens и не добавляет LF; \`countText("\\n")\` отдельно даёт 1; production не exposes token-ID array.

**Not proven:** какие конкретные chunks и алгоритмические различия создают +3/+7; независимый вклад priority, whole-fragment lookup и segmentation.

## Chunk diagnostic

\`Tokenizer_Lab/analyze_production_count_delta.py\` сравнивает lab и production \`countText(chunk)\` локально для line-level и lexical chunks, печатает первую positive delta и surrounding context. Он не вызывает Ollama, не генерирует, не меняет num_ctx и не пишет в production source. Chunk boundaries reset tokenization, поэтому сумма chunk counts не обязана равняться whole-body count: это localization aid, не additive proof.

## Почему production не менялся

Структурные различия подтверждены, но пока нет chunk evidence, связывающего конкретный шаг с каждым excess token. Преждевременный fix может скрыть +2/+7 и нарушить 29/25/204/113 или 343/343. Следующий шаг — пользовательский запуск chunk diagnostic, затем минимальные regression fixtures. Production tokenizer unchanged; \`config/llm.json\` остаётся \`enabled: false\`.

## References

- \`src/llm/tokenizers/tekken-v13.js\`
- \`Tokenizer_Lab/tekken-bpe-lab.cjs\`
- \`Tokenizer_Lab/diagnose_production_prompt_delta.py\`
- \`docs/Ru/Tokenizer_Lab/Ru_STAGE2_SOURCE_FINDINGS.md\` / \`docs/En/Tokenizer_Lab/En_STAGE2_SOURCE_FINDINGS.md\`
- llama.cpp b10242: https://github.com/ggml-org/llama.cpp/blob/b10242/src/llama-vocab.cpp and https://github.com/ggml-org/llama.cpp/blob/b10242/src/unicode.cpp
