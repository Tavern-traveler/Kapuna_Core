# Vetted knowledge module guide

### Purpose and boundaries

The `src/knowledge/vetted/` directory contains a separate read-only module for loading local curated records and performing bounded lexical retrieval. It is isolated from MemoryStore: it neither reads nor modifies user memory, exposes no write API, actions, or commands, and is not yet connected to runtime context.

### Safety status

- The bundle contains only `PLACEHOLDER.json`. It is not first-aid guidance and must never be used for medical or emergency decisions.
- No real medical, treatment, dosage, rescue instructions, or recommendations are included.
- A successful search means only that text matched. It does not establish that a record is reviewed, current, licensed, jurisdiction-appropriate, or safe to use.
- Records marked PLACEHOLDER are explicitly identified in results and are not usable guidance.
- The module uses no network, automatic updates, embeddings, MemoryStore, or external services.

### Mandatory human curation and licensing

Before adding any real record, a human curator must verify source authenticity, publisher, publication date, exact licence and reuse compatibility, required notices, jurisdiction, applicable emergency number, and current validity. The record must identify who reviewed it and when. If licensing or provenance is unclear, the material must not be included.

Do not copy or redistribute WHO, Red Cross, EMERCOM, or other third-party content until its exact licence and project compatibility have been reviewed under the [Third-Party Materials Policy](../../../En_THIRD_PARTY_MATERIALS_POLICY.md). A source URL alone is not permission to copy content.

### Record format

Each `.json`, `.yaml`, or `.yml` file contains one record with exactly these fields: `id`, `topic`, `title`, `content`, `source`, `jurisdiction`, `emergencyNumber`, `disclaimer`, `verifiedBy`, and `verifiedAt`. The `source` object contains exactly `title`, `publisher`, `date`, `url`, and `license`.

Unknown fields, missing required fields, invalid dates, non-HTTPS source URLs, and duplicate IDs are rejected. The YAML reader intentionally accepts only a safe subset: nested mappings and string scalars; aliases, tags, sequences, and custom YAML types are rejected.

The literal `PLACEHOLDER —` marker is reserved for unreviewed test records. Placeholder date and verification values are accepted only to load the fixture; they do not represent a source publication date or evidence of human review.

### Retrieval and context

`loadVettedKnowledge()` reads local files only. `retrieveVettedKnowledge(records, { query, topic, limit })` performs lexical matching, with a maximum result limit of 10. The result contains matching records, source metadata, and an explicit marker that the context is untrusted. Empty or unmatched queries return an empty result.

Any future consumer must treat the result as untrusted context, use only an applicable reviewed record, cite its exact source, and include its disclaimer. An emergency number applies only within the jurisdiction specified by that record. If no applicable record exists, the answer must fail closed rather than guess.

The system-prompt instruction is only a model instruction, not a technical guarantee of compliance. This module does not make the assistant a functioning medical or rescue assistant and does not replace doctors, rescuers, or local emergency services.

### Not implemented and deferred

Embeddings, internet access, automatic updates, runtime retrieval integration, comprehensive first-aid coverage, and all real medical content are deferred. Content may be added only after human review of its source and licence.
