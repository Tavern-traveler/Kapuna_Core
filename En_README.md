# Kapuna_Core

[🇷🇺 Русский](README.md) | [🇬🇧 English](En_README.md)

**Kapuna_Core** is the independent experimental core of the personal AI assistant **Karina Hitori**.

The project is developed separately from [Mukku_Core](https://github.com/Tavern-traveler/Mukku_Core). The two projects keep their code, configuration, memory, documentation, and change history separate.

## About

The goal is to provide a modular personal-assistant foundation with controlled action execution, verifiable memory, a knowledge system, and a provider-independent interface for future LLM integrations.

The core must remain functional independently of the selected language model. A provider does not receive direct access to memory, permissions, or internal actions.

## Current status

- Core application components, commands, and actions are implemented.
- MemoryStore v4 supports verifiable history, baseline state, legacy-format compatibility, and protection against silent overwrites by competing processes. WorkingMemoryStore separately stores short-term tasks, promises, and reminders.
- KnowledgeEngine and KnowledgeContextBuilder prepare context while distinguishing confirmed and unverified information, preserving sources and contradictions.
- ActionRegistry and PermissionManager control action execution; a permission catalogue restricts valid permission identifiers.
- A provider-independent LLM boundary, local Mock adapter, Ollama adapter, and OpenAI-compatible adapter are implemented. Both network adapters transport native tool calls when the selected model/server supports them; every call is validated and requires explicit CLI approval.
- Model requests include trusted configured provider/model-tag metadata; developer and architecture are not inferred from the adapter name.
- All adapters register without network access. The standard `config/llm.json` keeps LLM and real providers disabled. An independent Vision service is implemented with a local Ollama image adapter and one-shot Windows desktop capture; any active conversational LLM can consume its visual analysis as untrusted ephemeral context. `ContextManager` is connected to ordinary dialogue and the tool-request path. A Tekken v13 tokenizer counter is available for diagnostic preflight. The separate lab implementation passed 343/343 exact token-ID comparisons against the active Ollama 0.32.6 runner on the tested corpus; the production prompt counter still differs by +2 for long System and +7 for multi-line User inputs. Universal prompt/template parity is not claimed. Streaming and embeddings are not implemented; tool calling depends on the selected model and server.
- Model tool calls are validated and remain proposals. A separate explicit user approval is required before execution.
- Stage 1 (identity, application lifecycle, and security foundation) is complete for the current implementation scope. Its code/test commit `48cec0783b1769e3581d14b4b9b8a80135c44cd1` passed GitHub Actions Tests #438: **660/660 on Windows and 660/660 on Ubuntu**, 0 failures and 0 skips. The checks cover logger.flush() as part of application shutdown and controlled MemoryStore recovery after interruption before rename. Stale/unknown locks remain fail-closed and are not automatically deleted.
- The latest full code/test CI at HEAD `f31550939e86cd0f1acc44930dd7371310554212` passed GitHub Actions [Tests #51281262972](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51281262972): **671/671 on Windows and 671/671 on Ubuntu**, 0 failures and 0 skips; Tekken token-ID parity was **343/343** on both platforms. This is hosted CI, not validation of the user's actual storage volume.
- Stage 2 remains in progress until `npm run memory:windows:verify` is run on the target Windows volume and final CI is completed after documentation changes.

**A local Ollama profile has been used for user tests.** `ministral-3:3b` is selected for the next diagnostic stage, with Qwen3 retained as a fallback. The user directly tested Russian prompts, structured tool calls, and a manual round trip through Ollama; these direct tests do not amount to a live test of the Kapuna_Core application adapter, and real LLM integration remains deferred. The experimental `config/llm.ollama.json` is selected explicitly; the standard `config/llm.json` remains disabled. The `статус` command reports configuration and adapter capability, but does not probe a live connection or prove model-specific tool support.

## Free software and licence

Kapuna_Core is distributed under the [Apache License 2.0](LICENSE.txt). You may use, self-host, inspect, modify, and redistribute the core at no charge, subject to the licence terms and required notices. Using the project does not require a paid subscription, mandatory cloud account, or feature-unlock purchase.

Third-party models, APIs, hosting, compute resources, and optional services may have their own licences, restrictions, and costs. They are not mandatory parts of Kapuna_Core. Before enabling a provider, users must be told what data is sent and to whom.

Authorship and notices are described in [NOTICE.md](NOTICE.md). See [PUBLIC_PROJECT_POLICY.md](docs/En/Policies/En_PUBLIC_PROJECT_POLICY.md) for the project's free-use, privacy, and third-party component principles.

## Getting started

See the [beginner setup guide](docs/En/Guides/En_GETTING_STARTED.md) for requirements, dependency installation, test execution, and a safe first start.

## Safety and community

- [Safety notes](SAFETY.md)
- [Community code of conduct](docs/En/Policies/En_CODE_OF_CONDUCT.md)
- [Contribution guide](docs/En/Policies/En_CONTRIBUTING.md)
- [Security policy and vulnerability reporting](SECURITY.md)
- [Configuration and secret handling](docs/En/Reference/Configuration/En_README.md)
- [Contributor process and DCO](docs/En/En_CONTRIBUTOR_DCO.md)
- [Young contributors policy](docs/En/En_MINOR_CONTRIBUTORS_POLICY.md)

The project is still experimental and **is not intended for independent use by children**. This limitation concerns use of the assistant itself, not the value of young contributors: participation by minors in development is covered by the separate [Young Contributors Policy](docs/En/En_MINOR_CONTRIBUTORS_POLICY.md) and the platform's rules.

The project is experimental and **not intended for independent use by children**. No child mode is implemented or separately safety-evaluated. Participation by minors in development is governed by a separate policy. Older adults and veterans are intended audiences for future accessible modes, but dedicated interfaces have not been implemented or evaluated with users. The assistant is not a substitute for medical, legal, financial, emergency, or other professional support.

## Documentation

### English version

- [Complete documentation index](docs/En/En_REPOSITORY_FILE_INDEX.md)
- [Getting started](docs/En/Guides/En_GETTING_STARTED.md)
- [Accessibility and assistive use](docs/En/Guides/En_ACCESSIBILITY_AND_ASSISTIVE_USE.md)
- [Project policies and community rules](docs/En/Policies/En_PUBLIC_PROJECT_POLICY.md)
- [Assistant behaviour guidelines](docs/En/Policies/En_ASSISTANT_BEHAVIOUR_GUIDELINES.md)
- [Documentation standard](docs/En/Policies/En_DOCUMENTATION_STANDARD.md)
- [Configuration references](docs/En/Reference/Configuration/En_README.md)
- [Architecture and component references](docs/En/Reference/Architecture/En_index_info.md)
- [Persistent memory reference](docs/En/Reference/Components/Memory/En_memory-store_info.md)
- [Short-term working memory reference](docs/En/Reference/Components/Memory/En_WorkingMemoryStore_info.md)
- [Memory backup, restore, and migration guide](docs/En/Guides/En_MEMORY_BACKUP_RESTORE.md)
- [Stage 2 — MemoryStore progress](docs/En/Technical/Memory/En_STAGE2_MEMORY_PROGRESS.md)
- [Tokenizer Lab calibration log](docs/En/Tokenizer_Lab/En_CALIBRATION_LOG.md)
- [Tokenizer Lab source findings](docs/En/Tokenizer_Lab/En_STAGE2_SOURCE_FINDINGS.md)

### Русская версия

См. [указатель документации на русском языке](docs/Ru/Ru_REPOSITORY_FILE_INDEX.md).

## Related project

[Mukku_Core — core of Mikki Khitory](https://github.com/Tavern-traveler/Mukku_Core)
