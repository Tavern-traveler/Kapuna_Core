# Repository File Index

[English version](#english-version) | [Русская версия](#русская-версия)

## English version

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

- `PROJECT_STATUS_RU_EN.md` — Consolidated bilingual overview of architecture, verification, limitations, and next gates.
- `REPOSITORY_AUDIT_RU_EN.md` — remote GitHub audit snapshot, current commit/CI/branch inventory, evidence boundaries, and outstanding repository-level checks.
- `CONTEXT_MANAGER_RU_EN.md` — ContextManager architecture, context-budget management, limitations, and safety boundaries.

- `Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md` — Calibration log covering the confirmed template LF, BPE analysis, and unresolved tokenizer/template parity differences.
- `Tokenizer_Lab/STAGE2_SOURCE_FINDINGS_RU_EN.md` — Source-level analysis of Ollama v0.32.6, llama.cpp b10242, the GGUF merge table, and concrete JS tokenizer mismatches.
- `Tokenizer_Lab/MERGE_TABLE_PROVENANCE.md` — Provenance, checksum, license context, and restoration instructions for the exported GGUF merge table.
- `Tokenizer_Lab/merge-table-parts/` — ordered byte-exact parts of the exported merge-table JSON; use `assemble-merge-table.cjs` to reconstruct and verify the original file.
- `Tokenizer_Lab/assemble-merge-table.cjs` — restores the merge-table export from ordered parts and verifies its SHA-256 and record count.

- `.gitignore` — Excludes local data, logs, secrets, and other files that must not be committed.
- `.gitattributes` — Preserves the Tekken tokenizer asset byte-for-byte by disabling line-ending conversion for `Tokenizer_Lab/tekken.json`.
- `02_COMMUNITY_CHARTER_RU_EN.md` — Bilingual charter describing community values and principles.
- `03_NAME_BRAND_POLICY_RU_EN.md` — Policy for project names, branding, and identity use.
- `ACCESSIBILITY_AND_ASSISTIVE_USE.md` — Accessibility guidance for using the assistant with assistive technologies.
- `ASSISTANT_BEHAVIOUR_GUIDELINES.md` — Expected assistant communication principles, including honesty, clarity, and gentle humour.
- `AUDIT_REPORT.md` — Technical audit findings, risks, and project-state observations.
- `CHANGELOG_PREP.md` — Russian-language record of preparation-stage changes.
- `CHANGELOG_PREP.en.md` — English version of the preparation-stage change log.
- `CHECKPOINT_MANIFEST.md` — Checkpoint record for Git state, CI, tests, and the current LLM integration boundary.
- `CODE_OF_CONDUCT.md` — Rules for respectful and safe participant conduct.
- `CONTRIBUTING.md` — Instructions for preparing, testing, and proposing code changes.
- `CONTRIBUTOR_DCO_RU_EN.md` — Bilingual Developer Certificate of Origin process; it does not transfer copyright.
- `DOCUMENTATION_STANDARD.md` — Standards for documentation structure, language parity, and maintenance.
- `FOC_THHO_OVERVIEW_RU_EN.md` — Overview of the FOC and THHO initiatives, their purpose, and philosophy.
- `GETTING_STARTED.md` — Beginner guide to preparing and starting the project.
- `LICENSE.txt` — Main license text governing the repository's software code.
- `LICENSE_GUIDE.md` — Guide to the repository license and third-party material handling.
- `LICENSING_POLICY_RU_EN.md` — Bilingual licensing policy for code, documentation, and contributions.
- `LLM_PROVIDER_GUIDE.md` — English guide to the LLM provider architecture and integration process.
- `LLM_PROVIDER_GUIDE.ru.md` — Russian guide to the LLM provider architecture and integration process.
- `LLM_OLLAMA_SETUP_RU_EN.md` — Bilingual guide to importing GGUF into Ollama and safely preparing the local provider.
- `LLM_PROVIDER_MATRIX_RU_EN.md` — Compatibility matrix for models and Ollama/OpenAI-compatible adapters.
- `PREPARATION_STATUS_UPDATE_RU_EN.md` — historical bilingual preparation snapshot dated 2026-12-22; records verification, branch inventory, architecture, and limitations at that checkpoint.
- `LLM_READINESS_REPORT.md` — Russian readiness report for language-model integration and remaining limitations.
- `LLM_READINESS_REPORT.en.md` — English version of the LLM integration readiness report.
- `MINOR_CONTRIBUTORS_POLICY_RU_EN.md` — Bilingual safeguards for contributors who are minors.
- `NOTICE.md` — Attribution and third-party material notices.
- `PROJECT_ROADMAP.md` — Project development stages, completed work, and future milestones.
- `PUBLIC_PROJECT_POLICY.md` — Conditions and restrictions for preparing the repository for public release.
- `PUBLIC_RELEASE_CHECKLIST.md` — Checklist to complete before publishing the project.
- `README.md` — Main project overview, purpose, capabilities, and current status.
- `README.en.md` — English version of the main project overview.
- `RELEASE_AND_SECURITY_PROCESS_RU_EN.md` — Bilingual release and security-report handling process.
- `RELEASING.md` — Technical procedure for preparing and publishing a release.
- `SAFETY.md` — General safe-use guidance and project limitations.
- `SECURITY.md` — Vulnerability reporting policy and secure repository practices.
- `STAGE2_MEMORY_PROGRESS.md` — Progress report on memory and related features in stage two.
- `THIRD_PARTY_MATERIALS_POLICY_RU_EN.md` — Bilingual policy for reviewing third-party material licences, provenance, and safety.
- `THIRD_PARTY_NOTICES.md` — Notices for third-party components and materials.
- `index_info.md` — Short guide to the application's root entry point and component composition.
- `package.json` — Package name and version, description, npm scripts, and project dependencies.
- `package-lock.json` — Locks exact npm dependency versions for reproducible installation.

## Configuration and runtime folders

- `config/README.md` — Purpose of the configuration directory and guidance for its files.
- `config/assistant.json` — Karina's display name, technical name, description, and visual settings.
- `config/assistant_info.md` — Explains the assistant configuration structure and purpose.
- `config/llm.json` — Safe LLM configuration, disabled by default.
- `config/llm.mock.json` — Separate opt-in profile for running the local mock provider in tests.
- `config/llm_info.md` — Describes LLM configuration settings and its safe default state.
- `config/vision.json` — Independent configuration for the local visual model.
- `config/llm.ollama.template.json` — Disabled configuration template for future explicit Ollama activation.
- `config/llm.openai-compatible.template.json` — Disabled template for a compatible chat-completions endpoint.
- `config/permission_info.md` — Explains the difference between the permission catalogue and granted permissions.
- `config/permissions.json` — List of permissions actually granted to the application instance.
- `logs/.gitkeep` — Keeps the empty log directory in Git without committing log data.
- `logs/README.md` — Explains local log storage and why log contents must not be published.
- `memory/.gitkeep` — Keeps the empty memory directory in Git without user data.
- `memory/README.md` — Describes local memory storage and its exclusion from Git.
- `memory/store_info.md` — Guide to the persistent memory-store format.

## Application source

### Actions
- `src/actions/action-registry.js` — Registers actions, validates input schemas, and gates execution through permissions.
- `src/actions/action_core_info.md` — Documents the action registry architecture and execution rules.
- `src/actions/core-actions.js` — Implements built-in memory, knowledge, and application actions.

### Commands
- `src/commands/command-registry.js` — Registers CLI commands and checks access to them.
- `src/commands/commandREG_corecomm_info.md` — Guide to the command registry and built-in CLI commands.
- `src/commands/core-commands.js` — Defines system commands, including memory operations and LLM-session commands.

### Configuration loaders
- `src/config/assistant-config.js` — Loads and validates the assistant identity configuration.
- `src/config/assistant-config_info.md` — Documents the assistant configuration loader and its validation.
- `src/config/llm-config.js` — Validates LLM settings and registered provider configuration.
- `src/config/llm-config_info.md` — Guide to safe LLM configuration loading and validation.
- `src/config/vision-config.js` — Validates and loads the independent Vision configuration.

### Core
- `src/core/app,line,pars,hand,log,res_info.md` — Combined guide to application lifecycle, CLI, parser, logger, and result handling.
- `src/core/application.js` — Manages application startup, shutdown, and lifecycle state.
- `src/core/command-line.js` — Implements the assistant's interactive command-line interface.
- `src/core/command-parser.js` — Parses user input into a command and its arguments.
- `src/core/error-handler.js` — Normalizes and handles application component errors.
- `src/core/logger.js` — Creates the application logger and manages log output.
- `src/core/result.js` — Provides a consistent structure for successful results and failures.

### Entry point
- `src/index.js` — Composes components, wires dependencies, registers actions and commands, and starts the application.
- `src/index_info.md` — Detailed guide to initialization order and component relationships.

### Knowledge
- `src/knowledge/Knowled_info.md` — Guide to the knowledge engine and context construction.
- `src/knowledge/MemoryRecall_info.md` — Documents retrieval of relevant memories.
- `src/knowledge/knowledge-context-builder.js` — Builds bounded context from knowledge and memory for downstream processing.
- `src/knowledge/knowledge-engine.js` — Analyzes memory entries and their relationships.
- `src/knowledge/memory-recall-engine.js` — Searches and ranks relevant memories.

### LLM
- `TOOL_CALLING_INTEGRATION_RU_EN.md` — Guide to native tool calling, the restricted allowlist, and CLI approvals.
- `src/llm/LLMToolRequestOrchestrator_info.md` — Documents the bounded multi-turn tool-calling and CLI approval cycle.
- `src/llm/cli-approval-bridge.js` — Connects explicit CLI user approval to the trusted action-approval gate.

- `src/llm/context-manager.js` — Coordinates validation of message size, history, and available context budget.
- `Tokenizer_Lab/tekken.json` — Official Tekken v13 vocabulary for Ministral 3: token ranks and special tokens; runtime reads it without the Python `.venv`, and the SHA-256 is recorded in the calibration log.
- `src/llm/tokenizers/tekken-v13.js` — Validates the Tekken v13 vocabulary asset and provides diagnostic token counting for prompt preflight; exact pre-tokenizer/template parity with Ollama runtime remains under investigation.
- `src/llm/conversation-session.js` — Manages the text session, bounded history, and ephemeral supplemental context.
- `src/llm/index.js` — Exports the public classes and interfaces of the LLM layer.
- `src/llm/llm-client.js` — Validates requests, selects a provider, and normalizes responses and errors.
- `src/llm/llm_info.md` — Overview of LLM architecture, trust boundaries, and limitations.
- `src/llm/runtime-context.js` — supplies trusted configured provider/model-tag metadata without exposing secrets.
- `src/llm/runtime-context_info.md` — documents trusted runtime identity metadata and its limits.
- `src/llm/provider-error.js` — Defines typed LLM provider errors.
- `src/llm/provider-registry.js` — Stores registered adapters and validates their capabilities.
- `src/llm/providers/mock-provider.js` — Simulates model responses for deterministic tests without network access.
- `src/llm/providers/ollama-provider.js` — Local Ollama chat/tool-call adapter with a loopback-only endpoint, cancellation, and normalized tool results.
- `src/llm/providers/ollama-provider_info.md` — Guide to the Ollama adapter configuration and limitations.
- `src/llm/providers/openai-compatible-provider.js` — Adapter for compatible chat-completions APIs with safe endpoint and key handling.
- `src/llm/providers/openai-compatible-provider_info.md` — OpenAI-compatible adapter configuration and limitations.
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
- `src/vision/vision_info.md` — Documents the Vision subsystem architecture, commands, and security.

### Memory
- `src/memory/WorkingMemoryStore_info.md` — Guide to temporary working memory and its lifecycle.
- `src/memory/memory-store.js` — Implements persistent storage for entries, relations, and history.
- `src/memory/memory-store_info.md` — Documents the persistent memory-store format and guarantees.
- `src/memory/working-memory-store.js` — Stores temporary tasks and states with integrity controls.

### Security
- `src/security/permcon, man, logg_info.md` — Combined guide to permission loading, PermissionManager, and security logging.
- `src/security/permission-config.js` — Loads the granted-permissions configuration and validates its structure.
- `src/security/permission-catalog.js` — Trusted list of permission identifiers accepted by the core.
- `src/security/permission-catalog_info.md` — Explains the permission catalogue and how to extend it safely.
- `src/security/permission-manager.js` — Grants, revokes, and checks permissions with mandatory change auditing.
- `src/security/security-logger.js` — Writes security events to a dedicated log.

## Tests

- `testes/action-registry.test.js` — Tests action registration, schemas, permissions, and execution.
- `testes/application.test.js` — Tests application lifecycle and state.
- `testes/assistant-config.test.js` — Tests assistant configuration loading and validation.
- `testes/cli-approval-bridge.test.js` — Tests one-use explicit action approval through the CLI.
- `testes/command-line.test.js` — Tests the interactive command-line interface.
- `testes/command-parser.test.js` — Tests command and argument parsing.
- `testes/command-registry.test.js` — Tests CLI command registration and permission-gated execution.
- `testes/core-actions.test.js` — Tests built-in application actions.
- `testes/core-commands.test.js` — Tests built-in CLI commands.
- `testes/documentation-bilingual.test.js` — Checks Russian/English sections in `_info.md` guides, bilingual blocks in `_RU_EN.md` documents, and dominant-language checks for `.ru.md` / `.en.md` suffixes.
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

GitHub Actions [Tests #491](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51258238886) was the latest completed CI before this documentation update, for HEAD `f5d3fc2f6bc2ab664c3d59814f8f4299a4209fe5`: **664/664 on Windows and 664/664 on Ubuntu**, with zero failures and skipped tests. The CI's original Tekken/Mistral Common 343-case diagnostic passed 343/343 on both platforms. The separate user-run comparison against the active Ollama runner also passed 343/343, but it is a distinct local test. Production prompt-count calibration remains open (+2/+7). See `REPOSITORY_AUDIT_RU_EN.md` for exact scope and limitations.
## 2026-12-22 calibration documentation

The Tokenizer Lab records the confirmed final-LF differential, Ollama's effective Mistral 3 Tekken selection, GGUF merge-pair priority semantics, merge-table validation, and 343/343 exact token-ID matches against the active Ollama runner for the tested corpus. Production prompt-count calibration remains open (+2/+7); universal prompt/template parity is not claimed.

## 2026-12-22 — Tokenizer Lab Stage 2 parity update

- Tokenizer_Lab/diagnose_ollama_token_id_parity.py — RU/EN: compares exact prompt token IDs with the active Ollama runner for four calibrated explicit-System fixtures.
- Tokenizer_Lab/diagnose_llama_runner_343_parity.py — RU/EN: compares all 343 diagnostic corpus cases against the active llama.cpp runner /tokenize endpoint using the native compatibility splitter.
- Tokenizer_Lab/STAGE2_SOURCE_FINDINGS_RU_EN.md — RU/EN: pinned Ollama/llama.cpp source audit and live 343-case runtime parity evidence.

**Latest verification / Последняя проверка:** 2026-12-22 — four prompt fixtures exact; full corpus 343/343 exact token-ID matches, 0 mismatches against the active Ollama 0.32.6 runner. This closes the Stage 2 tokenization parity gate only for the tested corpus/runtime. Production tokenizer remains unchanged; full chat-template and Kapuna_Core application-path integration remain separate gates.

## 2026-12-22 — Prompt-count calibration status

The latest user-run diagnostic `Tokenizer_Lab/diagnose_prompt_parity.py` compares Mistral Common, Karina JS, and live Ollama `prompt_eval_count` for five cases. Two short explicit-System fixtures match JS and Ollama exactly (29 and 25). The long-System case differs (JS 206, Ollama 204); the multi-line-User case differs (JS 120, Ollama 113). User-only fallback returns 563 from Ollama while the production counter fails closed without explicit System.

The lab runner comparison remains 343/343 exact token-ID matches for its diagnostic corpus. These are separate verification gates. Production prompt counting is still under calibration; do not mark it complete.

No new production code files were added or changed by this documentation update. The existing diagnostic scripts remain the source of reproducible checks. Next step: exact rendered-template bytes and token-ID comparison for the two divergent explicit-System cases.

## Русская версия

# Каталог файлов репозитория

**Текущая ветка:** [main](https://github.com/Tavern-traveler/Kapuna_Core/tree/main). Этот каталог описывает отслеживаемые файлы репозитория и не заявляет о результате текущего CI. Последние проверки смотрите на странице [GitHub Actions](https://github.com/Tavern-traveler/Kapuna_Core/actions).

Этот каталог объясняет назначение отслеживаемых файлов. Здесь описано содержание файлов, а не коммит, которым они были изменены. Рабочие данные, локальные модели и приватные архивы намеренно не перечислены.

## Настройки GitHub

- `.github/ISSUE_TEMPLATE/bug_report.yml` — форма для сообщения об ошибке с нужными диагностическими сведениями.
- `.github/ISSUE_TEMPLATE/config.yml` — настройки отображения шаблонов обращений и ссылок для пользователей.
- `.github/ISSUE_TEMPLATE/feature_request.yml` — форма предложения новой функции или улучшения.
- `.github/dependabot.yml` — расписание автоматических проверок обновлений зависимостей.
- `.github/pull_request_template.md` — структура описания изменений при создании pull request.
- `.github/workflows/tests.yml` — CI-процесс установки Node.js-зависимостей и запуска тестов на поддерживаемых ОС.

## Корневые документы и правила проекта

- `PROJECT_STATUS_RU_EN.md` — единый актуальный обзор архитектуры, проверок, ограничений и ближайших контрольных точек.
- `REPOSITORY_AUDIT_RU_EN.md` — Снимок удалённого аудита GitHub, текущий commit/CI/список веток, границы подтверждений и оставшиеся проверки уровня репозитория.
- `CONTEXT_MANAGER_RU_EN.md` — архитектура ContextManager, управление бюджетом контекста, ограничения и границы безопасности.

- `Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md` — журнал калибровки, подтверждённый LF шаблона, анализ BPE и открытые расхождения tokenizer/template parity.
- `Tokenizer_Lab/STAGE2_SOURCE_FINDINGS_RU_EN.md` — анализ исходников Ollama v0.32.6 и llama.cpp b10242, merge-таблицы GGUF и конкретных расхождений JS-токенизатора.
- `Tokenizer_Lab/MERGE_TABLE_PROVENANCE.md` — происхождение, контрольная сумма, лицензия и инструкция восстановления экспортированной GGUF merge-таблицы.
- `Tokenizer_Lab/merge-table-parts/` — упорядоченные части экспортированной merge-таблицы, сохранённые без изменения байтов; используйте `assemble-merge-table.cjs`, чтобы восстановить исходный файл и проверить его.
- `Tokenizer_Lab/assemble-merge-table.cjs` — восстанавливает экспорт merge-таблицы из упорядоченных частей и проверяет SHA-256 и количество записей.

- `.gitignore` — исключает локальные данные, журналы, секреты и другие файлы, которые нельзя добавлять в Git.
- `.gitattributes` — фиксирует байтовую целостность Tekken tokenizer asset, запрещая преобразование окончаний строк для `Tokenizer_Lab/tekken.json`.
- `02_COMMUNITY_CHARTER_RU_EN.md` — двуязычная хартия ценностей и принципов сообщества.
- `03_NAME_BRAND_POLICY_RU_EN.md` — правила использования названий, бренда и идентичности проекта.
- `ACCESSIBILITY_AND_ASSISTIVE_USE.md` — рекомендации по доступности и корректному использованию помощника с ассистивными технологиями.
- `ASSISTANT_BEHAVIOUR_GUIDELINES.md` — ожидаемые нормы общения помощника, включая честность, ясность и бережный юмор.
- `AUDIT_REPORT.md` — результаты технического аудита, найденные риски и замечания по состоянию проекта.
- `CHANGELOG_PREP.md` — журнал подготовительных изменений на русском языке.
- `CHANGELOG_PREP.en.md` — английская версия журнала подготовительных изменений.
- `CHECKPOINT_MANIFEST.md` — контрольная точка Git, CI, тестов и текущей границы LLM-интеграции.
- `CODE_OF_CONDUCT.md` — правила уважительного и безопасного поведения участников.
- `CONTRIBUTING.md` — порядок подготовки изменений, проверок и предложений кода.
- `CONTRIBUTOR_DCO_RU_EN.md` — двуязычная процедура подтверждения происхождения вклада без передачи авторских прав.
- `DOCUMENTATION_STANDARD.md` — требования к структуре, языкам и сопровождению документации.
- `FOC_THHO_OVERVIEW_RU_EN.md` — описание инициатив FOC и THHO, их назначения и философии.
- `GETTING_STARTED.md` — начальное руководство по подготовке и запуску проекта.
- `LICENSE.txt` — основной текст лицензии, применяемой к программному коду репозитория.
- `LICENSE_GUIDE.md` — пояснение состава лицензии и правил работы с внешними материалами.
- `LICENSING_POLICY_RU_EN.md` — двуязычная политика лицензирования кода, документации и вкладов.
- `LLM_PROVIDER_GUIDE.md` — английское руководство по архитектуре и подключению LLM-провайдеров.
- `LLM_PROVIDER_GUIDE.ru.md` — русское руководство по архитектуре и подключению LLM-провайдеров.
- `LLM_OLLAMA_SETUP_RU_EN.md` — двуязычное руководство по импорту GGUF в Ollama и безопасной подготовке локального провайдера.
- `LLM_PROVIDER_MATRIX_RU_EN.md` — матрица совместимости моделей и адаптеров Ollama/OpenAI-compatible.
- `PREPARATION_STATUS_UPDATE_RU_EN.md` — исторический двуязычный снимок подготовки от 22.12.2026; содержит сведения о проверках, ветках, архитектуре и ограничениях на тот момент.
- `LLM_READINESS_REPORT.md` — отчёт о готовности ядра к подключению языковой модели и оставшихся ограничениях.
- `LLM_READINESS_REPORT.en.md` — английская версия отчёта о готовности к LLM-интеграции.
- `MINOR_CONTRIBUTORS_POLICY_RU_EN.md` — двуязычные меры безопасности для несовершеннолетних участников.
- `NOTICE.md` — сведения об авторстве и сторонних материалах, требующих уведомления.
- `PROJECT_ROADMAP.md` — этапы развития проекта, завершённые задачи и будущие контрольные точки.
- `PUBLIC_PROJECT_POLICY.md` — условия и ограничения подготовки репозитория к публичному открытию.
- `PUBLIC_RELEASE_CHECKLIST.md` — проверочный список перед публикацией проекта.
- `README.md` — основное описание проекта, его назначения, возможностей и текущего статуса.
- `README.en.md` — английская версия основного описания проекта.
- `RELEASE_AND_SECURITY_PROCESS_RU_EN.md` — двуязычное описание выпуска версий и обработки сообщений о безопасности.
- `RELEASING.md` — техническая процедура подготовки и выпуска версии.
- `SAFETY.md` — общие правила безопасного использования и ограничения проекта.
- `SECURITY.md` — политика сообщения об уязвимостях и безопасной работы с репозиторием.
- `STAGE2_MEMORY_PROGRESS.md` — отчёт о развитии памяти и связанных функций второго этапа.
- `THIRD_PARTY_MATERIALS_POLICY_RU_EN.md` — двуязычные правила проверки лицензий, происхождения и безопасности сторонних материалов.
- `THIRD_PARTY_NOTICES.md` — перечень уведомлений о сторонних компонентах и материалах.
- `index_info.md` — краткое назначение корневой точки входа и сборки компонентов приложения.
- `package.json` — имя и версия пакета, описание, команды npm и зависимости проекта.
- `package-lock.json` — фиксирует точные версии npm-зависимостей для воспроизводимой установки.

## Конфигурация и рабочие каталоги

- `config/README.md` — назначение каталога конфигурации и правила обращения с его файлами.
- `config/assistant.json` — имя, техническое имя, описание и визуальные параметры Карины.
- `config/assistant_info.md` — поясняет структуру и назначение конфигурации помощника.
- `config/llm.json` — безопасная конфигурация LLM, выключенная по умолчанию.
- `config/llm.mock.json` — отдельный профиль явного запуска локального mock-провайдера для тестов.
- `config/llm_info.md` — описывает параметры и безопасное состояние LLM-конфигурации.
- `config/vision.json` — независимая конфигурация локальной Visual-модели.
- `config/llm.ollama.template.json` — выключенный шаблон конфигурации для будущего явного включения Ollama.
- `config/llm.openai-compatible.template.json` — выключенный шаблон совместимого chat-completions endpoint.
- `config/permission_info.md` — объясняет различие между каталогом допустимых прав и выданными разрешениями.
- `config/permissions.json` — список разрешений, фактически выданных экземпляру приложения.
- `logs/.gitkeep` — сохраняет пустой каталог журналов в Git без самих журналов.
- `logs/README.md` — объясняет назначение локальных журналов и запрет на публикацию их содержимого.
- `memory/.gitkeep` — сохраняет пустой каталог памяти в Git без пользовательских данных.
- `memory/README.md` — описывает локальное хранение данных памяти и правила их исключения из Git.
- `memory/store_info.md` — справка о формате постоянного хранилища памяти.

## Исходный код приложения

### Действия
- `src/actions/action-registry.js` — регистрирует действия, проверяет входные схемы и контролирует выполнение через разрешения.
- `src/actions/action_core_info.md` — описывает архитектуру реестра действий и системные правила выполнения.
- `src/actions/core-actions.js` — содержит встроенные действия памяти, знаний и приложения.

### Команды
- `src/commands/command-registry.js` — регистрирует команды CLI и проверяет доступ к ним.
- `src/commands/commandREG_corecomm_info.md` — справка по реестру команд и встроенным CLI-командам.
- `src/commands/core-commands.js` — определяет системные команды, включая управление памятью и LLM-сессией.

### Загрузчики конфигурации
- `src/config/assistant-config.js` — загружает и проверяет конфигурацию идентичности помощника.
- `src/config/assistant-config_info.md` — описывает загрузчик конфигурации помощника и его проверки.
- `src/config/llm-config.js` — проверяет настройки LLM и параметры зарегистрированных провайдеров.
- `src/config/llm-config_info.md` — справка по безопасной загрузке и проверке LLM-конфигурации.
- `src/config/vision-config.js` — проверяет и загружает отдельную конфигурацию Vision.

### Ядро
- `src/core/app,line,pars,hand,log,res_info.md` — общий справочник по жизненному циклу приложения, CLI, парсеру, логгеру и результатам.
- `src/core/application.js` — управляет запуском, остановкой и состоянием приложения.
- `src/core/command-line.js` — реализует интерактивную командную строку помощника.
- `src/core/command-parser.js` — разбирает текстовую строку пользователя в команду и аргументы.
- `src/core/error-handler.js` — нормализует и обрабатывает ошибки компонентов приложения.
- `src/core/logger.js` — создаёт журнал приложения и управляет записью логов.
- `src/core/result.js` — предоставляет единый формат успешных результатов и ошибок.

### Точка входа
- `src/index.js` — собирает компоненты, связывает зависимости, регистрирует действия и команды, запускает приложение.
- `src/index_info.md` — подробная справка по порядку инициализации и связям компонентов.

### Знания
- `src/knowledge/Knowled_info.md` — справка по движку знаний и формированию контекста.
- `src/knowledge/MemoryRecall_info.md` — описывает поиск и извлечение релевантных воспоминаний.
- `src/knowledge/knowledge-context-builder.js` — собирает ограниченный контекст из знаний и памяти для дальнейшей обработки.
- `src/knowledge/knowledge-engine.js` — анализирует записи памяти и связи между ними.
- `src/knowledge/memory-recall-engine.js` — ищет и ранжирует подходящие воспоминания.

### Языковая модель
- `TOOL_CALLING_INTEGRATION_RU_EN.md` — описание нативного tool calling, ограниченного allowlist и CLI-подтверждений.
- `src/llm/LLMToolRequestOrchestrator_info.md` — описывает ограниченный многоходовый цикл tool calling и CLI-подтверждений.
- `src/llm/cli-approval-bridge.js` — связывает явное подтверждение пользователя в CLI с безопасным шлюзом действий.

- `src/llm/context-manager.js` — координирует проверку размера сообщений, истории и доступного бюджета контекста.
- `Tokenizer_Lab/tekken.json` — официальный словарь Tekken v13 для Ministral 3: ранги токенов и специальные токены; runtime использует файл без Python `.venv`, SHA-256 указан в журнале калибровки.
- `src/llm/tokenizers/tekken-v13.js` — проверяет Tekken v13 vocabulary asset и выполняет диагностический подсчёт токенов для prompt preflight; точное совпадение pre-tokenizer/template с runtime Ollama ещё исследуется.
- `src/llm/conversation-session.js` — управляет текстовой сессией, ограниченной историей и временным дополнительным контекстом.
- `src/llm/index.js` — экспортирует публичные классы и интерфейсы LLM-слоя.
- `src/llm/llm-client.js` — проверяет запросы, ограничивает бюджеты ввода/вывода, выбирает провайдера и нормализует ответы и ошибки.
- `src/llm/llm_info.md` — обзор архитектуры, границы доверия и ограничения LLM-слоя.
- `src/llm/runtime-context.js` — передаёт модели доверенные сведения о настроенном провайдере и model tag, не раскрывая секреты.
- `src/llm/runtime-context_info.md` — описывает доверенные метаданные идентичности runtime и границы их достоверности.
- `src/llm/provider-error.js` — определяет типизированные ошибки LLM-провайдеров.
- `src/llm/provider-registry.js` — хранит зарегистрированные адаптеры и проверяет их возможности.
- `src/llm/providers/mock-provider.js` — имитирует ответы модели для повторяемых тестов без сети.
- `src/llm/providers/ollama-provider.js` — локальный адаптер Ollama chat/tool calling с loopback-only endpoint, отменой и нормализацией вызовов.
- `src/llm/providers/ollama-provider_info.md` — справка по ограничениям и настройке Ollama adapter.
- `src/llm/providers/openai-compatible-provider.js` — адаптер для совместимых chat-completions API с безопасной обработкой endpoint и ключей.
- `src/llm/providers/openai-compatible-provider_info.md` — описание настроек и ограничений OpenAI-compatible adapter.
- `src/llm/providers/http-utils.js` — ограниченное потоковое чтение HTTP-ответов.
- `src/llm/tool-approval-gate.js` — хранит предложения действий и требует явного доверенного подтверждения перед выполнением.
- `src/llm/tool-proposal-validator.js` — проверяет предложения модели по списку разрешённых инструментов и схемам действий.
- `src/llm/tool-request-orchestrator.js` — выполняет ограниченные циклы tool calling с фиксированным allowlist и обязательным подтверждением.

### Лаборатория токенизатора

- `Tokenizer_Lab/diagnose_pretokenizer_paths.py` — диагностически сравнивает варианты pre-tokenizer paths; исследовательский скрипт, не production runtime.
- `Tokenizer_Lab/diagnose_prompt_parity.py` — помогает сопоставлять rendered prompts и tokenizer counts между путями диагностики.

### Зрение
- `VISION_DESKTOP_GUIDE_RU_EN.md` — руководство по независимому Vision-сервису и безопасному просмотру рабочего стола.
- `src/vision/desktop-capture.js` — выполняет разовый разрешённый захват рабочего стола Windows с временной очисткой.
- `src/vision/index.js` — экспортирует публичные компоненты подсистемы Vision.
- `src/vision/ollama-vision-provider.js` — передаёт изображение локальной Visual-модели через Ollama.
- `src/vision/vision-provider-registry.js` — регистрирует независимые адаптеры анализа изображений.
- `src/vision/vision-service.js` — общий сервис Vision с лимитами, отменой и нормализацией результатов.
- `src/vision/vision_info.md` — описывает архитектуру, команды и безопасность подсистемы зрения.

### Память
- `src/memory/WorkingMemoryStore_info.md` — справка о временной рабочей памяти и её жизненном цикле.
- `src/memory/memory-store.js` — реализует постоянное хранилище записей, отношений и истории.
- `src/memory/memory-store_info.md` — описывает формат и гарантии постоянного хранилища памяти.
- `src/memory/working-memory-store.js` — хранит временные задачи и состояния с контролем целостности.

### Безопасность
- `src/security/permcon, man, logg_info.md` — общий справочник загрузчика разрешений, PermissionManager и журнала безопасности.
- `src/security/permission-config.js` — загружает конфигурацию выданных разрешений и проверяет её структуру.
- `src/security/permission-catalog.js` — доверенный перечень идентификаторов разрешений, допустимых в ядре.
- `src/security/permission-catalog_info.md` — объясняет назначение каталога и порядок расширения списка разрешений.
- `src/security/permission-manager.js` — выдаёт, отзывает и проверяет разрешения с обязательным аудитом изменений.
- `src/security/security-logger.js` — записывает события безопасности в отдельный журнал.

## Тесты

- `testes/action-registry.test.js` — проверяет регистрацию действий, схемы, разрешения и выполнение.
- `testes/application.test.js` — проверяет жизненный цикл и состояние приложения.
- `testes/assistant-config.test.js` — проверяет загрузку и валидацию конфигурации помощника.
- `testes/cli-approval-bridge.test.js` — проверяет одноразовое явное подтверждение действий через CLI.
- `testes/command-line.test.js` — проверяет интерактивную командную строку.
- `testes/command-parser.test.js` — проверяет разбор команд и аргументов.
- `testes/command-registry.test.js` — проверяет регистрацию и выполнение CLI-команд с разрешениями.
- `testes/core-actions.test.js` — проверяет встроенные действия приложения.
- `testes/core-commands.test.js` — проверяет встроенные команды CLI.
- `testes/documentation-bilingual.test.js` — проверяет русские и английские разделы в справках `_info.md` и двуязычные блоки в документах `_RU_EN.md`, а также соответствие основного языка суффиксам `.ru.md` / `.en.md`.
- `testes/error-handler.test.js` — проверяет обработку и нормализацию ошибок.
- `testes/fixtures/permissions-read-only.json` — тестовая конфигурация только с разрешениями чтения.
- `testes/integration.test.js` — проверяет совместную работу и изоляцию компонентов ядра.
- `testes/knowledge-actions.test.js` — проверяет действия, связанные с анализом знаний.
- `testes/knowledge-context-actions.test.js` — проверяет действия формирования контекста знаний.
- `testes/knowledge-context-builder.test.js` — проверяет сборку и ограничения контекста.
- `testes/knowledge-engine.test.js` — проверяет анализ знаний и отношений.
- `testes/llm-client.test.js` — проверяет контракты LLMClient, ограничения, тайм-ауты и ошибки.
- `testes/llm-config.test.js` — проверяет безопасные значения и валидацию конфигурации LLM.
- `testes/llm-conversation-session.test.js` — проверяет историю и поведение текстовой LLM-сессии.
- `testes/llm-integration.test.js` — проверяет сборку LLM-компонентов и отключённое состояние по умолчанию.
- `testes/tekken-v13-tokenizer.test.js` — проверяет целостность Tekken v13, контрольные подсчёты и Ollama prompt rendering.
- `testes/desktop-capture.test.js` — проверяет разрешения, проверку PNG, временную очистку и аудит захвата.
- `testes/ollama-vision-provider.test.js` — проверяет передачу изображений локальной Ollama Vision-модели.
- `testes/vision-config.test.js` — проверяет независимую конфигурацию Vision.
- `testes/vision-cross-provider.test.js` — подтверждает использование Visual-описания другой разговорной LLM.
- `testes/vision-service.test.js` — проверяет лимиты, отмену и тайм-аут Vision-сервиса.
- `testes/llm-provider-registry.test.js` — проверяет регистрацию и проверку возможностей провайдеров.
- `testes/ollama-provider.test.js` — проверяет локальный Ollama adapter, HTTP-контракт, отмену, ошибки и отключённое состояние.
- `testes/openai-compatible-provider.test.js` — проверяет совместимый chat API, endpoint, ключи окружения, ошибки и запрет инструментов.
- `testes/llm-tool-approval-gate.test.js` — проверяет срок действия, аудит и одноразовое подтверждение предложений.
- `testes/llm-tool-proposal-validator.test.js` — проверяет валидацию предложений модели без их исполнения.
- `testes/llm-tool-request-orchestrator.test.js` — проверяет ограниченный список инструментов и подготовку запросов.
- `testes/logger.test.js` — проверяет запись, изоляцию и сброс журналов.
- `testes/memory-actions.test.js` — проверяет действия чтения, записи, подтверждения и удаления памяти.
- `testes/memory-commands.test.js` — проверяет команды управления памятью.
- `testes/memory-history-replay.test.js` — проверяет воспроизведение истории изменений памяти.
- `testes/memory-integrity-enhanced.test.js` — проверяет расширенные гарантии целостности памяти.
- `testes/memory-integrity.test.js` — проверяет базовые механизмы проверки целостности памяти.
- `testes/memory-legacy-compatibility.test.js` — проверяет совместимость со старыми форматами памяти.
- `testes/memory-multi-instance.test.js` — проверяет безопасную работу нескольких экземпляров хранилища.
- `testes/memory-persistence-lifecycle.test.js` — проверяет сохранение, загрузку и жизненный цикл памяти.
- `testes/memory-recall-engine.test.js` — проверяет поиск и ранжирование воспоминаний.
- `testes/memory-recall-integration.test.js` — проверяет интеграцию механизма извлечения воспоминаний.
- `testes/memory-store-cascade.test.js` — проверяет каскадные изменения в хранилище памяти.
- `testes/memory-store-deleted-relations.test.js` — проверяет обработку удалённых связей.
- `testes/memory-store-migration-relations.test.js` — проверяет миграцию структуры отношений памяти.
- `testes/memory-store-problem-entry.test.js` — проверяет обработку проблемных записей памяти.
- `testes/memory-store.test.js` — проверяет базовые операции хранилища памяти.
- `testes/memory-v3-baseline.test.js` — фиксирует базовые требования к версии MemoryStore v3.
- `testes/permission-config.test.js` — проверяет загрузку, структуру и допустимость конфигурации разрешений.
- `testes/permission-manager.test.js` — проверяет выдачу, отзыв, проверку и аудит разрешений.
- `testes/result.test.js` — проверяет единый формат результатов и ошибок.
- `testes/security-logger.test.js` — проверяет запись событий безопасности.
- `testes/working-memory-actions.test.js` — проверяет действия над рабочей памятью.
- `testes/working-memory-store.test.js` — проверяет хранение, переходы состояния и целостность рабочей памяти.

---

Обновляйте каталог при добавлении, удалении файла или изменении его назначения. Описания должны быть краткими, фактическими и равнозначными на русском и английском языках.

## Примечание о текущей проверке

GitHub Actions [Tests #491](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51258238886) был последним завершённым CI до этого документационного обновления и проверял HEAD `f5d3fc2f6bc2ab664c3d59814f8f4299a4209fe5`: **664/664 на Windows и 664/664 на Ubuntu**, ошибок и пропусков нет. Исходная диагностика Tekken/Mistral Common на 343 сценариях прошла 343/343 на обеих платформах. Отдельная пользовательская проверка против активного Ollama runner также дала 343/343, но это самостоятельный локальный тест. Калибровка production prompt counter остаётся открытой (+2/+7). Точные границы и ограничения приведены в `REPOSITORY_AUDIT_RU_EN.md`.
## Документация калибровки

В Tokenizer Lab зафиксированы подтверждённое различие завершающего LF, фактический выбор Tekken для Mistral 3 в Ollama, приоритеты merge-пар GGUF, проверка merge-таблицы и точное совпадение token ID в 343/343 случаях с активным runner Ollama на проверенном корпусе. Калибровка production prompt counter остаётся открытой (+2/+7); универсальное совпадение prompt/template не заявляется.

## Обновление parity Stage 2

Сравнивает точные prompt token ID с активным Ollama runner для четырёх калиброванных fixtures с явным System.
Сравнивает все 343 случая диагностического корпуса с endpoint /tokenize активного llama.cpp runner через нативный compatibility splitter.
Аудит закреплённых исходников Ollama/llama.cpp и результаты live runtime parity для 343 случаев.

Четыре prompt fixtures совпали точно; полный корпус — 343/343 exact token-ID matches, 0 расхождений против активного runner Ollama 0.32.6. Это закрывает только рубеж tokenization parity Stage 2 для проверенного корпуса/runtime. Production-токенизатор не изменён; полная parity chat template и интеграция через приложение Kapuna_Core остаются отдельными рубежами.

## Статус калибровки prompt count

Последняя диагностика пользователя `Tokenizer_Lab/diagnose_prompt_parity.py` сравнивает Mistral Common, Karina JS и реальный `prompt_eval_count` Ollama в пяти сценариях. Два коротких теста с явным System совпадают между JS и Ollama точно (29 и 25). Для длинного System есть расхождение (JS 206, Ollama 204), для многострочного User — тоже (JS 120, Ollama 113). В fallback-сценарии только с User Ollama возвращает 563 токена, а production counter безопасно отказывает без явного System.

Сравнение с лабораторным runner по-прежнему даёт 343/343 точных совпадений token ID на диагностическом корпусе. Это отдельный рубеж проверки. Подсчёт production prompt всё ещё калибруется; не отмечайте его как завершённый.

В этом обновлении документации новые production-файлы кода не добавлялись и существующие не менялись. Источником воспроизводимых проверок остаются имеющиеся диагностические скрипты. Следующий шаг — сравнить точные байты отрендеренного шаблона и массивы token ID для двух расходящихся сценариев с явным System.
