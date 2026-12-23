# Kapuna_Core — Project status / Статус проекта

## English version / Английская версия



**Checkpoint / Контрольная точка:** 2026-12-23

**Current main branch:** [main](https://github.com/Tavern-traveler/Kapuna_Core/tree/main). **Last CI-verified documentation HEAD before this update:** `5509b97e97102598f605688c2e7d968fbe6977d2`. **Exact-head CI:** [Tests #487](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51254658514) — success; 663/663 on Windows and Ubuntu, 0 failures, 0 skipped. This is GitHub-hosted CI, not a local PowerShell run.

**Stage 1 / Этап 1:** complete for the current CLI, approval-bridge, command, logger lifecycle, and controlled MemoryStore interruption/recovery scope. Stale/unknown locks remain fail-closed; the crash test performs owner-verified manual cleanup after confirming child-process termination. Logger rotation/close APIs are not implemented. / Завершён в рамках текущих CLI, approval-bridge, command surfaces, жизненного цикла logger и контролируемого прерывания/восстановления MemoryStore. Устаревшие/неизвестные блокировки по-прежнему обрабатываются fail-closed; crash-тест выполняет ручную очистку с проверкой владельца после подтверждения завершения дочернего процесса. API ротации/закрытия logger не реализованы.

**Other open gates / Другие открытые контрольные точки:** lab token-ID parity is confirmed for the 343-case corpus against the active Ollama runner; production prompt counting still has unresolved +2/+7 deltas on long/multiline fixtures; real LLM activation remains deferred. / Лабораторная token-ID parity подтверждена на корпусе из 343 случаев против активного Ollama runner; в production prompt counter остаются расхождения +2/+7 на длинном и многострочном сценариях; реальная LLM-интеграция отложена.


## 1. Project identity / Идентичность проекта



**Kapuna_Core** is the independent experimental core for the personal assistant **Karina Hitori**. It remains separate from `Mukku_Core`; source code, configuration, memory, documentation, and history must not be mixed. / **Kapuna_Core** — независимое экспериментальное ядро персонального помощника **Карина Хитори**. Оно остаётся отдельным от `Mukku_Core`; исходники, конфигурации, память, документация и история не смешиваются.



The project is being prepared in JavaScript/Node.js. The current goal is to complete the non-LLM foundation and safety boundaries before any real LLM integration. / Проект развивается на JavaScript/Node.js. Текущая цель — завершить фундамент без реальной LLM и границы безопасности до её подключения.



## 2. Current verification / Текущая проверка

- Current exact documentation HEAD `5509b97e97102598f605688c2e7d968fbe6977d2`: [GitHub Actions Tests #487](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51254658514) — **success**, 663/663 on Windows and Ubuntu, 0 failures, 0 skipped.
- The 343-case original Tekken/Mistral Common token-ID diagnostic also passed 343/343 on both CI platforms. The separate user-run comparison against the active Ollama runner is a distinct local result.
- Workflow uses the Node.js 22 matrix, installs dependencies with `npm ci`, compiles the pinned C++ regex harness on each OS, runs Python syntax checks, runs `npm test`, and runs the original Tekken 343-case Mistral Common parity diagnostic.
- The CI 343-case diagnostic is against Mistral Common/original Tekken pattern. The separate user-run 343/343 comparison against the active Ollama llama.cpp runner was performed locally and is recorded in the Tokenizer Lab; it is not an Ollama-backed CI test.
- `Tokenizer_Lab/tekken.json` SHA-256: `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`.
- The production prompt counter matches Ollama on two short explicit-System fixtures (29 and 25), but differs by +2 on the long-System fixture (206 JS vs 204 Ollama) and +7 on the multiline-User fixture (120 JS vs 113 Ollama). User-only fallback is rejected by the production counter while Ollama reports 563.
- Runtime tested by the user: Ollama 0.32.6, `ministral-3:3b`, `num_ctx=4096`; do not change context size.
- The informational native compatibility-regex differential step is configured with `continue-on-error: true`; its non-zero diagnostic result does not change the successful workflow conclusion. See the audit report for scope and limitations.
- Earlier local transfer checks (47 source/test/tokenizer file hashes and `git diff --check`) are historical checks of the publication-copy transfer, not fresh verification of every file in the current GitHub tree.

## 3. Implemented foundations / Реализованные основы



### Core, memory, knowledge, and security / Ядро, память, знания и безопасность

- Core lifecycle, command/action registries, permission checks, and security audit infrastructure.

- MemoryStore, WorkingMemoryStore, KnowledgeEngine, KnowledgeContextBuilder, and read-only memory recall.

- Model-originated operations remain proposals; model output does not receive direct access to internal actions or unrestricted memory mutations.



### LLM boundary and tool calling / Граница LLM и вызов инструментов

- Provider-independent `LLMClient` and provider registry.

- Mock, Ollama, and OpenAI-compatible adapters.

- Native tool-call transport for Ollama `/api/chat` and OpenAI-compatible `/v1/chat/completions`.

- Tool proposals are checked against the fixed allowlist and action schemas, then require permissions and explicit one-time CLI approval. No automatic execution.

- Standard configuration keeps global LLM activation disabled.



### Context management / Управление контекстом

- `ContextManager` is connected to ordinary dialogue and the tool-request path.

- `runtime-context.js` supplies bounded trusted provider/model-tag metadata without exposing secrets.

- `providers.ollama.contextWindowTokens` remains optional and unset by default; no active runtime window is inferred from model metadata.



### Vision / Зрение

- Independent `VisionService`, provider registry, and Ollama image-analysis adapter.

- One-shot Windows desktop capture is permission-gated (`desktop.capture`), temporary, and not granted by default.

- Visual descriptions are passed as untrusted ephemeral context to the active chat LLM. No background capture or mouse/keyboard control is implemented.

- Live interactive Windows capture and live Vision inference still require direct verification.



## 4. Tokenizer calibration / Калибровка токенизатора

**Stage 2 tokenization parity gate: PASS for the tested corpus and runtime configuration.**

On 2026-12-22, the user ran the laboratory diagnostics against the active Ollama 0.32.6 llama.cpp runner for ministral-3:3b:
- Four controlled explicit-System prompt fixtures: **4/4 exact token-ID matches** (29, 25, 204, 113).
- Full diagnostic corpus: **343/343 exact token-ID matches; 0 mismatches**.
- Direct runner endpoint: POST /tokenize; the full corpus used add_special=false, parse_special=true.
- Native compatibility splitter compiled with MSVC cl 19.52.37032.
- Runtime context remained 4096; no Ollama num_ctx change was made.
- Tekken asset SHA-256: 600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843.
- Merge table SHA-256: 7663c1c25db059ed473ab21d85ba53f3df50c48747296737990f0cfabe58ae30.

This confirms the Tokenizer Lab implementation against the tested 343-case corpus and four prompt fixtures on this pinned runtime. It does **not** establish universal parity, full fallback-system/tool/image/multi-turn template parity, or live execution through the Kapuna_Core application.

The production JavaScript tokenizer has **not** been modified. The successful lab result is not authorization to replace production code without a separate integration/regression review. Real LLM activation remains deferred. Full details and exact command outputs are recorded in Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md and Tokenizer_Lab/STAGE2_SOURCE_FINDINGS_RU_EN.md.

## 5. Deferred / Отложено



- Real LLM activation and live testing of the Kapuna_Core provider adapter.

- Multi-task planner and multi-agent orchestration.

- Native Anthropic/Gemini adapters, streaming, embeddings, automatic retries.

- Broader Vision model and interactive desktop validation.

- Remaining prompt-template cases: fallback system prompt, tool payloads, image payloads, and broader multi-turn histories; confirm actual runtime context allocation separately.



Direct user tests of `ministral-3:3b` through Ollama are useful model/API diagnostics, but they are not equivalent to running the real model through the Kapuna_Core application.



## 6. Safe publication boundary / Безопасная граница публикации



The publication copy is based on GitHub `main` at the commit above. The transferred code/test/tokenizer files have been copied and hash-verified; documentation refresh is being prepared separately. Nothing in this checkpoint claims that GitHub has already been updated. The final publication must preserve GitHub-only community, accessibility, policy, and release documents; no force-push or mass deletion is permitted.



Do not publish `node_modules`, Python `.venv`, `__pycache__`, runtime logs, memory stores, local model weights, archives, secrets, credentials, or private Ollama profiles.



## 7. Next gates / Следующие рубежи



1. Finish documentation reconciliation and verify all internal links and file-index entries.

2. Review `.gitignore` and the complete Git diff, especially deletions and any local-only files.

3. Stage and commit only after the user reviews the final change summary.

4. Push to `main` and run GitHub Actions on the exact new commit.

5. Keep real LLM integration deferred until tokenizer/context calibration and the remaining preparation gates are explicitly closed.


## 2026-12-22 — latest tokenizer calibration / Последняя калибровка токенизатора

The terminal LF in the exact Ollama template is confirmed to account for the +1 prompt-count delta over Mistral Common in the four controlled explicit-System cases. Ollama v0.32.6 may change GGUF `default` to effective Tekken selection in its Mistral 3 compatibility handler. llama.cpp b10242 uses the original merge-table pair index as BPE priority, not the output token's vocabulary rank.

The production JavaScript tokenizer remains unchanged and is not certified as equivalent to the lab implementation. The separate Tokenizer Lab implementation has already corrected merge-table pair priorities, whole-fragment lookup, and the pinned compatibility path, then passed 343/343 exact token-ID comparison against the active Ollama runner. The remaining work is no longer the initial BPE implementation: it is exact prompt rendering/token-ID localization for the production counter's +2 long-System and +7 multi-line-User deltas. Real LLM integration remains deferred. See `Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md` and `Tokenizer_Lab/STAGE2_SOURCE_FINDINGS_RU_EN.md`.


## GitHub Actions verification — 2026-12-22

The follow-up commit `01fd5978af7dad838a0832c35684bba9ec1a5d60` passed the full GitHub Actions matrix after adding the path-specific `.gitattributes` rule for `Tokenizer_Lab/tekken.json`: **649/649 passed, 0 failed on Windows; 649/649 passed, 0 failed on Ubuntu**. Workflow run: [Tests #257](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51001202241). This confirms the Windows line-ending conversion was the cause of the tokenizer asset SHA mismatch in the earlier run.


## Final GitHub Actions verification — 2026-12-22

The complete research-data commit `02df573375b834d70cdc5c8e6fc21ef432fe2da3` passed the GitHub Actions matrix: **649/649 passed, 0 failed on Ubuntu; 649/649 passed, 0 failed on Windows**. Workflow run: [Tests #258](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51001803641). The byte-exact merge-table parts, restoration script, provenance note, and documentation updates are included in this tested commit.


## 2026-12-22 — Tokenizer Lab Stage 2 update / Обновление Tokenizer Lab Stage 2

**Confirmed laboratory result:** `diagnose_llama_runner_343_parity.py --runner-port 62345` returned 343 cases, 343 exact token-ID matches, and 0 mismatches against the active Ollama 0.32.6 llama.cpp runner `/tokenize` endpoint. The tested model was `ministral-3:3b`; the Tekken asset SHA-256 was `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`; merge-table SHA-256 was `7663c1c25db059ed473ab21d85ba53f3df50c48747296737990f0cfabe58ae30`. This confirms parity for the tested corpus and runtime, not universal input coverage.

**New production prompt-count result:** a live five-case `diagnose_prompt_parity.py` run showed exact JS/Ollama counts on the two short explicit-System cases (29/29 and 25/25), but differences on the long-System case (JS 206, Ollama 204) and multi-line-User case (JS 120, Ollama 113). The user-only fallback control returned 563 from Ollama while the production counter failed closed because no explicit System message was supplied.

**Readiness:** Stage 2 laboratory token-ID parity is confirmed for the 343-case corpus. Production prompt-count calibration is still open. Do not describe the production counter as fully calibrated and do not begin the real LLM integration gate yet. The next task is exact rendered-template and token-ID differential analysis; no production tokenizer changes are authorized before localization.



## 2026-12-23 — current documentation and CI checkpoint

The documentation HEAD `5509b97e97102598f605688c2e7d968fbe6977d2` passed GitHub Actions [Tests #487](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51254658514): **663/663 on Windows and 663/663 on Ubuntu**, with zero failures and skipped tests. The original Tekken/Mistral Common 343-case token-ID diagnostic passed 343/343 on both platforms. This hosted CI result does not replace a local Windows PowerShell run. The user's separate 343/343 comparison against the active Ollama runner remains distinct from the CI reference test. Production prompt-count differences (+2 and +7) remain unresolved; real LLM integration stays deferred.

## Полная русская версия

**Контрольная точка:** 23.12.2026. Основная ветка репозитория — main. Последний документационный HEAD, проверенный CI до этого обновления: `5509b97e97102598f605688c2e7d968fbe6977d2`. GitHub Actions [Tests #487](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51254658514) завершился успешно: Windows — 663/663, Ubuntu — 663/663, ошибок и пропусков нет. Это проверка на серверах GitHub, а не локальный запуск PowerShell.

### 1. Идентичность и назначение проекта

Kapuna_Core — независимое экспериментальное ядро персонального помощника Карины Хитори. Оно развивается отдельно от Mukku_Core: исходный код, конфигурация, память, документация и история изменений не должны смешиваться. Проект создаётся на JavaScript/Node.js. Текущая цель — завершить основу без реальной LLM и обеспечить безопасные границы до её подключения.

### 2. Проверки и подтверждённые результаты

- Проверенная база runtime/исходников/тестов ff718147f4c3ed909dc1562c19133a7e0d12c94c прошла GitHub Actions Tests #421: 657/657 тестов на Windows и Ubuntu, без ошибок и пропусков. Это историческая проверка указанной базы.
- Более поздняя проверка Stage 1 — Tests #438 — прошла на обеих ОС с результатом 660/660.
- CI использует Node.js 22, устанавливает зависимости через npm ci, компилирует нативный C++ regex-harness, проверяет синтаксис выбранных Python-диагностик, запускает полный набор Node.js-тестов и сравнение 343 случаев исходного Tekken pattern с Mistral Common.
- Проверка 343 случаев в CI использует Mistral Common. Отдельный локальный запуск пользователя сравнил лабораторную реализацию непосредственно с активным llama.cpp runner Ollama 0.32.6 и дал 343/343 точных совпадений. Это локальный результат, а не тест Ollama внутри CI.
- SHA-256 Tekken asset: 600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843.
- SHA-256 merge-таблицы: 7663c1c25db059ed473ab21d85ba53f3df50c48747296737990f0cfabe58ae30.
- Production prompt counter совпадает с Ollama на двух коротких сценариях с явным System: 29 и 25 токенов. На длинном System JS выдаёт 206 против 204 у Ollama (+2); на многострочном User — 120 против 113 (+7). Для User-only fallback production counter безопасно отказывает в подсчёте, а Ollama сообщает 563.
- Проверенная локальная среда: Ollama 0.32.6, ministral-3:3b, num_ctx=4096. Размер контекста менять нельзя в рамках текущей калибровки.
- Нативное сравнение compatibility-regex настроено как информационный шаг continue-on-error. Его результат 308/343 не отменяет успешный статус CI и не должен называться полным совпадением.
- Ранее выполненные проверки передачи файлов и хешей относятся к исторической копии и не подтверждают целостность каждого файла текущего дерева.

### 3. Реализованные основы

**Ядро, память, знания и безопасность**
- Реализованы жизненный цикл приложения, реестры команд и действий, проверки разрешений и инфраструктура аудита безопасности.
- MemoryStore, WorkingMemoryStore, KnowledgeEngine, KnowledgeContextBuilder и безопасное чтение воспоминаний остаются отдельными компонентами.
- Операции, предложенные моделью, считаются предложениями. Вывод модели не получает прямого доступа к внутренним действиям или неограниченным изменениям памяти.

**Граница LLM и вызов инструментов**
- Есть независимый от провайдера LLMClient и реестр провайдеров.
- Реализованы адаптеры Mock, Ollama и OpenAI-compatible.
- Поддерживается передача нативных tool calls для Ollama /api/chat и OpenAI-compatible /v1/chat/completions.
- Предложения инструментов проверяются по фиксированному allowlist и схемам действий, затем проходят проверку разрешений и требуют отдельного одноразового подтверждения в CLI. Автоматического выполнения нет.
- Стандартная конфигурация сохраняет глобальное включение LLM выключенным.

**Управление контекстом**
- ContextManager подключён к обычному диалогу и пути запросов инструментов.
- runtime-context.js передаёт ограниченные доверенные сведения о провайдере и метке модели, не раскрывая секреты.
- providers.ollama.contextWindowTokens остаётся необязательным и по умолчанию не задан; активное окно runtime не выводится автоматически из метаданных модели.

**Зрение**
- Есть независимые VisionService, реестр провайдеров и адаптер анализа изображений Ollama.
- Однократный захват рабочего стола Windows требует разрешения desktop.capture, является временным и не разрешён по умолчанию.
- Визуальные описания передаются активной чат-модели как недоверенный временный контекст. Фоновый захват, управление мышью и клавиатурой не реализованы.
- Интерактивный захват Windows и реальный Vision inference ещё требуют отдельной проверки.

### 4. Калибровка токенизатора

Рубеж Stage 2 для token-ID parity пройден на проверенном корпусе и конкретной конфигурации runtime. 22.12.2026 пользователь запустил диагностики против активного llama.cpp runner Ollama 0.32.6 для ministral-3:3b:
- четыре контролируемых prompt с явным System: 4/4 точных совпадения ID (29, 25, 204, 113);
- полный диагностический корпус: 343/343 точных совпадения, 0 расхождений;
- прямой endpoint runner: POST /tokenize; для полного корпуса использовались add_special=false и parse_special=true;
- нативный compatibility splitter собран MSVC cl 19.52.37032;
- контекст оставался 4096; num_ctx Ollama не менялся;
- хеши Tekken asset и merge-таблицы приведены выше.

Это подтверждает лабораторную реализацию для указанного корпуса и runtime, но не универсальное совпадение для любых входов, fallback system prompt, tool payloads, изображений, произвольных многоходовых историй или полного пути приложения Kapuna_Core.

Production JavaScript tokenizer не изменялся. Успех лабораторной реализации не разрешает автоматически переносить её в production без отдельной интеграционной проверки и регрессионных тестов. Реальная LLM-интеграция остаётся отложенной. Полные доказательства и выводы находятся в Tokenizer_Lab/CALIBRATION_LOG_RU_EN.md и Tokenizer_Lab/STAGE2_SOURCE_FINDINGS_RU_EN.md.

### 5. Отложенные задачи

- Включение реальной LLM и live-проверка адаптера провайдера через приложение Kapuna_Core.
- Планировщик многозадачных запросов и мультиагентная оркестрация.
- Нативные адаптеры Anthropic/Gemini, streaming, embeddings и автоматические повторы.
- Более широкая проверка Vision-моделей и интерактивного рабочего стола.
- Проверка остальных форм prompt: fallback system prompt, payloads инструментов и изображений, многоходовые истории; фактическое выделение runtime context нужно проверять отдельно.

Прямые тесты ministral-3:3b через Ollama полезны для проверки модели и API, но не равны запуску модели через приложение Kapuna_Core.

### 6. Граница безопасной публикации

Публикационная копия основана на GitHub main и указанной проверенной базе. Передача файлов кода, тестов и токенизатора ранее проверялась по хешам; обновление документации велось отдельно. Нельзя утверждать, что конкретная локальная копия полностью синхронизирована с GitHub без свежей проверки. Финальная публикация должна сохранять уникальные документы сообщества, доступности, политик и релиза, находящиеся в GitHub main. Force-push и массовые удаления запрещены.

Не публиковать node_modules, Python .venv, __pycache__, runtime logs, хранилища памяти, локальные веса моделей, архивы, секреты, credentials и приватные профили Ollama.

### 7. Следующие рубежи

1. Завершить сверку документации и проверить внутренние ссылки и записи индекса файлов.
2. Проверить .gitignore и полный Git diff, особенно удаления и локальные файлы.
3. Подготавливать commit только после проверки итогового списка изменений.
4. Отправлять изменения непосредственно в main и запускать GitHub Actions на точном новом commit.
5. Не начинать реальную LLM-интеграцию, пока калибровка токенизатора/контекста и остальные подготовительные рубежи явно не закрыты.

### 8. Дополнительные исторические проверки

- Commit 01fd5978af7dad838a0832c35684bba9ec1a5d60 прошёл Tests #257: 649/649 на Windows и Ubuntu после добавления точечного правила .gitattributes для Tokenizer_Lab/tekken.json. Это подтвердило, что прежнее расхождение хеша на Windows было связано с преобразованием окончаний строк.
- Commit 02df573375b834d70cdc5c8e6fc21ef432fe2da3 прошёл Tests #258: 649/649 на обеих ОС. В проверенный commit вошли части merge-таблицы, скрипт восстановления, provenance note и обновления документации.
- Для лабораторного tokenizer Stage 2 подтверждены 343/343 точных ID на активном runner. Production prompt counter при этом остаётся некалиброванным на длинном System (+2) и многострочном User (+7).
- Рендеринг шаблона: ветка с явным System завершается LF; ветка fallback без System не имеет завершающего LF. Это различие нельзя превращать в универсальную поправку.

### 9. Текущая контрольная точка документации и CI — 23.12.2026

- Точный документационный HEAD \`5509b97e97102598f605688c2e7d968fbe6977d2\` прошёл GitHub Actions [Tests #487](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51254658514): **663/663 на Windows и 663/663 на Ubuntu**, ошибок и пропусков нет.
- Исходная диагностика token ID Tekken/Mistral Common на 343 сценариях прошла 343/343 на обеих CI-платформах.
- Это результат GitHub-hosted CI и не заменяет отдельный локальный запуск Windows PowerShell.
- Пользовательский результат 343/343 против активного Ollama runner является отдельной локальной проверкой.
- Расхождения production prompt counter (+2 для длинного System и +7 для многострочного User) остаются открытыми. Реальная LLM-интеграция отложена.
