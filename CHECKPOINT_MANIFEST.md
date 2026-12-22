# Checkpoint manifest / Манифест контрольной точки

**Дата / Date:** 2026-12-22
**Репозиторий / Repository:** [Tavern-traveler/Kapuna_Core](https://github.com/Tavern-traveler/Kapuna_Core)
**Видимость / Visibility:** Public / Публичный
**Целевая ветка / Target branch:** `main`
**Current main branch / Текущая ветка main:** [main](https://github.com/Tavern-traveler/Kapuna_Core/tree/main).
**Verified code/test commit / Проверенный коммит кода и тестов:** `48cec0783b1769e3581d14b4b9b8a80135c44cd1`. The current checkpoint's verification is recorded below.

> Verified runtime/source/test baseline: `ff718147f4c3ed909dc1562c19133a7e0d12c94c`. GitHub Actions [Tests #421](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51108178925) completed successfully for that unchanged code/test tree: 657/657 tests on Ubuntu and Windows, 0 failures and 0 skipped tests. The later main commits in this documentation pass change documentation only.
> Проверенная база runtime/исходников/тестов: `ff718147f4c3ed909dc1562c19133a7e0d12c94c`. GitHub Actions [Tests #421](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51108178925) успешно завершился для этого неизменённого дерева кода и тестов: 657/657 на Ubuntu и Windows, 0 ошибок и пропусков. Последующие коммиты main в этой сверке меняют только документацию.

## Current verification / Текущая проверка

- Current verified code/test commit: `48cec0783b1769e3581d14b4b9b8a80135c44cd1`. GitHub Actions [Tests #438](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51130570699) completed successfully on both matrix jobs.
- Windows: **660/660 passed, 0 failed, 0 skipped**.
- Ubuntu: **660/660 passed, 0 failed, 0 skipped**.
- The run includes deterministic logger flush tests, Application.stop() flush ownership tests (pending flush and flush failure), and the controlled child-process interruption/recovery test for MemoryStore.
- The crash test confirms that the primary snapshot survives interruption before rename; the test verifies the terminated lock owner, performs explicit owner-verified lock/temp-file cleanup, then verifies integrity and a successful subsequent write. MemoryStore does not automatically delete stale/unknown locks; it remains fail-closed.
- Logger has no explicit rotate() or close() API; log rotation is not implemented.
- CI workflow uses Node.js 22, `npm ci`, the full Node test suite, Python diagnostic syntax checks, native C++ regex-harness compilation, and the original Tekken 343-case Mistral Common parity diagnostic.
- Separate user-run local test: the Tokenizer Lab matched all 343 diagnostic cases exactly against the active Ollama 0.32.6 llama.cpp runner. This local runtime result is distinct from CI's Mistral Common reference test.
- Tekken asset SHA-256: `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`.
- Merge table SHA-256: `7663C1C25DB059ED473AB21D85BA53F3DF50C48747296737990F0CFABE58AE30`.
- Production prompt counter remains open: short explicit-System fixtures match Ollama (29, 25); long-System differs by +2 (206 vs 204); multiline-User differs by +7 (120 vs 113). User-only fallback: production counter fails closed; Ollama reports 563.
- Runtime: Ollama 0.32.6, `ministral-3:3b`, `num_ctx=4096`; do not change context size.
- The informational native compatibility-regex differential uses `continue-on-error: true`; its non-zero diagnostic result is not a failed workflow.
- Earlier local transfer/hash checks are historical and do not replace a fresh local integrity audit of the current checkout.
- Stage 1 is complete for the currently implemented CLI, approval-bridge, command, logger lifecycle, and controlled MemoryStore interruption/recovery scope. Review any future host entry point when it is introduced.

## Prepared capabilities / Подготовленные возможности

- Независимая от провайдера LLM boundary, реестры провайдеров и адаптеры Mock, Ollama и OpenAI-compatible.
- Native tool-call transport для Ollama `/api/chat` и OpenAI-compatible `/v1/chat/completions`; предложения модели остаются недоверенными, выполнение проходит через allowlist, проверку схем, разрешения и отдельное явное CLI-подтверждение.
- `ContextManager` подключён к обычному диалогу и tool-request пути; `runtime-context.js` передаёт ограниченные доверенные сведения о конфигурации runtime.
- MemoryStore, WorkingMemoryStore, KnowledgeEngine и KnowledgeContextBuilder остаются отдельными компонентами; модель не получает прямого доступа к произвольным мутациям.
- Независимая Vision-подсистема: `VisionService`, реестр, Ollama image adapter и одноразовый Windows desktop capture. Захват требует `desktop.capture`; разрешение не выдано по умолчанию. Снимки временные, визуальный результат передаётся как недоверенный контекст.
- Включён официальный Tekken v13 asset и production JavaScript counter. Лабораторная реализация прошла 343/343 exact token-ID comparison против активного Ollama runner; production prompt counter ещё имеет подтверждённые расхождения +2/+7 на двух сложных сценариях. Подробности — в `Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md`.

## LLM activation boundary / Граница включения LLM

- Стандартная конфигурация сохраняет глобальное `enabled: false`; реальные провайдеры не активируются автоматически.
- Реальная LLM через приложение `Kapuna_Core` не подключалась и не запускалась в рамках этой контрольной точки.
- Прямые пользовательские испытания `ministral-3:3b` через Ollama не равны live-проверке полного пути приложения.
- Не задавать постоянный размер runtime context по максимуму модели. `providers.ollama.contextWindowTokens` остаётся необязательным и не выводится автоматически; `num_ctx` Ollama не менялся.
- Планировщик составных задач и мультиагентная оркестрация отложены. Streaming и embeddings не реализованы. Нативные Anthropic/Gemini adapters требуют отдельной реализации.

## Tokenizer calibration / Калибровка токенизатора

**Stage 2 tokenization parity gate: PASS for the tested corpus and pinned runtime.**

On 2026-12-22, the user ran both diagnostics against the active Windows llama-server.exe for ministral-3:3b, Ollama 0.32.6.

| Diagnostic | Reference | Exact result |
|---|---|---:|
| Four explicit-System prompt fixtures | Active runner POST /tokenize, add_special=true, parse_special=true | **4/4** (29, 25, 204, 113) |
| Full 343-case diagnostic corpus | Active runner POST /tokenize, add_special=false, parse_special=true | **343/343**, 0 mismatches |

Full-corpus run details:
- Runner URL during this test: http://127.0.0.1:62345/tokenize (dynamic port; not a persistent setting).
- Runner health: status=ok.
- Native compatibility harness compiler: MSVC cl 19.52.37032, Visual Studio 2026 Developer Command Prompt.
- Loaded model: ministral-3:3b; Ollama version: 0.32.6.
- Runtime context: 4096; no num_ctx change was made.
- Tekken asset SHA-256: 600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843.
- Merge table SHA-256: 7663c1c25db059ed473ab21d85ba53f3df50c48747296737990f0cfabe58ae30.

The result closes the Stage 2 tokenization parity gate for the exact diagnostic corpus and four controlled prompt fixtures against this Ollama 0.32.6 / Ministral 3 runner. It does not establish universal parity for arbitrary input, every runtime version, fallback system prompt, tools, images, arbitrary multi-turn histories, or full Kapuna_Core application integration. It is not a complete chat-template parity claim.

**Production tokenizer remains unchanged. Real LLM activation remains deferred.** The detailed evidence and command outputs are in Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md and Tokenizer_Lab/STAGE2_SOURCE_FINDINGS_RU_EN.md.

## Children, older adults, and accessibility / Дети, пожилые люди и доступность

- Проект экспериментальный и не предназначен для самостоятельного использования детьми; детский режим не реализован и не прошёл отдельную оценку безопасности.
- Любой будущий режим для детей потребует возрастного проектирования, safeguards для родителей/педагогов, минимизации данных и отдельного аудита безопасности и конфиденциальности.
- Пожилые люди и ветераны входят в предполагаемую аудиторию будущих доступных сценариев, но отдельные интерфейсы не реализованы и не оценивались с пользователями.
- Помощник не заменяет медицинские, юридические, финансовые, экстренные и другие профессиональные службы.

## Data handling / Обращение с данными

Не добавлять в Git рабочие хранилища памяти, runtime logs, локальные веса моделей, архивы, credentials, secrets и локальные provider profiles. В репозитории должны оставаться только шаблоны безопасной конфигурации и документация. Не включать `node_modules`, Python `.venv`, `__pycache__`, пользовательские memory stores и локальные Ollama profiles.

## Publication gates / Условия публикации

1. Завершить обновление и сверку документации, сохранив уникальные публичные документы, уже находящиеся в GitHub `main`.
2. Проверить `git status`, `git diff --check`, список удалений и staged diff; никаких force-push и массовых удалений.
3. Выполнить один commit поверх актуальной `main` и отправить в `main` только после финальной проверки.
4. Запустить GitHub Actions для нового commit и добавить его точный hash/результаты сюда.


## 2026-12-22 — tokenizer calibration update

The four controlled explicit-System prompts now have a confirmed template-framing explanation for the Ollama/Mistral Common +1 delta: the exact Ollama template preserves one final LF, and the user's with/without-LF test measured exactly one token difference in all four cases. This is not a universal correction.

Source inspection of Ollama v0.32.6 and llama.cpp b10242 found that Mistral 3 compatibility handling can switch GGUF `default` to Tekken. The GGUF merge table uses pair indices as BPE priorities, separate from vocabulary token ranks. The validated export contains 269,443 unique valid pairs; its SHA-256 and detailed checks are recorded in `Tokenizer_Lab/STAGE2_SOURCE_FINDINGS_RU_EN.md`.

Historical note from the earlier investigation stage: the production JavaScript tokenizer had a BPE-priority/whole-fragment mismatch. The separate Tokenizer Lab implementation subsequently corrected those mechanics and passed 343/343 against the active Ollama runner on the diagnostic corpus. The production tokenizer remains unchanged. Production prompt-count calibration is still open; see the latest checkpoint section below.


## Windows checkout integrity / Целостность checkout Windows

Historical first documentation-commit result: Ubuntu passed 649/649, while Windows exposed a line-ending conversion issue for `Tokenizer_Lab/tekken.json`. At that point the follow-up Windows CI was still pending. The next section records the subsequent successful follow-up matrix after the path-specific `.gitattributes` correction; the earlier pending sentence is not the current status.


## GitHub Actions verification — 2026-12-22

The follow-up commit `01fd5978af7dad838a0832c35684bba9ec1a5d60` passed the full GitHub Actions matrix after adding the path-specific `.gitattributes` rule for `Tokenizer_Lab/tekken.json`: **649/649 passed, 0 failed on Windows; 649/649 passed, 0 failed on Ubuntu**. Workflow run: [Tests #257](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51001202241). This confirms the Windows line-ending conversion was the cause of the tokenizer asset SHA mismatch in the earlier run.


## Final GitHub Actions verification — 2026-12-22

The complete research-data commit `02df573375b834d70cdc5c8e6fc21ef432fe2da3` passed the GitHub Actions matrix: **649/649 passed, 0 failed on Ubuntu; 649/649 passed, 0 failed on Windows**. Workflow run: [Tests #258](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51001803641). The byte-exact merge-table parts, restoration script, provenance note, and documentation updates are included in this tested commit.


## 2026-12-22 — Tokenizer calibration checkpoint / Контрольная точка калибровки токенизатора

- Lab tokenizer: **343/343 exact token-ID matches** against the active Ollama 0.32.6 llama.cpp runner on the diagnostic corpus.
- Production prompt counter: exact on two short explicit-System fixtures; still differs by +2 for the long-System fixture and +7 for the multi-line-User fixture.
- Model-level fallback: Ollama reports 563 tokens for user-only input; production counter intentionally rejects the case without explicit System.
- Template whitespace: explicit-System branch ends with LF; no-System fallback branch has no terminal LF.
- Runtime configuration: `ministral-3:3b`, Ollama 0.32.6, `num_ctx=4096`; do not change context size.
- Next gate: compare exact rendered prompt bytes and full token-ID sequences before editing production tokenizer/count logic.
- Real LLM integration remains deferred until production prompt counting is calibrated and regression-tested.

This checkpoint distinguishes the successful lab tokenization parity gate from the still-open production prompt-rendering/counting gate.

## 2026-12-22 — Documentation structure checkpoint / Контрольная точка структуры документации

- Verified branch: GitHub `main`; no branch was created or changed for this work.
- Baseline CI before the documentation reorganization: GitHub Actions [Tests #441](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51134547726), commit `0fc6daddc29e7c075b5315cdadaf9526b88af0ab`: **662/662 on Windows and 662/662 on Ubuntu**, 0 failures, 0 skipped.
- Windows job: `windows-latest`, Node.js 22; Ubuntu job: `ubuntu-latest`, Node.js 22. Both completed successfully. The native C++ regex harness compiled on Windows and the Linux equivalent compiled on Ubuntu.
- Local Windows PowerShell `npm test`: **not yet recorded** for this checkpoint. No local pass is claimed; the result must be added only after the user runs it and provides the terminal summary.
- Documentation scope for the follow-up: one new bilingual commands reference, plus the requested updates to PROJECT_ROADMAP.md, CHANGELOG_PREP.md and CHANGELOG_PREP.en.md, this manifest, and README.md. REPOSITORY_FILE_INDEX_RU_EN.md, all *_info.txt files, and audit reports are intentionally unchanged.

## 2026-12-22 — Final documentation reorganization CI / Финальный CI реорганизации документации

- Exact main commit: `a4e5ffe77a040e53bec47e032878f0c873c0439b`.
- GitHub Actions [Tests #449](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51136775976) completed successfully: **662/662 on Windows and 662/662 on Ubuntu**, 0 failures, 0 skipped.
- Both OS jobs also passed the original 343-case Tekken token-ID parity check. The native compatibility-regex differential remains informational and does not change the test-suite result.
- The compared documentation change set contains exactly six paths: COMMANDS_REFERENCE_RU_EN.md (new), PROJECT_ROADMAP.md, CHANGELOG_PREP.md, CHANGELOG_PREP.en.md, CHECKPOINT_MANIFEST.md, and README.md. REPOSITORY_FILE_INDEX_RU_EN.md, *_info.txt, and audit reports were not changed.
- Local Windows PowerShell `npm test` remains **pending user-run**. CI on windows-latest is not represented as a local run.
