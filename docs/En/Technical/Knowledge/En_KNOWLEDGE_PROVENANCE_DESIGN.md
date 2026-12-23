# Architecture Decision Record: Knowledge Provenance and Citations

[Русская версия](../../../Ru/Technical/Knowledge/Ru_KNOWLEDGE_PROVENANCE_DESIGN.md)

- **Status:** accepted as a design decision; runtime implementation is outside this stage.
- **Date:** 2026-12-23.
- **Scope:** current MemoryStore v4, KnowledgeEngine, KnowledgeContextBuilder, and preparation for future external-knowledge retrieval.

## 1. Context and current state

### Record provenance

MemoryStore v4 stores a required `source` field as a non-empty string. Existing validation does not require a bibliographic template: the string may describe a user message, a manual note, a file, or an external source. A newly added entry receives `confidence: unverified`; its status changes only through separate confirmation or rejection operations.

KnowledgeEngine distinguishes `confirmed`, `unverified`, and `rejected`. KnowledgeContextBuilder preserves entry and relation sources in the `sources` array, removes duplicates, and carries confidence values forward. Rejected information does not become confirmed knowledge. When no suitable confirmed or unverified records exist, the context contains an `unknown` item with the original query and the reason no match was found.

MemoryRecallEngine performs bounded lexical retrieval. It may score matches in source text, but it does not verify publication authenticity, evidence quality, licensing, or the freshness of external material.

### Temporal validity

The `createdAt` and `updatedAt` fields describe the lifecycle of the MemoryStore record itself. They do not represent an external source's publication date, edition, effective date, or review date.

The current MemoryStore entry schema has no separate fields for an external material's publication/edition date, effective period, expiry, or next review. Therefore, a knowledge item's validity period cannot be inferred automatically from `createdAt` or `updatedAt`.

### Trust metadata

`confidence` describes the state of a particular memory record within the existing confirmation process. It is not a publisher rating and does not prove that an external document was independently reviewed. A value of `confirmed` does not by itself establish URL authenticity, authoritativeness, research quality, or current applicability.

The Third-Party Materials Policy separately requires review of origin and authenticity, licence, compatibility, notices, safety, privacy, and scope. Those checks must not be replaced by the `confidence` field.

## 2. Decision

### Do not change the MemoryStore v4 schema

For this stage:
- keep the MemoryStore v4 format and hash chain unchanged;
- keep the existing `confidence` type and values unchanged;
- keep `source` as a free-form non-empty string;
- do not add publication-date, validity, review, publisher-rating, or external-source-verification fields;
- do not add a parser that forces `source` into a new format.

The existing string validation remains in force: empty values are rejected and surrounding whitespace is normalized. This is not bibliographic validation.

### Recommended external-source string

For external materials, use this readable string convention where the information is available:

`"Title — Author/Publisher, YYYY-MM-DD, URL"`

Include a publication or edition date only when it is known. Do not invent an unknown date, author, publisher, or URL. When detailed bibliographic information is unavailable, a short truthful source label remains acceptable, for example `"Personal note"` or `"User-provided document"`.

This is documentation and manual-entry guidance, not a required schema format. MemoryStore does not validate URL correctness, publication existence, or the truth of the material's contents.

### Keep three independent questions separate

1. **Provenance:** where the material came from and whether its author/publisher can be identified.
2. **Record confidence:** whether the record itself has been confirmed under the existing MemoryStore process.
3. **Temporal applicability:** whether the source applies to the required version, date, region, and conditions.

None of these questions is automatically resolved merely because the `source` string is populated or `confidence` is `confirmed`.

## 3. Future citation model

For a future medical and survival retrieval module, context must provide the model with the available `sources` alongside the relevant statements. When an answer relies on retrieved knowledge, the model must cite the corresponding sources near those claims and use only sources actually present in the supplied context.

The model must not:
- invent publications, authors, dates, URLs, or quotations;
- present a user note as an independently reviewed publication;
- conceal contradictions or uncertainty;
- treat a lack of matches as proof that no such information exists.

If no suitable source is available, the answer must say that no supported information was found in the available context. If a source string is incomplete, cite only the information that is known and do not fill gaps with guesses.

For medical and emergency topics, the answer must clearly state that assistant-provided information does not replace a doctor, medical care, rescue services, or official emergency instructions. In immediate danger, the user must contact local official emergency services. The assistant may explain material and help locate competent support, but must not impersonate a clinician or rescuer or become the sole basis for a critical decision.

These requirements describe future answer policy. This stage does not change the system prompt, LLM client, orchestrator, or runtime citation behaviour.

## 4. Boundaries and deferred work

This stage does not implement:
- embeddings or semantic vector search;
- external retrieval or material downloads;
- an internet adapter or network requests;
- a separate knowledge-base module/store;
- automatic validation of URLs, publishers, licences, or freshness;
- new MemoryStore fields or a schema migration;
- runtime enforcement of model citations.

A future external knowledge base must be a separate opt-in module with its own review of provenance, licences, versions, freshness, privacy, and usage restrictions. External material must be treated as untrusted context until it passes the applicable review.

Real LLM integration through the application remains disabled by default. Production prompt-counter calibration remains open: the known +2 and +7 differences are not resolved by this document.

## 5. Related documents and implementation

- `src/memory/memory-store.js` — MemoryStore v4 schema and validation.
- `src/knowledge/knowledge-engine.js` — record and relation analysis.
- `src/knowledge/knowledge-context-builder.js` — bounded context, `sources`, and `unknown`.
- `src/knowledge/memory-recall-engine.js` — lexical memory retrieval.
- [MemoryStore guide](../../Reference/Components/Memory/En_memory-store_info.md).
- [KnowledgeEngine and KnowledgeContextBuilder guide](../../Reference/Components/Knowledge/En_Knowled_info.md).
- [MemoryRecallEngine guide](../../Reference/Components/Knowledge/En_MemoryRecall_info.md).
- [Third-Party Materials Policy](../../En_THIRD_PARTY_MATERIALS_POLICY.md).
- [Assistant Behaviour Guidelines](../../Policies/En_ASSISTANT_BEHAVIOUR_GUIDELINES.md).
- [Accessibility and Assistive Use](../../Guides/En_ACCESSIBILITY_AND_ASSISTIVE_USE.md).
- [Development Roadmap](../../../../PROJECT_ROADMAP.md).

---
**Decision:** provenance is documented as source-string metadata; temporal validity and external trust are recognized as separate gaps. MemoryStore v4 and runtime behaviour remain unchanged.
