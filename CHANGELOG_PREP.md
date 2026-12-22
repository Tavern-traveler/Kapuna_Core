# Изменения в подготовительном пакете

[🇷🇺 Русский](CHANGELOG_PREP.md) | [🇬🇧 English](CHANGELOG_PREP.en.md)

## Подготовительный этап 1

- CLI prompt теперь использует имя помощника из конфигурации.
- `CommandRegistry` скрывает внутренний каталог и менеджер разрешений в приватных полях.
- Добавлена проверка имени команды перед поиском и выполнением.
- Добавлены четыре регрессионных теста.
- Добавлены `.gitignore`, `AUDIT_REPORT.md` и `PROJECT_ROADMAP.md`.
- Исправлен статус `LLM_READINESS_REPORT.md`: подключение LLM отложено до устранения блокеров.

## Данные

Файлы в `memory/` и `logs/` сохранены без изменений относительно предоставленного архива. В частности, проблема истории MemoryStore намеренно не исправлялась автоматически.

## Этап 2 — промежуточный инкремент

- Каскадное удаление связанных отношений теперь отражается в истории отдельными событиями `relation_deleted`.
- Исправлено построение последовательности и хеш-цепочки для нескольких событий в рамках одной операции удаления.
- Добавлены два регрессионных теста.
- Полный набор тестов: 359/359.
- Пользовательские файлы `memory/store.json*` не изменялись; совместимость legacy-истории остаётся отдельной задачей.

## 2026-12-19 — Stage 2 MemoryStore increment 2

- Advanced the persisted memory format to v4.
- Added separate `legacyHistory` preservation and a checksummed `baseline` for pre-existing state not represented in modern history.
- Added safe v3 read behavior: no rewrite on read; conversion to v4 occurs on the next actual write.
- Reworked `verifyIntegrity()` to replay entry/relation transitions and compare the replayed state with the current state.
- Added `getLegacyHistory()` and integrity warnings for unverified legacy history/baseline state.
- Added tests for legacy compatibility, invalid transitions, restart lifecycle, and simulated rename failure.
- Full suite: 368/368 passed; source syntax checks: 18/18.
- The three archived memory files remained byte-for-byte unchanged during the analysis.

## 2026-12-20 — LLM boundary hardening and memory writer protection

- Rejected prototype-sensitive provider identifiers (`__proto__`, `prototype`, `constructor`) and added negative configuration tests.
- Added an exclusive lock-file protocol for MemoryStore writes and a SHA-256 revision check under the lock.
- Stale MemoryStore instances now fail with `MEMORY_CONFLICT` instead of silently overwriting another process's committed state.
- Added a multi-process integration test; two independent Node.js processes load the same snapshot, one write succeeds, and the other receives a conflict. The resulting file is reopened and integrity-checked.
- Repeated the multi-process test 10 times successfully.
- Updated MemoryStore, roadmap, LLM readiness, checkpoint and bilingual README documentation.
- Full suite before tool proposal validation: **447/447 passed** on Node.js 22.16.0 (Linux container).
- Original memory files, runtime logs, package-lock.json and source ZIPs remained byte-for-byte unchanged.
- Windows behavior of lock files and replacement rename remains pending CI confirmation.

- Added `ActionRegistry.validate()` for side-effect-free input validation without permission grants or handler execution.
- Added `LLMToolProposalValidator`: validates model proposals against the trusted declared-tool allowlist and ActionRegistry schemas; returns immutable `requiresApproval` proposals and never executes them.

- Full suite after proposal validation: **451/451 passed** on Node.js 22.16.0.

- Added `LLMToolApprovalGate` with short-lived in-memory proposals, explicit approval, synchronous audit-before-execution, trusted `actor: user`, permission recheck, expiry, and one-time/replay protection.
- The gate is intentionally not wired to the CLI/UI or exposed to provider adapters until a trusted confirmation surface is implemented.

