## 2026-12-26 — LIF-25b source-review Gate addendum; CI #1062

- **Documentation commit:** `a965e9485990075f3e8c5136cfa5a466fb8a85bc` (parent `7271cfff4ac08a9bb99b4c268023f71e6833ad45`). Exactly four Markdown files changed: paired RU/EN Runtime Host / Client API Implementation Gate and paired RU/EN changelogs. The addendum records a source-review finding: current `#expire()` invalidates the whole session when any session or conversation deadline expires, contrary to the approved independent lifecycle policy. **LIF-25b remains BLOCKED / NOT TESTED**; this is not runtime PASS/FAIL. The overall Implementation Gate remains **NOT PASSED**.
- GitHub Actions [Tests #1062](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51955146283), Run ID `51955146283`, verified the exact documentation commit `a965e9485990075f3e8c5136cfa5a466fb8a85bc` — **workflow success**. Windows / Node.js 22: **793/793 passed, 0 failed, 0 skipped**. Ubuntu / Node.js 22: **793/793 passed, 0 failed, 0 skipped**.
- The original Tekken token-ID parity diagnostic passed **343/343** on both platforms. Windows target-volume memory-storage replacement passed; the Windows-only check was skipped on Ubuntu as expected.
- Informational native C++ `std::regex` differential: **308 exact / 35 mismatches of 343** on each platform. Its non-blocking diagnostic step returned exit code 1 under `continue-on-error`; this did not fail either job or the workflow and is not production tokenizer parity.
- Only documentation changed in the Gate commit; source, tests, configuration, scripts, workflows, releases/tags, and settings were not changed. The manifest-only commit containing this entry follows the verified documentation commit and is not itself the HEAD tested by CI #1062.

## 2026-12-26 — Web UI manual browser smoke test completed

Локальная ручная проверка выполнена пользователем в Windows/PowerShell и браузере против Host на `127.0.0.1:3210` после fast-forward sync до HEAD `3fd8427f6ee784d51960fb8e9081f5fd2bf0bd88`.

- Открытие статической страницы и bootstrap новой временной сессии: PASS; интерфейс показал подключение к локальному Host и сроки session/conversation.
- Ручное обновление статуса: PASS.
- UTF-8 counter: тестовая строка `Привет, Карина! ❄️` отображалась как 26 байт.
- Ограничение отправки: при 27048/16384 байт кнопка «Отправить» была отключена. Поле ввода само по себе не обрезает текст; ограничивается именно отправка.
- Отправка обычного сообщения при отключённой committed LLM-конфигурации: Host вернул ожидаемое `LLM_DISABLED`; реальная модель не вызывалась.
- Закрытие сессии: PASS; UI показал «Сессия закрыта на Host», а действия, требующие активной сессии, стали недоступны.
- Повторное подключение: PASS; активная кнопка «Повторить подключение» создала новую временную сессию, интерфейс снова показал «Подключено к локальному Host».
- Обновление списка предложений после reconnect: PASS; список корректно показал «Ожидающих предложений нет». Искусственные proposals не создавались.

Ручной smoke scope завершён для перечисленного локального сценария. Это не проверка реального LLM, approve/reject с живым proposal, всех ошибок/границ HTTP или полного Client API. Проверка не расширяет endpoints и не закрывает Runtime Host / Client API Implementation Gate. Electron и Client API следующий этап не начинались в рамках этого smoke test; Implementation Gate остаётся **NOT PASSED**.

## 2026-12-26 — CI exact-head confirmation #1044

GitHub Actions [Tests #1044](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51926012647), Run ID `51926012647`, verified exact HEAD `3fd8427f6ee784d51960fb8e9081f5fd2bf0bd88`: success. Windows and Ubuntu: **793/793**, 0 failures, 0 skipped on each platform; Lab token-ID parity **343/343** on both. Windows memory-storage replacement passed; the corresponding Windows-only step was skipped on Ubuntu as expected. This CI verifies the preceding documentation HEAD, not the subsequent documentation-only update.

## 2026-12-26 — минимальный loopback Web UI и CI #1040

## 2026-12-26 — Web UI base-scope verification

Web UI follow-up: implementation commit `d747c6f0237e4e9a6f3cd4f01d512a1fa5de8101`, test/documentation commit `9594263fe87029866b4cc26842371724f221d37f`, and changelog correction `0e9370d6cf7f3f10df1ea705df83a9c19c7de7be`. Exact-head GitHub Actions Tests #1043, Run ID `51925737795`, passed on HEAD `0e9370d6cf7f3f10df1ea705df83a9c19c7de7be`: Windows 793/793 and Ubuntu 793/793, 0 failures, 0 skips; Lab token-ID parity 343/343 on both. Windows memory-storage replacement passed; Ubuntu skipped the Windows-only check as expected. The UI remains limited to the loopback `/session/...` subset. Real-browser smoke test pending; full Client API and Implementation Gate remain open.

- **Web UI Commit 1:** `2b6bf2e8dd031c9f0cd2a0feefee5f23d170d0bb` добавил минимальный статический Web UI поверх существующего Client API `/session/...`: bootstrap с хранением session ID/token только в памяти страницы, отправка Bearer token, журнал сообщений, просмотр proposals, approve/reject через существующий Gate, status и close. Статические файлы обслуживаются loopback-only; новые зависимости не добавлялись.
- Первоначальный CI #1039 выявил одну синтаксическую ошибку из-за лишнего экранирования template literals в `src/client-api/server.js` и `testes/client-api.test.js`. Шесть test files не загрузились из-за этой общей SyntaxError; это не шесть независимых дефектов.
- **Corrective Commit 1:** `f59f1b90d79f1a12931aa4428450f8dc48eaa5c0` исправил только template literal escaping в Host/Origin и loopback test origin, плюс добавил датированные RU/EN changelog notes. Изменены ровно четыре файла: два указанных JS-файла и два changelog. Поведение, endpoints, token model, CSRF, limits и DEC-01..DEC-05 не менялись.
- GitHub Actions [Tests #1040](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51924657913), Run ID `51924657913`, run number **1040**, проверил точный corrective HEAD `f59f1b90d79f1a12931aa4428450f8dc48eaa5c0` — **success**. Windows / Node.js 22: **793 passed / 0 failed / 0 skipped**; Ubuntu / Node.js 22: **793 passed / 0 failed / 0 skipped**. Оба job и весь workflow завершились успешно. Оригинальная Tekken token-ID parity diagnostic: **343/343** на Windows и **343/343** на Ubuntu. Windows memory-storage replacement check прошёл; соответствующий Windows-only шаг был skipped на Ubuntu.
- COMMIT 2 — текущая запись манифеста — изменяет только этот RU manifest и парный EN manifest. Он основан непосредственно на corrective HEAD выше; CI #1040 не проверяет сам manifest-only COMMIT 2.
- Область реализации остаётся строго ограниченной: loopback-only, существующий Client API subset и существующий approval Gate. Реальный LLM не включался; committed `config/llm.json` остаётся disabled. Не заявляются OS authentication, vault, TLS, remote/multi-user access, Electron, Android, voice или полный `/api/v1/conversations/...` protocol.
- Runtime Host / Client API Implementation Gate остаётся **NOT PASSED**. Stage 4/5/7/10 не объявляются завершёнными этой работой.

## 2026-12-26 — Client API source review и CI #1023


## 2026-12-26 — аудит остальной документации и CI #1037

Выполнена документационная сверка README, Project Status, Roadmap, LLM Readiness, Repository File Index, changelog, Client API protocol, entry-point inventory, Web/Electron ADR, Runtime Host ADR, decision register, threat model и планов LIF/CAP. Добавлены датированные RU/EN дополнения; исторические контрольные точки сохранены.

GitHub Actions Tests #1037, Run ID 51919767822, проверил точный документационный HEAD f66f3a572897a4b0a0f6b682f6a1f9656fb5584d — success. Windows и Ubuntu jobs успешны; тестовые шаги и Lab token-ID diagnostic 343-case прошли на обеих платформах. Windows memory-storage replacement check прошёл; Ubuntu пропустила Windows-only шаг. Число отдельных тест-кейсов по доступной сводке не заявляется.

Между предыдущей документационной вершиной 4c6c34ebbbd669065d457703072af0f70b708387 и HEAD f66f3a572897a4b0a0f6b682f6a1f9656fb5584d изменена только документация: 31 Markdown-файл; исходники, тесты, конфигурация, scripts и workflows не менялись. Git tree: 194 Markdown-файла — 93 RU + 93 EN (все пары совпадают) и 8 корневых файлов.

Stage 7 закрыт только в согласованном local Ollama/application-adapter scope. Начальный Client API /session/... subset реализован и проверен; полный API, standalone Runtime Host, SSE, idempotency, Web и Electron остаются открытыми. Runtime Host / Client API Implementation Gate остаётся NOT PASSED. Закоммиченный config/llm.json остаётся disabled.

- Source review выполнен для точного HEAD `0571dec20b6d7ae96f14f09a3e9facadaee67de1`; временный профиль Ollama/`ministral-3:3b` локально подтверждён, постоянный `config/llm.json` не менялся.
- В просмотренной цепочке нет найденной программной подстановки проблемной фразы; raw response не сохранён, источник не установлен.
- Зафиксирован неподтверждённый continuation candidate: новые proposals могут не попасть в коллекцию Client API session; нужен regression test и контролируемое воспроизведение.
- CI #1023, Run ID `51914654538`, exact HEAD `0571dec...`: Windows/Ubuntu success; Run tests и Tekken 343-case прошли; Windows storage replacement прошла.
- Implementation Gate — **NOT PASSED**. Изменялись только документы; прежние checkpoint-записи сохранены.

## 2026-12-26 — CI #1014 exact-head confirmation

- GitHub Actions #1014 / Run ID `51914258111` verified exact preceding HEAD `8e80d6f47ceadb41be9d92f99c46d220272cc698`; overall workflow success.
- Windows and Ubuntu Node.js 22 jobs and test steps succeeded; Tekken token-ID diagnostic 343-case passed on both platforms. Windows memory-storage replacement check passed; its Windows-only step was skipped on Ubuntu.
- This is repository CI evidence, not full Client API acceptance. Implementation Gate remains **NOT PASSED**.

## 2026-12-26 — npm test и Client API checkpoint

- Локальный npm test summary от пользователя: **791 tests, 791 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo**, 60965.8629 ms; Client API subset — **15/15 PASS**.
- CI #1005 проверил точный предшествующий HEAD 39f3c776a205787db1790c8137b04005ba0768c6: Windows и Ubuntu по 791/791; Lab Tekken token-ID 343/343 на обеих платформах. Новый документационный коммит в этот CI не входит.
- Ручные Client API проверки: Ministral message/proposal/approve/reject; изоляция двух сессий; Origin/Host 403; body 413; Content-Type 415; malformed JSON 400; query token 401; /memory/write 404; 60/61 reads; 8/9 sessions; user text 16,385 bytes 413; TTL deadlines.
- Не проверены live message rate 10/min, header/URL/JSON-depth/response-byte limits, реальное истечение TTL, полный протокол, SSE, idempotency, Host recovery, Web/Electron. Один HTTP 502 остаётся необъяснённым.
- Implementation Gate остаётся **NOT PASSED**. Source/config/tests/permissions/workflows/secrets/Ollama settings не менялись; временный профиль Ministral был вне репозитория.

## 2026-12-26 — live Client API / Ministral verification (documentation checkpoint)

- Пользователь вручную проверил реальный Client API message path с временным внешним профилем Ollama `ministral-3:3b`; JSON передавался явными UTF-8 bytes.
- Модель сформировала read-only `memory.recall` proposal (`memory.read`); HTTP approve через Gate вернул `success: true`. Последующий ответ модели сообщил, что записей не найдено; raw tool payload не сохранён, поэтому точное содержимое результата не считается независимо проверенным.
- Один предыдущий Client API запрос дал HTTP 502 `REQUEST_FAILED`; причина остаётся неизвестной. Позднейшие корректно закодированные message и approval проверки прошли.
- Обновлены парные RU/EN smoke reports, Implementation Gate и changelogs. Постоянный `config/llm.json`, source, tests, workflows, permissions и Ollama settings не менялись; временный профиль находится вне репозитория.
- Это ручное интеграционное свидетельство, не CI. Полный Client API v1 и Implementation Gate остаются NOT PASSED. Raw memory result, LIF/CAP/LCK, Host recovery и прочие открытые сценарии не объявляются проверенными.

## 2026-12-26 — local Client API loopback smoke test; documentation commit and CI #995

- **Documentation Commit 1:** `eff381b2b041557f3d184fcda1ce958ae46881e9` — records the user's manual local verification of the initial Client API subset and updates the paired protocol specs, Implementation Gate, changelogs, repository file indexes, and bilingual project roadmap. Two new paired reports were added: `docs/Ru/Technical/Architecture/Ru_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md` and `docs/En/Technical/Architecture/En_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md`.
- Commit 1 changed exactly 11 files. It was created as one atomic Git Data API commit (blobs → tree → commit), with the required DCO trailer. No source code, tests, configuration, permissions, workflows, secrets, or Ollama settings changed.
- GitHub Actions [Tests #995](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51903276811), Run ID `51903276811`, verified the exact Commit 1 HEAD `eff381b2b041557f3d184fcda1ce958ae46881e9` — **success**. Node.js 22 jobs on Windows and Ubuntu both succeeded. The test step, pinned Mistral Common reference installation, and original Tekken token-ID diagnostic **343/343** succeeded on both platforms. Windows memory-storage replacement verification succeeded; the Windows-only check was skipped on Ubuntu. Native compatibility-regex differential remained informational and completed successfully.
- The manual local test on 2026-12-26 used the committed safe LLM configuration (`enabled: false`, `defaultProvider: "mock"`, `providers.ollama.enabled: false`). Bootstrap, proposal/status reads, close, and post-close HTTP 401 passed. Message submission returned HTTP 503 through the fail-closed `LLM_DISABLED` branch. The project model is `ministral-3:3b`, but no real model request was made through Client API during this run.
- **Evidence boundary:** CI #995 verifies repository checks for Commit 1; it is not a live Client API/Ministral integration test. The local report records only the manual scenarios actually exercised. Real LLM message path, HTTP approve/reject with real proposals, negative Host/Origin cases, LIF/CAP/LCK scenarios, and the full `/api/v1/conversations/...` protocol remain untested or unimplemented to the relevant extent. Implementation Gate remains **NOT PASSED**.
- This checkpoint entry is a separate manifest-only documentation commit; historical entries and the previous Stage 7 evidence remain unchanged.

## 2026-12-26 — закрытие Stage 7 в локальном loopback scope; CI #993

- **Commit 1:** `883de4976f07a87c9964af3c140ca36730fabfdf` — документационное закрытие Stage 7 в согласованном локальном loopback scope. Изменены ровно девять файлов: roadmap; RU/EN LLM readiness reports; RU/EN Stage 7 smoke results; RU/EN Stage 7 smoke plans; RU/EN changelogs. Производственный код, тесты, конфигурация и workflow не менялись.
- GitHub Actions [Tests #993](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51899142404), Run ID `51899142404`, run number **993**, проверил точный Commit 1 HEAD `883de4976f07a87c9964af3c140ca36730fabfdf` — **success**. Windows / Node.js 22: **791 passed / 0 failed / 0 skipped**; Ubuntu / Node.js 22: **791 passed / 0 failed / 0 skipped**. Lab Tekken token-ID diagnostic: **343/343** на обеих платформах. Оба задания и весь workflow завершились успешно. Windows memory-storage replacement verification прошла; соответствующая Windows-only проверка на Ubuntu пропущена.
- CI #993 подтверждает repository test suite и отдельную Lab diagnostic. Он не является локальным Ollama smoke test и не доказывает production token-ID parity. Вывод native compatibility-regex differential остаётся информационным и не является Lab token-ID parity.
- **Stage 7 закрыт только в согласованном локальном loopback scope:** локальный Ollama application-adapter smoke test (startup, dialogue, read-only `memory.recall`, explicit approval/rejection, memory hash interval, timeout/recovery, shutdown); автоматизированная Ctrl+C cancellation цепочка CLI → AbortSignal → session → provider; HTTP provider abort handling; automated write-proposal lifecycle для `memory.add` и `working-memory.add` (staged без записи, одна запись после approval, без записи после rejection; controlled test providers).
- **Оговорки и отложенные пункты:** production token-ID parity **не доказана**; production counts **29/25/204/113** относятся только к четырём fixtures; Lab **343/343** — отдельное свидетельство. Universal prompt parity не заявляется. Remote provider и GUI confirmation не тестировались. Secret vault, OS-level authentication и plugin/service authentication не реализованы. Actor — метка аудита/маршрутизации, не authentication. Реальная Ollama-модель не сформировала write proposal; lifecycle записи проверялся controlled providers. HTTP abort не доказывает остановку server-side вычислений.
- Закоммиченный `config/llm.json` остаётся `enabled: false`; approval policy и audio template выключены. Stage 4/5/10 статусы не менялись. Полный `/api/v1/conversations/...` Client API protocol не объявляется реализованным; текущий начальный `/session/...` subset остаётся loopback-only.
- Commit 1 создан одним атомарным Git Data API commit (blobs → tree → commit); Contents API per-file commits не использовался. DCO trailer добавлен через GitHub API web-operation, а не локальной командой `git commit -s`.

## 2026-12-26 — Client API initial implementation: corrective CI checkpoint

- **COMMIT 1 (initial implementation):** `436d991791c9c2ce2ad18ca9f582bba525be635f`. Added the initial loopback-only Client API subset and Host-owned Conversation Service, session capability tokens, bounded request/history handling, TTL and resource limits, plus paired architecture documentation and tests. The implemented initial route subset is `/session/...`; the broader `/api/v1/conversations/...` protocol is not claimed complete.
- **COMMIT 1 (test-only correction):** `594cc263855b66846cf4af21981b35c8da01de5c`, parent `436d991791c9c2ce2ad18ca9f582bba525be635f`. Exactly three files changed: `testes/client-api.test.js` and the paired RU/EN changelogs. Two test assumptions were corrected: the mock snapshots the service-owned history at invocation time, and the history-bound test advances its injected clock between messages so it does not trip the independent per-session rate limit. No implementation code or approved limits were changed.
- GitHub Actions [Tests #991](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51896331518), Run ID `51896331518`, verified the exact corrective HEAD `594cc263855b66846cf4af21981b35c8da01de5c` — **success**. Windows / Node.js 22: **791 passed / 0 failed / 0 skipped**; Ubuntu / Node.js 22: **791 passed / 0 failed / 0 skipped**. Original Tekken token-ID parity: **343/343** on both platforms. Both workflow jobs and the complete run concluded successfully.
- The native compatibility-regex differential is informational and configured not to fail the workflow; it is not the Tekken token-ID parity check. CI #991 verifies the repository test suite and diagnostic workflow, not the separate LIF/CAP/LCK architecture test-plan scenarios.
- DEC-01—DEC-05 values and policy remain as approved. The initial API subset is loopback-only; session tokens are capability tokens, not OS authentication. Real LLM remains disabled under the committed safe configuration. OS authentication, vault, TLS, remote/multi-user access, Web/Electron/Android clients, and the full target protocol are not claimed implemented.
- This is a CI-verified result, not a local workstation run: local `npm ci` / `npm test` were not run. Implementation Gate remains **NOT PASSED**; no Stage 4/5/7/10 completion is claimed. No LIF/CAP/LCK scenario completion is inferred from this CI.
- The DCO trailer on the two commits was added through GitHub API web-operations, not local `git commit -s` commands.

## 2026-12-25 — provenance контрольной точки и принятое отклонение процесса

- Исходный итоговый HEAD серии: `843f197e92d7ba1ab5abcb584aed949a7715aacb` (ветка `main`). Именно этот коммит проверен GitHub Actions Tests #988, Run ID `51822989775`, run number **988**, итог **success**.
- Зафиксированные CI #988 результаты: Windows Node.js 22 — **776 passed / 0 failed / 0 skipped**; Ubuntu Node.js 22 — **776 passed / 0 failed / 0 skipped**; Lab token-ID parity — **343/343** на обеих платформах.
- Манифест фиксирует provenance исходной контрольной точки. Последующий коммит с этой записью является отдельным документационным обновлением и не входит в проверенный CI #988 HEAD.
- Процессное отклонение принято: вместо запланированной последовательности из двух коммитов серия содержала **35 коммитов**, включая **23 пофайловых коммита через GitHub Contents API**. История сохранена без переписывания и force-push. На будущее атомарные многофайловые коммиты выполняются через Git Data API (blobs → tree → commit) или GraphQL `createCommitOnBranch`; Contents API допустим только для намеренного отдельного однофайлового коммита.
- DEC-01/DEC-02 остаются утверждёнными требованиями local-only v1; LIF-21—LIF-25 остаются **NOT TESTED**. Session/conversation lifetime не объявляется реализованным. Implementation Gate остаётся **NOT PASSED**; никакие Stage 4/5/7/10 не объявляются завершёнными.

## 2026-12-25 — утверждение DEC-01/02 и расширение LIF-плана

- DEC-01/02 утверждены для local-only loopback v1: session 30 мин idle / 12 ч absolute; conversation 60 мин idle / 24 ч absolute.
- Продление session idle разрешено только для принятого сообщения/команды, approve/reject proposal; conversation idle — только для принятого пользовательского сообщения.
- Pending proposals инвалидируются при expiry/revoke родителя; 60-секундный TTL proposal — отдельный максимум. In-flight request не отменяется, но результат после expiry отбрасывается без доставки и фиксируется в audit.
- LIF-план расширен до 25 сценариев. Все сценарии NOT TESTED; Windows/Ubuntu проверки обязательны.
- Implementation Gate NOT PASSED; реализация не разрешена. Source/config/tests/workflows не менялись.

## 2026-12-25 — исправление языкового баланса Decision Register

## 2026-12-25 — Нормализация путей в документации

- В примерах локального checkout используется `E:\Project_AI\...`, когда абсолютный путь необходим; в остальных случаях пути рабочего окружения опущены. История Git не переписывается, поэтому в более ранних ревизиях могут сохраняться прежние строки локальных путей.


- CI #952 выявил одинаковое падение проверки преобладания русского текста на Windows и Ubuntu.
- Добавлено русскоязычное пояснение; английская версия получила соответствующий раздел. Кандидаты, архитектурные границы и статус NOT PASSED не менялись.
- Исправление только документационное; исходный код, тесты, конфигурация и настройки не менялись.

## 2026-12-25 — реестр архитектурных решений Runtime Host / Client API v1

- Добавлен парный RU/EN Decision Register с группами BASE, DEC и TEST: архитектурная база, решения владельца проекта и пункты, требующие прототипов/измерений.
- TTL, caps, rate limits и shutdown budget остаются кандидатами; технические сценарии этим документационным изменением не выполнялись.
- Implementation Gate остаётся NOT PASSED; Stage 7 открыт. Исторические записи сохранены.

## 2026-12-25 — результат CI #951

- CI #951 успешно проверил commit `94ef035243717d77d26591bea947350c915b1b70` на Windows и Ubuntu.
- Проверка относится к capacity/backpressure test-plan commit и не исполняет LCK/LIF/CAP сценарии.

## 2026-12-25 — план испытаний ёмкости, backpressure и rate limits Runtime Host v1

- Добавлен парный RU/EN план из 25 CAP-сценариев для concurrency, fairness, ограничений count/bytes, HTTP/JSON, rate limiting, backpressure, recovery и shutdown.
- Все значения остаются кандидатами; CAP-сценарии не запускались. План не разрешает реализацию. Исторические записи ниже сохранены.

## 2026-12-25 — результат CI #950

- CI #950 успешно проверил коммит `a56b7f2776dc0eb3f37c68a36bcaf869220cd105` на Windows и Ubuntu.
- Проверка относится к предыдущему коммиту и не выполняла новый capacity test plan.

## 2026-12-25 — план испытаний жизненного цикла сессий и разговоров Host v1

- Добавлен парный план из 25 сценариев для проверки TTL сессий/разговоров, продления, активных запросов на границе expiry, bootstrap/revoke, SSE/idempotency, очистки, рестарта и гонок.
- TTL и другие числа остаются кандидатами; ни одно значение не принято. План не запускает тесты и не разрешает реализацию. Исторические записи ниже сохранены.

## 2026-12-25 — результат CI #949

- CI #949 успешно проверил коммит `fb744f9f5df3d39806f33d845392261e74e63ff0` на Windows и Ubuntu.
- Эта проверка относится к предыдущему документационному исправлению ссылок; новый план испытаний в CI #949 не входил.

## 2026-12-25 — исправление документационных ссылок после CI #948

- После падения bilingual Markdown-link check на Windows и Ubuntu исправлены четыре ссылки на связанные документы в английском Host Lock Recovery Test Plan.
- Только документационное исправление; source, runtime, tests, configuration и решения о реализации не менялись. Lock primitive не выбран, план испытаний остаётся design-only.

## 2026-12-25 — план испытаний Single-instance Lock / Recovery v1

- Добавлен парный план проверки lock/recovery: кандидаты, обязательные инварианты, 18 тестовых сценариев, платформенная матрица и критерии выбора.
- Документ только проектный; механизм не выбран, тесты не выполнялись, реализация не разрешена.

## 2026-12-25 — сводный Implementation Gate Runtime Host / Client API v1

- Добавлен парный контрольный реестр: архитектурная база, обязательные security policies, неутверждённые кандидаты, открытые блокеры, последовательность допуска и критерии прохождения.
- Gate остаётся NOT PASSED; реализация не разрешена. Численные лимиты и lock primitive остаются неутверждёнными. Stage 7 открыт.
- Исторические записи ниже сохранены; изменение только документационное.

## 2026-12-25 — модель угроз Runtime Host и Client API v1

- Добавлена парная модель угроз локального Host и будущих Client API/Web/Electron поверхностей.
- Зафиксированы активы, нарушители, границы доверия, сценарии CSRF/DNS rebinding, session theft/replay, approval race, утечек DTO/IPC/logs, доступа локальных процессов, DoS и подмены Host discovery.
- Добавлена матрица проверок с явным статусом «не выполнено» и перечень условий допуска. Кандидатные лимиты и lock primitive остаются открытыми; implementation gate не пройден.
- Изменения только документационные; история ниже сохранена.

## 2026-12-25 — анализ вариантов блокировки единственного Host

- Добавлен парный анализ вариантов single-instance lock; механизм оставлен открытым до прототипа и проверок на Windows/Ubuntu.
- Зафиксированы требования к конкурентному запуску, crash recovery, PID reuse, ACL, descriptor и упаковке. Зависимости и код не менялись.

## 2026-12-25 — предложение ресурсных лимитов Host/Client API v1.1

- Новый парный документ предлагает TTL, ограничения ресурсов на уровне Host, HTTP/JSON/SSE, пагинацию, rate limits и распределение shutdown budget.
- Числа являются кандидатами, а не принятыми настройками; выбор lock primitive отложен до прототипа и проверок Windows/Ubuntu. Добавлена матрица проверок. Код и конфигурация не менялись.

## 2026-12-25 — Architecture Review v1: language-check correction

- CI #942 обнаружил одно падение в существующем bilingual documentation test: в новом RU обзоре преобладали латинские символы. Добавлено русскоязычное пояснение; смысл решений не изменён.
- CI #942 не считается успешным; ожидается повторный прогон на новом HEAD.
## 2026-12-25 — Architecture Decision Review v1: Host/Client API gap register

- Исходный HEAD: 5ce73c29841fefefbc516cc2410eaee27bd162a5 на main. Добавлен парный обзор Runtime Host/Client API v1; изменения документационные.
- База: один Host на профиль, loopback-only, ephemeral port, один approval gate, максимум один активный request на conversation; disconnect не равен cancel; restart отзывает временные sessions/conversations без replay.
- Блокеры: lock primitive/recovery, session/conversation TTL, Host-wide memory/concurrency caps, pagination, SSE byte/event bounds, HTTP header/URL/response limits, proposal caps, rate-limit algorithm и shutdown stage budgets.
- Кандидатные значения не приняты. Implementation gate NOT PASSED. Host/API/Web/Electron остаются design-only.
- DCO trailer включён в коммит. Source/tests/config/scripts/workflows/settings/releases/tags не изменялись; история ниже сохранена.

## 2026-12-25 — Runtime Host shutdown semantics: checkpoint CI #940

- Текущий проверенный HEAD: `a0f9a93796433b53811e126d0b7957871f1c8ca7` на `main`. Архитектурный пакет включает `d3e49d2aa01ba4c86fdb811f6ff60aa924d65a5c` (8 RU/EN ADR), `5abb62707ab486a93b2d336c76bcdf9836e535d2` (корректировка структуры 4 файлов) и `a0f9a93796433b53811e126d0b7957871f1c8ca7` (микрофонная заметка RU/EN).
- Host shutdown отделён от явного cancel request: не отображать shutdown как пользовательскую отмену, не считать его согласием, не воспроизводить незавершённые операции после нового bootstrap; не подтверждённый результат остаётся неизвестным.
- Микрофон не активируется при запуске приложения; постоянное прослушивание, фоновая запись и wake-word mode не входят в дизайн. Разрешение ОС не заменяет согласие других участников записи.
- CI [Tests #940](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51785427838), Run ID `51785427838`, успешно проверил точный HEAD `a0f9a93796433b53811e126d0b7957871f1c8ca7`: Node.js 22 jobs Windows и Ubuntu — success; тесты и Lab token-ID parity 343/343 прошли на обеих платформах; Windows memory-storage replacement check прошёл.
- Проверка документации: 7/7 архитектурных RU/EN пар имеют совпадающее количество заголовков; проверенные относительные ссылки разрешаются. Git tree: 174 Markdown-файла, 83 RU + 83 EN (все пары совпадают) и 8 корневых файлов.
- Изменения документационные; `src/**`, `testes/**`, `config/**`, scripts и workflows не изменялись. Stage 7 остаётся открытым; реализация Host/API/Web/Electron не заявляется.

## 2026-12-25 — Client Surface Interaction Contract: контрольная точка CI #935

- Коммит архитектурной документации: `678992adf411f556e01ab9549a94275897286aad` на `main`; DCO trailer присутствует. Добавлен новый парный документ `Ru_CLIENT_SURFACE_INTERACTION_CONTRACT.md` / `En_CLIENT_SURFACE_INTERACTION_CONTRACT.md`; обновлены шесть существующих RU/EN ADR для взаимных ссылок. Всего — 8 Markdown-файлов.
- Контракт фиксирует общий жизненный цикл Host, conversation, request и proposal; семантику отправки, идемпотентности, отмены и решений approve/reject; поведение при reconnect; временную историю; доступность и границы CLI/TUI, Web и Electron. Это design-only, не реализация.
- GitHub Actions [Tests #935](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51783136268), Run ID `51783136268`, успешно проверил точный HEAD `678992adf411f556e01ab9549a94275897286aad`. Оба job — Node.js 22 на Windows и Ubuntu — завершились успешно; тестовые шаги и Lab token-ID parity 343/343 прошли на обеих платформах. Windows memory-storage replacement check прошёл; Ubuntu пропустила Windows-only проверку. Агрегированное число отдельных тест-кейсов не заявляется.
- Git tree: 174 Markdown-файла — 83 RU + 83 EN, все 83 пары совпадают по относительному пути и имени; дополнительно 8 корневых Markdown-файлов.
- Изменения только документационные: `src/**`, `testes/**`, `config/**`, scripts и workflows не изменялись. Существующие безопасные defaults сохранены. Stage 7 остаётся открытым; Web/Electron и Host/API не реализованы.

## 2026-12-25 — Runtime Host и Client API v1: расширение архитектурной документации

## 2026-12-25 — поправка инвентаризации Markdown

Повторная проверка Git tree: 164 Markdown-файла в `docs/Ru` и `docs/En` (82 RU + 82 EN; все 82 пары совпадают по относительному пути и имени), плюс 7 корневых Markdown-файлов. Общий объём — **171 Markdown-файл**. Число 8 корневых файлов в предыдущей записи было ошибочным; историческая запись сохранена и уточнена этой поправкой.


## 2026-12-25 — точная проверка CI #925 и актуальная инвентаризация

- GitHub Actions [Tests #925](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51779551171), Run ID `51779551171`, завершился успешно на точном HEAD `f1fb6c81541ab4f434e1086483dd232606a56572` ветки `main`.
- Jobs Node.js 22 на Windows и Ubuntu успешны; шаги тестов и Lab token-ID parity 343-case прошли на обеих платформах. Windows storage replacement check прошёл; Ubuntu пропустила Windows-only проверку. Агрегированное количество отдельных тест-кейсов не заявляется.
- Текущее дерево содержит 164 Markdown-файла в `docs/Ru` и `docs/En`: 82 русских и 82 английских, 82 парных пути. Вместе с 8 корневыми Markdown-файлами — 172 Markdown-файла. Прежняя цифра 160/80 из записи #924 сохранена как историческая, но не описывает текущее дерево.
- Текущие RU/EN Project Status и LLM Readiness, корневые README, Roadmap и Repository File Index получили датированные записи о #925. Новые записи не переписывают исторические данные.
- Последующий документационный пакет синхронизации не меняет исходники, тесты, конфигурацию, скрипты или workflows.


- Документационный коммит: `ac4becf23d2e7d762839fc7e4f7fec61a4336c39` (ветка `main`), DCO trailer присутствует.
- Изменено 23 Markdown-файла; добавлены четыре новых парных документа: ADR жизненного цикла Runtime Host и спецификация протокола Client API v1 (RU/EN).
- Обновлены Client API host boundary, UI-agnostic runtime, Web и Electron ADR, корневые README, Roadmap, Project Status, LLM Readiness, Repository File Index и changelog.
- После добавления новых документов дерево содержит 164 Markdown-файла в `docs/Ru` и `docs/En`: 82 русских и 82 английских; все 82 пары совпадают по относительному пути и префиксу имени.
- Относительные Markdown-ссылки во всех 23 изменённых файлах проверены по текущему дереву репозитория; отсутствующие цели не обнаружены.
- GitHub Actions [Tests #924](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51778977749), Run ID `51778977749`, проверил точный HEAD `ac4becf23d2e7d762839fc7e4f7fec61a4336c39` — success. Jobs Node.js 22 на Windows и Ubuntu завершились успешно; шаги запуска тестов и проверки совпадения token ID по корпусу из 343 случаев завершились успешно на обеих платформах. Windows storage replacement check прошёл; Ubuntu пропустила Windows-only проверку. Агрегированное количество отдельных тест-кейсов не заявляется.
- Исходный код, тесты, конфигурация, скрипты и workflows не изменялись. Безопасные defaults сохранены.

## 2026-12-25 — Stage 7: CLI cancellation и approval lifecycle regression coverage — CI checkpoint

- **COMMIT 1:** `bc323e243a6e3e542a38f76566585dfe260946cf`, опубликован напрямую в `main`; ровно 9 документационных файлов: парные Stage 7 smoke-test plans/results, `PROJECT_ROADMAP.md`, парные LLM Readiness reports и парные changelog.
- GitHub Actions **Tests #922**, Run ID **`51752799463`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51752799463), проверил точный COMMIT 1 HEAD — **success**. Задания Node.js 22 на Windows и Ubuntu завершились успешно. Агрегированное число отдельных тест-кейсов в доступной сводке не заявляется.
- Lab token-ID parity — **343/343** на обеих платформах. Windows memory-storage replacement check прошёл; Ubuntu пропустила Windows-only проверку. Native compatibility-regex diagnostic завершилась как informational; её расхождения не являются production token-ID parity.
- Обновлённые документы различают результаты локального smoke test 24.12 и последующие автоматические тесты CI #921. CLI Ctrl+C cancellation реализована и покрыта тестами; локальная Ollama-проверка нового интерактивного поведения ещё ожидается. HTTP abort подтверждён только на клиентской стороне; остановка вычислений сервера не доказана. Stage 7 остаётся открытым.
- Write-proposal lifecycle для `working-memory.add` проверен тестами с контролируемым provider: без записи до approval, одна запись после явного подтверждения, отсутствие записи после rejection. Реальный-provider write proposal ещё не проверен.
- В COMMIT 1 изменялась только документация; `src/**`, `testes/**`, `config/**`, scripts и workflows не менялись.
- **COMMIT 2 (этот checkpoint):** парные checkpoint manifests и уточнение границы результатов Stage 7. Конфигурация и production code не изменялись. DCO trailer добавляется через GitHub API; это не криптографическая подпись коммита.

## 2026-12-25 — общая синхронизация документации: checkpoint CI

- **COMMIT 1:** `62c021a86e81eacb1a4d3b36489922b673f45e65`, опубликован напрямую в `main`; ровно 9 документационных файлов: оба корневых README, `PROJECT_ROADMAP.md`, парные Project Status, парные LLM Readiness Report и парные Repository File Index.
- GitHub Actions **Tests #913**, Run ID **`51740050944`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51740050944), проверил точный COMMIT 1 HEAD — **success**. Windows и Ubuntu: **767/767 тестов, 0 ошибок, 0 пропусков** на каждой платформе; Lab token-ID parity — **343/343** на обеих. Windows storage replacement прошёл; Ubuntu пропустила Windows-only проверку. Информационная C++ `std::regex` диагностика сообщила 35 расхождений и не блокировала CI (`continue-on-error`).
- **COMMIT 2:** `7f7ff3f6dec01e7f664e1dca6a9441fb264080f4`, опубликован напрямую в `main`; ровно 9 документационных файлов: оба README обновлены на CI #913; Roadmap дополнен результатом F-01–F-06 аудита на русском и английском; парные Project Status и LLM Readiness Report синхронизированы; парные changelog дополнены общей записью.
- GitHub Actions **Tests #914**, Run ID **`51740587037`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51740587037), проверил точный COMMIT 2 HEAD — **success**. Windows и Ubuntu: **767/767 тестов, 0 ошибок, 0 пропусков** на каждой платформе; Lab token-ID parity — **343/343** на обеих. Windows storage replacement прошёл; Ubuntu пропустила Windows-only проверку. Информационная C++ `std::regex` диагностика сообщила 35 расхождений и не блокировала CI.
- Синхронизированные сводки фиксируют: Stage 4 закрыт только в согласованном scope; Stage 5 завершён в согласованном начальном scope; Stage 7 остаётся открытым; Stage 10 не завершён; Stage 13 продолжается. F-01–F-06 read-only audit закрыт с принятыми рисками, но это не разрешение на выпуск.
- Client API, web и Electron остаются design-only. Нет реализованных Client API server, web server/UI, Electron app, renderer, preload или IPC. Actor остаётся структурной меткой, не аутентификацией. Реальные STT/TTS, microphone capture, voice UI и voice confirmation не реализованы.
- Безопасная конфигурация сохранена: `config/llm.json enabled:false`; `approvalPolicy.readOnlyAutoApprove enabled:false`, `actions:[]`; audio template и STT/TTS выключены. `src/**`, `testes/**`, `config/**`, scripts и workflows не менялись.
- Исторические снимки подготовки и аудита от 2026-12-22 не переписывались задним числом. В частности, PREPARATION_STATUS_UPDATE и REPOSITORY_AUDIT сохраняют свой явно исторический scope.
- **COMMIT 3 (этот checkpoint):** изменены только парные checkpoint manifests для фиксации COMMIT 1/2 и их exact-head CI. DCO trailer добавляется через GitHub API — веб-операция, не локальный `git commit -s`; trailer не является криптографической подписью.

## 2026-12-25 — ADR настольной поверхности Electron: CI checkpoint

- **COMMIT 1:** `1cd03969dd7d37c570c9cf96e453bf292df4327c`, опубликован напрямую в `main`. Изменены ровно семь документационных файлов: парный Electron ADR, `PROJECT_ROADMAP.md`, парный entry-point inventory и парные changelog. Production code, tests, configuration, scripts и workflows не изменялись.
- GitHub Actions **Tests #911**, реальный Run ID **`51738446162`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51738446162), проверил точный COMMIT 1 HEAD — **success**. Jobs Windows и Ubuntu завершились успешно; шаг Run tests успешен на обеих платформах. Агрегированное число отдельных тест-кейсов в доступной сводке не заявляется.
- Lab token-ID parity — **343/343** на Windows и Ubuntu. Windows storage replacement check пройден; Ubuntu пропустил Windows-only проверку как неприменимую.
- Информационная C++ `std::regex` диагностика завершилась успешно как informational/continue-on-error; зафиксировано 35 расхождений. Это не production token-ID parity и не меняет результат основного CI.
- Решение: Electron выбран вместо Tauri для первой desktop-поверхности из-за поставляемой Chromium-среды и более предсказуемой основы для будущих Web Speech API / `getUserMedia` сценариев. Tauri остаётся более лёгкой альтернативой и может быть пересмотрен отдельным ADR.
- Electron определён как клиент существующего runtime через ограниченный Client API, а не второй runtime. Explicit approve/reject передаётся по точному proposal ID через тот же approval gate; actor остаётся структурной меткой, не аутентификацией. Read-only policy остаётся host-owned; write/delete/external действия требуют явного подтверждения.
- Зафиксированы будущие ограничения Electron: `contextIsolation`, renderer sandbox, `nodeIntegration: false`, узкий allowlisted preload/IPC, валидация отправителя/origin и ограничение payload. Микрофон — только по явному действию; always-on не допускается. STT/TTS — отдельные локальные сервисы; voice confirmation не реализовано.
- Electron app, renderer, preload, IPC, Client API server/adapter, voice UI, microphone integration, реальные STT/TTS, OS-level authentication и secret vault не реализованы. Stage 10 не завершён. Этот ADR не является доказательством завершения Stage 4, Stage 5 или Stage 7 и не меняет их статусы.
- Конфигурация не менялась: `config/llm.json` остаётся `enabled: false`; `approvalPolicy.readOnlyAutoApprove` — `enabled: false`, `actions: []`; audio template и STT/TTS остаются выключенными.
- **COMMIT 2 (эта запись):** checkpoint manifests дополнены результатом CI; в парных changelog исправлен порядок новых заголовков Electron/web, без изменения содержания записей.
- DCO trailer добавляется через GitHub API — веб-операция, не локальная команда `git commit -s`; trailer не является криптографической подписью коммита.

## 2026-12-25 — ADR локальной web-поверхности: CI checkpoint (COMMIT 2 manifest)

- **COMMIT 1:** `ec500cfa3871d6726f6f9a8fa1375f4cd1ada9a2`, опубликован напрямую в `main`. Изменены ровно семь документационных файлов: парный ADR web-поверхности, `PROJECT_ROADMAP.md`, парный entry-point inventory и парные changelog. Production code, tests, configuration, scripts и workflows не изменялись.
- GitHub Actions **Tests #909**, реальный Run ID **`51736613448`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51736613448), проверил точный COMMIT 1 HEAD — **success**. Оба platform jobs завершились успешно: Windows и Ubuntu; шаг Run tests успешен на обеих платформах. В доступной сводке GitHub Actions не опубликовано агрегированное число отдельных тест-кейсов, поэтому оно здесь не заявляется.
- Lab token-ID parity — **343/343** на Windows и Ubuntu. Windows storage replacement check пройден; Ubuntu пропустил Windows-only проверку как неприменимую.
- Информационная C++ `std::regex` диагностика завершилась успешно; она остаётся диагностикой с `continue-on-error`, не является production token-ID parity.
- Решение: web — первая целевая общая browser UI для PC и Android, но доступ только same-device loopback `127.0.0.1`. Android browser не получает доступ к PC loopback-службе; локальный Android host/runtime не реализован.
- Web UI использует только ограниченный Client API и тот же approval gate, что CLI/TUI. Явный approve/reject передаётся по точному proposal ID; actor остаётся структурной меткой, не аутентификацией. Read-only policy может разрешать только закрытый allowlist после human configuration; web должен показывать policy-approved marker. Write/delete/external действия требуют явного подтверждения.
- Web server/UI, Client API server, Android browser integration/local host, browser security controls, OS-level authentication, secret vault и TLS не реализованы. Remote/LAN доступ запрещён. Child-facing mode не объявляется безопасным для самостоятельного использования.
- Stage 4 не расширен за пределы ранее согласованного scope; Stage 5 не переопределён; Stage 7 остаётся открытым; Stage 10 не завершён. Реальные STT/TTS и runtime integration не реализованы.
- Конфигурация не менялась: `config/llm.json` остаётся `enabled: false`; approval policy и audio template выключены.
- **COMMIT 2 (эта запись):** изменены только парные RU/EN checkpoint manifests.
- DCO trailer добавляется через GitHub API — веб-операция, не локальная команда `git commit -s`; trailer не является криптографической подписью коммита.

## 2026-12-25 — ADR Client API / host boundary: COMMIT 1 и точная проверка CI (COMMIT 2 manifest)

- **COMMIT 1:** `763829697a2e99b0949126a46bf3088e11a78ad4`, опубликован напрямую в `main`. Изменены ровно семь документационных файлов: парный ADR Client API / host boundary, `PROJECT_ROADMAP.md`, парный entry-point inventory и парные changelog. Production code, tests, configuration, scripts и workflows не изменялись.
- GitHub Actions **Tests #907**, реальный Run ID **`51732700069`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51732700069), проверил точный COMMIT 1 HEAD — **успешно**.
- Windows / Node.js 22: **767/767 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**, 0 несовпадений; Windows storage replacement check пройден.
- Ubuntu / Node.js 22: **767/767 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**, 0 несовпадений; Windows-only storage replacement check пропущен как неприменимый к Ubuntu.
- Информационная C++ `std::regex` диагностика: **308 exact / 35 mismatches**. Шаг использует `continue-on-error: true`, не влияет на зелёный статус CI и не является production token-ID parity.
- Записанное решение: TUI adapter, web, Electron и будущий Android в целевой архитектуре должны использовать ограниченный Client API. Текущая CLI/TUI интеграция пока остаётся in-process и не переведена на Client API. Сервер API, адаптеры и все перечисленные новые поверхности не реализованы.
- Client API по проектному решению ограничен пользовательским вводом/выводом, просмотром pending proposals, явным approve/reject через тот же approval gate, policy-approved notifications и несекретным status/config. Прямой доступ к памяти, исполнению actions, permissions, gate internals, secrets и provider credentials запрещён.
- Первая целевая транспортная модель — HTTP только на loopback. Remote/multi-user доступ отложен до OS-level authentication, secret vault, TLS и rate limiting; loopback сам по себе не является аутентификацией. Actor остаётся структурной меткой, не аутентификацией.
- Статусы этапов не переопределялись: Stage 4 hardening остаётся ограниченным ранее согласованным объёмом, а будущие требования безопасности отложены; статус Stage 5 остаётся в ранее согласованном начальном scope, in-flight cancellation отложена; Stage 7 остаётся открытым; Stage 10 не завершён. Реальные STT/TTS и runtime integration не реализованы.
- Конфигурационные гарантии не менялись: `config/llm.json` остаётся `enabled: false`; approval policy и audio template остаются выключенными.
- **COMMIT 2 (эта запись):** изменены только парные RU/EN checkpoint manifests для фиксации COMMIT 1 и его точного CI результата.
- DCO trailer добавляется через GitHub API — веб-операция, не локальная команда `git commit -s`.

## 2026-12-25 — Stage 13: итоговый статус F-01–F-06 (COMMIT 3)

- **COMMIT 1:** `ff02bb0eb8f508e9f823f44e1c8083d5db794d5d` — ровно 15 согласованных документационных файлов. GitHub Actions **Tests #904**, Run ID **`51729893894`**, проверил точный HEAD — **успешно**.
- **COMMIT 2 (корректировка F-03):** `5f4e84a705de106c07ac92477550fba5afe36df4` — изменены только `docs/Ru/Ru_CHANGELOG_PREP.md` и `docs/En/En_CHANGELOG_PREP.md`. Удалены последние найденные адресные упоминания из пояснительного текста; добавлены парные записи об исправлении. Существующие commit trailers и Git history не изменялись.
- GitHub Actions **Tests #905**, реальный Run ID **`51730518158`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51730518158), проверил точный COMMIT 2 HEAD — **успешно**.
- Windows / Node.js 22: **767/767 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**, 0 несовпадений; проверка замены memory storage на Windows пройдена.
- Ubuntu / Node.js 22: **767/767 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**, 0 несовпадений; Windows-only проверка замены storage пропущена как неприменимая к Ubuntu.
- Информационная диагностика C++ `std::regex`: **308 точных случаев / 35 несовпадений**. Шаг настроен с `continue-on-error: true`, не влияет на зелёный статус CI и не является production token-ID parity.
- **F-01 закрыт с принятыми остаточными рисками:** исторические локальные абсолютные пути остаются в публичной истории; точные пути рабочего окружения намеренно не повторяются в актуальной документации; история не переписывалась. На момент аудита тегов не было; новые теги/refs требуют повторной проверки. Проверка известных шаблонов не гарантирует обнаружение неизвестных форматов секретов. Проверка top-30 blobs была выборкой по размеру, не побайтным аудитом всех объектов.
- **F-02 применён:** локальные абсолютные пути заменены нейтральными формулировками.
- **F-03 завершён COMMIT 2:** DCO email удалён из пояснительной прозы двух changelog; commit trailers сохранены. Поиск по документации обнаружил четыре файла-кандидата (RU/EN DCO и RU/EN changelog); каждый из четырёх проверен на точном COMMIT 2 HEAD — **0 совпадений**. Поиск GitHub code index ссылался на более ранний снимок `e129782...`; окончательная проверка содержимого выполнена непосредственно по COMMIT 2.
- **F-04, F-05 и F-06 применены** в COMMIT 1: notices/provenance/licence/hash records; Stage 10 placeholder-only status; RU/EN project status and exact CI checkpoint.
- По пунктам F-01–F-06 открытых исправлений не осталось. Остаточные риски F-01 перечислены выше и приняты; это не утверждение об отсутствии любых неизвестных секретов и не общее разрешение на выпуск.
- Другие статусы проекта не переопределяются: Stage 7 остаётся открытым с ранее записанными ограничениями; Stage 10 не завершён, реальные STT/TTS, audio capture/processing, synthesis, voice surface и runtime integration не реализованы. GUI confirmation, OS-level authentication и secret vault не реализованы; actor — структурная метка, не аутентификация.
- Конфигурационные гарантии сохранены: `config/llm.json` остаётся `enabled: false`; approval policy и audio template остаются выключенными. Изменения COMMIT 1–3 — документационные; production code, tests, configuration и workflows не изменялись.
- **COMMIT 3 (эта запись):** изменены только парные RU/EN checkpoint manifests.
- DCO trailer COMMIT 3 добавляется через GitHub API — веб-операция, не локальная команда `git commit -s`.

### 2026-12-24 — Stage 10: начальный STT/TTS skeleton (COMMIT 2)

- **COMMIT 1:** `2793a14f3e53fed5de349b292e5f786a28ed1092`, опубликован напрямую в `main`; добавлены изолированные placeholder-модули STT/TTS, отдельный выключенный шаблон аудиоконфигурации, 10 тестов и обновления RU/EN ADR, индексов файлов и changelog.
- GitHub Actions **Tests #902**, реальный Run ID **`51641671534`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51641671534), проверил точный COMMIT 1 HEAD — **успешно**.
- Windows / Node.js 22: **767/767 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**, 0 несовпадений; проверка замены хранилища на целевом томе Windows пройдена.
- Ubuntu / Node.js 22: **767/767 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**, 0 несовпадений; Windows-specific проверка замены хранилища пропущена как неприменимая к Ubuntu.
- Информационная диагностика C++ `std::regex`: **308 точных случаев / 35 несовпадений** на обеих платформах. Шаг имеет `continue-on-error: true`; результат не влияет на успешный статус CI и не является production token-ID parity.
- Skeleton предоставляет только placeholder-контракты: STT отклоняет реальные аудиобайты с явной ошибкой skeleton-only; TTS возвращает `audio: null`; capabilities объявляют `realAudio: false`. STT и TTS независимы и выключены по умолчанию.
- Реальные STT/TTS, микрофон, захват/обработка аудио, сетевые вызовы, удалённые сервисы, синтез звука, voice confirmation и runtime integration не добавлены. Stage 10 не завершён; следующий шаг — отдельная локальная интеграция после выбора моделей/сервисов и проверки лицензий.
- Production behavior не менялся: аудиомодули не подключены к runtime; `config/llm.json` остаётся `enabled: false`; `approvalPolicy.readOnlyAutoApprove` — `enabled: false`, `actions: []`. Stage 4/5/7 статусы не переопределялись.
- Локальные `npm ci` и `npm test` не запускались: работа выполнена через GitHub API без локального ПК; оба CI runner успешно выполнили установку и полный тестовый набор.
- **COMMIT 2 (эта запись):** изменены только парные RU/EN checkpoint manifests.
- DCO trailer COMMIT 1 и COMMIT 2 добавлены через GitHub API — веб-операции, не локальные команды `git commit -s`.

### 2026-12-24 — Stage 10: ADR по аудио и речи (COMMIT 2)

- **COMMIT 1:** `2aced148e7b6df6af888cb7852f6ca0c591c8538`, опубликован напрямую в `main`; добавлен парный ADR по STT/TTS, обновлены Roadmap, RU/EN Entry Point Inventory и RU/EN Changelog.
- GitHub Actions **Tests #900**, реальный Run ID **`51639355612`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51639355612), проверил точный COMMIT 1 HEAD — **успешно**.
- Windows / Node.js 22: **757/757 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**, 0 несовпадений; проверка замены хранилища на целевом томе Windows пройдена.
- Ubuntu / Node.js 22: **757/757 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**, 0 несовпадений; Windows-specific проверка замены хранилища пропущена как неприменимая к Ubuntu.
- Информационная диагностика C++ `std::regex`: **308 точных случаев / 35 несовпадений** на обеих платформах. Шаг имеет `continue-on-error: true`; это не production token-ID parity и не повлияло на успешный статус CI.
- Stage 10 ADR определяет STT и TTS как отдельные необязательные локальные сервисы с независимым включением/отключением; оба по умолчанию выключены. Захват микрофона и озвучивание требуют явного действия пользователя. Stage 10 не завершён; реализация отложена.
- Голосовая поверхность, STT/TTS и голосовое подтверждение не реализованы. Голосовые решения должны проходить через общий runtime и approval path; deferred voice/tactile entry points не получают тестового покрытия.
- Только документация: production code, тесты, конфигурация и workflow не менялись. `config/llm.json` остаётся `enabled: false`; `approvalPolicy.readOnlyAutoApprove` — `enabled: false`, `actions: []`. Production token-ID parity не доказана; Lab 343/343 не является production parity.
- **COMMIT 2 (эта запись):** изменены только парные RU/EN checkpoint manifests.
- DCO trailer COMMIT 1 и COMMIT 2 добавлены через GitHub API — веб-операции, не локальные команды `git commit -s`.

### 2026-12-24 — CI-проверка полного аудита документации Stage 4 (COMMIT 2)

- **COMMIT 1:** `303be2ceb328058263e56e9ed6ca351809a13dd2`, опубликован напрямую в `main`; исправлены парные документы по границе доверия, точкам входа, approval policy, UI-agnostic runtime, статусу проекта, готовности LLM, DCO и changelog.
- GitHub Actions **Tests #898**, реальный Run ID **`51636227822`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51636227822), проверил точный COMMIT 1 HEAD — **успешно**.
- Windows / Node.js 22: **757/757 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**, 0 несовпадений; проверка замены хранилища на целевом томе Windows пройдена.
- Ubuntu / Node.js 22: **757/757 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**, 0 несовпадений; Windows-specific проверка замены хранилища пропущена как неприменимая к Ubuntu.
- Информационная диагностика C++ `std::regex`: **308 точных случаев / 35 несовпадений** на обеих платформах. Шаг имеет `continue-on-error: true`; эта отдельная диагностика не является production token-ID parity и не повлияла на успешный статус CI.
- Полный аудит Stage 4 после закрытия согласованного объёма Stage 5 и локального smoke test Stage 7 выполнен. Устаревшие статусы исправлены в парных документах; команды CLI/TUI, approval policy, закрытый read-only allowlist, аудит policy-approved действий и лимит 8 раундов отражены как реализованные.
- Отложенные возможности остаются отложенными и не заявляются как реализованные: GUI confirmation; OS-level authentication; secret vault; plugin/service authentication. Метка actor остаётся структурной меткой, а не аутентификацией.
- Stage 5 закрыт только в согласованном начальном объёме; отмена уже выполняющегося handler через AbortSignal остаётся отложенной. Stage 7 остаётся открытым с записанными ограничениями: production token-ID parity не доказана, Ctrl+C cancellation не реализована, provider-side HTTP cancellation не доказана, remote provider и GUI confirmation не тестировались, universal prompt parity не заявляется.
- Только документация; production code, тесты, конфигурация и workflow не менялись. `config/llm.json` остаётся `enabled: false`; `approvalPolicy.readOnlyAutoApprove` остаётся `enabled: false`, `actions: []`.
- **COMMIT 2 (эта запись):** изменены только парные RU/EN checkpoint manifests.
- DCO trailer COMMIT 1 и COMMIT 2 добавлены через GitHub API — веб-операции, не локальные команды `git commit -s`.

### 2026-12-24 — CI-проверка закрытия smoke test Stage 7 (COMMIT 2)

- **COMMIT 1:** `52c6f9cf20403c18fe0ba3cf1a83506daa291ab9`, опубликован напрямую в `main`; изменены только `PROJECT_ROADMAP.md`, парные RU/EN checkpoint manifests и парные RU/EN changelog.
- GitHub Actions **Tests #896**, реальный Run ID **`51633335637`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51633335637), проверил точный COMMIT 1 HEAD — **успешно**.
- Windows / Node.js 22: **757/757 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**, 0 несовпадений; проверка замены хранилища на целевом томе Windows пройдена.
- Ubuntu / Node.js 22: **757/757 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**, 0 несовпадений; Windows-specific проверка замены хранилища пропущена как неприменимая к Ubuntu.
- Информационная диагностика C++ `std::regex`: **308 точных случаев / 35 несовпадений** на обеих платформах. Шаг имеет `continue-on-error: true`, поэтому его ненулевой код завершения не делает CI красным; эта диагностика не является production token-ID parity.
- Smoke test Stage 7 записан как пройденный локально только в проверенном scope и с оговорками; Stage 7 остаётся открытым. Production token-ID parity не доказана; Ctrl+C cancellation не реализована; provider-side HTTP cancellation не доказана; remote provider не тестировался; secret storage для remote provider не реализовано; GUI confirmation не тестировалось; универсальная prompt parity не заявляется. Write-proposal coverage с реальным провайдером остаётся непроверенным.
- Изменения только документационные; production code, тесты, конфигурация и workflow не менялись. `config/llm.json` остаётся `enabled: false`; `approvalPolicy.readOnlyAutoApprove` — `enabled: false`, `actions: []`. Stage 4/5/6 не менялись; отложенные возможности не заявляются как реализованные. Метка actor не является аутентификацией.
- **COMMIT 2 (эта запись):** изменены только парные RU/EN checkpoint manifests.
- DCO trailer COMMIT 1 и COMMIT 2 добавлены через GitHub API — веб-операции, не локальные команды `git commit -s`.

### 2026-12-24 — закрытие контролируемого smoke test Stage 7 (локальный проход; COMMIT 1)

- Контролируемый smoke test реального локального Ollama 0.32.6 / `ministral-3:3b` через CLI/application adapter записан как пройденный в проверенном scope: запуск и обычный диалог; одно read-only предложение `memory.recall`, явное подтверждение и однократное исполнение; отклонение предложения по ID без исполнения; неизменность SHA-256 трёх файлов памяти в интервале recall; timeout 1 мс с восстановлением CLI; штатное завершение без процессов Node.
- Оговорки: для обычного диалога отсутствие записей наблюдалось в transcript, но отдельного hash-сравнения до/после диалога нет; write proposal не был создан моделью, поэтому write-rejection не тестировался. Ctrl+C не отменяет активный запрос через AbortSignal; отмена HTTP на стороне provider не доказана.
- Production token-ID parity не доказана; Lab 343/343 не является production parity. Универсальная prompt parity не заявляется. Remote provider и GUI не тестировались; защищённое хранилище секретов для remote provider не реализовано.
- Stage 7 остаётся открытым. Отложенные пункты не заявляются как реализованные. Метка actor не является аутентификацией.
- Только документация; production code, tests, config и workflows не менялись. `config/llm.json` остаётся `enabled: false`; `approvalPolicy.readOnlyAutoApprove` остаётся `enabled: false`, `actions: []`.

### 2026-12-24 — исправление последнего англоязычного заголовка RU changelog (COMMIT 1 CI)

- **COMMIT 1:** `c766f6e9f8506882344a9c838f69d87eac17383b`, опубликован напрямую в `main`. В `docs/Ru/Ru_CHANGELOG_PREP.md` заменён ровно один заголовок: `Read-only production countText analysis` → `анализ production countText только для чтения`. Изменён ровно один файл и одна строка; production code, тесты, конфигурация и workflow не менялись.
- GitHub Actions **Tests #837**, реальный Run ID **`51569090856`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51569090856), проверил точный COMMIT 1 HEAD — **успешно**.
- Windows / Node.js 22: **717/717 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**, несовпадений **0**; проверка замены хранилища на целевом томе Windows пройдена.
- Ubuntu / Node.js 22: **717/717 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**, несовпадений **0**; проверка замены хранилища на целевом томе Windows пропущена как специфичная для Windows.
- Дополнительная информационная диагностика C++ `std::regex` на обеих платформах: **308 точных случаев, 35 несовпадений**. Шаг настроен как `continue-on-error: true`; это отдельная диагностика pre-tokenizer, не production token-ID parity, и она не повлияла на успешный статус CI.
- **COMMIT 1** содержит только исправление одного документационного заголовка. **Stage 4 не завершён; Stage 5 остаётся отложенным.**
- DCO trailer COMMIT 1 добавлен через GitHub API — веб-операция, не локальный `git commit -s`.

### 2026-12-24 — контрольная точка CI исправления RU changelog (COMMIT 2)

- **COMMIT 2 (эта запись):** изменены только парные RU/EN манифесты контрольных точек. Зафиксированы точный SHA COMMIT 1, GitHub Actions #837 / Run ID `51569090856`, результаты обеих платформ и границы информационной диагностики.
- В COMMIT 1 изменён ровно один файл и одна строка; в COMMIT 2 изменены только эти два манифеста. Производственный код, тесты, конфигурация и сценарии CI не менялись.
- **Stage 4 не завершён; Stage 5 остаётся отложенным.**
- DCO trailer COMMIT 2 добавлен через GitHub API — веб-операция, не локальный `git commit -s`.

### 2026-12-24 — перевод оставшихся шести заголовков в русских документах (COMMIT 1 CI)

- **COMMIT 1:** `d1565eea4a23dedfe263bd3b5a24c7195afe0424`, опубликован напрямую в `main`. Переведены ровно шесть оставшихся англоязычных прозаических заголовков в трёх русских документах. Изменены ровно четыре файла: три RU-документа и парная запись RU/EN changelog. Другие строки и файлы не менялись.
- GitHub Actions **Tests #835**, реальный Run ID **`51565990060`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51565990060), проверил точный COMMIT 1 HEAD — **успешно**.
- Windows / Node.js 22: **717/717 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**, несовпадений **0**; проверка замены хранилища на целевом томе Windows пройдена.
- Ubuntu / Node.js 22: **717/717 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**, несовпадений **0**; проверка замены хранилища на целевом томе Windows пропущена как специфичная для Windows.
- Дополнительная информационная диагностика C++ `std::regex` на обеих платформах: **308 точных случаев, 35 несовпадений**. Шаг настроен как `continue-on-error: true`; код возврата диагностической команды не влияет на успешный статус заданий и всего запуска. Это отдельная проверка pre-tokenizer, а не production token-ID parity.
- COMMIT 1 содержит только перевод шести заголовков и записи changelog. Production code, тесты, конфигурация и workflow не менялись. **Stage 4 не завершён; Stage 5 остаётся отложенным.**
- DCO trailer COMMIT 1 добавлен через GitHub API — веб-операция, не локальный `git commit -s`.

### 2026-12-24 — контрольная точка CI перевода шести заголовков (COMMIT 2)

- **COMMIT 2 (эта запись):** изменены только парные RU/EN манифесты контрольных точек. Зафиксированы точный SHA COMMIT 1, GitHub Actions #835 / Run ID `51565990060`, результаты обеих платформ и границы информационной диагностики.
- В COMMIT 1 изменены ровно четыре файла; в COMMIT 2 — только эти два манифеста. Производственный код, тесты, конфигурация и сценарии CI не менялись.
- **Stage 4 не завершён; Stage 5 остаётся отложенным.**
- DCO trailer COMMIT 2 добавлен через GitHub API — веб-операция, не локальный `git commit -s`.

### 2026-12-24 — перевод русских документов и лимит автоматических раундов (COMMIT 1 CI)

- **COMMIT 1:** `7fe12ce5b45e5afacb62c4e2e534c2f36853c71b`, опубликован напрямую в `main`. Изменены ровно шесть документационных файлов: переведены полноценные англоязычные прозаические фрагменты в трёх RU-файлах, добавлено ограничение в 8 последовательных автоматических раундов в парные RU/EN ADR и обновлены парные changelog. Production code, тесты, конфигурация и workflow не менялись.
- GitHub Actions **Tests #833**, реальный Run ID **`51561883486`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51561883486), проверил точный COMMIT 1 HEAD — **успешно**.
- Windows / Node.js 22: **717/717 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**, несовпадений **0**; проверка замены хранилища на целевом томе Windows пройдена.
- Ubuntu / Node.js 22: **717/717 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**, несовпадений **0**; проверка замены хранилища на целевом томе Windows пропущена как специфичная для Windows.
- Дополнительная информационная диагностика C++ `std::regex` на обеих платформах: **308 точных случаев, 35 несовпадений**. Это отдельная диагностика pre-tokenizer, не production token-ID parity; её informational-шаг не повлиял на успешный статус CI.
- В RU/EN ADR записано реализованное ограничение orchestrator: максимум 8 последовательных автоматических раундов (`MAX_AUTOMATIC_POLICY_ROUNDS = 8`); после достижения лимита предложения возвращаются к явному подтверждению человека (`awaitingApproval: true`).
- В changelog отражён перевод после аудита латинских абзацев. Технические идентификаторы, существующие числовые значения, SHA, Run ID, URL и inline-code-фрагменты в переводимых абзацах сохранены. **Stage 4 не завершён; Stage 5 остаётся отложенным.**
- Скрипт `scripts/audit-ru-latin-paragraphs.js`, EN-документы (кроме парных ADR/changelog), production code, тесты, config и workflow не менялись. DCO trailer COMMIT 1 добавлен через GitHub API — веб-операция, не локальный `git commit -s`.

### 2026-12-24 — контрольная точка аудита русских абзацев (COMMIT 2)

- **COMMIT 1:** `85921d41c7b5b11263a85c298f13efcce737352b`, опубликован напрямую в `main`. Изменены ровно три файла: добавлен read-only скрипт `scripts/audit-ru-latin-paragraphs.js` и обновлены парные RU/EN changelog.
- GitHub Actions **Tests #831**, реальный Run ID **`51548067475`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51548067475), проверил точный COMMIT 1 HEAD — **успешно**.
- Windows / Node.js 22: **717/717 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**.
- Ubuntu / Node.js 22: **717/717 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**.
- Дополнительная информационная диагностика C++ `std::regex` на обеих платформах: **308 точных случаев, 35 несовпадений**. Это не production token-ID parity.
- Скрипт читает Markdown в `docs/Ru/`, исключает fenced code и inline code и сообщает абзацы, в которых латинских букв больше, чем кириллических. **Локальный запуск аудита ещё не выполнен**; результаты не заявляются.
- Проверка ограничения максимум в 8 последовательных автоматических раундов отражена в changelog: в проверенных RU/EN ADR и исходных датированных записях RU/EN changelog это ограничение отсутствовало. Сами ADR и другие документы в этой задаче не менялись.
- Производственное поведение не менялось. `src/**`, `testes/**`, `config/**` и `.github/workflows/**` не изменялись; `config/llm.json` остаётся `enabled: false`, политика `readOnlyAutoApprove` выключена с пустым списком действий.
- DCO trailer добавлен через GitHub API — веб-операция, не локальный `git commit -s`.

### 2026-12-24 — реализована политика автоматического допуска read-only действий (COMMIT 1)

- **COMMIT 1:** `84198b092fa80ba03971b3b4a1b6d011152d996d`. Реализованы доверенная конфигурация политики, enforcement через approval gate и orchestrator, отдельный policy-approved audit event, регрессионные тесты и обновления RU/EN ADR, справочников команд, Roadmap и Changelog.
- GitHub Actions **Tests #829**, реальный Run ID **`51544979408`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51544979408), проверил точный COMMIT 1 HEAD — **успешно**.
- Windows / Node.js 22: **717/717 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**.
- Ubuntu / Node.js 22: **717/717 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**.
- Дополнительная информационная диагностика C++ `std::regex` на обеих платформах: **308 точных случаев, 35 несовпадений**. Это не production token-ID parity.
- Ключ доверенной конфигурации: `approvalPolicy.readOnlyAutoApprove`. Закрытый allowlist: `memory.recall`, `memory.search`, `memory.list`, `memory.get`, `knowledge.context`, `working-memory.list`. Политика по умолчанию выключена; закоммиченный `config/llm.json` содержит `enabled: false`, `actions: []`.
- Только перечисленные человеком read-only действия могут исполняться без отдельного подтверждения. Запись, удаление, подтверждение/отклонение, изменение состояния и внешние/побочные действия по-прежнему требуют явного подтверждения. Проверка `memory.read` в ActionRegistry сохраняется.
- Гарантии approval gate для остальных предложений не ослаблены: one-time, expiry, синхронный аудит до исполнения, повторная проверка разрешения, доверенный actor label и replay protection. Actor остаётся структурной меткой, не аутентификацией; модель не может читать, задавать или менять политику.
- GUI, OS-level authentication, secret vault, plugin/service authentication, policy UI, per-surface policy и time-bounded policy не реализованы. **Stage 4 не завершён; Stage 5 отложен.**
- Локальные `npm ci` / `npm test` в этой удалённой сессии не запускались: рабочая копия проекта не была смонтирована. Приведённые результаты относятся к GitHub Actions для точного COMMIT 1.
- DCO trailer добавлен через GitHub API — веб-операция, не локальный `git commit -s`.

### 2026-12-24 — записан ADR политики подтверждения для действий только для чтения, COMMIT 1

- **COMMIT 1:** `229f5add26048ff15df5131650ba27126349b41d`. Добавлены парные документы о политике подтверждения, обновлены план развития, перечни точек входа и русская/английская история изменений. Изменены только семь документационных файлов; исходный код, тесты, настройки и сценарии CI не менялись.
- GitHub Actions **Tests #827**, настоящий Run ID **`51541847651`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51541847651), проверил точный COMMIT 1 — успешно.
- Windows / Node.js 22: **707/707 тестов, 0 ошибок, 0 пропусков**; лабораторная проверка идентификаторов токенов — **343/343**.
- Ubuntu / Node.js 22: **707/707 тестов, 0 ошибок, 0 пропусков**; лабораторная проверка идентификаторов токенов — **343/343**. Шаги, предназначенные только для Windows, пропущены как платформенно-специфичные.
- Дополнительная диагностическая проверка C++ `std::regex` на обеих платформах: **308 точных случаев, 35 несовпадений**. Проверка информационная и не влияет на успешный статус CI.
- ADR фиксирует только проектное решение: в будущем человек сможет задать в доверенной конфигурации ограниченную политику для явно утверждённых действий чтения. По умолчанию она выключена. Запись, удаление и внешние действия всегда требуют явного подтверждения. Модель не задаёт политику и не подтверждает собственные предложения.
- Политика подтверждения, автоматическое одобрение, интерфейс управления политикой и отдельные правила для поверхностей **не реализованы**. **Stage 4 не завершён; Stage 5 отложен.**
- Закоммиченный `config/llm.json` остаётся `enabled: false`. Production token-ID parity не доказана; универсальная prompt parity не заявляется.
- Подпись DCO добавлена через GitHub API — это веб-операция, а не локальный `git commit -s`.

## 2026-12-24 — документационная сверка CLI approval UX (COMMIT 1)

- **COMMIT 1:** `81ef14550eded956f3d33692100b7224a80a1621` — документационная синхронизация после улучшения CLI approval UX. Обновлены справочники команд, статусы проекта, отчёты готовности LLM, PROJECT_ROADMAP, инвентаризация точек входа, UI-agnostic ADR и changelog. Production code, тесты, конфигурация и approval gate не менялись.
- GitHub Actions **Tests #825**, реальный Run ID **`51536858699`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51536858699), проверил точный HEAD COMMIT 1 `81ef14550eded956f3d33692100b7224a80a1621` — **успешно**.
- Windows / Node.js 22: **707/707 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity **343/343**; проверка замены хранилища на целевом томе Windows пройдена.
- Ubuntu / Node.js 22: **707/707 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity **343/343**. Шаг проверки замены хранилища, предназначенный только для Windows, пропущен как платформенно-специфичный.
- Минимальный CLI/TUI-интерфейс подтверждения описан в документации: нумерованный список с индексом и полным UUID, индексные псевдонимы, отказ при неверном/неизвестном/истёкшем индексе; полный UUID поддерживается. GUI/window confirmation остаётся будущей работой.
- Гарантии approval gate не менялись: одноразовое подтверждение, срок действия, синхронный аудит, повторная проверка разрешения, actor `user` внутри доверенного кода и защита от replay. Actor остаётся структурной меткой, а не аутентификацией.
- **Stage 4 не завершён; Stage 5 остаётся отложенным.** Закоммиченный `config/llm.json` остаётся `enabled: false`. Lab parity не доказывает universal prompt parity или production token-ID parity.
- DCO trailer присутствует в COMMIT 1 и добавлен через GitHub API (web-operation), а не локальным `git commit -s`.

## 2026-12-24 — системное исправление регулярных выражений в тестах CLI-подтверждения (COMMIT 7)

- **COMMIT 7:** `5cfb17f7c792485c35ddf0d0730ad1df3f235685`. После проверки всего раздела тестов нумерованного списка предложений исправлено оставшееся лишнее экранирование точек в двух регулярных выражениях: точного разрешения `memory.read` и точной временной метки истечения. Ранее в этой же серии были исправлены выражения для имени действия `memory.recall` и точного JSON аргументов `{"query":"status"}`. Проверки индексов и полного UUID оставлены без изменений.
- GitHub Actions **Tests #823**, реальный Run ID **`51532872617`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51532872617), проверил точный HEAD COMMIT 7 `5cfb17f7c792485c35ddf0d0730ad1df3f235685` — **успешно**.
- Windows / Node.js 22: **707/707 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity **343/343**; проверка замены хранилища на целевом томе Windows пройдена.
- Ubuntu / Node.js 22: **707/707 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity **343/343**; проверка замены хранилища, предназначенная только для Windows, пропущена как платформенно-специфичный шаг.
- Исправления ограничены регулярными выражениями тестов и парными записями changelog. Production CLI, формат вывода, approval gate, CLI approval bridge, permission manager и action registry не менялись. Путь подтверждения и повторная проверка точного ID остались прежними.
- Это тестовое исправление для CLI approval UX, а не изменение поведения приложения. **Stage 4 не завершён; Stage 5 остаётся отложенным.** Закоммиченный `config/llm.json` остаётся `enabled: false`; реальная LLM не включена. Production token-ID parity не заявляется на основании Lab-проверки.
- DCO trailer присутствует в COMMIT 7 и добавлен через GitHub API (web-operation), а не локальным `git commit -s`.

## 2026-12-24 — доступность и подтверждение в UI-agnostic runtime

- **COMMIT 1:** `7aac66a688d2cde90ad0b65eab8a0d76ae7d9950`. В парные RU/EN документы добавлен раздел о доступности и подтверждении в UI-agnostic runtime ADR, примечание в руководства доступности и запись о будущих голосовых и тактильных точках входа. Изменения только документальные; реализации поверхностей и approval policy нет.
- GitHub Actions **Tests #818**, реальный Run ID **`51524047684`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51524047684), проверил точный COMMIT 1 HEAD `7aac66a688d2cde90ad0b65eab8a0d76ae7d9950` — **успешно**.
- Windows / Node.js 22: **702/702 теста, 0 ошибок, 0 пропусков**; Lab token-ID parity **343/343**; Windows target-volume storage check пройден.
- Ubuntu / Node.js 22: **702/702 теста, 0 ошибок, 0 пропусков**; Lab token-ID parity **343/343**; Windows-only target-volume storage check пропущен как платформенно-специфичный шаг.
- Тест документации #105 прошёл на Windows и Ubuntu. Информационная диагностика native compatibility-regex на обеих платформах: **308 exact cases, 35 mismatches**; шаг informational с `continue-on-error`, workflow успешно завершился.
- Раздел фиксирует требования к точному подтверждаемому предложению, риски голосового ввода, будущие тактильные поверхности, Брайль и планируемую мобильную поверхность Android. Голосовое подтверждение, тактильные поверхности, Брайль, Android surface, iOS support, GUI и approval policy не реализованы. Аудит точных аргументов указан как требование будущего потока, а не как существующая гарантия.
- Содержание UI-agnostic runtime ADR зафиксировано без реализации. Actor/context остаётся структурной меткой, а не аутентификацией. **Stage 4 не завершён; Stage 5 остаётся deferred.** Закоммиченный `config/llm.json` остаётся `enabled: false`; production token-ID parity не доказана, универсальная prompt parity не заявляется. Child-facing mode не объявляется безопасным для самостоятельного использования.
- DCO trailer присутствует в COMMIT 1 и добавлен через GitHub API (web-operation), а не локальным `git commit -s`.

### 2026-12-24 — исправлено преобладание русского языка в манифесте, COMMIT 5

- **COMMIT 5:** `feee5afc12aceefbdc3133c6e559199f5574da33`. Исправлено языковое преобладание в русскоязычном манифесте контрольных точек: кириллических букв теперь больше, чем латинских, согласно проверке `documentation-bilingual.test.js`. Изменялись только формулировки на русском языке и парные записи changelog; английский манифест не менялся. Технические идентификаторы, числа, перечни коммитов, результаты CI и выводы сохранены.
- GitHub Actions **Tests #816**, реальный Run ID **`51522561804`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51522561804), проверил точный COMMIT 5 HEAD `feee5afc12aceefbdc3133c6e559199f5574da33` — **успешно**.
- Windows / Node.js 22: **702/702 теста, 0 ошибок, 0 пропусков**; Lab token-ID parity **343/343**; Windows target-volume storage check прошёл.
- Ubuntu / Node.js 22: **702/702 теста, 0 ошибок, 0 пропусков**; Lab token-ID parity **343/343**; Windows-only target-volume storage check пропущен как платформенно-специфичный шаг.
- Информационная диагностика native compatibility-regex на обеих платформах: **308 exact cases, 35 mismatches**; шаг informational с `continue-on-error`, workflow успешно завершился. Это не production token-ID parity.
- Это corrective только для языкового преобладания RU-манифеста. Содержание UI-agnostic runtime ADR не менялось; реализация не добавлялась. **Stage 4 не завершён; Stage 5 остаётся deferred.** Закоммиченный `config/llm.json` остаётся `enabled: false`; production token-ID parity не доказана, универсальная prompt parity не заявляется.
- DCO trailer присутствует в COMMIT 5 и добавлен через GitHub API (web-operation), а не локальным `git commit -s`.

### 2026-12-24 — исправление: относительные ссылки UI-agnostic runtime ADR исправлены

- **COMMIT 3 (corrective):** `ab5f17a0821a07962ad87a0090385cb79649e11f`. Исправлены только две относительные ссылки на документы доступности в RU/EN UI-agnostic runtime ADR; добавлены парные changelog-записи. Содержание ADR и технические решения не менялись.
- Перед исправлением фактические каталоги `docs/Ru/Guides/` и `docs/En/Guides/` были перечислены через GitHub Contents API и проверены рекурсивным деревом репозитория. Корректные ссылки из `docs/{Ru,En}/Technical/Architecture/`: `../../Guides/Ru_ACCESSIBILITY_AND_ASSISTIVE_USE.md` и `../../Guides/En_ACCESSIBILITY_AND_ASSISTIVE_USE.md`. Все локальные Markdown-ссылки в обоих ADR проверены: **4/4 разрешаются**.
- GitHub Actions **проверка #814**, реальный Run ID **`51521266416`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51521266416), проверил точный COMMIT 3 HEAD `ab5f17a0821a07962ad87a0090385cb79649e11f` — **успешно**.
- Windows / Node.js 22: **702/702 теста, 0 ошибок, 0 пропусков**; Lab token-ID parity **343/343**; Windows target-volume storage replacement прошёл.
- Ubuntu / Node.js 22: **702/702 теста, 0 ошибок, 0 пропусков**; Lab token-ID parity **343/343**; Windows-only target-volume storage replacement пропущен как платформенно-специфичный шаг.
- Информационная диагностика native compatibility-regex на обеих платформах: **308 точных случаев, 35 несовпадений**; шаг носит информационный характер с `continue-on-error`, проверка завершилась успешно. Это не production token-ID parity.
- Это исправление ссылок; содержимое UI-agnostic runtime ADR не менялось. Реализация не добавлялась. **Stage 4 не завершён; Stage 5 остаётся отложенным.** Закоммиченный `config/llm.json` остаётся `enabled: false`; production token-ID parity не доказана, универсальная prompt parity не заявляется.
- DCO trailer присутствует в COMMIT 3 и добавлен через GitHub API (web-operation), а не локальным `git commit -s`.

### 2026-12-24 — решение о границе доверия для local loopback зафиксировано

- **COMMIT 1:** `c6dbf55d565d2692865cb5b82101f88623c006be`. Обновлены парные trust-boundary ADR и entry-point inventory, roadmap и changelog. Только документация; реализация не добавлялась.
- GitHub Actions **Tests #811**, реальный Run ID **`51512556268`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51512556268), проверил точный COMMIT 1 HEAD `c6dbf55d565d2692865cb5b82101f88623c006be` — **успешно**.
- Windows / Node.js 22: **702/702 теста, 0 ошибок, 0 пропусков**; Lab token-ID parity **343/343**; Windows target-volume storage replacement прошёл.
- Ubuntu / Node.js 22: **702/702 теста, 0 ошибок, 0 пропусков**; Lab token-ID parity **343/343**; Windows-only target-volume storage replacement пропущен как платформенно-специфичный шаг.
- Информационная native compatibility-regex диагностика на обеих платформах: **308 exact cases, 35 mismatches**. Шаг настроен с `continue-on-error: true`; оба job и workflow завершились успешно. Этот результат не является production token-ID parity.
- Решение: для локального однопользовательского Ollama loopback на `127.0.0.1` с CLI-подтверждением достаточно структурной actor-метки, явного подтверждения и гарантий approval gate. Actor остаётся меткой, а не аутентификацией; OS-level authentication отложена до remote/multi-user сценариев. Будущий GUI использует ту же модель, что CLI. GUI и plugin/service entry points остаются future/gap и не реализованы.
- Реализация не добавлялась. **Stage 4 не завершён; Stage 5 остаётся deferred и не завершён.** Закоммиченный `config/llm.json` остаётся `enabled: false`; production token-ID parity не доказана, универсальная prompt parity не заявляется.
- DCO trailer присутствует в COMMIT 1 и добавлен через GitHub API (web-operation), а не локальным `git commit -s`.

### 2026-12-24 — записан ADR по проектированию многозадачного планировщика Stage 5

- **COMMIT 1:** `8c17f15cbefa378c54ac5f3e3dfc1da47a641e90`. Добавлены парные ADR с проектным решением по планировщику, обновлена двуязычная дорожная карта, а статус Stage 7 согласован с результатами контролируемой локальной проверки адаптера Ollama. Только документация; реализация Stage 5 по-прежнему отложена, Stage 5 не завершён.
- Точный HEAD проверен GitHub Actions **Tests #809**, реальный Run ID **`51510139437`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51510139437): проверен HEAD COMMIT 1 `8c17f15cbefa378c54ac5f3e3dfc1da47a641e90` — **успешно**.
- Windows / Node.js 22: **702/702 теста, 0 ошибок, 0 пропусков**; Lab token-ID parity **343/343**; проверка замены хранилища на целевом томе Windows пройдена.
- Ubuntu / Node.js 22: **702/702 теста, 0 ошибок, 0 пропусков**; Lab token-ID parity **343/343**; проверка замены хранилища на целевом томе Windows пропущена как специфичная для этой платформы.
- Нативная диагностика compatibility-regex сообщила **308 точных случаев и 35 несовпадений** на каждой платформе. Её код завершения был 1, но шаг носит информационный характер и настроен с `continue-on-error: true`; обе задачи и workflow завершились успешно.
- ADR и дорожная карта явно сохраняют границу проектного решения: планировщик, параллельное исполнение, multi-agent orchestration, auto-retry и предварительный просмотр плана в GUI не реализованы. Закоммиченный `config/llm.json` остаётся `enabled: false`; production token-ID parity не доказана, универсальная prompt parity не заявляется.
- DCO trailer присутствует в COMMIT 1. Он добавлен через GitHub API (веб-операция), а не локальной командой `git commit -s`.

### 2026-12-24 — записаны результаты контролируемой проверки адаптера Ollama на Stage 7

- **COMMIT 1:** `e20307871944fcf54a87e21977d243dde3562d64`. Добавлены парные RU/EN результаты измеренной проверки и обновлены парные отчёты готовности LLM и подготовительные changelog. Только документация.
- Пользователь выполнил контролируемую локальную проверку адаптера приложения в Windows на предыдущем HEAD `2986ec4ced73786f234501dc51914806162cc182`, используя Ollama **0.32.6**, модель `ministral-3:3b` и неизменённый `num_ctx=4096`. Включённые профили находились вне репозитория. Проверка охватывала запуск CLI, обычный диалог с моделью, подготовленное read-only предложение `memory.recall`, явное подтверждение, отклонение read-only предложения, хеши файлов памяти, timeout (`timeoutMs=1`) и корректное завершение.
- В записи о результатах сохранены ограничения: для обычного диалога нет точного сравнения хешей памяти до и после; попытка запроса на запись не создала предложения, поэтому отклонение write-действия не проверялось; Ctrl+C в CLI не отменяет активный запрос через AbortSignal; отмена HTTP-запроса на стороне провайдера не доказана; удалённый провайдер и GUI-подтверждение не проверялись. Production token-ID parity и универсальная prompt parity не заявляются. Lab token-ID parity — отдельный результат **343/343**.
- Первоначальный запуск профиля timeout завершился ошибкой из-за UTF-8 BOM, добавленного PowerShell. Повторная запись временного JSON в UTF-8 без BOM позволила загрузить профиль и успешно выполнить проверку timeout. Закоммиченный `config/llm.json` остаётся `enabled: false`, `defaultProvider: "mock"` и `providers.ollama.enabled: false`.
- Точный HEAD проверен GitHub Actions **Tests #806**, реальный Run ID **`51506061956`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51506061956): проверен HEAD COMMIT 1 `e20307871944fcf54a87e21977d243dde3562d64` — **успешно**.
- Windows / Node.js 22: **702/702 теста, 0 ошибок, 0 пропусков**; Lab token-ID parity **343/343**; проверка замены хранилища на целевом томе Windows пройдена.
- Ubuntu / Node.js 22: **702/702 теста, 0 ошибок, 0 пропусков**; Lab token-ID parity **343/343**; проверка замены хранилища на целевом томе Windows пропущена как специфичная для этой платформы.
- Нативная диагностика compatibility-regex сообщила **35 несовпадений** на каждой платформе (**308 точных случаев**). Её шаг информационный и настроен с `continue-on-error: true`; обе задачи и workflow завершились успешно.
- Производственный код, тесты, конфигурация, tokenizer assets, разрешения, схема памяти, настройки Ollama, `num_ctx` и workflow не менялись. Рабочая модель была включена только через временные профили вне репозитория; закоммиченная конфигурация реальной LLM остаётся выключенной.
- **COMMIT 2 (этот коммит):** изменены только парные RU/EN манифесты контрольных точек, чтобы записать COMMIT 1, CI #806 для точного HEAD и его результаты.
- DCO trailers для COMMIT 1 и COMMIT 2 добавлены через веб-операции GitHub API, а не локальными командами `git commit -s`.

### 2026-12-24 — план smoke test адаптера Ollama Stage 7, COMMIT 1 CI

- **COMMIT 1:** `58d571eabc4286d5dfc05847dbd1a7646adce4b1`. Добавлены парные RU/EN план проверки пути приложения и инструкции запуска в PowerShell; обновлены парные RU/EN changelog. Только документация.
- План охватывает обычный диалог, одно read-only предложение `memory.recall` с явным подтверждением, отклонение предложения, запрет исполнения без подтверждения и timeout. В нём определены предварительные условия, критерии успеха/неуспеха, сбор доказательств и шаги отката. Живая проверка ещё **не выполнялась**; этот коммит не фиксирует результатов реального запуска.
- Временный профиль Ollama должен создаваться вне репозитория и передаваться через `--llm-config`. На этом HEAD проверено, что закоммиченный `config/llm.json` остаётся `enabled: false`, `defaultProvider: "mock"` и `providers.ollama.enabled: false`.
- В плане отмечено ограничение CLI: Ctrl+C закрывает readline, но не прерывает активный запрос через AbortSignal. Timeout включён в план проверки; поддержка отмены запроса со стороны CLI не заявляется. `num_ctx=4096` и настройки Ollama не должны изменяться.
- Точный HEAD проверен GitHub Actions **Tests #804**, реальный Run ID **`51491596923`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51491596923): проверен HEAD COMMIT 1 `58d571eabc4286d5dfc05847dbd1a7646adce4b1` — **успешно**.
- Windows / Node.js 22: **702/702 теста, 0 ошибок, 0 пропусков**; Lab token-ID parity **343/343**; проверка замены хранилища на целевом томе Windows пройдена.
- Ubuntu / Node.js 22: **702/702 теста, 0 ошибок, 0 пропусков**; Lab token-ID parity **343/343**; проверка замены хранилища на целевом томе Windows пропущена как специфичная для этой платформы.
- Нативная диагностика compatibility-regex сообщила **35 несовпадений** на каждой платформе (**308 точных случаев**). Её шаг информационный и настроен с `continue-on-error: true`; обе задачи и workflow завершились успешно.
- Результат **343/343** относится к Lab-диагностике token-ID, а не к production token-ID parity. Четыре известных fixture для production prompt count — ограниченные свидетельства; универсальная prompt parity не заявляется.
- Производственный код, tokenizer, разрешения, схема памяти, `config/llm.json`, настройки Ollama, `num_ctx` и workflow не менялись. Включённый временный профиль не добавлялся в Git.
- **COMMIT 2 (этот коммит):** изменены только парные RU/EN манифесты контрольных точек, чтобы записать COMMIT 1, CI #804 для точного HEAD и его результаты.
- DCO trailers для COMMIT 1 и COMMIT 2 добавлены через веб-операции GitHub API, а не локальными командами `git commit -s`.

### 2026-12-23 — лабораторное сравнение pre-tokenization spans поэлементно, CI для COMMIT 1

- **COMMIT 1:** `46654e6fb4b374695fb1c8b054c924ff2420468f`. Изменены только `Tokenizer_Lab/experiment_span_diff.cjs` и парные RU/EN changelog. Скрипт сравнивает по индексам пять списков fixture spans, полученных композицией экспортированных production helpers и путём Lab compatibility-pattern + category-collapse. Он выводит длины списков, первый различающийся индекс и текст предыдущего, текущего и следующего spans; идентичные списки явно отмечаются.
- Диагностические spans со стороны production составляются из экспортированных `splitPreservingMatches()` и `splitGpt2Custom()`, а также regex-стадий, сверенных с исходным кодом. Публичного production API для spans всего pipeline нет; эти результаты нельзя описывать как прямые production spans. Spans Lab — диагностический вывод, а не production spans или token IDs.
- Пользователь **ещё не запускал** скрипт span-diff локально. Новые значения span-diff и конкретное различающееся правило не записываются. Причина body count delta подтверждена на уровне pre-tokenization для ранее измеренных фрагментов, но конкретное правило/сегмент пока не локализованы. Ожидается локальный вывод пользователя.
- Точный HEAD проверен GitHub Actions **Tests #798**, реальный Run ID **`51407557601`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51407557601): проверен HEAD COMMIT 1 `46654e6fb4b374695fb1c8b054c924ff2420468f` — **успешно**.
- Windows / Node.js 22: **700/700 тестов, 0 ошибок, 0 пропусков**; token-ID parity **343/343**; проверка замены хранилища на целевом томе Windows пройдена.
- Ubuntu / Node.js 22: **700/700 тестов, 0 ошибок, 0 пропусков**; token-ID parity **343/343**; проверка замены хранилища на целевом томе Windows пропущена как специфичная для этой платформы.
- Нативная диагностика compatibility-regex сообщила **35 несовпадений** на каждой платформе. Она информационная и настроена с `continue-on-error: true`; обе задачи и workflow завершились успешно. Сам скрипт span-diff — локальная диагностика пользователя, он не запускался в этом CI.
- Pre-tokenization остаётся подтверждённой причиной body delta в проверенных фрагментах; merge priority и whole-fragment lookup были исключены как самостоятельные объяснения предыдущими измеренными экспериментами. Конкретное различающееся правило pre-tokenization пока неизвестно.
- Производственный tokenizer, prompt counter, prompt assembly, workflow и поведение runtime не менялись. Исправление не применялось; для него требуется отдельное явное согласование. Задача production prompt counter остаётся открытой. Отсутствующий terminal LF остаётся отдельным известным фактором полного prompt. Проверено, что `config/llm.json` остаётся `enabled: false`; настройки Ollama и `num_ctx` не менялись.
- **COMMIT 2 (этот коммит):** изменены только парные RU/EN манифесты контрольных точек, чтобы записать COMMIT 1, CI #798 для точного HEAD и его результаты.
- DCO trailer для COMMIT 1 и этого COMMIT 2 добавлен через веб-операции GitHub API, а не локальной командой `git commit -s`.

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

#### 2026-12-23 — исправление отображаемой подписи диагностики, COMMIT 3

- Точный HEAD: `77e836a1784e94325abf8b16b7a4f4f9aa3d5eb7`. GitHub Actions [Tests #778](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51371519559), Run ID `51371519559`, успешно завершился именно на этом HEAD.
- Windows / Node.js 22: **700/700 пройдено, 0 ошибок, 0 пропусков**; диагностическое совпадение token-ID — **343/343**; проверка замены файлов на целевом томе Windows прошла.
- Ubuntu / Node.js 22: **700/700 пройдено, 0 ошибок, 0 пропусков**; диагностическое совпадение token-ID — **343/343**; проверка замены файлов только для Windows пропущена как платформенная.
- Диагностика native compatibility-regex вернула код завершения 1 на обеих платформах. Её шаг явно настроен как `continue-on-error: true`; обе задачи и весь workflow завершились успешно. Этот информационный результат не является блокирующим сбоем тестов.
- COMMIT 3 меняет только отображаемую подпись обрамления шаблона в диагностике: теперь завершающий LF обозначен как байт `0x0A`. Формирование prompt, его байты, массивы token-ID, production/lab-подсчёты и логика сравнения не менялись. Сама локальная диагностика в CI не запускалась.
- Расхождение production prompt-counter +2/+7 остаётся открытым и не локализованным. Lab ID — проверочный заместитель, а не production token ID и не доказательство совпадения production. `config/llm.json` по-прежнему содержит `enabled: false`. Production tokenizer и workflow не менялись. DCO trailer добавлен через веб-операцию GitHub API, а не локальный `git commit -s`.

#### 2026-12-23 — диагностический анализ расхождения production prompt, COMMIT 1

- Точный HEAD: `42317121b03801b3ee757988da1e5052d584a153`. GitHub Actions [Tests #776](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51368079883), Run ID `51368079883`, успешно завершился именно на этом HEAD.
- Windows / Node.js 22: **700/700 пройдено, 0 ошибок, 0 пропусков**; диагностическое совпадение token-ID — **343/343**; проверка замены файлов на целевом томе Windows прошла.
- Ubuntu / Node.js 22: **700/700 пройдено, 0 ошибок, 0 пропусков**; диагностическое совпадение token-ID — **343/343**; проверка замены файлов только для Windows пропущена как платформенная.
- Диагностика native compatibility-regex вернула код завершения 1 на обеих платформах. Её шаг явно настроен как `continue-on-error: true`; обе задачи и весь workflow завершились успешно. Этот информационный результат не является блокирующим сбоем тестов.
- Новая диагностика production prompt предназначена только для локального запуска и в CI не выполнялась. Существующий шаг проверки синтаксиса workflow не включает этот новый файл; workflow не менялся. Локальная проверка синтаксиса `py_compile` успешно прошла под Python 3.13.5; пользователь также может выполнить её в своей среде Python 3.11.
- Расхождение production prompt-counter остаётся открытым: наблюдаемые +2 для длинного System и +7 для многострочного User не локализованы и этим коммитом не исправлены. Lab token ID — проверенный заместитель для тестовых фикстур runner, а не production token ID и не доказательство полного совпадения production. Production Tekken по-прежнему предоставляет только подсчёт.
- `config/llm.json` по-прежнему содержит `enabled: false`. Production tokenizer, runtime-логика, workflow и настройки модели не менялись. DCO trailer добавлен через веб-операцию GitHub API, а не локальный `git commit -s`.

#### 2026-12-23 — повышение устойчивости Stage 4, COMMIT 1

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

### 2026-12-23 — сверка документации Stage 4 (COMMIT 1)

- COMMIT 1: `2cb59ae5a32c3967c19c9a8de675f7d5d6b04db9` (родитель `869ca613b1d06e101c02c04cdb180c4e43b8caf6`); опубликован непосредственно в `main`. Изменены только девять документов: RU/EN Project Status, Changelog Prep, Repository File Index, CONTRIBUTOR_DCO и корневой `PROJECT_ROADMAP.md`.
- Точный CI: GitHub Actions **Tests #772**, фактический Run ID **`51351045011`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51351045011), HEAD `2cb59ae5a32c3967c19c9a8de675f7d5d6b04db9` — **успешно**.
- Windows: **700/700**, 0 ошибок, 0 пропусков; совпадение token-ID **343/343**; проверка замены файлов в Windows прошла; диагностика C++ std::regex завершила информационный шаг.
- Ubuntu: **700/700**, 0 ошибок, 0 пропусков; совпадение token-ID **343/343**; проверка замены файлов только для Windows пропущена как платформенная; диагностика C++ std::regex завершила информационный шаг.
- COMMIT 1 затронул только документацию. Исходный код, тесты, конфигурация, tokenizer, approval gate, permission manager, registries и файлы workflow не менялись. Локальный `npm test` в рамках удалённой операции не запускался.
- DCO `Signed-off-by` добавлен в сообщение коммита через веб-операцию GitHub API; это не локальная команда `git commit -s`.

### 2026-12-23 — сверка PROJECT_STATUS (COMMIT 1)

- COMMIT 1: `bc534d99665219de6e396e2f90c5f9f06de2b665` (родитель `77c4a435a442bebb17a4251770cb2edad907edd0`); коммит опубликован непосредственно в `main`. Изменены ровно четыре документа: RU/EN Project Status и RU/EN Changelog Prep.
- Точный CI: GitHub Actions **Tests #774**, фактический Run ID **`51360340686`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51360340686), HEAD `bc534d99665219de6e396e2f90c5f9f06de2b665` — **успешно**.
- Windows: **700/700**, 0 ошибок, 0 пропусков; совпадение token-ID **343/343**; замена файлов в Windows прошла успешно.
- Ubuntu: **700/700**, 0 ошибок, 0 пропусков; совпадение token-ID **343/343**; шаг замены файлов только для Windows пропущен как платформенный.
- Сравнение C++ std::regex носит информационный характер и настроено с `continue-on-error`; процесс вернул код завершения 1 на обеих платформах, при этом шаг и обе задачи завершились успешно. Эта диагностика не представлена как пройденная проверка совпадения.
- COMMIT 1 изменил только документацию. Файлы `src/**`, `testes/**`, `config/**`, `.github/workflows/*`, runtime-логика и tokenizer не менялись. Локальный `npm test` в ходе удалённой операции GitHub API не запускался.
- DCO trailer `Signed-off-by` добавлен в сообщение коммита через веб-операцию GitHub API; это не локальная команда `git commit -s`.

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

### 2026-12-23 — контрольная точка анализа production spans (COMMIT 2)

- **COMMIT 2 (этот коммит):** изменены только RU/EN checkpoint manifests; он фиксирует COMMIT 1, точный CI run и то, что причина расхождения пока не установлена.
- DCO trailer этого коммита добавлен через GitHub API web-operation, не локальный `git commit -s`.

### 2026-12-23 — публикация лабораторного эксперимента приоритета BPE (COMMIT 1)

- **COMMIT 1:** `811c85e78b9e8d5c65155f3268e19aeb110a5ee1`, родитель `9c9a330a6304faed587c6f3fd860e1094482ced6`; опубликован непосредственно в `main`. Изменено ровно пять файлов: новый `Tokenizer_Lab/experiment_bpe_priority.cjs`, парные RU/EN журналы калибровки и парные RU/EN журналы изменений.
- Точный CI: GitHub Actions **Tests #787**, фактический Run ID **`51391864551`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51391864551), точный HEAD `811c85e78b9e8d5c65155f3268e19aeb110a5ee1` — **успешно**.
- Windows / Node.js 22: **700/700 тестов, 0 ошибок, 0 пропусков**; исходное совпадение Tekken token-ID **343/343**; проверка замены файлов на целевом томе Windows прошла.
- Ubuntu / Node.js 22: **700/700 тестов, 0 ошибок, 0 пропусков**; исходное совпадение Tekken token-ID **343/343**; проверка замены файлов только для Windows пропущена как платформенная.
- Диагностика native compatibility-regex вернула код завершения 1 на обеих платформах. Для её шага задано `continue-on-error: true`; результат остаётся информационным и не привёл к сбою ни одной задачи.
- Новый скрипт только для Tokenizer Lab не запускался в CI и пока не запускался локально. Он сравнивает приоритеты `merge-index` и `vocab-rank` на одинаковых фрагментах Lab после pre-tokenization, сохраняя одинаковыми whole-fragment lookup и набор допустимых пар слияния. **Численные результаты эксперимента не записаны; вывод не установлен.** Его вывод не является production spans или production token ID.
- Production tokenizer, runtime, конфигурация, workflow и настройки Ollama не менялись. На этом HEAD проверено, что `config/llm.json` остаётся с `enabled: false`. Расхождение prompt-counter +2/+7 остаётся открытым до локального эксперимента пользователя.
- DCO trailer для COMMIT 1 добавлен через веб-операцию GitHub API, а не локальную команду `git commit -s`.

### 2026-12-23 — контрольная точка публикации корректирующего эксперимента whole-fragment lookup (COMMIT 1 → исправление → манифест)

- **Первоначальный COMMIT 1:** `f541826191addfa20c7fe653a42c4b34b1058ed5`; опубликован непосредственно в `main`. Он добавил лабораторный эксперимент whole-fragment lookup и зафиксировал ранее полученный пользователем отрицательный результат эксперимента приоритета слияния. GitHub Actions **Tests #789**, Run ID **`51394142898`**, точный HEAD `f541826191addfa20c7fe653a42c4b34b1058ed5` — **успешно**: Windows **700/700**, 0 ошибок, 0 пропусков; Ubuntu **700/700**, 0 ошибок, 0 пропусков; исходное совпадение Tekken token-ID **343/343** на обеих платформах. Проверка замены файлов в Windows прошла; проверка только для Windows в Ubuntu пропущена.
- **Корректирующий COMMIT 3:** `32936efc9e362d6b3debc14ed675fb41c5cfd12c`, родитель `f541826191addfa20c7fe653a42c4b34b1058ed5`. Изменены ровно три файла: скрипт эксперимента Lab и парные RU/EN журналы изменений. Исправлены только экранированные строковые литералы перевода строки; фикстуры длинного System и многострочного User сверены с `diagnose_prompt_parity.py`, а извлечение первой строки теперь разделяет текст по LF. Логика эксперимента, режимы, приоритет merge-index, подсчёты и production-код не менялись.
- Точный CI корректирующего COMMIT 3: GitHub Actions **Tests #790**, фактический Run ID **`51395377155`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51395377155), точный HEAD `32936efc9e362d6b3debc14ed675fb41c5cfd12c` — **успешно**. Windows: **700/700**, 0 ошибок, 0 пропусков; совпадение token-ID **343/343**; проверка замены файлов в Windows прошла. Ubuntu: **700/700**, 0 ошибок, 0 пропусков; совпадение token-ID **343/343**; проверка только для Windows пропущена. Диагностика native compatibility-regex информационная и настроена с `continue-on-error: true`.
- Запланированная последовательность из двух коммитов расширена до трёх: первоначальная публикация `f541826`, отдельное исправление строковых литералов `32936ef`, затем этот коммит только с обновлением манифеста. Отклонение также отражено в парных RU/EN журналах изменений. История не переписывалась, принудительная отправка не применялась.
- Ранее выполненный пользователем эксперимент приоритета BPE остаётся зафиксированным как ограниченный отрицательный результат: delta 0 на всех пяти проверенных фрагментах Lab; один только источник приоритета слияния не объяснил расхождение на этих фрагментах. Скрипт эксперимента whole-fragment lookup теперь исправлен, но всё ещё **ожидает локального запуска пользователем**. Численные результаты этого эксперимента не записывались; CI его не запускает. Доказанная причина пока не установлена.
- Production tokenizer, runtime, тесты, workflow, конфигурация и настройки Ollama не менялись. `config/llm.json` по-прежнему содержит `enabled: false`.
- DCO trailers для первоначальной публикации, корректирующего COMMIT 3 и этого коммита манифеста добавлены через веб-операции GitHub API, а не локальные операции `git commit -s` и не криптографические подписи коммитов.

### 2026-12-23 — исправление языкового доминирования в манифесте контрольных точек (COMMIT 5 → COMMIT 6)

- **Корректирующий COMMIT 5:** `5e450eba9db4b090b89fe6677cac8bf4cd0cc87f`, опубликован непосредственно в `main`. Изменены только русский манифест контрольных точек и парные журналы изменений. Исправлено языковое оформление русского текста для прохождения проверки доминирования кириллицы; техническое содержание, числа, хеши, перечни коммитов, результаты CI и выводы не менялись.
- Точный CI COMMIT 5: GitHub Actions **Tests #792**, фактический Run ID **`51396988789`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51396988789), точный HEAD `5e450eba9db4b090b89fe6677cac8bf4cd0cc87f` — **успешно**.
- Windows / Node.js 22: **700/700 тестов, 0 ошибок, 0 пропусков**; совпадение Tekken token-ID **343/343**; проверка замены файлов на целевом томе Windows прошла.
- Ubuntu / Node.js 22: **700/700 тестов, 0 ошибок, 0 пропусков**; совпадение Tekken token-ID **343/343**; проверка замены файлов только для Windows пропущена как платформенная.
- Диагностика native compatibility-regex вернула код завершения 1 на обеих платформах. Шаг настроен с `continue-on-error: true`; это информационный результат, и обе задачи вместе со всем workflow завершились успешно.
- Проверка языкового доминирования теперь проходит: в RU-манифесте кириллических букв больше, чем латинских; EN-манифест не менялся и проходит проверку доминирования латиницы.
- **COMMIT 6 (этот коммит):** изменены только парные RU/EN checkpoint manifests, чтобы зафиксировать COMMIT 5, точный CI run и результаты обеих платформ. Это обновление манифеста после исправления языкового доминирования.
- Эксперимент Lab-only whole-fragment lookup по-прежнему **ожидает локального запуска пользователем**. Численные результаты не записаны; CI его не запускает. Причина расхождения production prompt-counter +2/+7 не установлена.
- Производственный tokenizer, runtime, тесты, workflow и конфигурация не менялись. `config/llm.json` остаётся с `enabled: false`.
- DCO trailer для COMMIT 5 и COMMIT 6 добавлен через веб-операцию GitHub API, а не локальную команду `git commit -s`.

### 2026-12-23 — контрольная точка лабораторного сравнения pre-tokenization (COMMIT 1)

- **COMMIT 1:** `2dd86e0cccdf4fb96ff0e9db18f3406cdff43e3f`, опубликован непосредственно в `main`. Изменены ровно пять файлов: новый Lab-скрипт `Tokenizer_Lab/experiment_pretokenization_compare.cjs`, парные RU/EN calibration logs и парные RU/EN changelogs.
- Зафиксирован пользовательский отрицательный результат whole-fragment lookup: delta 0 на пяти фрагментах (188/188, 10/10, 13/13, 94/94, 162/162). Ранее измеренный merge-priority experiment также дал delta 0 на тех же пяти фрагментах. Эти два фактора не объясняют наблюдения как самостоятельные причины в условиях проведённых экспериментов; универсального вывода для всех входов нет.
- Проверены production exports: `splitPreservingMatches` и `splitGpt2Custom` возвращают массивы частей, но готового публичного метода полного pipeline spans нет. Новый режим использует реальные экспортированные helpers с regex-стадиями, сверенными с приватными литералами исходника; это композиция helpers, не вызов публичного full-pipeline spans API. Все BPE counts для этих spans рассчитывает Lab.
- Добавленный pre-tokenization experiment печатает production `countText()`, production-helper composition + Lab BPE и три Lab-only варианта: исходный Tekken pattern без collapse, compatibility pattern без collapse и compatibility pattern с category collapse. Для каждого режима выводятся count, число spans и delta относительно production count. Скрипт ожидает локального запуска; новых чисел эксперимента в документации нет.
- Точный CI COMMIT 1: GitHub Actions **Tests #794**, фактический Run ID **`51401360494`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51401360494), точный HEAD `2dd86e0cccdf4fb96ff0e9db18f3406cdff43e3f` — **успешно**.
- Windows / Node.js 22: **700/700 тестов, 0 ошибок, 0 пропусков**; token-ID parity **343/343**; Windows target-volume storage replacement прошёл.
- Ubuntu / Node.js 22: **700/700 тестов, 0 ошибок, 0 пропусков**; token-ID parity **343/343**; Windows-only storage replacement пропущен как платформенный.
- Диагностика native compatibility-regex сообщила **35 mismatches** на Windows и Ubuntu. Её шаг настроен как informational с `continue-on-error: true`; обе задачи и весь workflow завершились успешно. Этот результат не является отказом основного CI.
- Pre-tokenization остаётся кандидатом на объяснение production delta +2/+7, а не доказанной причиной. Эксперимент не вызывает Ollama, не выполняет generation и не меняет `num_ctx`. Production-код, тесты, workflow и конфигурация не изменялись; `config/llm.json` остаётся `enabled: false`.
- **COMMIT 2 (этот коммит):** изменены только парные RU/EN checkpoint manifests, чтобы зафиксировать COMMIT 1, exact-head CI #794 и его результаты. Локальный запуск нового эксперимента по-прежнему ожидается; никакие его числа не записывались.
- DCO trailer для COMMIT 1 и COMMIT 2 добавлены через веб-операции GitHub API, а не локальные команды `git commit -s`.

### 2026-12-23 — фиксация измеренного pre-tokenization результата и CI COMMIT 1

- **COMMIT 1:** `265c85c18f12223dcfd94cb26171a07e7b83ffa5` — документационное обновление четырёх парных RU/EN файлов: журналов калибровки и changelog. Записаны результаты локального сравнения pre-tokenization: production `countText()` и композиция экспортированных production helpers + Lab BPE совпали на пяти body fragments (191, 10, 14, 101, 164; delta 0); три Lab-варианта дали 188, 10, 13, 94, 162 (delta −3, 0, −1, −7, −2).
- В рамках этих пяти фрагментов pre-tokenization подтверждён как причина body delta. Merge-priority и whole-fragment lookup с delta 0 исключены как самостоятельные объяснения в проверенных условиях. Композиция helpers не является публичным production spans API; Lab spans и counts не являются production token IDs.
- Отсутствующий terminal LF в production prompt assembly остаётся отдельным фактором −1 на полном prompt. Различие 165/164 для первой строки long System записано как наблюдение возможной границы chunk; в текущем запуске измерено 164.
- Точный GitHub Actions **Tests #796**, фактический Run ID **`51404069812`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51404069812), проверил точный HEAD COMMIT 1 `265c85c18f12223dcfd94cb26171a07e7b83ffa5` — **success**.
- Windows / Node.js 22: **700/700 тестов, 0 ошибок, 0 пропусков**; token-ID parity **343/343**; проверка замены memory storage на целевом Windows volume прошла.
- Ubuntu / Node.js 22: **700/700 тестов, 0 ошибок, 0 пропусков**; token-ID parity **343/343**; Windows-only storage replacement check пропущен как платформенный.
- Native compatibility-regex diagnostic сообщил **35 mismatches** на каждой платформе. Шаг информационный и настроен с `continue-on-error: true`; обе задачи и workflow завершились успешно.
- Production tokenizer и prompt counter не менялись. Исправление не применялось и ожидает отдельного явного согласования; production prompt counter остаётся открытым. `config/llm.json` остаётся `enabled: false`; настройки Ollama и `num_ctx` не менялись.
- **COMMIT 2 (этот коммит):** изменены только парные RU/EN checkpoint manifests, чтобы зафиксировать COMMIT 1 и его точный CI #796 / Run ID / результаты.
- DCO trailer добавлен через веб-операцию GitHub API, а не локальную команду `git commit -s`.

## 2026-12-23 — измеренный span-diff: локализовано различие pre-tokenization (COMMIT 1 checkpoint)

- **COMMIT 1:** `6918f3c6381814f9461336fed6aef9950491999f`, опубликован непосредственно в `main`. Обновлены только парные журналы калибровки и changelog RU/EN.
- Зафиксированный локальный span-diff: полный long System — production-helper composition **109**, Lab **106**, первый diff **1**; полный multiline System — **9/8**, первый diff **1**; первая строка long System — **92/90**, первый diff **1**; полный multiline User — **61/58**, первый diff **9**; полный long User — **6/6**, последовательности полностью совпадают.
- Конкретное правило локализовано на границах сегментации: production-side composition разделяет пробел + длинное тире (`" —"`) на `" "` и `"—"`, а точку + LF (`".\\n"`) на `"."` и `"\\n"`. Lab compatibility pattern с category collapse сохраняет обе пары вместе. На измеренных фрагментах это объясняет разницу body count **+3** для long System и **+7** для multiline User.
- Методологическое ограничение сохранено: production-side spans — композиция экспортированных production helpers и source-verified private regex stages, а не публичный API полного production pipeline. Lab spans не являются production spans или production token IDs. Предыдущее наблюдение **165/164** для первой строки long System не меняет вывод.
- Точный CI для COMMIT 1: GitHub Actions **Tests #800**, реальный Run ID **`51409349744`**, проверен exact HEAD `6918f3c6381814f9461336fed6aef9950491999f` — **success**.
- Windows / Node.js 22: **700/700 тестов, 0 ошибок, 0 пропусков**; исходная Tekken token-ID parity **343/343**; проверка замены хранилища на целевом томе Windows прошла.
- Ubuntu / Node.js 22: **700/700 тестов, 0 ошибок, 0 пропусков**; исходная Tekken token-ID parity **343/343**; Windows-only проверка замены хранилища пропущена как платформенная.
- Нативная диагностика compatibility-regex сообщила **35 несовпадений** на каждой платформе. Шаг информационный и настроен с `continue-on-error: true`; оба задания и workflow завершились успешно.
- **COMMIT 2 (эта контрольная запись):** изменены только парные RU/EN манифесты. Различие правила pre-tokenization локализовано на измеренных фрагментах; исправление не применялось и ожидает отдельного явно согласованного шага. Production prompt counter остаётся открытым.
- Production tokenizer, prompt counter, runtime, тесты, workflow и конфигурация не изменялись. `config/llm.json` остаётся `enabled: false`; настройки Ollama и `num_ctx` не менялись.
- DCO trailer для COMMIT 1 и COMMIT 2 добавлен через GitHub API web-operation, а не локальными командами `git commit -s`.

## 2026-12-24 — исправление production tokenizer: pre-tokenization и terminal LF (COMMIT 1)

- **COMMIT 1:** \`94a2168fa1d8af79a1caf66b7539b80769804725\`, опубликован напрямую в \`main\`. Изменены ровно шесть файлов: production tokenizer, его production-тесты, парные RU/EN журналы калибровки и парные RU/EN changelog.
- Production \`countText()\` теперь использует закреплённый compatibility pattern Tekken из llama.cpp b10242 с category collapse. Экспортированные helpers \`splitPreservingMatches()\` и \`splitGpt2Custom()\` остаются доступными, но больше не являются production-путём подсчёта. Сборка prompt с явным System добавляет единственный конечный LF, который выдаёт шаблон Ollama. Путь fallback без System по-прежнему fail-closed.
- Регрессионные тесты проверяют равенство с Lab \`countText()\` для фрагментов \`" —"\` и \`".\\n"\`, а также точные production prompt counts **29**, **25**, **204** и **113** для четырёх закреплённых fixture. Оба новых регрессионных теста прошли.
- Точный HEAD проверен GitHub Actions **Tests #802**, реальный Run ID **\`51488412521\`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51488412521): точный HEAD COMMIT 1 \`94a2168fa1d8af79a1caf66b7539b80769804725\` — **успешно**.
- Windows / Node.js 22: **702/702 теста, 0 ошибок, 0 пропусков**; Lab token-ID parity **343/343**; проверка замены хранилища на целевом томе Windows пройдена.
- Ubuntu / Node.js 22: **702/702 теста, 0 ошибок, 0 пропусков**; Lab token-ID parity **343/343**; проверка замены хранилища на целевом томе Windows пропущена как специфичная для этой платформы.
- Нативная диагностика compatibility-regex сообщила **35 несовпадений** на каждой платформе и завершилась с кодом 1. Шаг workflow настроен с \`continue-on-error: true\`; это информационный результат, он не привёл к провалу ни одной задачи или workflow.
- Локальные \`npm ci\` / \`npm test\` не запускались в рамках веб-операции GitHub API. GitHub Actions установил зависимости и выполнил полный набор тестов на обеих платформах. Это свидетельство CI, а не локального запуска на рабочей станции.
- Результат Lab **343/343** по-прежнему относится к token-ID parity кодировщика Lab и не означает, что production предоставляет совпадающие token IDs. Production BPE vocabulary-rank priority и whole-fragment lookup не менялись; ограниченный результат prompt count не устанавливает универсальную parity.
- \`config/llm.json\` остаётся \`enabled: false\`. Файлы \`Tokenizer_Lab/*\`, workflow, настройки Ollama и значения \`num_ctx\` не менялись.
- DCO trailer для COMMIT 1 добавлен через веб-операцию GitHub API, а не локальной командой \`git commit -s\`.

### 2026-12-24 — закрытие hardening Stage 4 в согласованном объёме (COMMIT 1)

- Hardening Stage 4 закрыт в согласованном объёме: зафиксированы решение о границе доверия и inventory точек входа; восемь bypass regression-тестов; CLI/TUI UX подтверждения (нумерованный список, короткий псевдоним по индексу, полный UUID, fail-closed); read-only approval policy, задаваемая человеком, выключенная по умолчанию, ограниченная закрытым allowlist, с audit-записью policy-approved решений и лимитом в восемь последовательных раундов.
- Отложенные пункты, не заявляемые как реализованные: подтверждение в GUI-окне (TUI уже есть; GUI зависит от будущего GUI-компонента); OS-level authentication (до remote/multi-user сценариев); secret vault (до появления credentials/secrets удалённого провайдера); аутентификация plugin/service (до появления соответствующих точек входа).
- Метка actor является структурной меткой аудита/маршрутизации, а не аутентификацией. Решение для будущего GUI использует ту же модель, что и CLI: структурная метка actor плюс явное подтверждение через approval gate.
- Изменения только документационные. Production code, тесты, конфигурация и workflow не изменялись. `config/llm.json` остаётся `enabled: false`; `approvalPolicy.readOnlyAutoApprove` остаётся `enabled: false`, `actions: []`.
- Stage 5 остаётся отложенным; его реализация может рассматриваться только отдельным, явно согласованным шагом. Stage 6/7 не менялись. Lab token-ID parity 343/343 не доказывает production token-ID parity; production token-ID parity не доказана. Универсальная prompt parity не заявляется.

### 2026-12-24 — CI контрольная точка закрытия Stage 4 в согласованном объёме (COMMIT 2)

- **COMMIT 1:** `0155c981eaa15c6daa76597c5c51c439a2155a5b`, опубликован напрямую в `main`; изменены Roadmap, парные checkpoint manifests и парные changelog. **COMMIT 2 (эта запись):** изменены только два checkpoint manifests.
- GitHub Actions **Tests #839**, реальный Run ID **`51571209513`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51571209513), проверил точный COMMIT 1 HEAD — **успешно**.
- Windows / Node.js 22: **717/717 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**, несовпадений **0**; проверка замены хранилища на целевом томе Windows пройдена.
- Ubuntu / Node.js 22: **717/717 тестов, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**, несовпадений **0**. Проверка замены хранилища на целевом томе пропущена как Windows-specific.
- Дополнительная информационная диагностика C++ `std::regex` на обеих платформах: **308 точных случаев, 35 несовпадений**. Шаг имеет `continue-on-error: true` и не влияет на успешный статус CI; это не production token-ID parity.
- Hardening Stage 4 закрыт в согласованном объёме. Отложены и не заявляются как реализованные: GUI window confirmation (TUI реализовано, GUI зависит от будущего компонента); OS-level authentication (remote/multi-user сценарии); secret vault (до remote-provider credentials/secrets); plugin/service authentication (до появления этих точек входа). Метка actor не является аутентификацией.
- Изменения только документационные; production code, тесты, конфигурация и workflow не менялись. `config/llm.json` остаётся `enabled: false`; `approvalPolicy.readOnlyAutoApprove` — `enabled: false`, `actions: []`. Stage 5 остаётся отложенным; Stage 6/7 не менялись.
- Production token-ID parity не доказана; Lab 343/343 не является доказательством production token-ID parity. Универсальная prompt parity не заявляется.
- DCO trailer COMMIT 1 и COMMIT 2 добавлены через веб-операции GitHub API, а не локальные команды `git commit -s`.


### 2026-12-24 — Stage 5 substep 1 Plan representation CI checkpoint

- Проверен точный implementation HEAD: `0d62e59becd4175181809bcf90855f720b53415f` (включает data-only Plan representation, тесты и двуязычную документацию).
- GitHub Actions **Tests #842**, Run ID **`51573211935`**, [результат](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51573211935) — **успешно**, оба job завершились успешно.
- Windows / Node.js 22: **731/731 тест, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**, несовпадений **0**; проверка замены хранилища на Windows пройдена.
- Ubuntu / Node.js 22: **731/731 тест, 0 ошибок, 0 пропусков**; Lab token-ID parity — **343/343**, несовпадений **0**. Windows-specific проверка замены хранилища пропущена.
- Информационная C++ `std::regex` диагностика на обеих платформах: **308 точных случаев, 35 несовпадений**; шаг `continue-on-error: true`, на CI success не влияет и не является production token-ID parity.
- Подэтап 1 реализован и проверен: immutable data-only модель, проверка dependency graph, начальные статусы, topological order и unit tests. Исполнение, preview, approval integration, persistence и resource scheduling не добавлены. Stage 5 остаётся незавершённым; Stage 6/7 не менялись.
- DCO trailer добавлен через GitHub API web operation, а не локальной командой `git commit -s`.


### 2026-12-24 — Stage 5 substep 2 implementation checkpoint

- Added an immutable data-only dry-run preview API and deterministic text formatter in `src/planner/plan-preview.js`.
- Preview displays the dependency order, statuses, proposal action/arguments, and explicitly undeclared side-effect/data/limit/cost metadata.
- Preview does not request approval, execute actions, mutate the plan, persist data, or write memory. No CLI/GUI command or execution path was added.
- Added dedicated unit tests. CI verification is pending; Stage 5 remains incomplete.


### 2026-12-24 — Stage 5 substep 2 CI verification and substep 3 design checkpoint

- Exact verified HEAD: `23df649fbcb57e08968f4938ec69f11d392303a7`.
- GitHub Actions Tests #857, Run ID `51575321386`, [workflow](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51575321386) — success; both Windows and Ubuntu jobs completed successfully.
- Windows / Node.js 22: **741/741 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**, 0 mismatches; Windows storage replacement passed.
- Ubuntu / Node.js 22: **741/741 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**, 0 mismatches; Windows-specific storage replacement skipped.
- Informational C++ `std::regex` diagnostic: **308 exact / 35 mismatches**; `continue-on-error: true`, does not affect workflow success, and is not production token-ID parity.
- Substep 2 dry-run preview and formatter are CI-verified. Substep 3 design started with strict sequential execution, one approval per action through the existing gate, fail-closed stop on errors, transient state only, and no parallelism/retries/automatic memory writes. No executor code, runtime wiring, or CLI command has been added. Cancellation, timeouts, and aggregate plan budgets remain unimplemented.
- Stage 5 remains incomplete. Stage 4/6/7 status is unchanged.


### 2026-12-24 — Stage 5 substeps 3/4 threat-review refinement

- Повторно проверены реальные контракты ActionRegistry, LLMToolApprovalGate, CLI approval bridge и команд «подтвердить»/«отклонить».
- Зафиксировано: строго один proposal и одно явное CLI-подтверждение на шаг; следующий шаг создаётся только после успешного исполнения предыдущего; отказ/expiry/audit/permission/action failure останавливают план с явным частичным результатом.
- Executor не вызывает action handlers напрямую и не обходит schema, permission, audit или approval gate. Нет параллелизма, retries, replay consequential actions или автоматической записи в память.
- Текущий ActionRegistry не передаёт AbortSignal обработчикам. Promise.race/таймер не останавливает handler и не гарантирует прекращение побочных эффектов.
- Отмена на текущем безопасном scope ограничена pending approval и границами между шагами. In-flight cancellation требует отдельного распространения AbortSignal и кооперативной поддержки/тестов самих handlers. Hard cancellation произвольного JS handler не заявляется.
- Планируемые предварительные лимиты: число шагов/предложений, размер аргументов/результатов, общий deadline; достижение лимита блокирует создание следующих шагов. Жёсткий CPU/memory budget для произвольного handler не заявляется.
- Это документационное уточнение threat review. Executor, runtime wiring, CLI plan commands и AbortSignal propagation не реализованы; CI для этих подэтапов не запускался. Stage 5 остаётся незавершённым; Stage 4/6/7 не меняются.


### 2026-12-24 — Stage 5 implementation checkpoint

### Stage 5 — реализация подэтапов 3/4 и CI checkpoint (2026-12-24)

- Добавлен host-owned `src/planner/plan-executor.js`: строго последовательное исполнение, одно предложение на шаг, отдельное подтверждение через существующий CLI approval bridge; следующий шаг создаётся только после успешного результата.
- CLI approval bridge публикует результат явных approve/reject и поддерживает audited cancellation ожидающего предложения. Gate сохраняет обычные schema, permission, audit и actor checks; executor не вызывает handlers напрямую и не использует policy approval для обхода CLI.
- Добавлены CLI-команды `план просмотр`, `план выполнить`, `план статус`, `план отменить`. Полный dry-run preview показывается до того, как пользователь может подтвердить первый шаг.
- Fail-closed остановка при rejection, expiry, audit failure, permission denial и action failure; частичный результат получает `partially_completed`. Нет parallelism, retries, replay consequential actions или автоматической записи в память.
- Ограничения: максимум 32 шага, 50 000 символов сериализованного плана, 16 000 символов аргументов одного action и сохраняемого результата шага; default deadline 5 минут проверяется на границах шагов, pending approval использует TTL gate. Отмена in-flight handler не заявляется: AbortSignal в ActionRegistry отсутствует; hard CPU/memory budget не заявляется.
- Добавлены тесты bridge notifications, audited cancellation, последовательности, отказа, expiry, audit/permission/action failure, partial completion, deadline и лимитов аргументов/результатов; CLI preview/execute покрыты отдельно.
- GitHub Actions [Tests #894](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51581515301), Run ID `51581515301`, exact code/test HEAD `23f0efd6ad98a23fe22d4696c088014224a34fdc`: Windows **757/757**, Ubuntu **757/757**, 0 ошибок, 0 пропусков; token-ID parity 343/343 на обеих ОС.
- Stage 5 завершён в согласованном начальном объёме. Stage 4, Stage 6 и Stage 7 не изменялись.
