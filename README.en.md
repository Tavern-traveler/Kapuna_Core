# Kapuna_Core

[🇷🇺 Русский](README.md) | [🇬🇧 English](README.en.md)

**Kapuna_Core** is the independent core of the personal AI assistant **Karina Hitori**.

The project is developed separately from [Mukku_Core](https://github.com/Tavern-traveler/Mukku_Core). The two projects keep their code, configuration, memory, documentation, and change history separate.

## About

The goal is to provide a modular personal-assistant foundation with controlled action execution, verifiable memory, a knowledge system, and a provider-independent interface for future LLM integrations.

The core must remain functional independently of the selected language model. A provider does not receive direct access to memory, permissions, or internal actions.

## Current status

- Core application components, commands, and actions are implemented.
- MemoryStore v4 supports verifiable history, baseline state, legacy-format compatibility, and protection against silent overwrites by competing processes. A separate WorkingMemoryStore keeps short-term tasks/promises/reminders with expiry, hash-chained history, and no direct model write access.
- KnowledgeEngine and KnowledgeContextBuilder prepare context while distinguishing confirmed and unverified information, preserving sources and contradictions.
- ActionRegistry and PermissionManager control action execution and permissions.
- Provider-independent LLM boundary v1 and a local mock adapter are implemented. A safe text-only `llmConversationSession` and CLI command `диалог` are available; history stays in process memory, no tools are declared, and the session has no access to core memory or actions. Use `диалог очистить` to clear the session.
- Tool-proposal validation, the CLI approval gate, and trusted orchestration are connected. `инструменты <message>` uses a fixed read-only allowlist; model tool calls become proposals and are never executed automatically. Approval requires a separate explicit user command.
- A lexical MemoryRecallEngine, informed by the Kuni/Mara research, returns explained candidates, excludes rejected records, and never mutates memory.
- Full test suite in the verified working copy: **519/519 passed**.

**No real LLM provider is connected yet.** Integration is disabled by default in `config/llm.json`. The opt-in `npm run start:mock` profile is available for local Mock testing; ordinary `npm start` remains disabled. No network calls or API keys have been added.

## Architecture principles

- **Project isolation** — Kapuna_Core evolves independently from Mukku_Core.
- **Provider independence** — memory, knowledge, actions, and security do not depend on a specific LLM.
- **Verifiability** — changes are accompanied by tests.
- **Security** — action permissions and data access are explicit and controlled.
- **Data preservation** — original user data is not rewritten without a verified backup and a separate decision.
- **Incremental development** — components are added only after their purpose, dependencies, and risks have been reviewed.
- **Honest documentation** — only verified capabilities are described as implemented.

## Documentation

- [Development roadmap](PROJECT_ROADMAP.md)
- [Checkpoint manifest](CHECKPOINT_MANIFEST.md)
- [LLM boundary readiness report](LLM_READINESS_REPORT.md)
- [Guide to adding an LLM provider](LLM_PROVIDER_GUIDE.md)
- [Donor architecture comparison](research/donors/Donor_Comparison.md)
- [Reusable architecture ideas](research/donors/Reusable_Architecture_Ideas.md)
- [Kuni/Mara architecture audit](research/donors/Kuni/Kuni_Architecture_Audit.md)
- [Release process](RELEASING.md)
- [Apache License 2.0](LICENSE.txt)
- [Attribution notice](NOTICE.md)
- [Security policy](SECURITY.md)

## Related project

[Mukku_Core — core of Mikki Khitory](https://github.com/Tavern-traveler/Mukku_Core)

## Languages

- [Русский README](README.md)
- [English README](README.en.md)

## Configuration and secrets

See [configuration and secret-handling policy](config/README.md). Never commit provider credentials or local runtime state.