- Added approval-gate tests for audit failures, expiry, explicit confirmation, permission recheck, replay, and concurrent approval attempts.
- Full suite after approval gate: **460/460 passed** on Node.js 22.16.0.

- Added fixed limits for pending proposals (128) and lifetime proposal IDs (10,000) to bound approval-gate memory use.
- Full suite after approval-gate capacity limits: **461/461 passed** on Node.js 22.16.0.


- Hardened approval trust: `LLMToolApprovalGate` now requires a host-supplied `approvalAuthorizer` callback and no longer treats a caller-provided boolean as proof of consent. The callback receives an immutable snapshot of the exact proposal; execution is blocked on rejection or callback failure, and concurrent confirmation attempts are reserved/rejected.
- Hardened `ActionRegistry` execution context: caller-selected `assistant` and `system` actors are rejected; only `user` and `unknown` are accepted. Model-supplied actor arguments remain rejected by strict action schemas.
- Added regression coverage for immutable confirmation snapshots, callback failures, concurrent confirmation, and actor impersonation.
- Full suite after trusted approval and actor-context hardening: **465/465 passed** on Node.js 22.16.0.

## 2026-12-20 — CLI approval bridge integration

- Added `src/llm/cli-approval-bridge.js`, which keeps the approval gate behind a private closure and issues a one-use permit only for the exact proposal ID explicitly entered by the human in the CLI.
- Added CLI commands `предложения`, `подтвердить ID`, and `отклонить ID`. The pending list displays the exact action, arguments, required permission, and expiry before the user decides.
- `initializeComponents()` creates and wires the proposal validator, approval gate, and CLI bridge, but keeps all proposal-staging and approval internals private. The staging API will remain unavailable until trusted orchestration can bind returned tool calls to the exact declarations sent in the originating request.
- Added bridge tests for direct-call denial, one-use permits, exact IDs, and concurrent requests; added an end-to-end integration test for staging, listing, confirming, replay rejection, and rejection without execution.
- Full suite: **470/470 passed** on Node.js 22.16.0; exact full restore archive independently extracted and retested at **470/470**.
- JavaScript syntax checks passed. Original memory files, runtime logs, `package-lock.json`, and `config/permissions.json` remained byte-for-byte unchanged.
- This is explicit human intent through the CLI, not cryptographic OS identity verification. GUI confirmation and Windows CI remain pending.

- Security hardening: removed the public `llmToolApproval.prepare()` facade. The current component API cannot stage proposals; the gate and CLI commands remain wired internally for the future trusted orchestration layer.

- After removing the public proposal-staging facade and adding provider-boundary isolation coverage: **470/470 tests passed** on Node.js 22.16.0.


## 2026-12-20 — first text-only mock conversation scenario

- Added `src/llm/conversation-session.js` with a fixed trusted system prompt, bounded in-memory turn history, serialized sends, safe clear behavior, and strict text-only requests.
- The session does not declare tools and has no references to MemoryStore, ActionRegistry, PermissionManager, or approval internals. Tool-call responses are rejected; failed requests do not modify history.
- Exposed the narrow `llmConversationSession` interface from `initializeComponents()` and exported the session class for isolated tests.
- Added unit and integration coverage for successful mock dialogue, failures, tool-call rejection, concurrent sends, history limits, and clear behavior during requests.
- Full suite: **477/477 passed** on Node.js 22.16.0 (Linux container); all source JavaScript syntax checks passed.
- No real provider, network access, API keys, new dependencies, or package-lock changes.


## 2026-12-20 — safe CLI entry point for the mock dialogue

- Added the `диалог <сообщение>` command, which delegates only to `llmConversationSession`; `диалог очистить` clears the in-memory session history.
- When LLM is disabled (the default), the command reports `LLM_DISABLED` without invoking the provider.
- Added integration tests for the enabled mock dialogue path, history clearing, and disabled-by-default behavior.
- Full suite after CLI wiring: **481/481 passed** on Node.js 22.16.0 (Linux container).
- The command has no tool, memory, permission, or approval-gate access.


