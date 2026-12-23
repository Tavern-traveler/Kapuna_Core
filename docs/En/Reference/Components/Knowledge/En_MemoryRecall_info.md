# MemoryRecallEngine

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
