# KnowledgeEngine and KnowledgeContextBuilder

### Purpose
The `src/knowledge/` directory contains components for analysing memory records and building bounded context.

### KnowledgeEngine — `knowledge-engine.js`
Receives a query and uses MemoryStore to find relevant records and relations. It distinguishes confirmed, unverified, and rejected information. Analysis does not create new facts, automatically confirm records, or modify memory.

### KnowledgeContextBuilder — `knowledge-context-builder.js`
Transforms an analysis result into structured context for a downstream consumer, such as a future LLM request. It validates record and relation structure, preserves sources and confidence, surfaces contradictions, and limits output size. When the limit is reached, some data may be omitted; the result is not guaranteed to represent the entire store.

Helper serialization uses a stable representation of JSON-compatible data. Circular references are not supported and must be rejected at the input boundary.

### MemoryRecallEngine
The separate `memory-recall-engine.js` performs bounded, read-only lexical retrieval over memory. It does not use embeddings, call an LLM, or modify records. See `MemoryRecall_info.md`.

### Data flow and limitations
MemoryStore supplies records and relations; KnowledgeEngine analyses them; KnowledgeContextBuilder creates bounded context. Context construction is not truth verification, action authorization, or an instruction to a model. Source and confidence metadata must remain available to downstream consumers.