## Public source-tree preparation

- Removed local diagnostic output, encoding-audit snapshots containing absolute workstation paths, backup copies of test files, and the diagnostic `test-actual-text.js` helper from the publishable source tree.
- `test-actual-text.js` had been auto-discovered by `node --test` due to its filename, despite containing no test assertions. Its removal changes the reported suite count from 520 to 519 without removing a real test.
- Added `config/README.md` documenting the non-secret configuration files and the rule that provider credentials must never be stored in tracked JSON.
- Preserved `logs/README.md` and `memory/README.md` plus `.gitkeep` placeholders; runtime logs and memory state are excluded.
- Re-ran the cleaned source tree on Node.js 22.16.0: **519/519 passed**, 0 failures, 0 skipped; all source JavaScript files passed `node --check`.


## English summary

This preparation changelog records the evolution of the Karina core before real LLM integration. Work includes safer application startup and configuration, MemoryStore integrity and concurrent-writer protection, a separate WorkingMemoryStore, knowledge context and read-only recall, ActionRegistry validation, explicit CLI approval, a text-only in-memory mock dialogue session, and a trusted read-only tool-request orchestration path.

The current LLM configuration remains disabled by default. The optional local Mock profile is for testing only; no real provider, API key, or live network adapter is included. Historical test counts in individual entries refer to the checkpoint at that time and must not be interpreted as the current test result.

The source-tree preparation removes runtime data, local archives, generated workstation-specific artifacts, and other private material from the repository. See the current checkpoint manifest for the latest branch and verification state.

## 2026-12-20 — Публичная документация и аудит разрешений

- Добавлены двуязычные документы о политике открытого проекта, бесплатном использовании, самостоятельном развёртывании, сторонних моделях и конфиденциальности.
- Расширен план развития: отдельные будущие модули для текстов, изображений, аудио и видео, а также учебного и доступного взаимодействия.
- Переработаны устаревшие справки по MemoryStore v4, ActionRegistry, CommandRegistry, ядру, знаниям и безопасности.
- Удалены внутренние исследовательские упоминания из текущих проектных файлов и из `.gitignore`.
- При сверке действий обнаружено отсутствующее начальное разрешение `memory.confirm`; оно добавлено в `config/permissions.json`, добавлен регрессионный тест.
- GitHub Actions на коммите `5719a65` подтвердил 521/521 на Ubuntu и 521/521 на Windows, без ошибок и пропусков. После этого в PR вносились только Markdown-документы.


## 2026-12-20 — Хартия FOC × THHO и правила участия

- Добавлены двуязычные Хартия сообщества и Политика названий и обозначений FOC × THHO.
- Добавлен отдельный обзор истории и философии FOC × THHO, чтобы сохранить творческий контекст без смешения его с лицензией программного обеспечения.
- Прямо указано, что документы FOC × THHO не являются юридической лицензией и не изменяют Apache License 2.0.
- Добавлены пояснительная политика лицензирования, процесс участия с DCO, политика безопасного участия несовершеннолетних и правила проверки сторонних материалов.
- Добавлен двуязычный процесс релизов и безопасности с использованием GitHub Releases, SHA-256 и Security Advisories по мере доступности.
- README, CONTRIBUTING и SECURITY дополнены ссылками и уточнениями. Уточнено различие между самостоятельным использованием помощника детьми и участием молодых авторов в разработке.
- LICENSE.txt, исходный код и конфигурация не изменялись в рамках этого набора документационных изменений.

## 2026-12-21 — native tool-calling and approval round trip

