# MemoryRecallEngine — безопасный подбор воспоминаний / Safe Memory Retrieval

Implementation file / Файл реализации: `src/knowledge/memory-recall-engine.js`.

## Русский

### Назначение

MemoryRecallEngine независимо от LLM подбирает кандидатов из MemoryStore по словам запроса. Механизм разработан для Karina Core с учётом её схемы памяти и правил достоверности.

### Алгоритм

- Загружает только записи со статусами `confirmed` и `unverified`.
- Никогда не запрашивает записи со статусом `rejected`.
- Нормализует текст Unicode NFKC, приводит к нижнему регистру и выделяет слова.
- Убирает небольшой набор часто встречающихся русских и английских стоп-слов.
- Оценивает совпадение по точной фразе, совпадающим словам в содержимом, совпадению в источнике и небольшой поправке на свежесть.
- При равном результате предпочитает подтверждённую запись; неподтверждённая остаётся явно помеченной.
- Возвращает причины совпадения, источник, confidence и даты исходной записи.
- По умолчанию возвращает до 10 кандидатов; максимум — 50.

### Безопасность и ограничения

- Только чтение: записи и история MemoryStore не изменяются.
- Результат — кандидаты для возможного контекста, а не новые факты и не автоматическое подтверждение.
- Это лексический поиск, а не семантический поиск. Он не использует embeddings, сеть или LLM.
- Подстроковые совпадения не применяются: сравниваются нормализованные токены.
- Будущий семантический поиск должен фиксировать модель, версию и размерность embedding; смешивание векторов разных моделей запрещено.
- Действие `memory.recall` защищено разрешением `memory.read`.

### Результат

`recall(query, { limit })` возвращает `query`, `matches`, `summary` и `metadata`. Каждый match содержит неизменяемый снимок `entry`, числовой `score`, `matchedTerms`, `sourceTerms`, объяснение `reason` и `ageDays`.

## English

### Purpose

MemoryRecallEngine retrieves candidate records from MemoryStore by matching words in a query, independently of any LLM. This bounded retrieval component was designed for Karina Core and follows its own memory schema and confidence rules.

### Algorithm

- Loads only records with `confirmed` or `unverified` confidence.
- Never requests records marked `rejected`.
- Normalizes text using Unicode NFKC, converts it to lowercase, and extracts tokens.
- Removes a small set of common Russian and English stop words.
- Scores matches using exact phrases, matching words in content, source-term matches, and a small recency adjustment.
- When scores are equal, prefers a confirmed record; unverified records remain explicitly marked.
- Returns match reasons, source, confidence, and the original record dates.
- Returns up to 10 candidates by default, with a maximum of 50.

### Safety and limitations

- Read-only: MemoryStore records and history are not modified.
- Results are candidates for possible context, not new facts and not automatic confirmations.
- This is lexical retrieval, not semantic search. It does not use embeddings, network access, or an LLM.
- Substring matching is not used; normalized tokens are compared.
- Any future semantic search must pin the embedding model, version, and dimensions; vectors from different models must not be mixed.
- The `memory.recall` action is protected by the `memory.read` permission.

### Result

`recall(query, { limit })` returns `query`, `matches`, `summary`, and `metadata`. Each match contains an immutable `entry` snapshot, numeric `score`, `matchedTerms`, `sourceTerms`, an explanatory `reason`, and `ageDays`.
