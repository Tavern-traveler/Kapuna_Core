# Repository audit / Аудит репозитория

## English version / Английская версия

**Audit date / Дата аудита:** 2026-12-22  
**Repository / Репозиторий:** [Tavern-traveler/Kapuna_Core](https://github.com/Tavern-traveler/Kapuna_Core)  
**Audited branch / Проверенная ветка:** `main`  
**Code/CI baseline inspected / Проверенная база кода и CI:** `d93f648d642f3eef102dff072a4bd6fabcd5b515`  
**Audit type / Тип аудита:** remote GitHub metadata, selected source/configuration files, project documentation, branch comparisons, and GitHub Actions evidence. This is not a local full-clone integrity or security certification.

## 1. Repository identity and refs / Репозиторий и ссылки

- GitHub repository is public, not archived, and `main` is the default branch.
- The remote branch inventory returned three branches: `main`, `docs/public-readiness-refresh`, and `fix/karina-khitory-name`.
- Relative to the audited `main` baseline, `docs/public-readiness-refresh` was diverged (16 commits ahead, 77 behind; merge base `469027fe5f7d5756fc62485e9adc34d33d456825`).
- `fix/karina-khitory-name` was diverged (7 commits ahead, 76 behind; merge base `ece5f6760b38df394d33ac74045be3d080a53db7`).
- Neither non-main branch was merged, rebased, or deleted during this audit. Their unique commits require human review before any cleanup.
- Current branch-protection/ruleset configuration was not exposed by the available repository metadata and was not re-verified. A prior 2026-12-20 checklist recorded main protection as enabled; that is historical evidence only.

## 2. Exact CI evidence / Точные данные CI

GitHub Actions [Tests #330](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51082002575) was returned for the inspected main commit `d93f648d642f3eef102dff072a4bd6fabcd5b515`.

| Matrix job | Node.js | Test output | Conclusion |
|---|---|---:|---|
| `windows-latest` | 22.x | 657 passed, 0 failed, 0 skipped | success |
| `ubuntu-latest` | 22.x | 657 passed, 0 failed, 0 skipped | success |

The workflow also:
- installs dependencies with `npm ci`;
- compiles the native C++ regex harness on Windows and Linux;
- checks syntax of selected Python tokenizer diagnostics;
- runs the full Node.js test suite;
- runs the 343-case original-Tekken-pattern comparison against Mistral Common.

**Reference distinction:** CI's 343-case test uses Mistral Common as its reference. The user's separate local run of `diagnose_llama_runner_343_parity.py` compared the lab implementation directly against the active Ollama 0.32.6 llama.cpp runner and returned 343/343 exact token-ID matches. Do not describe the CI job as an Ollama-backed live-runner test.

The native compatibility-regex differential step is explicitly configured with `continue-on-error: true`. Its log reports a non-zero diagnostic exit after the comparison, while the two matrix jobs and overall workflow conclude successfully. This informational differential must not be presented as a fully passing parity test.

**Important scope:** CI #330 validates the code/test snapshot at its head commit. Documentation-only commits made after that baseline require their own exact-head CI result before claiming that the final post-audit documentation commit has been tested.

## 3. Tokenizer and prompt-count evidence / Токенизатор и подсчёт prompt

Pinned local runtime reported by the user:
- Model: `ministral-3:3b`
- Ollama: `0.32.6`
- `num_ctx=4096`; this value must not be changed during this calibration.
- Tekken asset SHA-256: `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`
- Merge table SHA-256: `7663c1c25db059ed473ab21d85ba53f3df50c48747296737990f0cfabe58ae30`

Confirmed separate results:
1. Lab tokenizer: 343/343 exact token-ID matches against the active Ollama llama.cpp runner for the 343-case diagnostic corpus (user-run local test).
2. Production prompt counter live comparison:
   - short explicit-System case: JS 29, Ollama 29;
   - alternate short explicit-System case: JS 25, Ollama 25;
   - long-System case: JS 206, Ollama 204 (+2);
   - multi-line-User case: JS 120, Ollama 113 (+7);
   - user-only fallback: production counter fails closed without explicit System; Ollama reports 563.
3. The explicit-System rendered template branch ends with LF. The no-System model-fallback branch has no terminal LF. Do not generalize one branch's whitespace behavior to the other.
4. Production prompt-count calibration remains open. Do not change production tokenizer/count logic until exact rendered bytes and full token-ID arrays are compared.

## 4. Selected repository configuration cross-check / Сверка выбранной конфигурации

The following tracked files were fetched from the audited main tree:
- `package.json`: `karina-core@0.1.0`, CommonJS, Node.js `>=22`, test script `node --test`, direct dev dependency `iconv-lite ^0.7.3`.
- `package-lock.json`: lockfile version 3; root package name/version and dev dependency match `package.json`; locked `iconv-lite 0.7.3` and transitive `safer-buffer 2.1.2`.
- `THIRD_PARTY_NOTICES.md`: lists those two packages and MIT notices, consistent with the inspected lockfile entries.
- `.gitattributes`: disables text conversion for `Tokenizer_Lab/tekken.json` and merge-table `.part` files, protecting byte-sensitive assets from line-ending rewriting.
- `.gitignore`: includes exclusions for dependencies, environment secrets, logs, runtime memory, backups/temp files, local archives/model weights, local provider profiles, Python virtual environments, and bytecode.
- `LICENSE.txt` is the Apache License 2.0 text; `NOTICE.md` identifies original project materials and points to third-party notices.

This was a selected-file cross-check, not a complete dependency licence, provenance, or legal review.

## 5. Documentation reconciliation / Сверка документации

The audit found current-status statements that had not been refreshed after later work:
- 649/649 was still described as the current test count in several documents, while current CI #330 reports 657/657 on both OS jobs.
- Several files still stated that fresh GitHub Actions had not run, despite run #330.
- Project/file-index headers pointed to older publication-base commits.
- The release checklist said only `main` existed, while the remote inventory has three branches.
- The release checklist's branch-protection statement was historical and could not be re-verified from current repository metadata.
- Some tokenizer notes generalized terminal LF behavior to all template branches; the fallback branch actually renders without a terminal LF.

These statements are being corrected in the documentation reconciliation commits. Historical checkpoint counts (649, 605, 569, etc.) remain valid as historical measurements and should not be erased or relabelled as current.

## 6. What this audit does NOT prove / Что этот аудит НЕ подтверждает

A remote GitHub connector review cannot honestly certify that every byte in the user's local working copies matches the remote repository. The following remain outside the verified scope:
- a fresh local `git fetch`, `git status`, `git fsck --full`, and full-tree comparison in both `Kapuna_Core_GitPublish` and `Kapuna_Core_GitUpload\Kapuna_Core`;
- exhaustive enumeration and semantic review of every tracked file and every internal Markdown link;
- full-history secret scanning, deleted-file and tag/ref review;
- current branch-protection/ruleset, Actions permission, Dependabot, and vulnerability-reporting settings;
- exhaustive dependency/model/data provenance and licence review;
- live LLM execution through the Kapuna_Core application adapter, live Windows Vision capture, and live Vision inference.

The remote audit did not modify application source code, production tokenizer code, configuration, or model settings. It did not merge or delete branches. Documentation changes are recorded separately in the commit history.

## 7. Required final local verification / Последняя локальная проверка

After pulling the final documentation commit into the user's GitPublish checkout, run locally:

```powershell
$repo = "E:/Mukku_AI/Kapuna_Core_GitPublish"
git -C $repo fetch origin
git -C $repo pull --ff-only origin main
git -C $repo status --short --branch
git -C $repo log -1 --oneline
git -C $repo fsck --full
git -C $repo diff --check
npm --prefix $repo ci
npm --prefix $repo test
```

Then compare the desired source and publication trees by SHA-256 for the exact files intended to be identical. Do not copy `.git`, local `.vs` metadata, logs, memory stores, credentials, model weights, archives, or virtual environments between trees.

**Audit conclusion:** the inspected GitHub main snapshot has successful 657/657 Windows and Ubuntu CI, a verified 343/343 local lab-runtime tokenizer result, and several documentation inconsistencies that require correction. Production prompt-count parity and repository-wide security/local-integrity checks remain open. This is a bounded evidence-based audit, not a claim of literal 100% verification.


## 8. Post-audit documentation checkpoint CI / CI документационного checkpoint после аудита

GitHub Actions [Tests #366](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51085275923) completed successfully for documentation checkpoint `fdd7535d032e4cbe8330979b15ec7b2d5d3a0dac`. Windows: **657 passed, 0 failed, 0 skipped**. Ubuntu: **657 passed, 0 failed, 0 skipped**. Both jobs also completed the 343-case original-Tekken/Mistral Common diagnostic with 343/343 exact token-ID matches.

The native b10242 compatibility-regex differential reported 308/343 and 35 differences on both Windows/MSVC and Ubuntu/clang++; it is an informational `continue-on-error` step, so the script's exit code 1 does not fail the workflow. This is distinct from the separate user-run direct comparison against the active Ollama runner, which passed 343/343.

The audit documentation checkpoint passed CI. Later commits that only update the audit record itself remain documentation-only; the final current-main head should be checked for its own workflow result before making an exact-head claim.


## 9. Superseding main-head and Stage 1 documentation review / Актуальная проверка HEAD main и документации Stage 1

**Current main branch / Текущая ветка main:** [main](https://github.com/Tavern-traveler/Kapuna_Core/tree/main) (2026-12-22). The unchanged runtime/source/test baseline is `ff718147f4c3ed909dc1562c19133a7e0d12c94c`; this documentation-only reconciliation does not change that tree. Earlier sections describe the bounded audit snapshot; this section supersedes only the current-head/CI status.

GitHub Actions [Tests #424](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51110069418) completed successfully for the previous main commit `922b9caad7090689affc649bf0f3e1d0438c8ff3`: both Windows and Ubuntu passed **657/657 tests, 0 failures, 0 skipped**. This was the latest completed exact-head CI before the current documentation-only follow-up. The runtime/source/test baseline `ff718147f4c3ed909dc1562c19133a7e0d12c94c` was verified separately by Tests #421. Earlier #390 is historical. This does not convert the selected-file repository audit into a full-history security certification.

Stage 1 documentation cross-check:
- The current entry-point review is complete for the existing CLI, approval bridge, and command surfaces. Future entry points must be reviewed when introduced; the earlier wording that implied a fresh review of every existing entry point was stale.
- logger.flush() exists and the CLI invokes it after application shutdown. Application.stop() does not itself await the logger flush; the logger has no explicit rotate() or close() API. A deterministic lifecycle test/contract remains open. Do not claim log rotation is implemented.
- A controlled process-interruption test during persistence remains open. Existing two-process conflict tests prove concurrent-writer conflict handling, not recovery after an abrupt process interruption.
- File replacement including simulated rename failure, MemoryStore restart lifecycle, and live multi-process conflict are already covered by existing tests and should not be duplicated as missing work.
- SECURITY.md now explicitly states that a string actor label/context is not authentication; this caveat is part of the documentation reconciliation.

The repository-level audit remains bounded: current branch protection/rulesets, full-history secret scanning, exhaustive licence/provenance review, and local checkout integrity still require their separately stated checks.


## 10. Stage 1 closure and superseding exact-head verification / Закрытие Stage 1 и актуальная проверка HEAD

GitHub Actions [Tests #438](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51130570699) passed for code/test commit `48cec0783b1769e3581d14b4b9b8a80135c44cd1`: **660/660 on Windows and 660/660 on Ubuntu**, 0 failures, 0 skipped. Both matrix jobs completed successfully.

Stage 1 is closed for the currently implemented scope:
- deterministic logger pending-write/flush test;
- Application.stop() waits for logger.flush();
- flush errors propagate while the application leaves the stopping state;
- controlled child-process termination before rename;
- unchanged primary MemoryStore snapshot and verified lock owner;
- owner-verified lock cleanup after child termination;
- successful MemoryStore reopen, integrity verification, subsequent write, and absence of leftover lock/temp files.

Important boundary: MemoryStore does not automatically remove stale or unknown locks; fail-closed behavior is retained. The test removes the lock only after the child has exited and its recorded PID/host have been checked. The logger has no rotate()/close() API, and rotation is not implemented.

The current entry-point review covers existing CLI, approval bridge, and command surfaces; future host entry points must be reviewed when introduced. A string actor label/context is not authentication. This remains a bounded repository audit, not a full-history security, licence/provenance, or local-checkout integrity certification.


## Полная русская версия

**Дата аудита:** 22.12.2026. **Репозиторий:** Tavern-traveler/Kapuna_Core. **Проверенная ветка:** main. **База кода/CI:** d93f648d642f3eef102dff072a4bd6fabcd5b515. Аудит включал удалённые метаданные GitHub, выбранные файлы исходников и конфигурации, документацию, сравнение веток и результаты GitHub Actions. Это не сертификат целостности локального полного клона или полной безопасности.

### 1. Идентичность репозитория и refs

- Репозиторий GitHub публичный, не архивирован; main — ветка по умолчанию.
- На момент аудита удалённый список содержал три ветки: main, docs/public-readiness-refresh и fix/karina-khitory-name.
- docs/public-readiness-refresh отличалась от проверенной main на 16 коммитов вперёд и 77 назад; merge base — 469027fe5f7d5756fc62485e9adc34d33d456825.
- fix/karina-khitory-name отличалась на 7 коммитов вперёд и 76 назад; merge base — ece5f6760b38df394d33ac74045be3d080a53db7.
- Ни одна дополнительная ветка не объединялась, не перебазировалась и не удалялась в ходе аудита. Уникальные коммиты требуют ручной оценки до любых действий по очистке.
- Текущие branch protection/rulesets не были доступны через использованные метаданные и повторно не проверялись. Запись чек-листа от 20.12.2026 о защите main — только историческое свидетельство.

### 2. Точные данные CI

GitHub Actions [Tests #330](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51082002575) относился к проверенному коммиту main d93f648d642f3eef102dff072a4bd6fabcd5b515.

| Задание | Node.js | Результат тестов | Итог |
|---|---|---:|---|
| windows-latest | 22.x | 657 пройдено, 0 ошибок, 0 пропусков | success |
| ubuntu-latest | 22.x | 657 пройдено, 0 ошибок, 0 пропусков | success |

Workflow устанавливает зависимости через npm ci, компилирует нативный C++ regex-harness на Windows и Linux, проверяет синтаксис выбранных Python-диагностик, запускает полный набор Node.js-тестов и 343-case сравнение оригинального Tekken pattern с Mistral Common.

Важно различать эталоны: CI использует Mistral Common. Отдельный локальный запуск пользователя сравнил лабораторную реализацию непосредственно с активным llama.cpp runner Ollama 0.32.6 и дал 343/343 точных совпадений. Нельзя описывать CI как live-тест Ollama runner.

Нативное сравнение compatibility-regex явно настроено через continue-on-error. Его диагностический скрипт завершился ненулевым кодом, но оба задания и workflow в целом завершились успешно. Этот информационный результат нельзя выдавать за полностью пройденный parity-тест.

CI #330 проверяет снимок кода/тестов на HEAD того запуска. Для документационных коммитов после этой базы нужны отдельные точные результаты CI, прежде чем заявлять, что финальный post-audit commit протестирован.

### 3. Токенизатор и подсчёт prompt

Зафиксированная локальная среда пользователя:
- модель ministral-3:3b;
- Ollama 0.32.6;
- num_ctx=4096; в ходе калибровки значение менять нельзя;
- SHA-256 Tekken asset: 600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843;
- SHA-256 merge-таблицы: 7663c1c25db059ed473ab21d85ba53f3df50c48747296737990f0cfabe58ae30.

Подтверждены отдельные результаты:
1. Лабораторный токенизатор: 343/343 точных совпадения ID с активным Ollama llama.cpp runner на диагностическом корпусе; это локальный запуск пользователя.
2. Live-сравнение production prompt counter:
   - короткий явный System: JS 29, Ollama 29;
   - альтернативный короткий System: JS 25, Ollama 25;
   - длинный System: JS 206, Ollama 204 (+2);
   - многострочный User: JS 120, Ollama 113 (+7);
   - fallback только с User: production counter безопасно отказывает без явного System, Ollama сообщает 563.
3. Отрендеренная ветка шаблона с явным System завершается LF. Ветка fallback без System не имеет завершающего LF. Поведение одной ветки нельзя распространять на другую.
4. Калибровка production prompt counter остаётся открытой. Нельзя менять production tokenizer/count logic, пока не сопоставлены точные отрендеренные байты и полные массивы token ID.

### 4. Сверка выбранной конфигурации репозитория

Из проверенного дерева main были получены:
- package.json: karina-core@0.1.0, CommonJS, Node.js >=22, тестовая команда node --test, прямая dev-зависимость iconv-lite ^0.7.3.
- package-lock.json: lockfile version 3; имя/версия корневого пакета и dev dependency совпадают с package.json; зафиксированы iconv-lite 0.7.3 и транзитивный safer-buffer 2.1.2.
- THIRD_PARTY_NOTICES.md перечисляет эти два пакета и MIT notices, соответствующие проверенным записям lockfile.
- .gitattributes отключает преобразование текста для Tokenizer_Lab/tekken.json и файлов merge-table .part, защищая побайтовые assets от переписывания окончаний строк.
- .gitignore исключает зависимости, секреты окружения, логи, runtime memory, резервные/временные файлы, локальные архивы и веса моделей, provider profiles, Python venv и bytecode.
- LICENSE.txt содержит Apache License 2.0; NOTICE.md указывает авторские материалы проекта и ссылается на third-party notices.

Это выборочная сверка файлов, а не полная проверка лицензий зависимостей, происхождения данных или юридический аудит.

### 5. Сверка документации

На момент этого аудита были обнаружены устаревшие утверждения:
- В нескольких документах текущим количеством тестов ещё называлось 649/649, хотя CI #330 уже показывал 657/657 на обеих ОС.
- В некоторых файлах всё ещё утверждалось, что свежий GitHub Actions не запускался, несмотря на run #330.
- Заголовки PROJECT/file index ссылались на более старые базовые коммиты публикации.
- Release checklist утверждал, что существует только main, хотя удалённый список содержал три ветки.
- Утверждение release checklist о branch protection было историческим и не могло быть повторно подтверждено текущими метаданными.
- Некоторые заметки о токенизаторе распространяли завершающий LF на все ветки шаблона, хотя fallback-ветка рендерится без него.

Эти утверждения подлежали исправлению в документационных коммитах. Исторические результаты 649, 605, 569 и другие остаются верными историческими измерениями: их нельзя удалять или переименовывать в текущие.

### 6. Что аудит НЕ подтверждает

Удалённая проверка GitHub не может удостоверить, что каждый байт локальных рабочих копий пользователя совпадает с удалённым репозиторием. Вне проверенного объёма остались:
- свежие git fetch, git status, git fsck --full и полное сравнение деревьев в Kapuna_Core_GitPublish и Kapuna_Core_GitUpload\Kapuna_Core;
- исчерпывающий семантический просмотр каждого отслеживаемого файла и каждой внутренней Markdown-ссылки;
- проверка секретов по всей истории, удалённых файлов, тегов и refs;
- текущие branch protection/rulesets, Actions permissions, Dependabot и настройки сообщений об уязвимостях;
- полная проверка лицензий и происхождения зависимостей, моделей и данных;
- live LLM через адаптер приложения Kapuna_Core, live Windows Vision capture и реальный Vision inference.

Удалённый аудит не менял исходный код приложения, production tokenizer, конфигурацию или настройки модели. Ветки не объединялись и не удалялись. Документационные изменения фиксировались отдельно в истории коммитов.

### 7. Последняя локальная проверка

После получения финального документационного коммита в GitPublish checkout следует выполнить локально:

```powershell
$repo = "E:/Mukku_AI/Kapuna_Core_GitPublish"
git -C $repo fetch origin
git -C $repo pull --ff-only origin main
git -C $repo status --short --branch
git -C $repo log -1 --oneline
git -C $repo fsck --full
git -C $repo diff --check
npm --prefix $repo ci
npm --prefix $repo test
```

Затем сравнить нужные исходное и публикационное деревья по SHA-256 для точного списка файлов, которые должны совпадать. Не копировать между деревьями .git, локальные метаданные .vs, логи, хранилища памяти, credentials, веса моделей, архивы или виртуальные окружения.

**Вывод аудита:** проверенный снимок GitHub main имел успешный CI 657/657 на Windows и Ubuntu и подтверждённый локальный результат 343/343 для лабораторного токенизатора; при этом были выявлены несогласованности документации, требующие исправления. Production prompt-count parity и общерепозиторные проверки безопасности/локальной целостности оставались открытыми. Это ограниченный аудит по фактическим свидетельствам, а не заявление о стопроцентной проверке.

### 8. CI документационного checkpoint после аудита

GitHub Actions [Tests #366](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51085275923) успешно завершился для документационного checkpoint fdd7535d032e4cbe8330979b15ec7b2d5d3a0dac. Windows: 657 пройдено, 0 ошибок, 0 пропусков. Ubuntu: 657 пройдено, 0 ошибок, 0 пропусков. Оба задания также выполнили 343-case сравнение original Tekken/Mistral Common с результатом 343/343.

Нативное сравнение compatibility-regex b10242 показало 308/343 и 35 различий как на Windows/MSVC, так и на Ubuntu/clang++. Это информационный шаг continue-on-error: ненулевой код скрипта не провалил workflow. Он сравнивает другой pinned compatibility regex с original Tekken/Mistral Common и не должен смешиваться с отдельным локальным сравнением 343/343 против активного Ollama runner.

Этот CI проверяет указанный документационный checkpoint и неизменённое дерево кода/тестов. Последующие коммиты, которые только записывают результаты аудита, являются документационными; текущий HEAD main нужно проверять отдельно.

### 9. Последующая проверка main и документации Stage 1

Проверенная ветка — main, 22.12.2026. База runtime/исходников/тестов ff718147f4c3ed909dc1562c19133a7e0d12c94c не менялась в рамках этой документационной сверки.

GitHub Actions [Tests #424](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51110069418) успешно завершился для предыдущего коммита main 922b9caad7090689affc649bf0f3e1d0438c8ff3: Windows и Ubuntu — 657/657, без ошибок и пропусков. Это был последний завершённый точный CI перед последующим документационным обновлением. Tests #421 отдельно проверил базу runtime/исходников/тестов. Это не превращает выборочный аудит репозитория в полную проверку безопасности всей истории.

Сверка документации Stage 1:
- Проверка entry points завершена для существующих CLI, approval bridge и командных поверхностей. Новые точки входа нужно проверять при их добавлении.
- logger.flush() существует, а CLI вызывает его после остановки приложения. Application.stop() сам по себе не ожидает flush; у logger нет явных rotate()/close() API. Не заявлять, что ротация логов реализована.
- Контролируемый тест прерывания процесса во время сохранения на тот момент ещё оставался открытым. Существующие тесты конфликтов двух процессов подтверждают обработку конкурирующей записи, но не восстановление после внезапного завершения процесса.
- Замена файла, включая имитацию ошибки rename, жизненный цикл перезапуска MemoryStore и конфликт нескольких процессов уже покрыты тестами; их не нужно повторно объявлять отсутствующей работой.
- SECURITY.md прямо указывает, что строковая метка actor/context не является аутентификацией.

Аудит репозитория остаётся ограниченным: текущая branch protection/rulesets, проверка секретов по полной истории, исчерпывающий аудит лицензий/provenance и целостность локальных checkout требуют отдельных проверок.

### 10. Закрытие Stage 1 и точная проверка CI

GitHub Actions [Tests #438](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51130570699) прошёл для commit кода/тестов 48cec0783b1769e3581d14b4b9b8a80135c44cd1: Windows — 660/660, Ubuntu — 660/660, ошибок и пропусков нет.

Stage 1 закрыт в рамках текущего объёма:
- детерминированный тест ожидающих записей logger и flush;
- Application.stop() ожидает logger.flush();
- ошибки flush передаются вызывающему, а приложение выходит из состояния stopping;
- контролируемое завершение дочернего процесса до rename;
- сохранность основного снимка MemoryStore и проверка владельца lock;
- очистка lock только после проверки владельца и завершения дочернего процесса;
- успешное повторное открытие MemoryStore, проверка целостности, последующая запись и отсутствие оставшихся lock/temp файлов.

MemoryStore не удаляет автоматически устаревшие или неизвестные блокировки: сохраняется fail-closed поведение. Тест удаляет lock только после завершения дочернего процесса и проверки записанных PID/host. У logger нет API rotate()/close(), ротация не реализована.

Проверка точек входа относится к существующим CLI, approval bridge и командам; будущие host entry points нужно проверять при появлении. Строковая метка actor/context не является аутентификацией. Это по-прежнему ограниченный аудит, а не сертификация безопасности всей истории, лицензий/provenance или локальной целостности checkout.