- Added native function-tool transport and response normalization to Ollama and OpenAI-compatible adapters, including local correlation IDs when Ollama omits a call ID.
- Added validated assistant tool-call/tool-result message history and explicit `LLM_CAPABILITY_UNSUPPORTED` mapping for model/server rejection.
- Completed the approval-gated follow-up cycle: each proposal requires CLI approval/rejection; bounded results return to the model only after the full batch is resolved.
- Kept the model allowlist narrow: read operations plus `memory.add` and `working-memory.add`; other mutation, confirmation, and deletion operations remain unadvertised.
- Hid tool-result continuation behind the CLI command closure; the public orchestrator facade exposes only `requestUserMessage()`.
- Added configuration-only LLM status output without network probing, and expanded end-to-end tests for MemoryStore recall and rejected proposals.
- Automated suite: 585/585 passing in Node.js 22.16.0 Linux container. Live Ollama/Phi-4-mini and Windows verification remain pending.

## 2026-12-21 — native tool-calling and approval round trip (English)

- Added native function-tool transport and response normalization to Ollama and OpenAI-compatible adapters, including local correlation IDs when Ollama omits a call ID.
- Added validated assistant tool-call/tool-result message history and explicit `LLM_CAPABILITY_UNSUPPORTED` mapping for model/server rejection.
- Completed the approval-gated follow-up cycle: every proposal requires CLI approval/rejection; bounded results return to the model only after the full batch is resolved.
- Kept the model allowlist narrow: read operations plus `memory.add` and `working-memory.add`; other mutation, confirmation, and deletion operations remain unadvertised.
- Hid tool-result continuation behind the CLI command closure; the public orchestrator facade exposes only `requestUserMessage()`.
- Added configuration-only LLM status output without network probing, and expanded end-to-end tests for MemoryStore recall and rejected proposals.
- Automated suite: 585/585 passing in the Node.js 22.16.0 Linux container. Live Ollama/Phi-4-mini and Windows verification remain pending.


## 2026-12-21 — trusted runtime identity context

- Added `runtime-context.js` to pass the configured provider and model tag to both ordinary dialogue and tool requests as trusted system metadata.
- The prompt explicitly distinguishes provider adapter from model developer and marks developer/architecture unknown unless trusted configuration supplies them; no endpoints or secrets are exposed.
- Expanded runtime-context tests and updated the current automated checkpoint to 589/589 in Node.js 22.16.0 Linux container.

## 2026-12-21 — trusted runtime identity context (English)

- Added `runtime-context.js` to pass the configured provider and model tag to both ordinary dialogue and tool requests as trusted system metadata.
- The prompt explicitly distinguishes provider adapter from model developer and marks developer/architecture unknown unless trusted configuration supplies them; no endpoints or secrets are exposed.
- Expanded runtime-context tests and updated the current automated checkpoint to 589/589 in the Node.js 22.16.0 Linux container.


## 2026-12-21 — tool-history allowlist enforcement

- LLMClient now rejects assistant tool-call history whose tool names are not present in the exact declarations for the current request; tool-result IDs/names must match pending calls.
- Expanded regression coverage for repeated IDs after completion and undeclared tool-history rejection.
- Current automated suite: 590/590 passing in Node.js 22.16.0 Linux container.

## 2026-12-21 — tool-history allowlist enforcement (English)

- LLMClient now rejects assistant tool-call history whose tool names are not present in the exact declarations for the current request; tool-result IDs/names must match pending calls.
- Expanded regression coverage for repeated IDs after completion and undeclared tool-history rejection.
- Current automated suite: 590/590 passing in the Node.js 22.16.0 Linux container.


## 2026-12-21 — bounded tool-result payloads

- Added regression coverage proving oversized tool results are replaced with a bounded safe notice before being sent back to the model.
- Current automated suite: 591/591 passing in Node.js 22.16.0 Linux container.

## 2026-12-21 — bounded tool-result payloads (English)

- Added regression coverage proving oversized tool results are replaced with a bounded safe notice before being sent back to the model.
- Current automated suite: 591/591 passing in the Node.js 22.16.0 Linux container.

