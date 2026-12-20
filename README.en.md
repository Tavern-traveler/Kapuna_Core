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
- ActionRegistry and PermissionManager control action execution and permissions.
- Provider-independent LLM boundary v1 and a local mock adapter are implemented. The text conversation session keeps history in process memory and has no access to core memory or actions.
- Model tool calls are validated and remain proposals. A separate explicit user approval is required before execution.
- GitHub Actions at checkpoint commit `cb33f9d`: **520/520 tests passed on Ubuntu and Windows**. Further configuration, test, and documentation changes require a fresh CI run before merge.

**No real LLM provider is connected yet.** Integration is disabled by default in `config/llm.json`. `npm run start:mock` starts the local Mock profile for testing; ordinary `npm start` leaves the LLM disabled. No network calls or API keys have been added.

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

The project is still experimental. It is **not certified or intended for unsupervised use by children**. Any experimentation with minors should take place under adult supervision.

## Documentation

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

## Related project

[Mukku_Core — core of Mikki Khitory](https://github.com/Tavern-traveler/Mukku_Core)
