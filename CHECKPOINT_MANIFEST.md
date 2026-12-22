# Checkpoint manifest / Манифест контрольной точки

**Дата / Date:** 2026-12-22
**Репозиторий / Repository:** [Tavern-traveler/Kapuna_Core](https://github.com/Tavern-traveler/Kapuna_Core)
**Видимость / Visibility:** Public / Публичный
**Целевая ветка / Target branch:** `main`
**База публикационной копии / Publication-copy base:** `b92cbe23e66faf5c321b5d8ecd6968939f031223`

> This checkpoint is being updated directly on top of the published GitHub main commit shown above. The final resulting commit and CI run should be recorded in the next checkpoint refresh.
> Эта контрольная точка обновляется непосредственно поверх опубликованного коммита GitHub main, указанного выше. Итоговый commit и результат CI следует записать при следующем обновлении манифеста.

## Current verification / Текущая проверка

- Полный `npm test`: **649/649 passed, 0 failed** под Node.js 22.16.0 в Linux-среде.
- Полный `npm test`: **649/649 passed, 0 failed** под Node.js 22.16.0 в Windows PowerShell, непосредственно в `Kapuna_Core_GitPublish`.
- `Tokenizer_Lab/tekken.json` SHA-256: `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`; контрольный хеш совпал после переноса.
- Перенос 47 файлов кода, тестов и tokenizer assets в публикационную копию завершён; SHA-256 совпал для всех 47 файлов. Перед перезаписью 26 существовавших файлов были сохранены в резервную копию.
- `git diff --check` не обнаружил ошибок whitespace. Предупреждения LF/CRLF относятся к настройкам преобразования окончаний строк.
- Свежий GitHub Actions для текущего набора изменений ещё не запускался. Исторический CI run #50645138427 подтвердил 569/569 на Ubuntu и 569/569 на Windows для более раннего коммита `469027f`; это не доказательство для текущего состояния.

## Prepared capabilities / Подготовленные возможности

- Независимая от провайдера LLM boundary, реестры провайдеров и адаптеры Mock, Ollama и OpenAI-compatible.
- Native tool-call transport для Ollama `/api/chat` и OpenAI-compatible `/v1/chat/completions`; предложения модели остаются недоверенными, выполнение проходит через allowlist, проверку схем, разрешения и отдельное явное CLI-подтверждение.
- `ContextManager` подключён к обычному диалогу и tool-request пути; `runtime-context.js` передаёт ограниченные доверенные сведения о конфигурации runtime.
- MemoryStore, WorkingMemoryStore, KnowledgeEngine и KnowledgeContextBuilder остаются отдельными компонентами; модель не получает прямого доступа к произвольным мутациям.
- Независимая Vision-подсистема: `VisionService`, реестр, Ollama image adapter и одноразовый Windows desktop capture. Захват требует `desktop.capture`; разрешение не выдано по умолчанию. Снимки временные, визуальный результат передаётся как недоверенный контекст.
- Включён официальный Tekken v13 tokenizer asset и JavaScript counter для диагностического preflight. Точная parity с каждым путём Mistral Common/Ollama пока не подтверждена; подробности — в `Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md`.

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

The inspected JavaScript tokenizer's BPE priority lookup does not yet match llama.cpp semantics and lacks Tekken's early whole-fragment vocabulary lookup. This is a lab-only implementation target. Production code remains unchanged; full token-ID parity is not established; real LLM integration remains deferred. The 649/649 suite result is the previously verified baseline, not a fresh run after this documentation-only update. Fresh GitHub Actions must run on the resulting commit.


## Windows checkout integrity / Целостность checkout Windows

GitHub Actions on the first documentation commit passed 649/649 on Ubuntu but exposed a Windows-only line-ending conversion issue for `Tokenizer_Lab/tekken.json`: the working-tree SHA-256 differed from the pinned asset hash, and tokenizer-dependent tests fell back or failed. A path-specific `.gitattributes` rule now disables text conversion for this exact asset. The follow-up Windows CI result is pending; do not mark the fix verified until that run completes.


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