## 2026-12-21 — archive-wide LLM boundary audit and corrections

- Corrected Ollama tool-result serialization to use native `tool_name` while preserving shared-contract correlation validation.
- Moved untrusted memory/knowledge context from system role to a separate user-level message in ordinary dialogue.
- Extended conversation timeout and AbortSignal handling to cover context retrieval; pre-aborted requests do not start memory reads, and cancellation during retrieval stops the model call.
- Added short-lived replay tombstones for resolved proposal IDs and stable `LLM_TOOL_PROPOSAL_ALREADY_USED` results.
- Enforced the aggregate tool-result character limit across a whole batch while reserving space for every unresolved call.
- Made proposal rejection return an explicit expiry result for expired proposals.
- Required canonical lower-case provider identifiers without removing custom adapter support.
- Replaced hard-coded Micky CLI messages with the configured assistant identity.
- Updated the local experimental Ollama profile to `ministral-3:3b`; the default `config/llm.json` remains disabled. Local profile and backup files are ignored by Git.
- Added an end-to-end mocked Ollama approval and continuation test. Automated suite: **605/605 passing** in Node.js 22.16.0 Linux container.
- Direct Ministral/Ollama checks were performed by the user; application-adapter live verification, Windows PowerShell, and fresh GitHub Actions remain pending.

## 2026-12-21 — independent Vision service and Windows desktop viewing

- Added a provider-independent `VisionService` and registry, with an independent Ollama image-analysis adapter configured in `config/vision.json`. The current default visual model is `ministral-3:3b`, separate from the active chat LLM.
- Added `DesktopCapture` for one-shot Windows virtual-desktop screenshots. Capture requires the explicit `desktop.capture` permission and is triggered only by the user's `экран посмотреть` command.
- Added CLI commands `экран статус`, `экран разрешить`, `экран запретить`, and `экран посмотреть [вопрос]`. A CLI grant lasts for the current process; `desktop.capture` is not present in the default granted-permissions file.
- Screenshots are held in a unique temporary directory and removed after processing. Image bytes are not written to memory or logs; audit records contain only event metadata.
- Vision analysis is passed as ephemeral, explicitly untrusted supplemental context to the active chat LLM. This keeps the visual model independent and allows another configured chat LLM to consume the same visual analysis.
- No background capture, mouse control, keyboard control, or autonomous screen access was added.
- Added configuration, provider, service, capture, CLI, cancellation, and context-handoff tests. Current suite: **625/625 passing** in Node.js 22.16.0 Linux container.
- Actual Windows desktop capture and a live request to the user's Ollama visual model still require an interactive Windows session; fresh GitHub Actions remain pending.

## 2026-12-21 — ContextManager foundation

- Added `ContextManager` and connected it to `LLMConversationSession` as the preflight context-validation boundary.
- Preserved existing hard limits and fail-closed behaviour; no history trimming, automatic summarization, or disk persistence was introduced.
- Added an injectable token-counter contract. The live session remains explicitly `character-guarded` until a Ministral-compatible counter is verified; no token-window accuracy is claimed.
- Kept Ollama `num_ctx`, model selection, and runtime settings unchanged.
- Added focused tests and bilingual ContextManager documentation; updated the repository file index.
- Focused tests: 19/19 passed. Full-suite result is recorded after the final verification run.

## 2026-12-21 — ContextManager guard alignment

- Corrected the history character guard so the configured 80,000-character history limit is enforced independently instead of being absorbed into the aggregate context allowance.
- Aligned the maximum message count with the full supported package: 40 dialogue messages plus up to four system/runtime/memory/vision messages.
- Included serialized tool schemas in the ContextManager preflight size calculation and passed them to the injected token counter, matching the LLMClient input boundary.
- Added regression tests for the independent history limit, full-capacity message assembly, tool-schema accounting, and malformed tool collections.
- Focused tests: 25/25 passed; full suite: 635/635 passed in the Linux container.

