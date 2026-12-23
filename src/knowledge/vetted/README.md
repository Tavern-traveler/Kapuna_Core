# Vetted knowledge module — skeleton only

This directory contains an offline, read-only loader and bounded lexical retrieval for a future human-curated knowledge collection.

## Safety status

- The only bundled record is PLACEHOLDER.json. It is not first-aid guidance and must never be used for a medical or emergency decision.
- No medical, survival, treatment, dosage, or rescue instructions are included.
- A successful search only means that a record matched text. It does not mean that the record is verified, current, licensed, jurisdiction-appropriate, or safe to follow.
- Placeholder records are explicitly marked in retrieval results and are not usable guidance.
- This module is separate from MemoryStore and has no write API, network client, automatic update, action, or command.

## Human-curation gate

Before adding any real record, a human curator must verify source authenticity, publisher, publication date, exact licence and reuse compatibility, notices, jurisdiction, applicable emergency number, and current validity. Record who performed the review and when. If licensing or provenance is unclear, do not include the material.

Do not copy or redistribute WHO, Red Cross, EMERCOM, or other third-party content until its exact licence and project compatibility have been reviewed under docs/Ru/Ru_THIRD_PARTY_MATERIALS_POLICY.md. A source URL alone is not permission to copy content.

## Record format

Each .json, .yaml, or .yml file contains one record with exactly these fields: id, topic, title, content, source, jurisdiction, emergencyNumber, disclaimer, verifiedBy, verifiedAt. The source object contains exactly title, publisher, date, url, and license.

Unknown fields, missing required fields, invalid dates, non-HTTPS source URLs, and duplicate IDs are rejected. The YAML reader intentionally accepts only a small safe subset: nested mappings and string scalars; aliases, tags, sequences, and custom YAML types are rejected.

The literal PLACEHOLDER — marker is reserved for unreviewed fixtures. Placeholder date/verification values are accepted only to make the fixture loadable; they do not represent a source date or human review.

## Retrieval

loadVettedKnowledge() reads local files only. retrieveVettedKnowledge(records, { query, topic, limit }) performs lexical matching, with a maximum result limit of 10. It returns matching records, source metadata, and explicit metadata that the result is untrusted context. Empty or unmatched queries return no records.

No embeddings, internet access, automatic refresh, full first-aid coverage, or runtime integration is implemented. The system prompt is only a model instruction; it is not a technical guarantee that a model will obey it. Real LLM integration remains disabled.
