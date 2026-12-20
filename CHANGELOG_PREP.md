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


## 2026-12-20 — Актуализация публичной документации

- Обновлены README и статусные документы: CI для коммита `469027f` подтвердил 569/569 на Ubuntu и Windows.
- Переписаны манифест контрольной точки и чек-лист сопровождения публичного репозитория; прежние утверждения о приватности и ожидающем CI больше не выдаются за текущий статус.
- Уточнено различие между инфраструктурным рубежом LLM Ready и фактическим подключением реальной модели.
- Усилена двуязычная информация о детской безопасности и будущей доступности для пожилых людей: эти направления обозначены как цели, а не существующие функции.
- Удалён устаревший корневой `README.txt`, описывавший отдельный старый архивный патч.
- Изменения затрагивают только документацию; исходный код и конфигурация не изменялись.
