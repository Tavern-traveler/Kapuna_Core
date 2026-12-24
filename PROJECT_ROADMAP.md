# Karina Hitori / Kapuna_Core — Development Roadmap
# План развития Карины Хитори / Kapuna_Core

Checkpoint / Контрольная точка: 2026-12-23

## English

### Product vision

Kapuna_Core is intended to become a friendly, modular, privacy-respecting personal assistant that people can run themselves, inspect, adapt, and improve. It should be useful to adults, young people under appropriate safeguards, beginners, older adults, and people who benefit from accessible interaction.

The project is intended to remain free to use and self-host under Apache License 2.0. There must be no mandatory subscription, forced cloud account, artificial feature lock, or undisclosed telemetry in the core. Optional third-party providers, model weights, hosting, and compute resources may have separate licences or costs; these must be disclosed and must never be presented as a mandatory Kapuna_Core payment.

### Core principles

- Keep Kapuna_Core independent from Mukku_Core; do not mix source, configuration, memory, or project history.
- Local-first operation and data minimization. Remote processing must be explicit, documented, and opt-in.
- No real LLM provider or external service is enabled automatically.
- Treat model output and retrieved content as untrusted data.
- Require trusted validation and explicit human approval for consequential actions.
- Preserve author notices, licence obligations, and third-party provenance.
- Document features as implemented, tested, experimental, planned, or unavailable.
- Keep Russian and English documentation semantically equivalent.
- Test safety, accessibility, privacy, and platform-specific behaviour rather than relying on test counts alone.

### Stage 0 — Inventory and baseline audit (completed)

- Initial archive and repository structure were inventoried.
- The initial source test baseline was 408/408.
- Preparation work was published through PR #10 and merged into `main` on 2026-12-20.
- The duplicate repository was not treated as a backup because it had not been populated and verified.
- Runtime memory, logs, local archives, and personal data are not intended for source control.

### Stage 1 — Identity, application lifecycle, and security foundation (completed; 2026-12-22)

Implemented:
- Assistant identity is loaded from configuration.
- Application lifecycle, command handling, logging, action registration, and permission checks have dedicated components and tests.
- ActionRegistry and PermissionManager keep their internal registries private.
- ActionRegistry validates input and rechecks permissions at execution.
- Security audit failures block protected permission changes.