## 2026-12-21 — Tekken v13 token counting and ContextManager integration

- Identified the supplied `Tokenizer_Lab/tekken.json` as Tekken v13 for Ministral 3; its SHA-256 exactly matches the official `Ministral-3-3B-Instruct-2512` tokenizer asset.
- Добавлен JavaScript BPE-счётчик без внешних runtime-зависимостей, строгой проверкой Tekken v13 asset и renderer prompt для Ollama `ministral-3:3b`. Точный pre-tokenizer path сейчас проверяется сравнением; прежнее предположение, что GGUF `pre=default` напрямую означает default pipeline llama.cpp b10242, больше не считается подтверждённым.
- Connected `ContextManager` to both `LLMConversationSession` and `LLMToolRequestOrchestrator`; tool schemas now contribute to the preflight token count as well as serialized-size checks.
- Added optional `providers.ollama.contextWindowTokens`, defaulting to `null`. No model-card maximum or temporary experiment is assumed to be the runtime context window; no `num_ctx` setting was changed.
- Added tokenizer golden-count, hash, tool-serialization, context-budget, configuration, and integration tests. The complete suite passes **649/649** in Node.js 22.16.0 Linux container.
- Live comparison against the user's Ollama 0.32.6 `prompt_eval_count`, actual allocated context-window verification, and Windows PowerShell run remain pending; no real LLM connection was made by this work.


## 2026-12-21 — исследование совместимости подсчёта токенов

В текущую подготовку включён официальный vocabulary asset Tekken v13 для `ministral-3:3b` и JavaScript-токенизатор без внешних runtime-зависимостей. SHA-256 asset: `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`.

Контролируемые сравнения теперь разделяют три пути: токенизацию Mistral Common chat, исходный Tekken pre-tokenizer pattern и текущий production-счётчик Karina на JavaScript; отдельно сопоставляется `prompt_eval_count` Ollama. В четырёх сценариях с System исходный Tekken pattern совпал с Mistral Common (28, 24, 203, 112); production JavaScript counter вернул 29, 25, 206, 120; Ollama сообщила 29, 25, 204, 113. Это указывает на незавершённую проблему совместимости pre-tokenizer/template, но не доказывает, что для всех запросов достаточно одной постоянной поправки.

Все четыре последовательности token ID Mistral начинаются с BOS ID 1 и заканчиваются ID 4, поэтому наблюдаемое отличие Ollama на +1 в первых двух сравнениях нельзя объяснить простым добавлением BOS. В шаблоне Ollama также есть встроенный длинный `SYSTEM_PROMPT`, используемый как fallback, если запрос не содержит SystemMessage: в сценарии только с User Mistral Common насчитала 13, а Ollama — 563. Точное воспроизведение этого fallback token-by-token ещё не завершено. SHA-256 шаблона: `24c6226aca35b16350187fb9125e7cb4e746795c78edd3cb1de45654c7e77181`.

Гипотеза о завершающем переводе строки как причине стабильного смещения Ollama на +1 для System-сценариев ещё проверяется и пока не считается доказанной. Production-поведение токенизатора не менялось на основании неполных данных. `num_ctx` Ollama не менялся, реальная LLM-интеграция не выполнялась.


## 2026-12-21 — перенос и проверка публикационной копии

Публикационная рабочая копия была приведена к актуальной GitHub `main` на `ece5f6760b38df394d33ac74045be3d080a53db7`. Из канонического рабочего дерева перенесено 47 файлов, не относящихся к документации: исходники, тесты и tokenizer assets. SHA-256 совпал для всех 47 файлов; перед заменой 26 существовавших файлов назначения сохранены в резервной копии. Файлы не удалялись, commit и push во время переноса не выполнялись.

