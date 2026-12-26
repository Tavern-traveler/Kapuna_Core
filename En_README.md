# Kapuna_Core

[🇷🇺 Русский](README.md) | [🇬🇧 English](En_README.md)

## About

The goal is to provide a modular personal-assistant foundation with controlled action execution, verifiable memory, a knowledge system, and a provider-independent interface for future LLM integrations.

The core must remain functional independently of the selected language model. A provider does not receive direct access to memory, permissions, or internal actions.

## Current status

## 2026-12-26 — minimal local Web UI

A minimal static browser UI is now available on top of the initial Client API. Start the application with `npm start`, then open [http://127.0.0.1:3210/](http://127.0.0.1:3210/) on the same computer. The server serves the UI and the `/session/...` API on one loopback origin. Session and CSRF tokens remain only in tab memory; proposal decisions use the existing approval gate. With the committed configuration, `LLM_DISABLED` is returned without calling a provider. See the [Web Surface ADR](docs/En/Technical/Architecture/En_WEB_SURFACE_DESIGN.md) for details and manual checks. The full API protocol and Implementation Gate remain incomplete.




## 2026-12-26 — current implementation and verification checkpoint

Stage 7 is closed only within the agreed local Ollama/application-adapter scope. This does not establish remote-provider readiness, GUI readiness, production token-ID parity, or universal prompt parity.

The initial Client API /session/... subset is implemented inside the existing application process and bound to IPv4 loopback 127.0.0.1. The user locally verified real message handling through Ollama ministral-3:3b, a memory.recall proposal, approval through the existing gate, session isolation, and selected HTTP boundary checks. The full /api/v1/conversations/... protocol, SSE, idempotency, standalone Runtime Host, Web UI, and Electron client remain unimplemented. The Runtime Host / Client API Implementation Gate remains NOT PASSED.

On source HEAD 0571dec20b6d7ae96f14f09a3e9facadaee67de1, local npm test passed 791/791 and the Client API suite passed 15/15. GitHub Actions #1023 passed the Windows and Ubuntu jobs on that exact source HEAD, including test and 343-case Lab token-ID diagnostic steps. CI #1032 for the later documentation HEAD 4c6c34ebbbd669065d457703072af0f70b708387 was pending when this addendum was prepared.

The committed config/llm.json remains disabled; the working Ollama profile was temporary and stored outside the repository. See the paired Client API local verification report and Stage 7 results for evidence and limitations.

**Kapuna_Core** is the independent experimental core of the personal AI assistant **Karina Hitori**.

The project is developed separately from [Mukku_Core](https://github.com/Tavern-traveler/Mukku_Core). The two projects keep their code, configuration, memory, documentation, and change history separate.



**Historical checkpoint 2026-12-25 — CI #925:** the verified `main` head is `f1fb6c81541ab4f434e1086483dd232606a56572`; GitHub Actions [Tests #925](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51779551171) completed successfully on the exact HEAD. Windows and Ubuntu jobs succeeded; no aggregate test-case count is claimed. The paired Runtime Host lifecycle and Client API v1 specifications are now recorded as design-only; the standalone Host, Web UI, and Electron app are not implemented; the initial /session API subset exists inside the current application. The earlier #924 link below is retained as a historical checkpoint.



**Verified foundation:** the core, CLI, memory, knowledge layer, LLM boundary, and sequential planner have progressed within their recorded stages. Stage 4 is closed only for its agreed hardening scope; Stage 5 is complete within its agreed initial scope. Stage 7 is closed only within the agreed local Ollama/application-adapter scope, Stage 10 is incomplete, and Stage 13 preparation continues.

**Surface implementation status:**
- Paired ADRs define the UI-agnostic runtime and bounded Client API. The initial /session/... Client API subset is implemented; the full /api/v1 protocol, standalone Runtime Host, and client adapters are not implemented.
- The minimal static Web UI for PC browsers is implemented and served by the Client API on the same loopback origin; the Android local host remains future work.
- Electron has been selected over Tauri for the desktop target. Electron is a future Client API client, not a second runtime. The Electron app, renderer, preload, and IPC are not implemented.
- Future surfaces share one runtime and the same approval gate. Actor remains a structural audit/routing label, not authentication.
- STT/TTS remain separate future local services under Stage 10. Real speech services, microphone capture, voice UI, and voice confirmation are not implemented; always-on microphone access is not planned.

**Safe defaults:** `config/llm.json` remains `enabled: false`; `approvalPolicy.readOnlyAutoApprove` remains `enabled: false`, `actions: []`; the audio template and STT/TTS remain disabled. Remote and multi-user access remain deferred until OS-level authentication, a secret vault, TLS, and rate limiting are separately implemented and reviewed.

**Latest verified CI checkpoint:** `ac4becf23d2e7d762839fc7e4f7fec61a4336c39`, GitHub Actions [Tests #924](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51778977749), Run ID `51778977749` — success on the exact HEAD. The Node.js 22 jobs on Windows and Ubuntu both succeeded. The available summary does not support a claim about the aggregate number of individual test cases. This is GitHub-hosted CI, not a local PowerShell run.

### Stage 13 — public-release preparation audit

The read-only F-01–F-06 audit is documented as closed with accepted risks; this is not release approval. Explicit limitations remain: historical absolute paths in Git history; no tags existed at scan time (rescan if tags are created); pattern scanning cannot prove the absence of unknown secret formats; and the top-30 blob review was a sample, not a byte-for-byte audit of all history. Exact scope and caveats are recorded in the checkpoint manifest and changelog.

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