Verification completed:
- The entry-point review covers the current CLI, approval-bridge, and command surfaces. Review every future UI, plugin, service, or other host entry point when it is introduced.
- A string actor label/context is an audit/routing label, not cryptographic authentication or proof of caller identity. The trusted host must establish the principal at the boundary.
- Logger lifecycle: deterministic tests prove pending writes are awaited by flush; Application.stop() awaits logger.flush(); flush failures propagate while the application leaves the stopping state. The logger has no explicit rotate() or close() API; log rotation is not implemented.
- Controlled persistence interruption: a child process exits inside the rename boundary after writing its temporary snapshot. The test verifies that the primary snapshot remains unchanged, the lock belongs to the terminated child, and the orphan temporary file is detectable. It removes the lock only after observing child termination and confirming the recorded PID/host, then reopens MemoryStore, verifies integrity, confirms only committed data is present, performs a new write, and checks that no lock or temporary file remains.
- GitHub Actions [Tests #438](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51130570699) passed on the code/test commit `48cec0783b1769e3581d14b4b9b8a80135c44cd1`: **660/660 on Windows and 660/660 on Ubuntu**, 0 failures and 0 skipped tests.

Operational boundary:
- MemoryStore remains fail-closed for stale/unknown locks. The crash test performs explicit, owner-verified cleanup after the child has exited; it does not claim that MemoryStore automatically removes stale locks.
- The current logger has no rotation or close API. Do not introduce a rotation policy without a separate design decision.

### Stage 2 — Persistent and working memory (completed; 2026-12-23)

Implemented:
- MemoryStore v4 separates modern hash-chain history, preserved legacy history, and baseline state.
- Entry and relation operations, replay, migration, and integrity checks have automated tests.
- Concurrent writers use a lock/revision check; stale writers fail with a conflict instead of silently overwriting newer data.
- Both MemoryStore and WorkingMemoryStore flush completed temporary snapshots with FileHandle.sync() and close the handle before rename.
- Automated tests cover partial temporary writes, sync failures, rename failures, controlled child-process interruption before rename, owner-verified cleanup, restart, and stale-writer conflicts.
- Explicit-path backup validation runs against isolated temporary copies, verifies both stores, and does not modify source backups.
- A safe target-volume Windows verification command and bilingual backup/restore/migration procedures are provided.
- Runtime user memory is kept out of the repository.

Verification:
- GitHub Actions [Tests #51289159765](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51289159765) passed on the exact pre-documentation HEAD `eb2226bf847f9f81fa21c8987ea52e8047456f3c`: **672/672 on Windows and 672/672 on Ubuntu**, 0 failures and 0 skips.
- The Windows CI job's memory-storage replacement check passed. The Ubuntu job does not run this Windows-specific step.
- The user ran `npm run memory:windows:verify` locally on the actual E: volume with Node.js v22.23.4. MemoryStore and WorkingMemoryStore replaced existing files, reopened, and passed integrity checks; no temporary or lock files remained.
- The user ran the six targeted Windows test files: **35/35 passed**, 0 failures and 0 skips. Coverage includes persistence lifecycle, multi-instance conflicts, backup validation, legacy compatibility, relation migration, and v3 baseline recovery.
- Separate manual Windows stale-lock checks passed for both MemoryStore and WorkingMemoryStore. Each returned its store-specific lock timeout, preserved the lock file, and left the memory file unchanged.
- Tekken token-ID parity passed **343/343** on both CI platforms.

Stage 2 is complete for the implemented backup/migration, persistence/recovery, target-volume replacement, concurrency, and stale-lock verification scope.

Remaining operational limitations:
- Never automatically select backups, lock files, or temporary files, and never invent historical events.
- Hash chains detect inconsistencies; they are not a digital signature against an attacker who can rewrite the complete store.
- Do not claim complete power-loss durability: the parent directory is not synchronized after rename; actual power-loss and directory-metadata durability were not tested.

### Stage 3 — Knowledge and retrieval (completed as provenance infrastructure; vetted pilot skeleton only, runtime integration deferred)

Implemented:
- KnowledgeEngine distinguishes confirmed, unverified, and rejected information.
- KnowledgeContextBuilder preserves sources, confidence, and contradictions while enforcing size limits.
- MemoryRecallEngine provides bounded, read-only lexical retrieval.
- The paired Knowledge Provenance Design ADRs document source-string provenance, record timestamps, confidence semantics, and external-source validity/trust gaps. MemoryStore v4 and confidence semantics remain unchanged.
- A separate read-only `src/knowledge/vetted/` pilot skeleton provides local schema-checked loading and bounded lexical retrieval, without network access, embeddings, MemoryStore writes, or action/command integration.
- Its data directory contains only a technical PLACEHOLDER. No real medical content, reviewed source, or approved licence is included. Retrieval is not wired into runtime context; this is not a working first-aid assistant.

Remaining:
- Real records require human review of source authenticity, licence, jurisdiction, freshness, and applicability before inclusion.
- Keep embeddings, external retrieval services, internet access, automatic updates, and runtime integration deferred until separately reviewed and approved.

### Stage 4 — Actions, permissions, and audit (agreed continued-hardening scope completed; Stage 4 not fully complete)

Implemented:
- ActionRegistry performs schema validation and permission checks for actions that declare a permission.
- Model tool requests are validated against the exact allowlist declared by the host for the originating request.
- Tool requests remain proposals; trusted approval, synchronous pre-execution audit, and execution-time permission checks are separate.
- The CLI approval bridge requires a one-use permit for the exact proposal ID.
- The minimal CLI/TUI confirmation UX displays pending proposals as a 1-based numbered list with the full UUID, action, arguments, permission, and expiry. `подтвердить <index>` / `отклонить <index>` are short aliases for the full-UUID forms; invalid, unknown, or expired indices fail closed without executing an action.
- The agreed Stage 4 continued-hardening scope is closed: the trusted-host boundary, non-authenticating actor label, approval-gate guarantees/limits, and current entry points are documented in paired ADR/inventory files.
- Eight bypass regression tests cover actor labels, permission denial, undeclared model tools, missing approval authorization, replay, unknown permission IDs, and audit failure. The review/tests found no actual permission/approval-gate bypass; runtime enforcement was not changed.

Remaining:
- GUI confirmation for consequential actions remains unimplemented. Its trust model is decided: the same structural actor label + explicit confirmation through the approval gate as the CLI; it will not claim stronger identity verification.
- OS-level authentication is deferred to remote/multi-user scenarios: remote providers, multiple human principals, and future plugin/service entry points. The local single-user loopback scenario (Ollama on `127.0.0.1` with CLI confirmation) does not require OS-level authentication under this decision; actor remains a label, not authentication.
- Review authentication and authorization for every future plugin/service entry point before adding or expanding access. No GUI, plugin, or external service entry point is implemented today.
- Defer the secret vault until remote-provider credentials/secrets are in scope; it is required before real use of a remote provider.
- Continue bypass testing whenever a new entry point or trust boundary is introduced.
- Keep the committed real-LLM configuration disabled. This decision does not enable a provider; remote-provider use still requires a secret vault and OS-level-authentication review.
- The UI-agnostic runtime / pluggable-surface decision is recorded in [English](docs/En/Technical/Architecture/En_UI_AGNOSTIC_RUNTIME_DESIGN.md) and [Russian](docs/Ru/Technical/Architecture/Ru_UI_AGNOSTIC_RUNTIME_DESIGN.md). The existing CLI includes a minimal TUI confirmation surface; Electron/window GUI, web, Discord, and voice remain future clients of the same runtime and approval path. No universal surface API or additional client is implemented. This does not change Stage 4 or Stage 5 status.

- **Read-only approval policy implemented:** trusted LLM configuration key `approvalPolicy.readOnlyAutoApprove` defaults to `{ enabled: false, actions: [] }`; only the closed read-only allowlist may be explicitly enabled by a human. Write, delete, and external/side-effecting actions still require explicit human confirmation. GUI confirmation, OS-level authentication, the secret vault, and plugin/service authentication remain outstanding; Stage 4 is not complete.

### Stage 5 — Multi-task planning and execution (design ADR recorded; implementation deferred)

The design-only ADR is recorded in [English](docs/En/Technical/Planner/En_MULTI_TASK_PLANNER_DESIGN.md) and [Russian](docs/Ru/Technical/Planner/Ru_MULTI_TASK_PLANNER_DESIGN.md). It specifies task decomposition, dependency ordering, result composition, contradiction checks, dry-run preview, cancellation, timeouts, resource limits, audit records, and explicit confirmation for consequential operations. No planner or execution mechanism is implemented. Stage 5 is not complete; the local-loopback trust decision removes the trust-model ambiguity for GUI/planner design, but planner implementation remains deferred and requires separate explicit agreement plus resolution or documented deferral with accepted risk of the remaining Stage 4 items.

### Stage 6 — Provider-independent LLM boundary (native tool calling and context management implemented; current snapshot locally verified)

Implemented:
- Provider-independent client and private provider registry.
- Request/response validation, timeout, cancellation, and normalized errors.
- Registered Mock, Ollama, and OpenAI-compatible adapters; network providers remain disabled by default.
- Bounded text-only in-memory conversation session.
- Model tool requests are untrusted proposals and are not executed by the LLM client.
- A fixed allowlist binds bounded reads plus `memory.add` and `working-memory.add` to the originating request; every model call becomes an approval-gated proposal.
- Due reminder context is selected by host code through permission-checked `working-memory.list`, not by the model. Only active reminders/promises with `expiresAt <= now` are included; future deadlines are excluded. Selection is sorted by expiry and capped at 10 items/500 characters each. Completed/cancelled records are excluded, and read failure omits the reminder context without breaking dialogue.
- Reminder context is separate from active working memory and remains inside the 12,000-character ContextManager limit. The assistant may announce due reminders but cannot execute or modify them. Reminder creation, modification, and completion remain approval-gated proposals.
- Ollama and OpenAI-compatible adapters transport native tool calls; provider results are returned to the model after every proposal in a batch is resolved.
- CLI status reports configured provider/model and adapter capability without making a network request.
- Default configuration leaves LLM disabled; the user may explicitly select a separate local Ollama profile for experiments. Current diagnostic model: `ministral-3:3b`; Qwen3 is the comparison fallback.

Verification checkpoint:
- Code/test HEAD `aec72e06255acd460b851e917fa2c9a9480f0cce` passed GitHub Actions [Tests #51312463092](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51312463092): **680/680 on Windows and 680/680 on Ubuntu**, with 0 failures and 0 skipped tests; the 343-case Tekken token-ID diagnostic passed 343/343 on both platforms. The user's separate local Windows suite also passed 680/680. Hosted CI and local PowerShell results are distinct.
- The Tokenizer Lab's 343-case token-ID comparison against the active Ollama runner was separately performed by the user and passed 343/343; CI's 343-case diagnostic uses Mistral Common as its reference. These are distinct checks. Production prompt-count calibration remains open (+2 long-System, +7 multi-line-User).

### Stage 7 — Real LLM provider integration (controlled local adapter smoke test passed; broader readiness remains open)

On 2026-12-24, the user completed a controlled local smoke test through the Kapuna_Core CLI/application adapter with Ollama 0.32.6 and `ministral-3:3b`. CLI startup, plain dialogue, a read-only `memory.recall` proposal, explicit CLI approval, rejection of a read-only proposal, memory-file hash comparison after recall, a 1 ms timeout, and clean shutdown passed. See [measured Stage 7 results](docs/En/Technical/LLM/En_STAGE7_SMOKE_TEST_RESULTS.md) and the [LLM readiness report](docs/En/En_LLM_READINESS_REPORT.md).

This bounded result is not a declaration of full Stage 7 completion:
- No exact before/after memory hash comparison was captured for plain dialogue; the attempted write request produced no proposal, so write-action rejection was not tested.
- CLI Ctrl+C does not cancel an active request through AbortSignal; provider-side HTTP cancellation is unproven.
- Remote provider and GUI confirmation were not tested. Stage 4 gaps remain: GUI confirmation, OS-level authentication, future plugin/service authentication, and a secret vault.
- Production token-ID parity is not proven and universal prompt parity is not claimed. Production prompt counts match the four tested fixtures (29, 25, 204, 113); Lab token-ID parity 343/343 is a separate result and does not establish production token-ID parity.
- The committed `config/llm.json` remains `enabled: false`; the live test used an external temporary profile.

Remaining work:
- test approved write proposals end-to-end; the smoke-test model did not produce a write proposal, so this path remains unverified with the real provider;
- test remote providers only after a separate security/privacy/licence/cost review;
- address or explicitly defer the remaining Stage 4 trust-boundary items before expanding execution or adding entry points;
- complete request/plan cancellation review, including CLI Ctrl+C and provider-side AbortSignal behaviour;
- keep Thinking deferred until a capability-aware configuration is designed.

#### Tokenizer/context calibration track

The production prompt-count fix was verified against four controlled fixtures: **29, 25, 204, and 113**. This closes the measured count differences for those fixtures only. It does not prove universal prompt parity or production token-ID parity. The Tokenizer Lab's **343/343** exact token-ID comparison against the active Ollama 0.32.6 runner is a separate lab result, not production token-ID evidence. See `Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md`.

Provider adapters must not gain direct access to core memory, permissions, or action internals. External requests must disclose the data being sent. A local provider path should remain possible where hardware and model licences permit.

### Stage 8 — Text creation and creative assistance (future optional module)

Explore writing, poetry, stories, rewriting, translation, brainstorming, and structured drafting. The module should distinguish user-provided material from generated suggestions, respect copyright and model terms, support content controls, and avoid claiming that generated work is automatically free of third-party rights.

### Stage 9 — Image generation and understanding (Vision service implemented; live verification and generation remain future)

Implemented initial image understanding: an independent local Vision service can analyze one-shot Windows desktop screenshots and pass an untrusted text description to any active chat LLM. The Vision model is configured separately from the chat provider; capture is permission-gated, user-initiated, temporary, and does not control mouse or keyboard.

Remaining: evaluate broader image uploads and local/external image models separately; image generation is not implemented. Document model licences, hardware needs, input/output privacy, safety controls, provenance, and restrictions involving real people, minors, and copyrighted material. Image features must remain independently optional and disableable.

### Stage 10 — Audio and speech (future optional module)

Explore speech recognition, text-to-speech, and audio generation as separate capabilities. Include clear recording indicators, user-controlled microphone access, consent before recording other people, local deletion controls, and safeguards against impersonation or deceptive voice cloning.

### Stage 11 — Video (future optional module)

Treat video understanding and generation as resource-intensive, separately licensed capabilities. Require clear disclosure of source material, processing location, resource use, and synthetic-media status. Add safeguards against deceptive impersonation and non-consensual content.

### Stage 12 — Learning, accessibility, and supportive interaction (future design and evaluation)

Potential directions:
- a learning mode that explains steps and encourages understanding rather than merely doing homework for a student;
- age-appropriate language and guardian/teacher-supervised controls for younger users;
- accessible text size, contrast, speech options, simple navigation, and repeatable instructions;
- a respectful, easy-to-use mode for older adults, including veterans;
- clear uncertainty, source checking, and referral to trusted human or official services for medical, legal, financial, benefits, and emergency matters.

No child-facing mode may be described as suitable for unsupervised use until a dedicated safety, privacy, and age-appropriateness review has been completed. Do not impersonate a relative, veteran, teacher, clinician, or public official.

### Stage 13 — Public release and community governance (ongoing preparation)

Before making the repository public or publishing a stable release:
- review all branches, tags, and reachable Git history for secrets, personal data, private archives, and material that should not be public;
- verify all licences and provenance, including transitive dependencies and model assets;
- ensure security reporting and moderation processes are workable;
- verify documentation links, bilingual parity, installation instructions, and supported platforms;
- run CI on the exact commit intended for publication;
- keep a clear changelog and release notes.

The current Apache 2.0 licence permits broad reuse and redistribution subject to its terms, but does not require downstream forks to publish their changes. Do not change the project's licence without a separate, explicit decision.

## Русский

### Видение продукта

Kapuna_Core задуман как доброжелательный, модульный и уважающий конфиденциальность персональный помощник, который люди смогут самостоятельно развёртывать, изучать, настраивать и улучшать. Он должен быть полезен взрослым, молодым пользователям при наличии соответствующих мер защиты, новичкам, пожилым людям и тем, кому необходим доступный интерфейс.

Проект предполагается сохранять бесплатным для использования и самостоятельного развёртывания на условиях Apache License 2.0. В ядре не должно быть обязательной подписки, принудительного облачного аккаунта, искусственных блокировок функций или нераскрытой телеметрии. У сторонних провайдеров, весов моделей, хостинга и вычислительных ресурсов могут быть отдельные лицензии и расходы; их необходимо раскрывать и никогда не выдавать за обязательную оплату Kapuna_Core.

### Основные принципы

- Сохранять независимость Kapuna_Core от Mukku_Core; не смешивать исходный код, конфигурацию, память и историю проектов.
- Предпочитать локальную работу и минимизацию данных. Внешняя обработка должна быть явной, документированной и включаться по желанию пользователя.
- Не включать автоматически реальные LLM-провайдеры и внешние сервисы.
- Считать ответы модели и полученные сведения недоверенными данными.
- Для значимых действий требовать доверенную проверку и явное подтверждение человека.
- Сохранять уведомления об авторстве, лицензионные обязательства и сведения о происхождении сторонних компонентов.
- Разделять реализованные, проверенные, экспериментальные, планируемые и недоступные функции.
- Поддерживать смысловую равнозначность русской и английской документации.
- Проверять безопасность, доступность, конфиденциальность и особенности платформ, а не ориентироваться только на число тестов.

### Этап 0 — Инвентаризация и исходный аудит (выполнен)

- Проведена инвентаризация исходного архива и структуры репозитория.
- Исходный набор тестов проекта составлял 408/408.
- Подготовительная работа была опубликована через PR №10 и слита в `main` 2026-12-20.
- Дублирующий репозиторий не считался резервной копией, поскольку он не был заполнен и проверен.
- Рабочая память, журналы, локальные архивы и личные данные не должны попадать в систему контроля версий.

### Этап 1 — Идентичность, жизненный цикл приложения и основа безопасности (завершён; 2026-12-22)

Реализовано:
- Идентичность помощника загружается из конфигурации.
- Жизненный цикл приложения, обработка команд, журналирование, регистрация действий и проверка разрешений вынесены в отдельные компоненты и тесты.
- ActionRegistry и PermissionManager хранят внутренние реестры в приватных полях.
- ActionRegistry проверяет входные данные и повторно проверяет разрешения при выполнении.
- Ошибки аудита блокируют защищённые изменения разрешений.

Завершённые проверки:
- Проверка точек входа охватывает текущие CLI, approval-bridge и command surfaces. Каждую будущую UI, plugin, service или другую точку входа host необходимо проверять при её добавлении.
- Строковый actor label/context — это метка аудита/маршрутизации, а не криптографическая аутентификация и не доказательство личности вызывающего. Доверенный host обязан установить субъекта на внешней границе.
- Жизненный цикл logger: детерминированные тесты подтверждают ожидание незавершённых записей методом flush; Application.stop() ожидает logger.flush(); ошибки flush передаются вызывающему, а приложение выходит из состояния stopping. У logger нет явных API rotate() или close(); ротация журналов не реализована.
- Контролируемое прерывание сохранения: дочерний процесс завершается внутри границы rename после записи временного снимка. Тест подтверждает неизменность основного снимка, принадлежность блокировки завершившемуся дочернему процессу и обнаружение оставшегося временного файла. Блокировка удаляется только после подтверждения завершения процесса и сверки записанных PID/host. Затем MemoryStore открывается заново, проверяется целостность, подтверждается наличие только зафиксированных данных, выполняется новая запись и проверяется отсутствие блокировки и временных файлов.
- GitHub Actions [Tests #438](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51130570699) успешно прошёл на коммите кода и тестов `48cec0783b1769e3581d14b4b9b8a80135c44cd1`: **660/660 на Windows и 660/660 на Ubuntu**, 0 ошибок и 0 пропусков.

Эксплуатационные ограничения:
- MemoryStore сохраняет fail-closed поведение для устаревших и неизвестных блокировок. Crash-тест выполняет явную очистку после подтверждения завершения и владельца процесса; автоматическое удаление stale lock самим MemoryStore не заявляется.
- У logger нет API ротации или закрытия. Не вводить политику ротации без отдельного архитектурного решения.

### Этап 2 — Постоянная и рабочая память (завершён; 2026-12-23)

Реализовано:
- MemoryStore v4 разделяет современную историю с hash-chain, сохранённую legacy-историю и baseline.
- Операции с записями и отношениями, воспроизведение, миграция и проверки целостности покрыты автоматическими тестами.
- Параллельные записи используют блокировку и проверку ревизии; устаревший экземпляр получает конфликт вместо молчаливой перезаписи новых данных.
- Оба хранилища — MemoryStore и WorkingMemoryStore — синхронизируют готовые временные снимки через FileHandle.sync() и закрывают handle до rename.
- Автоматические тесты проверяют частичную запись временного файла, ошибки sync и rename, контролируемое прерывание дочернего процесса до rename, проверку владельца блокировки и восстановление после перезапуска.
- Проверка резервных копий с явно заданными путями работает на изолированных временных копиях, проверяет оба хранилища и не изменяет исходные файлы.
- Добавлена безопасная команда проверки на целевом Windows-томе и двуязычные процедуры резервного копирования, проверки, восстановления и миграции.
- Личные рабочие данные памяти не включаются в репозиторий.

Проверка:
- GitHub Actions [Tests #51289159765](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51289159765) прошёл на точном HEAD до этого документационного обновления `eb2226bf847f9f81fa21c8987ea52e8047456f3c`: **672/672 на Windows и 672/672 на Ubuntu**, 0 ошибок и 0 пропусков.
- Windows job CI прошёл отдельную проверку замены файлов памяти. Ubuntu job не запускает этот Windows-специфичный шаг.
- Пользователь выполнил `npm run memory:windows:verify` локально на фактическом томе E: под Node.js v22.23.4. MemoryStore и WorkingMemoryStore заменили существующие файлы, переоткрылись и прошли проверку целостности; временные и lock-файлы не остались.
- Пользователь запустил шесть целевых Windows test-файлов: **35/35 пройдено**, 0 ошибок и 0 пропусков. Покрыты persistence lifecycle, multi-instance conflicts, backup validation, legacy compatibility, relation migration и v3 baseline recovery.
- Отдельные ручные Windows-проверки stale-lock прошли для MemoryStore и WorkingMemoryStore. Каждое хранилище вернуло собственную ошибку тайм-аута блокировки, сохранило lock-файл и не изменило файл памяти.
- Совпадение token ID Tekken — **343/343** на обеих CI-платформах.

Этап 2 завершён в пределах реализованного и проверенного объёма: backup/migration, persistence/recovery, замена файлов на целевом томе, конкурентный доступ и защита от stale-lock.

Оставшиеся эксплуатационные ограничения:
- Не выбирать резервные копии, lock-файлы или временные файлы автоматически и никогда не создавать исторические события задним числом.
- Hash-chain помогает обнаруживать несоответствия, но не является цифровой подписью против злоумышленника, способного переписать всё хранилище.
- Не заявлять полную устойчивость при потере питания: родительский каталог после rename не синхронизируется; реальная потеря питания и сохранность метаданных каталога не проверялись.

### Этап 3 — Знания и поиск (завершён как инфраструктура provenance; только пилотный скелет vetted, runtime-интеграция отложена)

Реализовано:
- KnowledgeEngine различает подтверждённые, неподтверждённые и отклонённые сведения.
- KnowledgeContextBuilder сохраняет источники, уровень уверенности и противоречия, ограничивая размер результата.
- MemoryRecallEngine выполняет ограниченный лексический поиск только для чтения.
- Парные ADR Knowledge Provenance Design описывают строковый source, временные метки записей, семантику confidence и пробелы в проверке актуальности/доверия внешних источников. Схема MemoryStore v4 и семантика confidence не изменены.
- Добавлен отдельный read-only пилотный скелет `src/knowledge/vetted/`: локальная загрузка с проверкой схемы и ограниченный лексический retrieval без сети, embeddings, записи в MemoryStore и интеграции с actions/commands.
- В каталоге данных находится только технический PLACEHOLDER. Реального медицинского текста, проверенных источников и одобренных лицензий нет. Retrieval не подключён к runtime-контексту; это не работающий помощник по первой помощи.

Остаётся:
- Реальные записи допускаются только после человеческой проверки подлинности источника, лицензии, юрисдикции, актуальности и применимости.
- Embeddings, внешние сервисы поиска, интернет, автоматические обновления и runtime-интеграция остаются отложенными до отдельной проверки и согласования.

### Этап 4 — Действия, разрешения и аудит (согласованный объём продолжающегося hardening закрыт; Stage 4 не завершён полностью)

Реализовано:
- ActionRegistry проверяет схемы и разрешения для действий, которым назначено разрешение.
- Запросы инструментов модели проверяются по точному allowlist, заданному host-кодом для исходного запроса.
- Запросы инструментов остаются предложениями; доверенное подтверждение, синхронный аудит до выполнения и проверка разрешения во время выполнения разделены.
- CLI-мост подтверждения требует одноразовый permit для точного ID предложения.
- Минимальный CLI/TUI-интерфейс показывает ожидающие предложения нумерованным списком (индекс от 1) с полным UUID, действием, аргументами, разрешением и сроком действия. `подтвердить <index>` / `отклонить <index>` — короткие псевдонимы форм с полным UUID; неверный, неизвестный или истёкший индекс завершается отказом без выполнения действия.
- Согласованный объём продолжающегося hardening Stage 4 закрыт: в парных ADR/inventory описаны граница доверенного host, неаутентифицирующая природа actor-метки, гарантии/ограничения approval gate и текущие точки входа.
- Восемь bypass regression-тестов проверяют actor-метки, отказ по разрешению, необъявленные model tools, отсутствующий approval authorizer, replay, неизвестные permission ID и ошибку аудита. Проверка не выявила реального обхода permission/approval gate; runtime enforcement не менялся.

Осталось:
- GUI-подтверждение значимых действий не реализовано. Его модель доверия определена: та же структурная метка actor + явное подтверждение через approval gate, что и у CLI; более сильная проверка личности заявляться не будет.
- OS-level authentication отложена до remote/multi-user сценариев: удалённых провайдеров, нескольких человеческих principals и будущих plugin/service entry points. Для локального однопользовательского loopback-сценария (Ollama на `127.0.0.1` с подтверждением через CLI) согласно этому решению OS-level authentication не требуется; actor остаётся меткой, а не аутентификацией.
- Проверять аутентификацию и авторизацию каждой будущей точки входа plugin/service до добавления или расширения доступа. На сегодня GUI, plugin и внешние service entry points не реализованы.
- Secret vault отложен до появления remote-provider credentials/secrets; он обязателен до реального использования удалённого провайдера.
- Продолжать bypass-тестирование при появлении каждой новой точки входа или границы доверия.
- Закоммиченная конфигурация реальной LLM должна оставаться выключенной. Это решение не включает провайдера; для использования remote provider по-прежнему требуются secret vault и проверка OS-level authentication.
- Решение о UI-agnostic runtime и подключаемых поверхностях записано в [английском ADR](docs/En/Technical/Architecture/En_UI_AGNOSTIC_RUNTIME_DESIGN.md) и [русском ADR](docs/Ru/Technical/Architecture/Ru_UI_AGNOSTIC_RUNTIME_DESIGN.md). Существующий CLI включает минимальную TUI-поверхность подтверждения; Electron/window GUI, web, Discord и voice остаются будущими клиентами того же runtime и approval path. Универсальный surface API и дополнительные клиенты не реализованы. Политика read-only подтверждения реализована в доверенном host-коде: `approvalPolicy.readOnlyAutoApprove` по умолчанию выключена (`enabled: false`, `actions: []`) и может покрывать только закрытый список read-only действий. Write/delete/external действия по-прежнему требуют явного подтверждения. GUI, OS-level authentication, secret vault и plugin/service authentication остаются незавершёнными; Stage 4 не завершён, Stage 5 отложен.

### Этап 5 — Планирование и выполнение нескольких задач (ADR дизайна записан; реализация отложена)

ADR только для проектирования опубликован на [русском](docs/Ru/Technical/Planner/Ru_MULTI_TASK_PLANNER_DESIGN.md) и [английском](docs/En/Technical/Planner/En_MULTI_TASK_PLANNER_DESIGN.md). Он фиксирует декомпозицию задач, порядок зависимостей, объединение результатов, проверку противоречий, dry-run preview, отмену, тайм-ауты, лимиты ресурсов, аудит и явное подтверждение значимых операций. Планировщик и механизм исполнения не реализованы. Этап 5 не завершён; решение для local loopback снимает неопределённость модели доверия при проектировании GUI и планировщика, но реализация планировщика остаётся отложенной и требует отдельного явного согласования, а также решения оставшихся пунктов Stage 4 либо их документированного deferred/accepted-risk оформления.

### Этап 6 — Независимая от провайдера граница LLM (native tool calling и управление контекстом реализованы; текущий снимок проверен локально)

Реализовано:
- Клиент и приватный реестр провайдеров, независимые от конкретной модели.
- Проверка запросов и ответов, тайм-ауты, отмена и нормализованные ошибки.
- Зарегистрированы адаптеры Mock, Ollama и OpenAI-compatible; сетевые провайдеры по умолчанию выключены.
- Ограниченная текстовая сессия диалога с хранением истории в памяти процесса.
- Запросы инструментов от модели считаются недоверенными предложениями и не выполняются LLM-клиентом.
- Фиксированный allowlist привязывает ограниченные чтения и `memory.add`/`working-memory.add` к исходному запросу; каждый вызов модели становится предложением с обязательным подтверждением.
- Контекст наступивших напоминаний выбирает host-код через permission-checked `working-memory.list`, а не модель. Включаются только активные напоминания/обещания с `expiresAt <= now`; будущие сроки исключаются. Сортировка — по сроку, максимум 10 элементов по 500 символов. Завершённые и отменённые записи исключаются; ошибка чтения не прерывает диалог.
- Напоминания отделены от active working memory и остаются в пределах лимита ContextManager 12 000 символов. Помощник может озвучить напоминание, но не выполнить и не изменить его. Создание, изменение и завершение остаются предложениями с обязательным подтверждением.
- Адаптеры Ollama и OpenAI-compatible передают native tool calls; результаты возвращаются модели после решения по всей партии предложений.
- CLI-статус показывает заданные конфигурацией провайдера/модель и capability адаптера без сетевого запроса.
- По умолчанию LLM отключена; пользователь может явно выбрать отдельный локальный профиль Ollama для экспериментов. Текущая диагностическая модель — `ministral-3:3b`; Qwen3 оставлена резервной для сравнений.

Контрольная проверка:
- Кодовый HEAD `aec72e06255acd460b851e917fa2c9a9480f0cce` прошёл GitHub Actions [Tests #51312463092](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51312463092): **680/680 на Windows и 680/680 на Ubuntu**, 0 ошибок и 0 пропусков; диагностика token ID Tekken прошла 343/343 на обеих платформах. Пользователь отдельно подтвердил локальный Windows-запуск 680/680. CI и локальная проверка — разные результаты.
- Отдельное сравнение лабораторного токенизатора с активным Ollama runner выполнено пользователем: 343/343 exact token-ID matches. CI использует Mistral Common как reference для своего 343-case теста. Калибровка production prompt counter остаётся открытой (+2 для длинного System, +7 для многострочного User).

### Этап 7 — Подключение реального LLM-провайдера (контролируемый локальный smoke test адаптера пройден; общая готовность остаётся открытой)

24 декабря 2026 года пользователь выполнил контролируемый smoke test через CLI/application adapter Kapuna_Core с Ollama 0.32.6 и `ministral-3:3b`. Успешно прошли запуск CLI, обычный диалог, read-only предложение `memory.recall`, явное подтверждение через CLI, отклонение read-only предложения, сравнение хешей файлов памяти после recall, timeout 1 мс и штатное завершение. См. [измеренные результаты Stage 7](docs/Ru/Technical/LLM/Ru_STAGE7_SMOKE_TEST_RESULTS.md) и [отчёт готовности LLM](docs/Ru/Ru_LLM_READINESS_REPORT.md).

Результат ограничен проверенными сценариями и не означает полного завершения Stage 7:
- Для обычного диалога не было точного сравнения хешей памяти до/после; запрос на запись не привёл к предложению, поэтому отклонение write-действия не тестировалось.
- CLI Ctrl+C не отменяет активный запрос через AbortSignal; отмена HTTP-вызова на стороне провайдера не доказана.
- Remote provider и GUI confirmation не тестировались. Остаются пробелы Stage 4: GUI confirmation, OS-level authentication, аутентификация будущих plugin/service entry points и secret vault.
- Production token-ID parity не доказана, универсальная prompt parity не заявляется. Production prompt counts совпали на четырёх проверенных fixtures (29, 25, 204, 113); Lab token-ID parity 343/343 — отдельный результат, не подтверждающий production token-ID parity.
- Закоммиченный `config/llm.json` остаётся `enabled: false`; live-тест использовал внешний временный профиль.

Остаётся:
- проверить с реальным провайдером одобренные write proposals end-to-end: модель в smoke test не создала write proposal, поэтому этот путь не проверен;
- тестировать remote providers только после отдельного review безопасности, приватности, лицензий и стоимости;
- закрыть или явно отложить оставшиеся вопросы Stage 4 до расширения исполнения или добавления новых точек входа;
- завершить review request/plan cancellation, включая CLI Ctrl+C и поведение AbortSignal на стороне провайдера;
- оставить Thinking отложенной возможностью до разработки конфигурации с проверкой capabilities модели.

#### Калибровка токенизатора и контекста

Исправление production prompt count проверено на четырёх контролируемых fixtures: **29, 25, 204 и 113**. Это закрывает измеренные расхождения только для этих fixtures. Это не доказывает универсальную prompt parity или production token-ID parity. Лабораторное сравнение Tokenizer Lab **343/343** против активного Ollama 0.32.6 runner — отдельный результат и не является доказательством production token-ID parity. Подробности — `Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md`.

Адаптеры провайдеров не должны получать прямой доступ к внутренним объектам памяти, разрешений или действий. Перед внешними запросами необходимо раскрывать передаваемые данные. По возможности должна сохраняться возможность локального провайдера с учётом оборудования и лицензий моделей.

### Этап 8 — Создание текстов и творческая помощь (будущий необязательный модуль)

Исследовать написание текстов, стихов, историй, редактирование, перевод, генерацию идей и структурированных черновиков. Модуль должен различать пользовательский материал и предложения модели, соблюдать авторские права и условия моделей, поддерживать настройки содержания и не обещать, что созданный текст автоматически свободен от прав третьих лиц.

### Этап 9 — Генерация и понимание изображений (Vision реализован частично; расширение и генерация остаются будущими задачами)

Первичное понимание изображений реализовано: независимый локальный Vision-сервис может анализировать однократные снимки рабочего стола Windows и передавать недоверенное текстовое описание активной чат-модели. Модель Vision настраивается отдельно от чат-провайдера; захват требует разрешения, запускается пользователем, использует временный файл и не управляет мышью или клавиатурой.

Осталось отдельно оценить загрузку пользовательских изображений и локальные/внешние модели изображений; генерация изображений ещё не реализована. Необходимо документировать лицензии моделей, требования к оборудованию, конфиденциальность входных и выходных данных, меры безопасности, происхождение материалов и ограничения в отношении реальных людей, несовершеннолетних и материалов, защищённых авторским правом. Возможности работы с изображениями должны оставаться независимыми и отключаемыми.

### Этап 10 — Аудио и речь (будущий необязательный модуль)

Изучить распознавание речи, синтез речи и генерацию аудио как отдельные возможности. Нужны видимые индикаторы записи, управляемый пользователем доступ к микрофону, согласие перед записью других людей, возможность локального удаления и защита от выдачи себя за другого человека и обманного клонирования голоса.

### Этап 11 — Видео (будущий необязательный модуль)

Рассматривать понимание и генерацию видео как ресурсоёмкие возможности с отдельными лицензиями. Требовать ясного раскрытия исходных материалов, места обработки, расхода ресурсов и синтетического характера результата. Предусмотреть защиту от обманной имитации личности и материалов без согласия участников.

### Этап 12 — Обучение, доступность и поддержка пользователей (будущий этап проектирования и оценки)

Возможные направления:
- учебный режим, который объясняет ход решения и помогает понять материал, а не просто выполняет домашнюю работу вместо ученика;
- соответствующий возрасту язык и настройки под присмотром родителей или учителей для младших пользователей;
- доступный размер текста, контрастность, голосовые возможности, простая навигация и повторяемые инструкции;
- уважительный и простой режим для пожилых людей, включая ветеранов;
- ясное обозначение неопределённости, проверка источников и направление к доверенным людям или официальным службам по медицинским, юридическим, финансовым вопросам, льготам и чрезвычайным ситуациям.

Нельзя называть детский режим пригодным для самостоятельного использования, пока не проведена отдельная проверка безопасности, конфиденциальности и соответствия возрасту. Помощник не должен выдавать себя за родственника, ветерана, учителя, медицинского работника или государственного служащего.

### Этап 13 — Публичный выпуск и управление сообществом (подготовка продолжается)

Перед открытием репозитория или публикацией стабильного релиза необходимо:
- проверить все ветки, теги и доступную Git-историю на наличие секретов, личных данных, приватных архивов и материалов, которые не должны публиковаться;
- проверить лицензии и происхождение компонентов, включая транзитивные зависимости и материалы моделей;
- убедиться, что процедуры сообщений об уязвимостях и модерации действительно работают;
- проверить ссылки документации, равнозначность языковых версий, инструкции установки и поддерживаемые платформы;
- запустить CI для точного коммита, предназначенного к публикации;
- поддерживать понятный журнал изменений и заметки к релизам.

Действующая Apache 2.0 разрешает широкое повторное использование и распространение при соблюдении её условий, но не требует от производных проектов публиковать свои изменения. Не менять лицензию проекта без отдельного явного решения.

## Related documents / Связанные документы

- [Public Project Policy](docs/En/Policies/En_PUBLIC_PROJECT_POLICY.md) / [Политика открытого проекта](docs/Ru/Policies/Ru_PUBLIC_PROJECT_POLICY.md)
- [Public Release Checklist](docs/En/Policies/Releases/En_PUBLIC_RELEASE_CHECKLIST.md) / [Контрольный список публичного выпуска](docs/Ru/Policies/Releases/Ru_PUBLIC_RELEASE_CHECKLIST.md)
- [Accessibility and Assistive Use](docs/En/Guides/En_ACCESSIBILITY_AND_ASSISTIVE_USE.md) / [Доступность и помощь пользователям](docs/Ru/Guides/Ru_ACCESSIBILITY_AND_ASSISTIVE_USE.md)
- [Assistant Behaviour Guidelines](docs/En/Policies/En_ASSISTANT_BEHAVIOUR_GUIDELINES.md) / [Принципы поведения помощника](docs/Ru/Policies/Ru_ASSISTANT_BEHAVIOUR_GUIDELINES.md)
- [Documentation Standard](docs/En/Policies/En_DOCUMENTATION_STANDARD.md) / [Стандарт документации](docs/Ru/Policies/Ru_DOCUMENTATION_STANDARD.md)
- [Safety Notes](SAFETY.md)
- [Getting Started](docs/En/Guides/En_GETTING_STARTED.md) / [Начало работы](docs/Ru/Guides/Ru_GETTING_STARTED.md)
- [Memory Backup, Restore, and Migration](docs/En/Guides/En_MEMORY_BACKUP_RESTORE.md) / [Резервное копирование, восстановление и миграция памяти](docs/Ru/Guides/Ru_MEMORY_BACKUP_RESTORE.md)