Публикационная копия прошла **649/649 тестов** под Node.js 22.16.0 в Windows PowerShell. Тот же подготовленный снимок прошёл 649/649 в Linux-среде. Свежий GitHub Actions для текущего состояния ещё не запускался. Сверка документации проводится отдельно, чтобы сохранить публичные политики и документы сообщества, имеющиеся только в GitHub.


## 2026-12-22 — Stage 2 tokenizer/context calibration

- Confirmed the final LF emitted by the exact Ollama template accounts for the +1 count over Mistral Common in all four controlled explicit-System prompts; no generic +1 correction is introduced.
- Verified from Ollama v0.32.6 source that Mistral 3 compatibility handling can select Tekken even when the original GGUF metadata reports `default`.
- Inspected llama.cpp b10242 BPE merge handling: merge-array pair index is the priority, distinct from the final token's vocabulary rank.
- Validated the exported 269,443-pair merge table against the 131,072-entry Tekken vocabulary; recorded its SHA-256 and structural checks in the Tokenizer Lab.
- Identified two lab implementation gaps: pair priority currently derives from vocabulary rank, and the Tekken whole-fragment lookup is missing.
- Kept production tokenizer, Ollama configuration, `num_ctx`, and real LLM activation unchanged. Full token-ID parity remains open.


## 2026-12-22 — Windows tokenizer asset integrity

- GitHub Actions exposed a Windows-only checkout issue: automatic line-ending conversion changed the working bytes of `Tokenizer_Lab/tekken.json`, causing its pinned SHA-256 check to fail and forcing the context tokenizer into its character-guarded fallback.
- Added a path-specific Git attribute to preserve the tokenizer asset byte-for-byte on Windows and other platforms.
- This is a repository checkout-integrity fix; the tokenizer algorithm and model configuration are unchanged.


## 2026-12-22 — Preserve the complete GGUF merge table

- Added the complete 269,443-record merge-table export as ordered byte-exact parts so the original 3,680,903-byte stream can be reconstructed without alteration.
- Added `Tokenizer_Lab/assemble-merge-table.cjs`, which restores the JSON and verifies the original SHA-256 before writing it.
- Added provenance and license-context documentation for the exported tokenizer metadata.


## Final GitHub Actions verification — 2026-12-22

