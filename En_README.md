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
- The last CI-verified documentation HEAD before this update `f5d3fc2f6bc2ab664c3d59814f8f4299a4209fe5` passed GitHub Actions [Tests #491](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51258238886): **664/664 on Windows and 664/664 on Ubuntu**, 0 failures and 0 skips. This is hosted CI, not a local PowerShell run.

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

### Russian documentation

- [CHANGELOG PREP](docs/Ru/CHANGELOG_PREP.md)
- [COMMANDS REFERENCE](docs/Ru/COMMANDS_REFERENCE.md)
- [COMMUNITY CHARTER](docs/Ru/COMMUNITY_CHARTER.md)
- [CONTEXT MANAGER](docs/Ru/CONTEXT_MANAGER.md)
- [CONTRIBUTOR DCO](docs/Ru/CONTRIBUTOR_DCO.md)
- [FOC THHO OVERVIEW](docs/Ru/FOC_THHO_OVERVIEW.md)
- [LICENSING POLICY](docs/Ru/LICENSING_POLICY.md)
- [LLM OLLAMA SETUP](docs/Ru/LLM_OLLAMA_SETUP.md)
- [LLM PROVIDER GUIDE](docs/Ru/LLM_PROVIDER_GUIDE.md)
- [LLM PROVIDER MATRIX](docs/Ru/LLM_PROVIDER_MATRIX.md)
- [LLM READINESS REPORT](docs/Ru/LLM_READINESS_REPORT.md)
- [MINOR CONTRIBUTORS POLICY](docs/Ru/MINOR_CONTRIBUTORS_POLICY.md)
- [NAME BRAND POLICY](docs/Ru/NAME_BRAND_POLICY.md)
- [PATCH README](docs/Ru/PATCH_README.md)
- [PREPARATION STATUS UPDATE](docs/Ru/PREPARATION_STATUS_UPDATE.md)
- [PROJECT STATUS](docs/Ru/PROJECT_STATUS.md)
- [RELEASE AND SECURITY PROCESS](docs/Ru/RELEASE_AND_SECURITY_PROCESS.md)
- [REPOSITORY AUDIT](docs/Ru/REPOSITORY_AUDIT.md)
- [REPOSITORY FILE INDEX](docs/Ru/REPOSITORY_FILE_INDEX.md)
- [THIRD PARTY MATERIALS POLICY](docs/Ru/THIRD_PARTY_MATERIALS_POLICY.md)
- [TOOL CALLING INTEGRATION](docs/Ru/TOOL_CALLING_INTEGRATION.md)
- [Tokenizer Lab/STAGE2 SOURCE FINDINGS](docs/Ru/Tokenizer_Lab/STAGE2_SOURCE_FINDINGS.md)
- [VISION DESKTOP GUIDE](docs/Ru/VISION_DESKTOP_GUIDE.md)

### English documentation

- [CHANGELOG PREP](docs/En/CHANGELOG_PREP.md)
- [COMMANDS REFERENCE](docs/En/COMMANDS_REFERENCE.md)
- [COMMUNITY CHARTER](docs/En/COMMUNITY_CHARTER.md)
- [CONTEXT MANAGER](docs/En/CONTEXT_MANAGER.md)
- [CONTRIBUTOR DCO](docs/En/CONTRIBUTOR_DCO.md)
- [FOC THHO OVERVIEW](docs/En/FOC_THHO_OVERVIEW.md)
- [LICENSING POLICY](docs/En/LICENSING_POLICY.md)
- [LLM OLLAMA SETUP](docs/En/LLM_OLLAMA_SETUP.md)
- [LLM PROVIDER GUIDE](docs/En/LLM_PROVIDER_GUIDE.md)
- [LLM PROVIDER MATRIX](docs/En/LLM_PROVIDER_MATRIX.md)
- [LLM READINESS REPORT](docs/En/LLM_READINESS_REPORT.md)
- [MINOR CONTRIBUTORS POLICY](docs/En/MINOR_CONTRIBUTORS_POLICY.md)
- [NAME BRAND POLICY](docs/En/NAME_BRAND_POLICY.md)
- [PATCH README](docs/En/PATCH_README.md)
- [PREPARATION STATUS UPDATE](docs/En/PREPARATION_STATUS_UPDATE.md)
- [PROJECT STATUS](docs/En/PROJECT_STATUS.md)
- [RELEASE AND SECURITY PROCESS](docs/En/RELEASE_AND_SECURITY_PROCESS.md)
- [REPOSITORY AUDIT](docs/En/REPOSITORY_AUDIT.md)
- [REPOSITORY FILE INDEX](docs/En/REPOSITORY_FILE_INDEX.md)
- [THIRD PARTY MATERIALS POLICY](docs/En/THIRD_PARTY_MATERIALS_POLICY.md)
- [TOOL CALLING INTEGRATION](docs/En/TOOL_CALLING_INTEGRATION.md)
- [Tokenizer Lab/STAGE2 SOURCE FINDINGS](docs/En/Tokenizer_Lab/En_STAGE2_SOURCE_FINDINGS.md)
- [VISION DESKTOP GUIDE](docs/En/VISION_DESKTOP_GUIDE.md)

## Related project

[Mukku_Core — core of Mikki Khitory](https://github.com/Tavern-traveler/Mukku_Core)
