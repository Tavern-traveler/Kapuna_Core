# Kapuna_Core

[🇷🇺 Русский](README.md) | [🇬🇧 English](README.en.md)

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
- The current [main branch](https://github.com/Tavern-traveler/Kapuna_Core/tree/main) contains the documentation reconciliation. The unchanged runtime/source/test baseline `ff718147f4c3ed909dc1562c19133a7e0d12c94c` passed GitHub Actions [Tests #421](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51108178925): **657/657 on Windows and 657/657 on Ubuntu**, with zero failures and skips. The subsequent changes in this pass are documentation-only. Current main HEAD: `922b9caad7090689affc649bf0f3e1d0438c8ff3`. GitHub Actions [Tests #424](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51110069418) ran against this exact main commit and completed successfully: **657/657 tests on Windows and 657/657 on Ubuntu**, with zero failures and zero skips. This exact-head CI run includes the documentation-only updates; the separately identified runtime/source/test baseline remains `ff718147f4c3ed909dc1562c19133a7e0d12c94c`.

**A local Ollama profile has been used for user tests.** `ministral-3:3b` is selected for the next diagnostic stage, with Qwen3 retained as a fallback. The user directly tested Russian prompts, structured tool calls, and a manual round trip through Ollama; these direct tests do not amount to a live test of the Kapuna_Core application adapter, and real LLM integration remains deferred. The experimental `config/llm.ollama.json` is selected explicitly; the standard `config/llm.json` remains disabled. The `статус` command reports configuration and adapter capability, but does not probe a live connection or prove model-specific tool support.

## Free software and licence

Kapuna_Core is distributed under the [Apache License 2.0](LICENSE.txt). You may use, self-host, inspect, modify, and redistribute the core at no charge, subject to the licence terms and required notices. Using the project does not require a paid subscription, mandatory cloud account, or feature-unlock purchase.

Third-party models, APIs, hosting, compute resources, and optional services may have their own licences, restrictions, and costs. They are not mandatory parts of Kapuna_Core. Before enabling a provider, users must be told what data is sent and to whom.

Authorship and notices are described in [NOTICE.md](NOTICE.md). See [PUBLIC_PROJECT_POLICY.md](PUBLIC_PROJECT_POLICY.md) for the project's free-use, privacy, and third-party component principles.

## Getting started

See the [beginner setup guide](GETTING_STARTED.md) for requirements, dependency installation, test execution, and a safe first start.

## Safety and community

- [Safety notes](SAFETY.md)
- [Community code of conduct](CODE_OF_CONDUCT.md)
- [Contribution guide](CONTRIBUTING.md)
- [Security policy and vulnerability reporting](SECURITY.md)
- [Configuration and secret handling](config/README.md)
- [Contributor process and DCO](CONTRIBUTOR_DCO_RU_EN.md)
- [Young contributors policy](MINOR_CONTRIBUTORS_POLICY_RU_EN.md)

The project is still experimental and **is not intended for independent use by children**. This limitation concerns use of the assistant itself, not the value of young contributors: participation by minors in development is covered by the separate [Young Contributors Policy](MINOR_CONTRIBUTORS_POLICY_RU_EN.md) and the platform's rules.

The project is experimental and **not intended for independent use by children**. No child mode is implemented or separately safety-evaluated. Participation by minors in development is governed by a separate policy. Older adults and veterans are intended audiences for future accessible modes, but dedicated interfaces have not been implemented or evaluated with users. The assistant is not a substitute for medical, legal, financial, emergency, or other professional support.

## Documentation

- [Preparation status update](PREPARATION_STATUS_UPDATE_RU_EN.md)
- [Repository file index (RU/EN)](REPOSITORY_FILE_INDEX_RU_EN.md)
- [LLM provider and model compatibility (RU/EN)](LLM_PROVIDER_MATRIX_RU_EN.md)
- [Native tool-calling and CLI approval integration (RU/EN)](TOOL_CALLING_INTEGRATION_RU_EN.md)
- [Vision and desktop viewing (RU)](VISION_DESKTOP_GUIDE_RU.md)
- [Ollama and GGUF import guide (RU/EN)](LLM_OLLAMA_SETUP_RU_EN.md)
- [Bilingual documentation standard](DOCUMENTATION_STANDARD.md)
- [Public project policy](PUBLIC_PROJECT_POLICY.md)
- [Public release checklist](PUBLIC_RELEASE_CHECKLIST.md)
- [Accessibility and assistive use](ACCESSIBILITY_AND_ASSISTIVE_USE.md)
- [Assistant behaviour guidelines](ASSISTANT_BEHAVIOUR_GUIDELINES.md)
- [Preparation changelog](CHANGELOG_PREP.en.md) / [Русская версия](CHANGELOG_PREP.md)
- [Development roadmap](PROJECT_ROADMAP.md)
- [Checkpoint manifest](CHECKPOINT_MANIFEST.md)
- [LLM boundary readiness report](LLM_READINESS_REPORT.en.md) / [Русская версия](LLM_READINESS_REPORT.md)
- [Guide to adding an LLM provider](LLM_PROVIDER_GUIDE.md) / [Русская версия](LLM_PROVIDER_GUIDE.ru.md)
- [Release process](RELEASING.md)
- [Apache License 2.0](LICENSE.txt)
- [Licence guide](LICENSE_GUIDE.md)
- [Third-party notices](THIRD_PARTY_NOTICES.md)
- [Attribution notice](NOTICE.md)
- [Licensing policy](LICENSING_POLICY_RU_EN.md)
- [Third-party materials policy](THIRD_PARTY_MATERIALS_POLICY_RU_EN.md)
- [Release and security process](RELEASE_AND_SECURITY_PROCESS_RU_EN.md)
- [FOC × THHO community charter](02_COMMUNITY_CHARTER_RU_EN.md)
- [Names and identity policy](03_NAME_BRAND_POLICY_RU_EN.md)
- [FOC × THHO background and philosophy](FOC_THHO_OVERVIEW_RU_EN.md)

## Related project

[Mukku_Core — core of Mikki Khitory](https://github.com/Tavern-traveler/Mukku_Core)
