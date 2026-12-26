# Kapuna_Core

[🇷🇺 Русский](README.md) | [🇬🇧 English](En_README.md)

## About

The goal is to provide a modular personal-assistant foundation with controlled action execution, verifiable memory, a knowledge system, and a provider-independent interface for future LLM integrations.

The core must remain functional independently of the selected language model. A provider does not receive direct access to memory, permissions, or internal actions.

## Latest changes

### 2026-12-26 — minimal local Web UI

A static browser interface has been added on top of the initial Client API. Start it with `npm start` and open [http://127.0.0.1:3210/](http://127.0.0.1:3210/) on the same computer. The UI and the `/session/...` API are served from one loopback origin. Session and CSRF tokens stay in tab memory; proposal decisions use the existing approval gate.

The local browser smoke test passed: page load and session bootstrap, status refresh, UTF-8 counter and the 16 KiB send guard, sending while the LLM is disabled, session close and reconnect, and refreshing the empty proposal list. No real LLM was called during this check.

CI [#1045](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51932412437) verified exact HEAD `e90e4ef00118111a1d0b22eef79ce80f6291420f`: Windows and Ubuntu each passed 793/793 tests with 0 failures; Lab token-ID parity was 343/343 on both platforms.

### Current boundaries

Only the initial Client API `/session/...` subset and the minimal local Web UI are implemented. The full `/api/v1/conversations/...` protocol, SSE, idempotency, and standalone Runtime Host are not implemented. The Runtime Host / Client API Implementation Gate remains **NOT PASSED**.

The committed `config/llm.json` remains disabled (`enabled: false`). The Web UI does not enable remote or multi-user access. See the [Web Surface ADR](docs/En/Technical/Architecture/En_WEB_SURFACE_DESIGN.md) and [project status](docs/En/En_PROJECT_STATUS.md) for detailed architecture decisions, limitations, and verification records.

Kapuna_Core is developed separately from [Mukku_Core](https://github.com/Tavern-traveler/Mukku_Core); the projects keep their code, configuration, memory, documentation, and change histories separate.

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

The project is still experimental and **is not intended for independent use by children**. No child mode is implemented or separately safety-evaluated. This limitation concerns use of the assistant itself, not the value of young contributors: participation by minors in development is covered by the separate [Young Contributors Policy](docs/En/En_MINOR_CONTRIBUTORS_POLICY.md) and the platform's rules. Older adults and veterans are intended audiences for future accessible modes, but dedicated interfaces have not been implemented or evaluated with users. The assistant is not a substitute for medical, legal, financial, emergency, or other professional support.

## Documentation

### English version

- [Project status](docs/En/En_PROJECT_STATUS.md)
- [Development roadmap](PROJECT_ROADMAP.md)
- [UI-agnostic runtime architecture](docs/En/Technical/Architecture/En_UI_AGNOSTIC_RUNTIME_DESIGN.md)
- [Client API / host boundary ADR](docs/En/Technical/Architecture/En_CLIENT_API_HOST_BOUNDARY_DESIGN.md)
- [Client API v1 protocol specification](docs/En/Technical/Architecture/En_CLIENT_API_PROTOCOL_SPEC.md)
- [Runtime Host lifecycle ADR](docs/En/Technical/Architecture/En_RUNTIME_HOST_LIFECYCLE_DESIGN.md)
- [Local web surface](docs/En/Technical/Architecture/En_WEB_SURFACE_DESIGN.md)
- [Electron desktop surface](docs/En/Technical/Architecture/En_ELECTRON_DESKTOP_SURFACE_DESIGN.md)
- [STT/TTS design ADR](docs/En/Technical/Audio/En_AUDIO_STT_TTS_DESIGN.md)
- [Trust boundary and approval policy](docs/En/Technical/Security/En_TRUST_BOUNDARY_DESIGN.md)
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
