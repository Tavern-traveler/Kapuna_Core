## 2026-12-26 — local verification of the initial Client API subset


## 2026-12-26 — index synchronized with current tree and Client API status

The current main tree contains 194 Markdown files: 93 Russian and 93 English documents under docs/Ru and docs/En; all 93 pairs match by relative path. There are 8 Markdown files at repository root.

The initial Client API /session/... subset is implemented inside the existing application process and locally verified with Ollama ministral-3:3b. The full /api/v1/conversations/..., SSE, idempotency, standalone Runtime Host, Web UI, and Electron remain unimplemented. Stage 7 is closed only within the agreed local Ollama/application-adapter scope; the Runtime Host / Client API Implementation Gate remains NOT PASSED.

Current evidence is recorded in Technical/Architecture/En_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md, Technical/LLM/En_STAGE7_SMOKE_TEST_RESULTS.md, and the dated additions to En_PROJECT_STATUS.md and En_LLM_READINESS_REPORT.md. Historical entries and earlier counts below remain snapshots of their respective dates.

Added documents:
- docs/Ru/Technical/Architecture/Ru_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md — manual loopback checks for bootstrap, proposals/status, close, post-close revocation, and fail-closed HTTP 503; explicitly records the untested real LLM message path and remaining blockers.
- docs/En/Technical/Architecture/En_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md — English counterpart.

Updated:
- RU/EN Client API v1 Protocol Specs — added links to the manual verification results.
- RU/EN Runtime Host / Client API Implementation Gates — added a dated record of the subsequent initial implementation and local verification; NOT PASSED is retained.
- RU/EN changelogs and PROJECT_ROADMAP.md — recorded results without changing Stage statuses.
- RU/EN checkpoint manifests — provenance and CI for the documentation commit will be recorded in a separate checkpoint entry after CI.

## 2026-12-25 — DEC-01/02 approval and LIF plan expansion

Updated:
- RU/EN Runtime Host Architecture Decision Register — DEC-01/02 approved for local-only v1.
- RU/EN Host Session and Conversation Lifecycle Test Plan — 25 LIF scenarios, including pending proposals and in-flight expiry.
- RU/EN Runtime Host / Client API Implementation Gate — approved TTL status synchronized; NOT PASSED retained.

## 2026-12-25 — Decision Register language-balance correction

Updated:
- docs/Ru/Technical/Architecture/Ru_RUNTIME_HOST_ARCHITECTURE_DECISION_REGISTER_V1.md — added a Russian-language explanation of the register's purpose and the distinction between product decisions and technical evidence; the English version was synchronized.

## 2026-12-25 — CI #952 result

CI #952 found the same bilingual documentation-check failure on Windows and Ubuntu: the new Russian register did not pass the Russian-dominance check. The correction is documentation-only.

## 2026-12-25 — Runtime Host / Client API v1 Architecture Decision Register

Added documents:
- docs/Ru/Technical/Architecture/Ru_RUNTIME_HOST_ARCHITECTURE_DECISION_REGISTER_V1.md — register DEC-01—DEC-15 and TEST-01—TEST-10, separating baseline, project-owner questions, and technical evidence.
- docs/En/Technical/Architecture/En_RUNTIME_HOST_ARCHITECTURE_DECISION_REGISTER_V1.md — English counterpart.

## 2026-12-25 — CI #951 verification checkpoint

