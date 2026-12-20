# Kapuna_Core

[🇷🇺 Русский](README.md) | [🇬🇧 English](README.en.md)

**Kapuna_Core** is the independent experimental core of the personal AI assistant **Karina Khitory**.

The project is developed separately from [Mukku_Core](https://github.com/Tavern-traveler/Mukku_Core). The two projects keep their code, configuration, memory, documentation, and change history separate.

## About

The goal is to provide a modular personal-assistant foundation with controlled action execution, verifiable memory, a knowledge system, and a provider-independent interface for future LLM integrations.

The core must remain functional independently of the selected language model. A provider does not receive direct access to memory, permissions, or internal actions.

## Current status

- Core application components, commands, and actions are implemented.
- MemoryStore v4 supports verifiable history, baseline state, legacy-format compatibility, and protection against silent overwrites by competing processes. WorkingMemoryStore separately stores short-term tasks, promises, and reminders.
- KnowledgeEngine and KnowledgeContextBuilder prepare context while distinguishing confirmed and unverified information, preserving sources and contradictions.
- ActionRegistry and PermissionManager control action execution; a permission catalogue restricts valid permission identifiers.
- Provider-independent LLM boundary v1, a local mock adapter, an Ollama adapter, and an OpenAI-compatible adapter are implemented. Ollama can select any installed compatible text model by tag; OpenAI-compatible supports compatible local and HTTPS endpoints.
- All adapters are registered without network access. LLM, Ollama, and OpenAI-compatible providers remain disabled in the default configuration; tool calling, streaming, and vision are not enabled.
- Model tool calls are validated and remain proposals. A separate explicit user approval is required before execution.
- GitHub Actions for published commit `469027f` completed successfully: **569/569 tests on Ubuntu and 569/569 on Windows**, with no failures or skipped tests ([CI run](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/50645138427)). This verifies that exact commit; subsequent documentation changes receive their own CI run.

**No real model has been connected or run through Kapuna_Core.** `config/llm.json` keeps the overall `enabled` flag false, both network providers disabled, and their model names unset. `npm run start:mock` starts the local Mock profile for testing; ordinary `npm start` leaves the LLM disabled.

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

The project is still experimental and **is not intended for independent use by children**. No dedicated child mode has been implemented or passed a separate age-appropriateness and safety review. This limitation concerns use of the assistant itself, not the value of young contributors: participation by minors in development is covered by the separate [Young Contributors Policy](MINOR_CONTRIBUTORS_POLICY_RU_EN.md) and the platform's rules.

Older adults, veterans, and beginners are among the intended audiences for future accessible modes, but no dedicated interface for them has been implemented or evaluated with users. The project must not be presented as a care solution or as a substitute for medical, financial, or other professional support.

## Documentation

- [Preparation status update](PREPARATION_STATUS_UPDATE_RU_EN.md)
- [Repository file index (RU/EN)](REPOSITORY_FILE_INDEX_RU_EN.md)
- [LLM provider and model compatibility (RU/EN)](LLM_PROVIDER_MATRIX_RU_EN.md)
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