The complete research-data commit `02df573375b834d70cdc5c8e6fc21ef432fe2da3` passed the GitHub Actions matrix: **649/649 passed, 0 failed on Ubuntu; 649/649 passed, 0 failed on Windows**. Workflow run: [Tests #258](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51001803641). The byte-exact merge-table parts, restoration script, provenance note, and documentation updates are included in this tested commit.


## 2026-12-22 — current GitHub audit and prompt-count calibration

- Reconciled the current repository snapshot with GitHub `main` at the audited code/CI baseline `d93f648d642f3eef102dff072a4bd6fabcd5b515`; the documentation audit commits follow that baseline.
- GitHub Actions [Tests #330](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51082002575) passed on that exact baseline: 657/657 on Windows and 657/657 on Ubuntu, with no failures or skipped tests. Earlier 649/649 results in this changelog remain historical checkpoint results.
- The Tokenizer Lab's user-run comparison against the active Ollama 0.32.6 runner remains 343/343 exact token-ID matches. CI's 343-case diagnostic uses Mistral Common as its reference; these two checks are distinct.
- Live production prompt-count comparison: Ollama reports 29, 25, 204, 113, and 563 across the five cases; Karina JS reports 29, 25, 206, 120, and fails closed on user-only fallback. The +2 and +7 deltas remain open.
- Corrected the template note: terminal LF is present in the explicit-System rendered branch but absent from the no-System fallback branch.
- Repository branch inventory: `main`, `docs/public-readiness-refresh`, `fix/karina-khitory-name`. The two non-main branches are divergent; no branch was merged or deleted.
- No production source code or tokenizer logic was changed in this documentation reconciliation.


## 2026-12-22 — CI after repository audit documentation

GitHub Actions [Tests #366](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51085275923) passed for documentation checkpoint `fdd7535d032e4cbe8330979b15ec7b2d5d3a0dac`: **657/657 on Windows and 657/657 on Ubuntu**, 0 failures and 0 skipped. The original Tekken 343-case Mistral Common comparison passed 343/343 on both OS jobs. The native b10242 compatibility-regex differential was informational (308/343, 35 differences) and configured with `continue-on-error: true`; it did not fail the workflow. This is separate from the user's direct 343/343 active-Ollama-runner result.


## 2026-12-22 — актуальная сверка документации и контрольная точка Stage 1

- Повторно проверена ветка GitHub [`main`](https://github.com/Tavern-traveler/Kapuna_Core/tree/main); проверенная база runtime/исходников/тестов — `ff718147f4c3ed909dc1562c19133a7e0d12c94c`. Последующие изменения в этом проходе затрагивают только документацию.
- Историческая точная проверка предыдущего HEAD: GitHub Actions [Tests #390](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51086152062) прошёл 657/657 на Windows и Ubuntu. Этот запуск больше не является последней проверкой main.
- Исправлена устаревшая формулировка Roadmap: review завершён для текущих CLI, approval-bridge и command entry points; повторять его нужно при добавлении новых точек входа.
- В SECURITY.md добавлено явное предупреждение: строковый actor label/context не является криптографической аутентификацией или доказательством личности.
- Stage 1 не объявляется завершённым. Открыты детерминированный logger lifecycle/flush test и отдельный process-interruption/recovery test. Уже имеющиеся file-replacement (включая simulated rename failure), restart lifecycle и live multi-process conflict tests не считаются отсутствующими и не дублируются.
- Уточнено, что logger.flush() существует и вызывается CLI после application.stop(), но сам Application.stop() не ожидает flush; API ротации/закрытия у logger нет.
- Изменения этого документационного прохода не означают изменения runtime-кода, закрытия Stage 1 или начала LLM-интеграции.


## 2026-12-22 — CI checkpoint before documentation-only follow-up

- Последний завершённый CI точного HEAD перед этим документационным обновлением — [Tests #424](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51110069418) для коммита main `922b9caad7090689affc649bf0f3e1d0438c8ff3`: 657/657 на Windows и Ubuntu, 0 ошибок и 0 пропусков. База runtime/исходников/тестов остаётся `ff718147f4c3ed909dc1562c19133a7e0d12c94c`.
- Последующие изменения этого прохода затрагивают только документацию; runtime/исходники/тесты не менялись.


## 2026-12-22 — закрытие Stage 1

- В `Application.stop()` добавлено ожидание `logger.flush()` перед завершением остановки.
- Добавлены детерминированные тесты: ожидание незавершённого flush, передача ошибки flush и корректный выход приложения из состояния stopping.
- Добавлен тест аварийного завершения дочернего процесса до rename: проверяются неизменность основного снимка MemoryStore, владелец оставшейся блокировки, обнаружение временного файла, безопасная очистка после подтверждённого завершения процесса, повторное открытие, целостность и успешная последующая запись.
- Stage 1 закрыт в рамках текущих CLI/approval-bridge/command surfaces и описанного lifecycle/recovery scope.
- GitHub Actions [Tests #438](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51130570699): **660/660 на Windows и Ubuntu**, 0 ошибок, 0 пропусков.
- Stale/unknown locks остаются fail-closed; автоматическое удаление блокировок не добавлено. API ротации/закрытия logger не добавлены.

## 2026-12-22 — Stage 1 completed

- Stage 1 завершён: добавлены детерминированная проверка жизненного цикла logger/flush и тест контролируемого прерывания процесса при сохранении MemoryStore.
- В SECURITY.md зафиксировано, что строковый actor label/context не является криптографической аутентификацией или доказательством личности.
- PROJECT_ROADMAP.md обновлён: Stage 1 отмечен завершённым, Stage 2 — в процессе.