GitHub Actions [Tests #951](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51792894381) successfully verified commit `94ef035243717d77d26591bea947350c915b1b70` on Windows and Ubuntu. The run did not execute LCK/LIF/CAP scenarios.

## 2026-12-25 — Runtime Host capacity, backpressure, and rate-limit test plan v1

Added documents:
- docs/Ru/Technical/Architecture/Ru_HOST_CAPACITY_BACKPRESSURE_TEST_PLAN_V1.md — 25 scenarios for Host/session caps, fairness, replay/history/idempotency, HTTP/JSON limits, rate limits, backpressure, and recovery.
- docs/En/Technical/Architecture/En_HOST_CAPACITY_BACKPRESSURE_TEST_PLAN_V1.md — English counterpart.

## 2026-12-25 — CI #950 verification checkpoint

GitHub Actions [Tests #950](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51791856245) successfully verified commit `a56b7f2776dc0eb3f37c68a36bcaf869220cd105` on Windows and Ubuntu. This result applies to the previous HEAD, not the new test plan.

## 2026-12-25 — Host Session and Conversation Lifecycle v1 test plan

Added documents:
- docs/Ru/Technical/Architecture/Ru_HOST_SESSION_CONVERSATION_LIFECYCLE_TEST_PLAN_V1.md — 20 scenarios for TTL, renewal, expiry during active operations, re-bootstrap, cleanup, and races.
- docs/En/Technical/Architecture/En_HOST_SESSION_CONVERSATION_LIFECYCLE_TEST_PLAN_V1.md — English counterpart.

## 2026-12-25 — CI #949 verification checkpoint

GitHub Actions [Tests #949](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51790559270) successfully verified commit `fb744f9f5df3d39806f33d845392261e74e63ff0` on Windows and Ubuntu. This entry refers to that commit, not the current HEAD after adding this plan.

## 2026-12-25 — CI #948 Markdown-link correction

Updated document:
- docs/En/Technical/Architecture/En_HOST_LOCK_RECOVERY_TEST_PLAN_V1.md — corrected four related-document links to point to the English counterparts.

## 2026-12-25 — Single-instance Lock / Recovery v1 test plan

Added documents:
- docs/Ru/Technical/Architecture/Ru_HOST_LOCK_RECOVERY_TEST_PLAN_V1.md — test matrix for Host ownership, crash recovery, and lock primitive selection.
- docs/En/Technical/Architecture/En_HOST_LOCK_RECOVERY_TEST_PLAN_V1.md — English counterpart.

## 2026-12-25 — consolidated Runtime Host / Client API v1 Implementation Gate

Added documents:
- docs/Ru/Technical/Architecture/Ru_RUNTIME_HOST_CLIENT_API_IMPLEMENTATION_GATE_V1.md — consolidated register of decisions, candidates, blockers, and implementation-admission criteria.
- docs/En/Technical/Architecture/En_RUNTIME_HOST_CLIENT_API_IMPLEMENTATION_GATE_V1.md — English counterpart.

## 2026-12-25 — Runtime Host and Client API v1 threat model

Added documents:
- docs/Ru/Technical/Security/Ru_RUNTIME_HOST_CLIENT_API_THREAT_MODEL_V1.md — threat model, residual risks, and required verification matrix for Host, Client API, Web, and Electron.
- docs/En/Technical/Security/En_RUNTIME_HOST_CLIENT_API_THREAT_MODEL_V1.md — English counterpart.

## 2026-12-25 — single-instance lock options analysis

Added documents:
- docs/Ru/Technical/Architecture/Ru_HOST_SINGLE_INSTANCE_LOCK_OPTIONS_V1.md — lock option comparison and selection criteria.
- docs/En/Technical/Architecture/En_HOST_SINGLE_INSTANCE_LOCK_OPTIONS_V1.md — English counterpart.

## 2026-12-25 — Host/Client API resource limits proposal v1.1

Added documents:
- docs/Ru/Technical/Architecture/Ru_HOST_CLIENT_RESOURCE_LIMITS_PROPOSAL_V1_1.md — Russian proposal for TTLs, resource caps, and verification matrix.
- docs/En/Technical/Architecture/En_HOST_CLIENT_RESOURCE_LIMITS_PROPOSAL_V1_1.md — English counterpart.

## 2026-12-25 — Architecture Decision Review v1

Added paired documents:
- docs/Ru/Technical/Architecture/Ru_ARCHITECTURE_DECISION_REVIEW_HOST_CLIENT_V1.md — register of decisions, candidates, and blockers before Runtime Host/Client API v1 implementation.
- docs/En/Technical/Architecture/En_ARCHITECTURE_DECISION_REVIEW_HOST_CLIENT_V1.md — English counterpart of the review.

# Repository File Index

## 2026-12-25 — current CI verification #940

GitHub Actions [Tests #940](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51785427838), Run ID `51785427838`, successfully verified exact HEAD `a0f9a93796433b53811e126d0b7957871f1c8ca7` on `main`. The Node.js 22 jobs on Windows and Ubuntu succeeded; test steps and Lab token-ID parity 343/343 passed on both platforms; the Windows memory-storage replacement check passed. Git tree: 174 Markdown files — 83 RU + 83 EN (all 83 pairs match), plus 8 root files. The historical #935 entry below is retained.

## 2026-12-25 — current CI verification #935

GitHub Actions [Tests #935](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51783136268), Run ID `51783136268`, successfully verified exact HEAD `678992adf411f556e01ab9549a94275897286aad` on `main`. The Node.js 22 jobs on Windows and Ubuntu succeeded; the test and Lab token-ID parity 343/343 steps passed on both platforms. The Windows memory-storage replacement check passed; Ubuntu skipped the Windows-only check. The Git tree contains 174 Markdown files: 83 RU + 83 EN (all 83 pairs match) and 8 root files. The #925 entry below is retained as a historical snapshot.

## 2026-12-25 — current CI verification (historical #925 snapshot)

GitHub Actions [Tests #925](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51779551171), Run ID `51779551171`, completed successfully on exact HEAD `f1fb6c81541ab4f434e1086483dd232606a56572` on `main`. The Node.js 22 jobs on Windows and Ubuntu succeeded; the test and 343-case Lab token-ID parity steps passed on both platforms. The Windows storage replacement check passed; Ubuntu skipped the Windows-only check. No aggregate test-case count is claimed. The earlier #924 entry below is retained as a historical checkpoint.


**Current branch:** [main](https://github.com/Tavern-traveler/Kapuna_Core/tree/main). This index describes the tracked repository files and does not claim a current CI result. See [GitHub Actions](https://github.com/Tavern-traveler/Kapuna_Core/actions) for the latest verification.

This index explains what each tracked file is for. It describes file purpose, not the commit that last changed it. Runtime data, local model files, and private archives are intentionally not listed.

## GitHub project configuration

- `.github/ISSUE_TEMPLATE/bug_report.yml` — Issue form for bug reports and required diagnostic details.
- `.github/ISSUE_TEMPLATE/config.yml` — Configuration for issue-template selection and user-facing links.
- `.github/ISSUE_TEMPLATE/feature_request.yml` — Issue form for proposing a feature or improvement.
- `.github/dependabot.yml` — Schedule for automated dependency update checks.
- `.github/pull_request_template.md` — Checklist and structure for pull request descriptions.
- `.github/workflows/tests.yml` — CI workflow that installs Node.js dependencies and runs tests on supported operating systems.

## Root files and project policies

- [README.md](../../README.md)
- [En_README.md](../../En_README.md)
- [Accessibility and assistive use](./Guides/En_ACCESSIBILITY_AND_ASSISTIVE_USE.md)
- [Assistant behaviour guidelines](./Policies/En_ASSISTANT_BEHAVIOUR_GUIDELINES.md)
- [Initial audit report](../../docs/En/Project/History/En_AUDIT_REPORT.md)
- [Checkpoint manifest](../../docs/En/Project/Checkpoints/En_CHECKPOINT_MANIFEST.md)
- [Community code of conduct](../../docs/En/Policies/En_CODE_OF_CONDUCT.md)
- [Contribution guide](../../docs/En/Policies/En_CONTRIBUTING.md)
- [Documentation standard](../../docs/En/Policies/En_DOCUMENTATION_STANDARD.md)
- [Getting started](./Guides/En_GETTING_STARTED.md)
- [LICENSE.txt](../../LICENSE.txt)
- [LICENSE_GUIDE.md](../../LICENSE_GUIDE.md)
- [NOTICE.md](../../NOTICE.md)
- [PROJECT_ROADMAP.md](../../PROJECT_ROADMAP.md)
- [Public project policy](./Policies/En_PUBLIC_PROJECT_POLICY.md)
- [Public release checklist](./Policies/Releases/En_PUBLIC_RELEASE_CHECKLIST.md)
- [Release policy](./Policies/Releases/En_RELEASING.md)
- [SAFETY.md](../../SAFETY.md)
- [SECURITY.md](../../SECURITY.md)
- [Stage 2 MemoryStore progress](./Technical/Memory/En_STAGE2_MEMORY_PROGRESS.md)
- [Memory backup, restore, and migration guide](./Guides/En_MEMORY_BACKUP_RESTORE.md)
- [Short-term working memory reference](./Reference/Components/Memory/En_WorkingMemoryStore_info.md)
- `scripts/validate-memory-backup.js` — validates explicitly selected backups on temporary copies without changing source files.
- `scripts/verify-windows-memory-storage.js` — checks replacement and reopening of both stores in a test directory on the target Windows volume.
- `testes/memory-backup-validation.test.js` — tests read-only backup validation and rejection of corrupted backups.
- [Third-party notices](./Policies/En_THIRD_PARTY_NOTICES.md)
- [Application entry-point guide](./Reference/Architecture/En_root-index_info.md)

## Architecture and client surfaces

- [UI-agnostic runtime ADR](./Technical/Architecture/En_UI_AGNOSTIC_RUNTIME_DESIGN.md) — separates the runtime from user-facing surfaces.
- [Client API / host boundary ADR](./Technical/Architecture/En_CLIENT_API_HOST_BOUNDARY_DESIGN.md) — bounded client access to the runtime.
- [Client API v1 protocol](./Technical/Architecture/En_CLIENT_API_PROTOCOL_SPEC.md) — target HTTP/JSON routes, SSE events, and request/proposal lifecycle; design only.
- [Client Surface Interaction Contract](./Technical/Architecture/En_CLIENT_SURFACE_INTERACTION_CONTRACT.md) — shared Host and client-surface states and interaction rules; design only.
- [Runtime Host lifecycle ADR](./Technical/Architecture/En_RUNTIME_HOST_LIFECYCLE_DESIGN.md) — one host process, startup, readiness, and shutdown; design only.
- [Local web surface](./Technical/Architecture/En_WEB_SURFACE_DESIGN.md) — future browser UI with same-device loopback.
- [Electron desktop surface](./Technical/Architecture/En_ELECTRON_DESKTOP_SURFACE_DESIGN.md) — Electron selected over Tauri; design only.
- [STT/TTS design ADR](./Technical/Audio/En_AUDIO_STT_TTS_DESIGN.md) — separate future local speech services.
- [Trust-boundary ADR](./Technical/Security/En_TRUST_BOUNDARY_DESIGN.md) and [approval-policy ADR](./Technical/Security/En_APPROVAL_POLICY_DESIGN.md) — shared trust boundary and approval mechanism.
- [Entry-point inventory](./Technical/Security/En_ENTRY_POINT_INVENTORY.md) — current and future entry points and their status.

## Language-specific documentation

### English version

- [CHANGELOG_PREP.md](./En_CHANGELOG_PREP.md) · [Russian](../Ru/Ru_CHANGELOG_PREP.md)
- [COMMANDS_REFERENCE.md](./En_COMMANDS_REFERENCE.md) · [Russian](../Ru/Ru_COMMANDS_REFERENCE.md)
- [COMMUNITY_CHARTER.md](./En_COMMUNITY_CHARTER.md) · [Russian](../Ru/Ru_COMMUNITY_CHARTER.md)
- [CONTEXT_MANAGER.md](./En_CONTEXT_MANAGER.md) · [Russian](../Ru/Ru_CONTEXT_MANAGER.md)
- [CONTRIBUTOR_DCO.md](./En_CONTRIBUTOR_DCO.md) · [Russian](../Ru/Ru_CONTRIBUTOR_DCO.md)
- [FOC_THHO_OVERVIEW.md](./En_FOC_THHO_OVERVIEW.md) · [Russian](../Ru/Ru_FOC_THHO_OVERVIEW.md)
- [LICENSING_POLICY.md](./En_LICENSING_POLICY.md) · [Russian](../Ru/Ru_LICENSING_POLICY.md)
- [LLM_OLLAMA_SETUP.md](./En_LLM_OLLAMA_SETUP.md) · [Russian](../Ru/Ru_LLM_OLLAMA_SETUP.md)
- [LLM_PROVIDER_GUIDE.md](./En_LLM_PROVIDER_GUIDE.md) · [Russian](../Ru/Ru_LLM_PROVIDER_GUIDE.md)
- [LLM_PROVIDER_MATRIX.md](./En_LLM_PROVIDER_MATRIX.md) · [Russian](../Ru/Ru_LLM_PROVIDER_MATRIX.md)
- [LLM_READINESS_REPORT.md](./En_LLM_READINESS_REPORT.md) · [Russian](../Ru/Ru_LLM_READINESS_REPORT.md)
- [MINOR_CONTRIBUTORS_POLICY.md](./En_MINOR_CONTRIBUTORS_POLICY.md) · [Russian](../Ru/Ru_MINOR_CONTRIBUTORS_POLICY.md)
- [NAME_BRAND_POLICY.md](./En_NAME_BRAND_POLICY.md) · [Russian](../Ru/Ru_NAME_BRAND_POLICY.md)
- [PATCH_README.md](./En_PATCH_README.md) · [Russian](../Ru/Ru_PATCH_README.md)
- [PREPARATION_STATUS_UPDATE.md](./En_PREPARATION_STATUS_UPDATE.md) · [Russian](../Ru/Ru_PREPARATION_STATUS_UPDATE.md)
- [PROJECT_STATUS.md](./En_PROJECT_STATUS.md) · [Russian](../Ru/Ru_PROJECT_STATUS.md)
- [RELEASE_AND_SECURITY_PROCESS.md](./En_RELEASE_AND_SECURITY_PROCESS.md) · [Russian](../Ru/Ru_RELEASE_AND_SECURITY_PROCESS.md)
- [REPOSITORY_AUDIT.md](./En_REPOSITORY_AUDIT.md) · [Russian](../Ru/Ru_REPOSITORY_AUDIT.md)
- [REPOSITORY_FILE_INDEX.md](./En_REPOSITORY_FILE_INDEX.md) · [Russian](../Ru/Ru_REPOSITORY_FILE_INDEX.md)
- [THIRD_PARTY_MATERIALS_POLICY.md](./En_THIRD_PARTY_MATERIALS_POLICY.md) · [Russian](../Ru/Ru_THIRD_PARTY_MATERIALS_POLICY.md)
- [TOOL_CALLING_INTEGRATION.md](./En_TOOL_CALLING_INTEGRATION.md) · [Russian](../Ru/Ru_TOOL_CALLING_INTEGRATION.md)
- [Tokenizer_Lab/STAGE2_SOURCE_FINDINGS.md](./Tokenizer_Lab/En_STAGE2_SOURCE_FINDINGS.md) · [Russian](../Ru/Tokenizer_Lab/Ru_STAGE2_SOURCE_FINDINGS.md)
- [VISION_DESKTOP_GUIDE.md](./En_VISION_DESKTOP_GUIDE.md) · [Russian](../Ru/Ru_VISION_DESKTOP_GUIDE.md)

## Tokenizer Lab documentation

- [Calibration log (RU/EN)](../../docs/En/Tokenizer_Lab/En_CALIBRATION_LOG.md)
- [Source findings (RU/EN)](./Tokenizer_Lab/En_STAGE2_SOURCE_FINDINGS.md)
- [Merge-table provenance](../../docs/En/Tokenizer_Lab/En_MERGE_TABLE_PROVENANCE.md)

## Configuration and runtime folders

- `docs/En/Reference/Configuration/En_README.md` — Purpose of the configuration directory and guidance for its files.
- `config/assistant.json` — Karina's display name, technical name, description, and visual settings.
- `docs/En/Reference/Configuration/En_assistant_info.md` — Explains the assistant configuration structure and purpose.
- `config/llm.json` — Safe LLM configuration, disabled by default.
- `config/llm.mock.json` — Separate opt-in profile for running the local mock provider in tests.
- `docs/En/Reference/Configuration/En_llm_info.md` — Describes LLM configuration settings and its safe default state.
- `config/vision.json` — Independent configuration for the local visual model.
- `config/llm.ollama.template.json` — Disabled configuration template for future explicit Ollama activation.
- `config/llm.openai-compatible.template.json` — Disabled template for a compatible chat-completions endpoint.
- `docs/En/Reference/Configuration/En_permission_info.md` — Explains the difference between the permission catalogue and granted permissions.
- `config/permissions.json` — List of permissions actually granted to the application instance.
- `logs/.gitkeep` — Keeps the empty log directory in Git without committing log data.
- `docs/En/Reference/Operations/En_README.md` — Explains local log storage and why log contents must not be published.
- `memory/.gitkeep` — Keeps the empty memory directory in Git without user data.
- `docs/En/Reference/Memory/En_README.md` — Describes local memory storage and its exclusion from Git.
- `docs/En/Reference/Memory/En_store_info.md` — Guide to the persistent memory-store format.

## Application source

### Actions
- `src/actions/action-registry.js` — Registers actions, validates input schemas, and gates execution through permissions.
- `docs/En/Reference/Components/Actions/En_action_core_info.md` — Documents the action registry architecture and execution rules.
- `src/actions/core-actions.js` — Implements built-in memory, knowledge, and application actions.

### Commands
- `src/commands/command-registry.js` — Registers CLI commands and checks access to them.
- `docs/En/Reference/Components/Commands/En_commandREG_corecomm_info.md` — Guide to the command registry and built-in CLI commands.
- `src/commands/core-commands.js` — Defines system commands, including memory operations and LLM-session commands.

### Configuration loaders
- `src/config/assistant-config.js` — Loads and validates the assistant identity configuration.
- `docs/En/Reference/Components/Configuration/En_assistant-config_info.md` — Documents the assistant configuration loader and its validation.
- `src/config/llm-config.js` — Validates LLM settings and registered provider configuration.
- `docs/En/Reference/Components/Configuration/En_llm-config_info.md` — Guide to safe LLM configuration loading and validation.
- `src/config/vision-config.js` — Validates and loads the independent Vision configuration.

### Core
- `docs/En/Reference/Components/Core/En_app,line,pars,hand,log,res_info.md` — Combined guide to application lifecycle, CLI, parser, logger, and result handling.
- `src/core/application.js` — Manages application startup, shutdown, and lifecycle state.
- `src/core/command-line.js` — Implements the assistant's interactive command-line interface.
- `src/core/command-parser.js` — Parses user input into a command and its arguments.
- `src/core/error-handler.js` — Normalizes and handles application component errors.
- `src/core/logger.js` — Creates the application logger and manages log output.
- `src/core/result.js` — Provides a consistent structure for successful results and failures.

### Entry point
- `src/index.js` — Composes components, wires dependencies, registers actions and commands, and starts the application.
- `./Reference/Architecture/En_index_info.md` — Detailed guide to initialization order and component relationships.

### Knowledge
- `docs/En/Reference/Components/Knowledge/En_Knowled_info.md` — Guide to the knowledge engine and context construction.
- `docs/En/Reference/Components/Knowledge/En_MemoryRecall_info.md` — Documents retrieval of relevant memories.
- `src/knowledge/knowledge-context-builder.js` — Builds bounded context from knowledge and memory for downstream processing.
- `src/knowledge/knowledge-engine.js` — Analyzes memory entries and their relationships.
- `src/knowledge/memory-recall-engine.js` — Searches and ranks relevant memories.
- `docs/En/Technical/Knowledge/En_KNOWLEDGE_PROVENANCE_DESIGN.md` — records current provenance, temporal-validity, and trust-metadata boundaries without a schema change.
- `src/knowledge/vetted/loader.js` — loads local JSON and a constrained YAML subset and validates record schemas.
- `src/knowledge/vetted/retrieval.js` — performs bounded lexical retrieval over local vetted records.
- `src/knowledge/vetted/index.js` — exports the read-only vetted-knowledge module API.
- `src/knowledge/vetted/data/PLACEHOLDER.json` — the only test fixture; not medical guidance or a reviewed source.
- `docs/En/Reference/Components/Knowledge/En_VettedKnowledge_info.md` — documents safety boundaries, structure, and mandatory human curation for the read-only module.
- `docs/En/Technical/Knowledge/En_FIRST_AID_MODULE_DESIGN.md` — ADR for the pilot skeleton and licensing/human-review requirements.

### LLM
- `TOOL_CALLING_INTEGRATION_RU_EN.md` — Guide to native tool calling, the restricted allowlist, and CLI approvals.
- `docs/En/Reference/Components/LLM/En_LLMToolRequestOrchestrator_info.md` — Documents the bounded multi-turn tool-calling and CLI approval cycle.
- `src/llm/cli-approval-bridge.js` — Connects explicit CLI user approval to the trusted action-approval gate.

- `src/llm/context-manager.js` — Coordinates validation of message size, history, and available context budget.
- `Tokenizer_Lab/tekken.json` — Official Tekken v13 vocabulary for Ministral 3: token ranks and special tokens; runtime reads it without the Python `.venv`, and the SHA-256 is recorded in the calibration log.
- `src/llm/tokenizers/tekken-v13.js` — Validates the Tekken v13 vocabulary asset and provides diagnostic token counting for prompt preflight; exact pre-tokenizer/template parity with Ollama runtime remains under investigation.
- `src/llm/conversation-session.js` — Manages the text session, bounded history, and ephemeral supplemental context.
- `src/llm/index.js` — Exports the public classes and interfaces of the LLM layer.
- `src/llm/llm-client.js` — Validates requests, selects a provider, and normalizes responses and errors.
- `docs/En/Reference/Components/LLM/En_llm_info.md` — Overview of LLM architecture, trust boundaries, and limitations.
- `src/llm/runtime-context.js` — supplies trusted configured provider/model-tag metadata without exposing secrets.
- `docs/En/Reference/Components/LLM/En_runtime-context_info.md` — documents trusted runtime identity metadata and its limits.
- `src/llm/provider-error.js` — Defines typed LLM provider errors.
- `src/llm/provider-registry.js` — Stores registered adapters and validates their capabilities.
- `src/llm/providers/mock-provider.js` — Simulates model responses for deterministic tests without network access.
- `src/llm/providers/ollama-provider.js` — Local Ollama chat/tool-call adapter with a loopback-only endpoint, cancellation, and normalized tool results.
- `docs/En/Reference/Components/LLM/En_ollama-provider_info.md` — Guide to the Ollama adapter configuration and limitations.
- `src/llm/providers/openai-compatible-provider.js` — Adapter for compatible chat-completions APIs with safe endpoint and key handling.
- `docs/En/Reference/Components/LLM/En_openai-compatible-provider_info.md` — OpenAI-compatible adapter configuration and limitations.
- `src/llm/providers/http-utils.js` — Bounded streaming reads for HTTP responses.
- `src/llm/tool-approval-gate.js` — Holds action proposals and requires explicit trusted approval before execution.
- `src/llm/tool-proposal-validator.js` — Validates model proposals against the allowed-tool list and action schemas.
- `src/llm/tool-request-orchestrator.js` — Runs bounded approval-gated tool-call rounds using a fixed allowlist.

### Tokenizer laboratory

- `Tokenizer_Lab/diagnose_pretokenizer_paths.py` — Compares candidate pre-tokenizer paths for diagnosis; research script, not production runtime.
- `Tokenizer_Lab/diagnose_prompt_parity.py` — Helps compare rendered prompts and tokenizer counts across diagnostic paths.

### Vision
- `VISION_DESKTOP_GUIDE_RU_EN.md` — Guide to the independent Vision service and safe desktop viewing.
- `src/vision/desktop-capture.js` — Performs permission-gated one-shot Windows desktop capture with temporary cleanup.
- `src/vision/index.js` — Exports the public Vision subsystem components.
- `src/vision/ollama-vision-provider.js` — Sends images to a local visual model through Ollama.
- `src/vision/vision-provider-registry.js` — Registers independent image-analysis adapters.
- `src/vision/vision-service.js` — Shared Vision service with limits, cancellation, and normalized results.
- `docs/En/Reference/Components/Vision/En_vision_info.md` — Documents the Vision subsystem architecture, commands, and security.

### Memory
- `docs/En/Reference/Components/Memory/En_WorkingMemoryStore_info.md` — Guide to temporary working memory and its lifecycle.
- `src/memory/memory-store.js` — Implements persistent storage for entries, relations, and history.
- `docs/En/Reference/Components/Memory/En_memory-store_info.md` — Documents the persistent memory-store format and guarantees.
- `src/memory/working-memory-store.js` — Stores temporary tasks and states with integrity controls.

### Security
- `docs/En/Reference/Components/Security/En_permcon, man, logg_info.md` — Combined guide to permission loading, PermissionManager, and security logging.
- `src/security/permission-config.js` — Loads the granted-permissions configuration and validates its structure.
- `src/security/permission-catalog.js` — Trusted list of permission identifiers accepted by the core.
- `docs/En/Reference/Components/Security/En_permission-catalog_info.md` — Explains the permission catalogue and how to extend it safely.
- `src/security/permission-manager.js` — Grants, revokes, and checks permissions with mandatory change auditing.
- `src/security/security-logger.js` — Writes security events to a dedicated log.
- `docs/En/Technical/Security/En_TRUST_BOUNDARY_DESIGN.md` — ADR for the trusted host, actor/context, permission checks, approval gate, and current authentication limitations.
- `docs/En/Technical/Security/En_APPROVAL_POLICY_DESIGN.md` — ADR for the host-owned read-only policy, closed allowlist, auditing, and explicit confirmation of consequential actions.
- `docs/En/Technical/Security/En_ENTRY_POINT_INVENTORY.md` — inventory of entry points, permission checks, existing tests, and open gaps.

## Tests

- `testes/action-registry.test.js` — Tests action registration, schemas, permissions, and execution.
- `testes/trust-boundary-bypass.test.js` — Tests eight denial scenarios for attempts to bypass current trust and permission checks.
- `testes/application.test.js` — Tests application lifecycle and state.
- `testes/assistant-config.test.js` — Tests assistant configuration loading and validation.
- `testes/cli-approval-bridge.test.js` — Tests one-use explicit action approval through the CLI.
- `testes/command-line.test.js` — Tests the interactive command-line interface.
- `testes/command-parser.test.js` — Tests command and argument parsing.
- `testes/command-registry.test.js` — Tests CLI command registration and permission-gated execution.
- `testes/core-actions.test.js` — Tests built-in application actions.
- `testes/core-commands.test.js` — Tests built-in CLI commands.
- `testes/documentation-bilingual.test.js` — Checks the matching `docs/Ru` and `docs/En` trees, `Ru_` and `En_` filename prefixes, language dominance, and documentation placement.
- `testes/error-handler.test.js` — Tests error handling and normalization.
- `testes/fixtures/permissions-read-only.json` — Test fixture containing read-only permissions.
- `testes/integration.test.js` — Tests integrated component behaviour and isolation.
- `testes/knowledge-actions.test.js` — Tests knowledge-analysis actions.
- `testes/knowledge-context-actions.test.js` — Tests knowledge-context actions.
- `testes/knowledge-context-builder.test.js` — Tests context construction and bounds.
- `testes/knowledge-engine.test.js` — Tests knowledge and relationship analysis.
- `testes/llm-client.test.js` — Tests LLMClient contracts, limits, timeouts, and errors.
- `testes/llm-config.test.js` — Tests safe defaults and LLM configuration validation.
- `testes/llm-conversation-session.test.js` — Tests text LLM session history and behaviour.
- `testes/llm-integration.test.js` — Tests LLM component wiring and the default-disabled state.
- `testes/tekken-v13-tokenizer.test.js` — Tests Tekken v13 integrity, golden counts, and Ollama prompt rendering.
- `testes/desktop-capture.test.js` — Tests capture permissions, PNG validation, temporary cleanup, and audit metadata.
- `testes/ollama-vision-provider.test.js` — Tests image transport to a local Ollama Vision model.
- `testes/vision-config.test.js` — Tests the independent Vision configuration.
- `testes/vision-cross-provider.test.js` — Verifies that a different chat LLM can consume visual descriptions.
- `testes/vision-service.test.js` — Tests Vision service limits, cancellation, and timeout.
- `testes/llm-provider-registry.test.js` — Tests provider registration and capability validation.
- `testes/ollama-provider.test.js` — Tests the local Ollama adapter, HTTP contract, cancellation, errors, and disabled state.
- `testes/openai-compatible-provider.test.js` — Tests the compatible chat API, endpoints, environment keys, errors, and tool-call rejection.
- `testes/llm-tool-approval-gate.test.js` — Tests expiry, auditing, and one-time approval of proposals.
- `testes/llm-tool-proposal-validator.test.js` — Tests model-proposal validation without execution.
- `testes/llm-tool-request-orchestrator.test.js` — Tests the restricted tool list and request preparation.
- `testes/logger.test.js` — Tests log writing, isolation, and flushing.
- `testes/memory-actions.test.js` — Tests memory read, write, confirmation, and delete actions.
- `testes/memory-commands.test.js` — Tests memory-management commands.
- `testes/memory-history-replay.test.js` — Tests replay of memory change history.
- `testes/memory-integrity-enhanced.test.js` — Tests enhanced memory integrity guarantees.
- `testes/memory-integrity.test.js` — Tests core memory integrity mechanisms.
- `testes/memory-legacy-compatibility.test.js` — Tests compatibility with legacy memory formats.
- `testes/memory-multi-instance.test.js` — Tests safe operation of multiple store instances.
- `testes/memory-persistence-lifecycle.test.js` — Tests memory persistence, loading, and lifecycle.
- `testes/memory-recall-engine.test.js` — Tests memory retrieval and ranking.
- `testes/memory-recall-integration.test.js` — Tests memory-recall integration.
- testes/vetted-knowledge.test.js — tests strict loading, placeholder handling, retrieval, source metadata, fail-closed behaviour, and absence of network access.
- `testes/memory-store-cascade.test.js` — Tests cascading changes in the memory store.
- `testes/memory-store-deleted-relations.test.js` — Tests handling of deleted relations.
- `testes/memory-store-migration-relations.test.js` — Tests migration of memory relationship structures.
- `testes/memory-store-problem-entry.test.js` — Tests handling of problematic memory entries.
- `testes/memory-store.test.js` — Tests core memory-store operations.
- `testes/memory-v3-baseline.test.js` — Defines baseline requirements for MemoryStore v3.
- `testes/permission-config.test.js` — Tests permission configuration loading, structure, and validity.
- `testes/permission-manager.test.js` — Tests permission grants, revocation, checks, and auditing.
- `testes/result.test.js` — Tests the shared result and error format.
- `testes/security-logger.test.js` — Tests security-event logging.
- `testes/working-memory-actions.test.js` — Tests working-memory actions.
- `testes/working-memory-store.test.js` — Tests working-memory storage, state transitions, and integrity.

---

**Maintenance rule / Правило сопровождения:** update this index whenever a tracked file is added, removed, or changes its responsibility. Keep descriptions short, factual, and equivalent in Russian and English.

## Current verification note

GitHub Actions [Tests #924](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51778977749), Run ID `51778977749`, verified exact HEAD `ac4becf23d2e7d762839fc7e4f7fec61a4336c39` — success. The Node.js 22 jobs on Windows and Ubuntu both succeeded; the available summary does not support an aggregate individual test-case count. This is hosted CI, not a local PowerShell/Ollama run. Stage 4 hardening is closed within the agreed scope; GUI confirmation, OS-level authentication, plugin/service authentication, and a secret vault remain future work. Production prompt-count calibration remains open (+2/+7). The #771 result remains a historical checkpoint in the sections below. See `../Ru/Ru_REPOSITORY_AUDIT.md` for exact scope and limitations.
## 2026-12-22 calibration documentation

The Tokenizer Lab records the confirmed final-LF differential, Ollama's effective Mistral 3 Tekken selection, GGUF merge-pair priority semantics, merge-table validation, and 343/343 exact token-ID matches against the active Ollama runner for the tested corpus. Production prompt-count calibration remains open (+2/+7); universal prompt/template parity is not claimed.

## 2026-12-22 — Tokenizer Lab Stage 2 parity update

- Tokenizer_Lab/diagnose_ollama_token_id_parity.py — RU/EN: compares exact prompt token IDs with the active Ollama runner for four calibrated explicit-System fixtures.
- Tokenizer_Lab/diagnose_llama_runner_343_parity.py — RU/EN: compares all 343 diagnostic corpus cases against the active llama.cpp runner /tokenize endpoint using the native compatibility splitter.
- Tokenizer_Lab/STAGE2_SOURCE_FINDINGS_RU_EN.md — RU/EN: pinned Ollama/llama.cpp source audit and live 343-case runtime parity evidence.

**Latest verification:** 2026-12-22 — four prompt fixtures exact; full corpus 343/343 exact token-ID matches, 0 mismatches against the active Ollama 0.32.6 runner. This closes the Stage 2 tokenization parity gate only for the tested corpus/runtime. Production tokenizer remains unchanged; full chat-template and Kapuna_Core application-path integration remain separate gates.

## 2026-12-22 — Prompt-count calibration status

The latest user-run diagnostic `Tokenizer_Lab/diagnose_prompt_parity.py` compares Mistral Common, Karina JS, and live Ollama `prompt_eval_count` for five cases. Two short explicit-System fixtures match JS and Ollama exactly (29 and 25). The long-System case differs (JS 206, Ollama 204); the multi-line-User case differs (JS 120, Ollama 113). User-only fallback returns 563 from Ollama while the production counter fails closed without explicit System.

The lab runner comparison remains 343/343 exact token-ID matches for its diagnostic corpus. These are separate verification gates. Production prompt counting is still under calibration; do not mark it complete.

No new production code files were added or changed by this documentation update. The existing diagnostic scripts remain the source of reproducible checks. Next step: exact rendered-template bytes and token-ID comparison for the two divergent explicit-System cases.


## Audio skeleton

- `src/audio/stt-service.js` — isolated STT placeholder service; does not process real audio or access a microphone or network.
- `src/audio/tts-service.js` — isolated TTS placeholder service; returns a descriptor without audio and does not synthesize sound.
- `src/audio/index.js` — exports the two independent services.
- `docs/En/Technical/Audio/En_AUDIO_STT_TTS_DESIGN.md` — ADR for separate local STT/TTS services, consent, privacy, licensing, and the runtime boundary.
- `config/audio.template.json` — separate template with audio modules disabled by default; it is not loaded by the runtime.
- `testes/audio-skeleton.test.js` — tests placeholder contracts, fail-closed handling of real audio bytes, capabilities, independent flags, and absence of network imports.

The skeleton is not connected to the runtime and is not an STT/TTS implementation.

## Planner

- `src/planner/plan-representation.js` — creates an immutable data-only plan representation, validates dependencies, and computes topological order; does not execute actions.
- `testes/planner-plan-representation.test.js` — tests plan structure, statuses, dependencies, cycles, JSON compatibility, and the absence of execution.
- `src/planner/plan-preview.js` — validates a plan and creates an immutable dry-run preview with a deterministic text formatter; it does not request approval or execute actions.
- `testes/planner-plan-preview.test.js` — tests preview ordering/display, source-plan immutability, non-execution, and malformed-input handling.

- `src/planner/plan-executor.js` — runs plans strictly sequentially through the existing ActionRegistry and approval gate; prepares one proposal at a time, retains bounded in-memory results, and fails closed on errors. It does not support hard cancellation of an already-running handler.
- `testes/planner-plan-executor.test.js` — tests per-step CLI confirmation, sequencing, rejection, cancellation, audit/permission/action failure, expiry, deadline, and argument/result limits.
