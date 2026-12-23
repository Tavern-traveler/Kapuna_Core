# Манифест контрольной точки

### 1. Текущая проверка

#### 2026-12-23 — исправление предварительной проверки Ollama API, COMMIT 1

- Точный HEAD: `4f481ec079bdba3f511ba6853597b17fb32dc0dd`. GitHub Actions [Tests #780](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51375491447), Run ID `51375491447`, завершился успешно на этом HEAD.
- Windows / Node.js 22: **700/700 успешно, 0 ошибок, 0 пропусков**; token-ID parity **343/343**; проверка замены файлов на целевом Windows-томе прошла.
- Ubuntu / Node.js 22: **700/700 успешно, 0 ошибок, 0 пропусков**; token-ID parity **343/343**; Windows-only storage check пропущен как платформенный.
- Native compatibility-regex diagnostic завершился с exit code 1 на обеих платформах. Шаг явно настроен как `continue-on-error: true`; обе CI-задачи и workflow завершились успешно. Это информационная диагностика, не блокирующая проверка.
- Исправлена причина HTTP 404: API base берётся из `OLLAMA_URL` и сохраняет `/api`, поэтому запросы идут на `/api/version` и `/api/show`. Проверки версии и SHA шаблона выполняются до runner discovery; ошибки этапов version/show/discovery/health теперь различимы. Обнаружение runner учитывает командные строки Ollama и обе формы `--port`.
- Изменены только локальный диагностический скрипт и RU/EN changelog. Production tokenizer, prompt rendering/counting, конфигурация, настройки Ollama и workflow не менялись. Новый локальный скрипт не входит в явный список CI `py_compile` и не исполнялся в CI; после синхронизации требуется локальный `python -m py_compile` и запуск пользователем.
- Production prompt-counter +2/+7 остаётся открытым и не локализованным. Lab IDs остаются proxy, а не production IDs. `config/llm.json` остаётся `enabled: false`; runner health/tokenize ещё нужно проверить на локальном активном runner.
- DCO trailer добавлен через GitHub API web-operation, а не локальный `git commit -s`.

#### 2026-12-23 — corrective display fix, COMMIT 3

- Exact HEAD: `77e836a1784e94325abf8b16b7a4f4f9aa3d5eb7`. GitHub Actions [Tests #778](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51371519559), Run ID `51371519559`, completed successfully on this exact HEAD.
- Windows / Node.js 22: **700/700 passed, 0 failed, 0 skipped**; token-ID diagnostic **343/343**; Windows target-volume storage check passed.
- Ubuntu / Node.js 22: **700/700 passed, 0 failed, 0 skipped**; token-ID diagnostic **343/343**; Windows-only storage check skipped as platform-specific.
- The native compatibility-regex diagnostic returned exit code 1 on both platforms. Its workflow step is explicitly `continue-on-error: true`; both jobs and the workflow completed successfully. This informational result is not a blocking test failure.
- COMMIT 3 changes only the diagnostic's displayed template-framing label, now identifying the terminal LF as byte `0x0A`. Prompt rendering, prompt bytes, token-ID arrays, production/lab counts, and comparison logic are unchanged. The local diagnostic itself was not executed in CI.
- The production prompt-counter +2/+7 issue remains open and unlocalized. Lab IDs remain a proxy, not production token IDs or proof of production parity. `config/llm.json` remains `enabled: false`. No production tokenizer or workflow changes were made. DCO trailer was added via a GitHub API web operation, not local `git commit -s`.

#### 2026-12-23 — production prompt delta diagnostic, COMMIT 1

- Exact HEAD: `42317121b03801b3ee757988da1e5052d584a153`. GitHub Actions [Tests #776](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51368079883), Run ID `51368079883`, completed successfully on this exact HEAD.
- Windows / Node.js 22: **700/700 passed, 0 failed, 0 skipped**; token-ID diagnostic **343/343**; Windows target-volume storage check passed.
- Ubuntu / Node.js 22: **700/700 passed, 0 failed, 0 skipped**; token-ID diagnostic **343/343**; Windows-only storage check skipped as platform-specific.
- The native compatibility-regex diagnostic returned exit code 1 on both platforms. Its workflow step is explicitly `continue-on-error: true`; both jobs and the workflow completed successfully. This informational result is not a blocking test failure.
- The new production prompt diagnostic is local-only and was not executed in CI. The existing workflow syntax step does not list this new file; no workflow change was made. A local `py_compile` syntax check passed under Python 3.13.5; the user can also run it under their Python 3.11 environment.
- Production prompt counter remains open: the observed +2 long-System and +7 multi-line-User deltas are not localized or fixed by this commit. Lab token IDs are a verified proxy for the tested runner fixtures, not production token IDs or proof of production parity. Production Tekken continues to expose counts only.
- `config/llm.json` remains `enabled: false`. No production tokenizer, runtime logic, workflow, or model settings changed. DCO trailer was added via a GitHub API web operation, not local `git commit -s`.

#### 2026-12-23 — Stage 4 hardening, COMMIT 1

- Точный HEAD: \`8c2456c13327a9a69c1d1cd2bcf0974a2ea800cc\`. GitHub Actions [Tests #770](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51345099277), Run ID \`51345099277\`, завершился успешно на этом HEAD.
- Windows / Node.js 22: **700/700 пройдено, 0 ошибок, 0 пропусков**. Ubuntu / Node.js 22: **700/700 пройдено, 0 ошибок, 0 пропусков**.
- Token-ID parity: **343/343** на Windows и Ubuntu. Windows target-volume storage replacement check прошёл. Информационная диагностика native compatibility-regex также завершилась успешно.
- Восемь новых bypass regression-тестов прошли. Проверялись actor labels, отказ действия/команды без обязательного permission, undeclared model tool, отсутствие approvalAuthorizer, replay ID, неизвестный permission ID и ошибка обязательного аудита.
- Локальные \`npm ci\`/\`npm test\` из удалённой GitHub-операции не запускались; результат подтверждён GitHub-hosted CI. Это не локальный запуск пользователя.
- DCO trailer присутствует в COMMIT 1 и добавлен через GitHub API web-operation, не локальной командой \`git commit -s\`. GitHub verification \`unsigned\` относится к криптографической подписи и не отменяет наличие DCO trailer.
- Изменения COMMIT 1 затронули только документацию, дорожную карту и тестовый файл; runtime-код, конфигурация, production tokenizer и workflow не менялись. Индекс RU/EN дополнен в следующем документационном коммите.

- Проверенная ветка: GitHub `main`; для этой работы отдельные ветки и pull request не создавались.
- Первый коммит пилота: `8de3d7019ca0f0d3dcebbe8f2b3dd6755640a750`. Его первый CI [Tests #765](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51331412581), Run ID `51331412581`, завершился ошибкой: **690/692 на Windows и 690/692 на Ubuntu**, по 2 ошибки и 0 пропусков на каждой платформе. Причины: README модуля находился вне разрешённого дерева документации; проверка system prompt учитывала регистр первой буквы.
- Ошибки исправлены отдельным корректирующим коммитом: **`c31cfe601d5b51a1390abf11da74dd83399ef9b1`**. Prompt не менялся; README перенесён в парные RU/EN справочники, а тестовая проверка регистра исправлена.
- GitHub Actions [Tests #766](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51333716833) успешно завершился для точного корректирующего HEAD `c31cfe601d5b51a1390abf11da74dd83399ef9b1`:
  - Windows / Node.js 22: **692/692 пройдено, 0 ошибок, 0 пропусков**.
  - Ubuntu / Node.js 22: **692/692 пройдено, 0 ошибок, 0 пропусков**.
- Оба CI job успешно выполнили `npm ci` и `npm test`.
- Проверка совпадения Tekken token ID прошла **343/343** на обеих CI-платформах. Информационная диагностика native compatibility-regex завершилась успешно и не является блокирующим критерием workflow.
- Windows target-volume storage check прошёл: MemoryStore и WorkingMemoryStore заменили существующие файлы, повторно открылись и прошли проверку целостности.
- Run ID GitHub Actions: `51333716833`; номер запуска: `766`. Это разные идентификаторы.
- Локальный `npm ci`/`npm test` на компьютере пользователя в рамках этой удалённой операции не выполнялся; подтверждённый результат здесь относится к GitHub-hosted CI.
- Предыдущая контрольная точка provenance: коммит `26caa2a5d922d3501566937de35b239ba530c1db`, CI [Tests #763](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51327293828), **683/683 на Windows и Ubuntu**, 0 ошибок и 0 пропусков; token-ID parity 343/343 на обеих платформах.
- Документационный коммит манифестов `dabdb0fd79b68284587bb84d2544e8edc9b80b89` не менял код или тесты. GitHub Actions [Tests #767](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51334338857), Run ID `51334338857`, прошёл на точном HEAD: **692/692 на Windows и Ubuntu**, 0 ошибок и 0 пропусков; token-ID parity 343/343.
- Документационная сверка Stage 3: коммит `9f1ab72883ef0690bebb04c832305f397aef9be4`. GitHub Actions [Tests #768](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51338553158), Run ID `51338553158`, прошёл на точном HEAD: **692/692 на Windows и Ubuntu**, 0 ошибок и 0 пропусков; token-ID parity 343/343. Windows target-volume storage check также прошёл.
- DCO-оговорка: пять коммитов `87e8b97`, `0f1b96c`, `3f2ddb7`, `aec72e0` и `c3fd468` не содержат `Signed-off-by`; их история не переписывалась. Начиная с `516e549`, DCO trailer добавляется через GitHub API с noreply-адресом, а не локальной командой `git commit -s`. Trailer не является криптографической подписью.

### 2. Границы runtime и кода

- Stage 1 завершён в пределах существующих CLI, approval bridge, команд, жизненного цикла logger и контролируемого тестирования прерывания/восстановления MemoryStore.
- Stage 2 завершён в пределах документированного объёма backup/migration, persistence/recovery, замены файлов на целевом томе, конкурентного доступа и проверки stale-lock.
- MemoryStore и WorkingMemoryStore синхронизируют готовые временные снимки через FileHandle.sync() и закрывают handle до rename. Родительская директория после rename отдельно не синхронизируется; полной гарантии сохранности при отключении питания нет.
- Добавлены валидатор резервных копий с явными путями и изолированными временными копиями, а также двуязычная процедура backup/restore/migration. Исходные резервные файлы валидатор не изменяет.
- Пользователь выполнил проверку целевого Windows-тома локально на фактическом томе E: под Node.js v22.23.4. MemoryStore и WorkingMemoryStore заменили существующие файлы, переоткрылись и прошли проверку целостности; временные и lock-файлы не остались.
- Пользователь запустил шесть целевых Windows test-файлов: **35/35 пройдено, 0 ошибок, 0 пропусков**. Покрыты persistence lifecycle, multi-instance conflicts, backup validation, legacy compatibility, relation migration и v3 baseline recovery.
- Отдельные ручные Windows-проверки stale-lock прошли для MemoryStore и WorkingMemoryStore. Каждое хранилище вернуло собственную ошибку тайм-аута блокировки, сохранило lock-файл и не изменило файл памяти. Неизвестные/устаревшие блокировки обрабатываются по принципу fail-closed; автоматическое удаление не реализовано.
- У logger нет API ротации или явного закрытия.
- Реальная LLM-интеграция через приложение Kapuna_Core по-прежнему отложена. В конфигурации по умолчанию LLM выключена.
- Планирование и оркестрация нескольких задач, streaming, embeddings и нативные адаптеры Anthropic/Gemini отложены или ещё не реализованы.
- Vision является независимой подсистемой. Захват рабочего стола выполняется однократно по инициативе пользователя и требует явного разрешения `desktop.capture`, которое по умолчанию не выдано. Фоновый захват, управление мышью и клавиатурой не реализованы.
- Stage 4 hardening COMMIT 1 документирует trust boundary и инвентаризацию точек входа; восемь новых bypass-тестов прошли CI #770. При статическом обзоре и этих тестах реальный обход permission/approval gate не обнаружен; runtime enforcement не менялся.
- Actor/context остаётся структурной меткой, а не криптографической аутентификацией. GUI confirmation, OS-level authentication, plugin/service entry points и secret vault отложены; Stage 4 не объявляется полностью завершённым.

### 3. Калибровка токенизатора и контекста

- Модель и runtime подтверждённого локального сравнения: `ministral-3:3b`, Ollama `0.32.6`, размер контекста `num_ctx=4096`. Не менять этот размер контекста.
- Сравнение Tokenizer Lab, выполненное пользователем против активного llama.cpp runner Ollama, достигло **343/343 точных совпадений token ID** на диагностическом корпусе.
- Четыре контрольных prompt-сценария с явным System также совпали с активным runner: **4/4** (29, 25, 204, 113 токенов).
- Эти прямые пользовательские проверки отличаются от CI-проверки 343 сценариев относительно Mistral Common.
- Подсчёт токенов production prompt остаётся незакрытым:
  - Короткие сценарии с явным System совпадают.
  - Сценарий с длинным System: счётчик Karina на JavaScript — 206, Ollama — 204 (+2).
  - Сценарий с многострочным User: счётчик Karina — 120, Ollama — 113 (+7).
  - Сценарий только с User: production-счётчик отказывает в обработке без явного System; Ollama подставляет системный fallback модели и сообщает 563 токена.
- Ветка шаблона с явным System заканчивается завершающим LF; ветка fallback без System такого завершающего LF не содержит.
- Production-токенизатор не менялся ради сокрытия оставшихся расхождений рендеринга и подсчёта prompt.
- SHA-256 Tekken asset: `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`.
- SHA-256 GGUF merge table: `7663C1C25DB059ED473AB21D85BA53F3DF50C48747296737990F0CFABE58AE30`.
- Экспорт merge table содержит 269 443 проверенные записи. Успешное совпадение на диагностическом корпусе не доказывает универсальную совместимость для произвольных prompt, инструментов, изображений, историй диалога, версий модели или полного пути приложения Kapuna_Core.

### 4. Подготовленные возможности

- Независимая от провайдера LLM boundary с адаптерами Mock, Ollama и OpenAI-compatible.
- Нативная передача вызовов инструментов и проверка ответов. Предложения модели считаются недоверенными и перед выполнением проходят allowlist объявленных инструментов, проверку схем, проверку разрешений и явное подтверждение через CLI.
- ContextManager подключён к обычному диалогу и пути запросов инструментов.
- Контекст наступивших напоминаний подключён к обычному диалогу только через permission-checked action `working-memory.list`. Host-код выбирает только активные напоминания/обещания с `expiresAt <= now` (просроченные или с дедлайном ровно сейчас); любые будущие сроки, включая ближайшие пять минут, исключены. Записи сортируются по сроку, ограничиваются 10 элементами и 500 символами на элемент; завершённые и отменённые записи исключены. При ошибке чтения напоминания не добавляются, диалог не прерывается.
- Напоминания отделены от active working memory и учитываются в общем лимите ContextManager 12 000 символов. Карина может только озвучить наступившее напоминание, но не выполнять и не изменять его. Создание, изменение и завершение напоминаний остаются предложениями с обязательным подтверждением. Runtime-контекст раскрывает только ограниченные доверенные сведения о конфигурации.
- MemoryStore, WorkingMemoryStore, KnowledgeEngine и KnowledgeContextBuilder остаются отдельными компонентами. Модель не получает неограниченного прямого доступа к изменению данных.
- Независимые VisionService, реестр провайдеров, адаптер анализа изображений Ollama и однократный захват рабочего стола Windows.
- Проектирование provenance знаний описано в парных ADR. `source` остаётся свободной непустой строкой, семантика `confidence` и схема MemoryStore v4 не изменены; `createdAt`/`updatedAt` относятся к записи, а не к датам актуальности внешнего источника.
- `testes/knowledge-provenance.test.js` проверяет сохранение исходной строки через `MemoryStore.list()`/`search()` и её передачу в `KnowledgeContextBuilder.sources`; минимальные метки источника остаются допустимыми, новые поля схемы не добавлены.
- Добавлен отдельный read-only скелет `src/knowledge/vetted/`: локальный загрузчик JSON и ограниченного YAML-подмножества со строгой проверкой схемы и лексический retrieval с лимитом до 10 результатов. Модуль не связан с MemoryStore, не подключён к runtime-контексту и не использует сеть или embeddings; неизвестный запрос возвращает пустой результат.
- В наборе данных есть только явно помеченная PLACEHOLDER-запись: реального медицинского контента, проверенных источников и одобренных лицензий нет. Любое содержимое требует человеческой проверки источника, лицензии, юрисдикции и актуальности; скелет не является медицинским или спасательным помощником.
- В system prompt добавлена инструкция для будущего контекста первой помощи: использовать только подходящие проверенные записи, цитировать источник и дисклеймер, учитывать юрисдикцию и не выдумывать процедуры, дозировки или номера. Это инструкция модели, а не техническая гарантия; retrieval пока не передаётся в runtime.
- В документации присутствуют справочник CLI-команд, руководство по провайдерам, отчёт о готовности, дорожная карта и исследовательские материалы Tokenizer Lab.

### 5. Обращение с данными и условия публикации

- Не добавлять в Git рабочие хранилища памяти, runtime-журналы, локальные веса моделей, архивы, учётные данные, секреты и локальные профили провайдеров.
- В публичном репозитории должны оставаться только безопасные шаблоны конфигурации и документация. Не добавлять `node_modules`, виртуальные окружения Python, `__pycache__`, пользовательские хранилища памяти и локальные профили Ollama.
- Сохранять уникальные публичные документы, уже находящиеся в GitHub `main`.
- Перед каждой публикацией проверять актуальный HEAD ветки `main` и точные целевые файлы. Использовать текущий blob SHA и ожидаемый SHA ветки; не перезаписывать параллельные изменения.
- Все изменения фиксировать непосредственно в `main`. Не создавать ветки и pull request для этого процесса. Не использовать force-push.
- Запускать GitHub Actions для точного итогового коммита и записывать фактический результат. Windows runner GitHub Actions нельзя выдавать за локальный запуск Windows PowerShell.

### 2026-12-23 — Stage 4 documentation reconciliation (COMMIT 1)

- COMMIT 1: `2cb59ae5a32c3967c19c9a8de675f7d5d6b04db9` (parent `869ca613b1d06e101c02c04cdb180c4e43b8caf6`); опубликован непосредственно в `main`. Изменены только девять документационных файлов: RU/EN Project Status, Changelog Prep, Repository File Index, CONTRIBUTOR_DCO и корневой `PROJECT_ROADMAP.md`.
- Точный CI: GitHub Actions **Tests #772**, реальный Run ID **`51351045011`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51351045011), HEAD `2cb59ae5a32c3967c19c9a8de675f7d5d6b04db9` — **success**.
- Windows: **700/700**, 0 ошибок, 0 пропусков; token-ID parity **343/343**; Windows storage replacement — success; C++ std::regex diagnostic — informational step completed.
- Ubuntu: **700/700**, 0 ошибок, 0 пропусков; token-ID parity **343/343**; Windows-only storage replacement step — skipped as platform-specific; C++ std::regex diagnostic — informational step completed.
- В COMMIT 1 затронута только документация. Код, тесты, конфигурация, tokenizer, approval gate, permission manager, registries и workflow-файлы не изменялись. Локальный `npm test` в рамках удалённой операции не запускался.
- DCO `Signed-off-by` добавлен в сообщение коммита через GitHub API web-operation; это не локальный `git commit -s`.


### 2026-12-23 — PROJECT_STATUS reconciliation (COMMIT 1)

- COMMIT 1: `bc534d99665219de6e396e2f90c5f9f06de2b665` (parent `77c4a435a442bebb17a4251770cb2edad907edd0`); committed directly to `main`. Exactly four documentation files changed: RU/EN Project Status and RU/EN Changelog Prep.
- Exact CI: GitHub Actions **Tests #774**, real Run ID **`51360340686`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51360340686), HEAD `bc534d99665219de6e396e2f90c5f9f06de2b665` — **success**.
- Windows: **700/700**, 0 failures, 0 skipped; token-ID parity **343/343**; Windows storage replacement — success.
- Ubuntu: **700/700**, 0 failures, 0 skipped; token-ID parity **343/343**; Windows-only storage replacement step — skipped as platform-specific.
- The C++ std::regex differential is informational and configured with `continue-on-error`; its process returned exit code 1 on both platforms, while the step and both jobs completed successfully. This diagnostic is not represented as a passing parity gate.
- COMMIT 1 changed documentation only. No `src/**`, `testes/**`, `config/**`, `.github/workflows/*`, runtime logic, or tokenizer files changed. No local `npm test` was run as part of the remote GitHub API operation.
- The DCO `Signed-off-by` trailer was added to the commit message through a GitHub API web-operation; this was not a local `git commit -s`.


### 2026-12-23 — анализ расхождения production countText(), три коммита

- **COMMIT 1:** \`2b4654d585ee5b8b4d221f75e26ff31c23c1f592\` добавил двуязычный анализ, локальную диагностику фрагментов и записи в журнал калибровки/список изменений. Его CI **Tests #782**, Run ID \`51380657397\`, завершился ошибкой на обеих платформах: **699/700**, 1 ошибка, 0 пропусков. Первый сбой — \`testes/documentation-bilingual.test.js\`, проверка доминирования кириллицы в новом RU-анализе. Это была ошибка языкового оформления, не tokenizer.
- **Корректирующий COMMIT 3:** \`5f4da13315d629728db7f425760c00d835bed4c3\` исправил только языковое доминирование RU-документа и добавил записи RU/EN changelog. GitHub Actions **Tests #783**, Run ID \`51381792363\`, завершился успешно на точном HEAD.
- Windows / Node.js 22: **700/700 успешно, 0 ошибок, 0 пропусков**; token-ID parity **343/343**; Windows target-volume storage check прошёл.
- Ubuntu / Node.js 22: **700/700 успешно, 0 ошибок, 0 пропусков**; token-ID parity **343/343**; Windows-only storage check пропущен как платформенный.
- Native compatibility-regex diagnostic завершился с exit code 1 на обеих платформах. Шаг настроен как \`continue-on-error: true\`; это информационный результат, не ошибка CI.
- Исправление затронуло только язык RU-документа; EN-анализ не менялся и прошёл проверку доминирования латиницы. Измерения, технические выводы, diagnostic script и production-код не менялись.
- В ходе анализа была исправлена и прежняя ошибка толкования: production учитывает пять framing tokens, как и Lab; разница −1 относится к отсутствующему в production prompt assembly завершающему LF. Это уточнение не менялось корректирующим коммитом.
- **COMMIT 4 (этот манифест):** только RU/EN checkpoint manifests. Production prompt counter остаётся открытым: +2 для длинного System и +7 для многострочного User ещё не устранены. Следующий шаг — локальный запуск \`Tokenizer_Lab/analyze_production_count_delta.py\`.
- Конкретные причины превышения на отдельных фрагментах ещё не доказаны. Идентификаторы Lab — проверенный proxy для Ollama, не production token IDs. \`config/llm.json\` остаётся \`enabled: false\`.
- Последовательность из трёх коммитов (первый анализ → языковая корректировка → манифест) отличается от исходного двухкоммитного плана из-за обязательного исправления, выявленного CI.
- DCO trailer в COMMIT 1 и корректирующем COMMIT 3 добавлен через GitHub API web-operation, а не локальный \`git commit -s\`. Trailer этого манифестного коммита также будет добавлен тем же способом.



### 2026-12-23 — аудит доступа к production pre-tokenization spans (COMMIT 1)

- **COMMIT 1:** `c1c0ad799685e3e1ab8321633197e777fe8a35c9`, родитель `b5604ac0eebf615b8d7faeffe177d14aba9c7ae5`; непосредственно в `main`. Изменены только шесть RU/EN-документов: анализ расхождения, журналы калибровки и changelog. Диагностический скрипт spans не создавался: полный production pre-tokenization pipeline не имеет публичного интерфейса выдачи spans; экспортированные вспомогательные функции не предоставляют весь pipeline, а `#preTokenizerPatterns` и `#countPiece` приватны.
- Точный CI: GitHub Actions **Tests #785**, реальный Run ID **`51385350951`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51385350951), HEAD `c1c0ad799685e3e1ab8321633197e777fe8a35c9` — **success**.
- Windows / Node.js 22: **700/700 тестов, 0 ошибок, 0 пропусков**; исходный Tekken token-ID parity **343/343**; Windows target-volume storage replacement — success.
- Ubuntu / Node.js 22: **700/700 тестов, 0 ошибок, 0 пропусков**; исходный Tekken token-ID parity **343/343**; Windows-only storage replacement пропущен как платформенный шаг.
- Native compatibility-regex diagnostic сообщил 35 несовпадений и завершился с exit code 1 на обеих платформах. Шаг настроен как `continue-on-error: true`, поэтому это информационный результат, не ошибка CI и не часть 343/343 gate.
- По локальному chunk output: длинный System — первая строка +3, вторая 0; многострочный User — строки +1/+1/+1/+1/+2/0/0, сумма независимых строк +5 против +7 для целого тела; лексические фрагменты — delta 0. Это не аддитивное разложение и не доказывает конкретную причину.
- **Причина +2/+7 остаётся не доказанной.** Без фактических production spans нельзя отделить различие pre-tokenization boundaries от различия BPE merge priority. Не заявляются span lists, first differing span или независимые BPE counts.
- Production tokenizer, тесты, конфигурация и workflow не изменялись. `config/llm.json` проверен на родительском HEAD и остаётся `enabled: false`.
- DCO trailer COMMIT 1 добавлен в сообщение коммита через GitHub API web-operation, а не локальный `git commit -s`.

### 2026-12-23 — production spans analysis checkpoint (COMMIT 2)

- **COMMIT 2 (этот коммит):** изменены только RU/EN checkpoint manifests; он фиксирует COMMIT 1, точный CI run и то, что причина расхождения пока не установлена.
- DCO trailer этого коммита добавлен через GitHub API web-operation, не локальный `git commit -s`.


### 2026-12-23 — Lab-only BPE priority experiment published (COMMIT 1)

- **COMMIT 1:** `811c85e78b9e8d5c65155f3268e19aeb110a5ee1`, parent `9c9a330a6304faed587c6f3fd860e1094482ced6`; pushed directly to `main`. Exactly five files changed: the new `Tokenizer_Lab/experiment_bpe_priority.cjs`, paired RU/EN calibration logs, and paired RU/EN changelogs.
- Exact CI: GitHub Actions **Tests #787**, real Run ID **`51391864551`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51391864551), exact HEAD `811c85e78b9e8d5c65155f3268e19aeb110a5ee1` — **success**.
- Windows / Node.js 22: **700/700 tests, 0 failures, 0 skipped**; original Tekken token-ID parity **343/343**; Windows target-volume storage replacement — success.
- Ubuntu / Node.js 22: **700/700 tests, 0 failures, 0 skipped**; original Tekken token-ID parity **343/343**; Windows-only storage replacement skipped as a platform-specific step.
- The native compatibility-regex diagnostic returned exit code 1 on both platforms. Its step uses `continue-on-error: true`; this remains informational and did not fail either job.
- The new Lab-only script was not run by CI and has not yet been run locally. It compares `merge-index` and `vocab-rank` on identical Lab pre-tokenization fragments, with the same whole-fragment lookup and eligible merge-pair set. **No experimental numbers are recorded; no conclusion is established.** Its output is not production spans or production token IDs.
- No production tokenizer, runtime, configuration, workflow, or Ollama settings were changed. `config/llm.json` was verified at this HEAD and remains `enabled: false`. The prompt-counter +2/+7 issue remains open pending the user's local experiment.
- The DCO trailer for COMMIT 1 was added through a GitHub API web-operation, not a local `git commit -s`.


### 2026-12-23 — Lab-only whole-fragment lookup experiment: corrective publication checkpoint (COMMIT 1 → corrective → manifest)

- **Initial COMMIT 1:** `f541826191addfa20c7fe653a42c4b34b1058ed5`; published directly to `main`. It added the Lab-only whole-fragment lookup experiment and recorded the previously user-measured negative merge-priority result. GitHub Actions **Tests #789**, Run ID **`51394142898`**, exact HEAD `f541826191addfa20c7fe653a42c4b34b1058ed5` — **success**: Windows **700/700**, 0 failures, 0 skipped; Ubuntu **700/700**, 0 failures, 0 skipped; original Tekken token-ID parity **343/343** on both platforms. Windows storage replacement passed; Ubuntu skipped the Windows-only check.
- **Corrective COMMIT 3:** `32936efc9e362d6b3debc14ed675fb41c5cfd12c`, parent `f541826191addfa20c7fe653a42c4b34b1058ed5`. Exactly three files changed: the Lab experiment script and paired RU/EN changelogs. Only escaped newline string literals were corrected; the long System and multiline User fixture strings were checked against `diagnose_prompt_parity.py`, and first-line extraction now splits on LF. Experiment logic, modes, merge-index priority, counts, and production code were not changed.
- Exact CI for corrective COMMIT 3: GitHub Actions **Tests #790**, real Run ID **`51395377155`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51395377155), exact HEAD `32936efc9e362d6b3debc14ed675fb41c5cfd12c` — **success**. Windows: **700/700**, 0 failures, 0 skipped; token-ID parity **343/343**; Windows storage replacement passed. Ubuntu: **700/700**, 0 failures, 0 skipped; token-ID parity **343/343**; Windows-only storage check skipped. The native compatibility-regex diagnostic is informational and configured with `continue-on-error: true`.
- The planned two-commit sequence was extended to three commits: initial publication `f541826`, corrective script-literal fix `32936ef`, then this manifest-only checkpoint. This deviation is also recorded in the RU/EN changelogs. No history rewrite or force-push occurred.
- The earlier user-run BPE priority experiment remains recorded as a bounded negative result: delta 0 on all five tested Lab fragments; merge-priority source alone did not explain the discrepancy on those fragments. The whole-fragment lookup experiment script is now corrected but remains **pending the user's local run**. No numeric results for that experiment have been recorded; CI does not execute it. No cause is claimed as proven.
- No production tokenizer, runtime, test, workflow, configuration, or Ollama settings were changed. `config/llm.json` remains `enabled: false`.
- DCO trailers for the initial publication, corrective COMMIT 3, and this manifest commit are added through GitHub API web-operations, not local `git commit -s` operations and not cryptographic commit signatures.
