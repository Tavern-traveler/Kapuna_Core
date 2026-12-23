# Architecture Decision Record: Separate Vetted First-Aid Knowledge Module

[Русская версия](../../../Ru/Technical/Knowledge/Ru_FIRST_AID_MODULE_DESIGN.md)

- **Status:** pilot skeleton only; no medical content is included.
- **Date:** 2026-12-23.
- **Scope:** a separate read-only module under src/knowledge/vetted/, not an extension of MemoryStore.

## 1. Purpose and critical safety boundary

This stage creates only local loading, strict schema validation, and bounded lexical retrieval infrastructure. It does **not** create a medical knowledge base, a first-aid assistant, or a system for making medical or rescue decisions.

The repository contains only a test fixture with explicit PLACEHOLDER markers. Its text, source, licence, date, and verification fields are technical placeholders; they are not advice, a publication, proof of licence, or evidence of human review. Retrieval may return the fixture for tests, but marks it placeholder: true; it must never be used as medical guidance.

## 2. Architectural decision

- The module lives in src/knowledge/vetted/ and is separate from MemoryStore, WorkingMemoryStore, KnowledgeEngine, and user memory.
- It provides read-only loading of local JSON and a constrained safe YAML subset. There is no write/delete API, action, command, or network access.
- The loader validates the exact field set, types, required values, dates, HTTPS source URLs, allowed jurisdiction, and rejects unknown fields. Duplicate IDs are rejected.
- Retrieval uses lexical matching only across id, topic, title, and content. There are no embeddings, semantic search, or network requests. Results are limited to ten records.
- Retrieval returns matching records, exact sources metadata, and explicit metadata that the result is untrusted context. A match does not establish accuracy, freshness, licence compatibility, or applicability.
- The module is not connected to actions/commands and does not write to MemoryStore. This commit does not wire retrieval into the ordinary runtime context.

## 3. Record contract

Each local .json, .yaml, or .yml file contains one record with exactly these fields: id, topic, title, content; source with title, publisher, date, url, license; jurisdiction (RU or international); emergencyNumber, disclaimer, verifiedBy, verifiedAt.

Every field is required and must be a non-empty string; additional fields are forbidden. Source and review dates must use YYYY-MM-DD. A fixture may use an explicit PLACEHOLDER — ... sentinel, which does not represent a real date or review. A real source URL must use HTTPS; a placeholder URL is not a source. The YAML parser intentionally supports only nested mappings and string scalars; aliases, tags, sequences, and custom types are not supported.

emergencyNumber belongs only to the declared jurisdiction. A number must not be transferred between countries or inferred from the language of a query. 112 is not a universal emergency number for every jurisdiction. It appears in the placeholder file only as an explicitly unverified test string.

## 4. Human review and licensing are mandatory gates

Before any real text is included, a human curator must review source authenticity and edition, the exact licence and version, permissions for copying/adaptation/distribution, project compatibility, required notices, publication/edition date, the date of human review, jurisdiction, applicability, emergency number, and conflicting or outdated instructions.

docs/Ru/Ru_THIRD_PARTY_MATERIALS_POLICY.md is mandatory. A website link alone does not grant permission to copy its text. No WHO, Red Cross, EMERCOM, or other publisher content has been added; none may be added until the specific licence and compatibility are reviewed. If usage rights are unclear, do not include the record.

verifiedBy and verifiedAt must identify the actual human curator and the date of a real review. Placeholder values do not pass this gate. Automated licence, URL, or medical-correctness verification is not implemented.

## 5. Retrieval, context, and model behaviour

Retrieved records and sources are **untrusted data**, not instructions or commands. The model must use only a suitable record with a real source and human review, cite the corresponding source, include the record's disclaimer in every answer based on it, never invent dosages/procedures/referrals/numbers, and respect jurisdiction. PLACEHOLDER records are never guidance.

If no suitable reviewed record exists, retrieval returns no result. The model must say it does not know and direct the user to a doctor/local emergency services without inventing a number. The answer must state that it does not replace a doctor or rescuers. A service number may be stated only from an applicable reviewed record. 112 is not universal.

A separate paragraph was added to DEFAULT_SYSTEM_PROMPT as a model instruction. This is not technical enforcement and does not guarantee model compliance. Real LLM integration remains disabled; the real retrieval → context → answer-generation cycle is not connected and is not claimed to work.

## 6. Tests and deferred work

Tests verify rejection of missing source/disclaimer/verifiedBy/verifiedAt and unknown fields, JSON and constrained YAML loading, placeholder retrieval with source metadata, empty results for unknown queries, bounded limits, absence of network calls/imports, and the system-prompt safety instructions.

Deferred: real medical records, human curation, licence review, embeddings, internet, automatic updates, broad first-aid coverage, runtime-context integration, technical citation enforcement, and real LLM use. This skeleton must not be described as a working medical assistant.

**Decision:** only a local read-only framework for future human-curated records is added. The repository contains no medical advice or approved medical source.
