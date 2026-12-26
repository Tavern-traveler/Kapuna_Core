## Дополнение от 2026-12-26 — повторный source review Client API и CI #1023

Проверен точный исходный HEAD `0571dec20b6d7ae96f14f09a3e9facadaee67de1` ветки `main`. Временный профиль вне репозитория локально подтверждён: Ollama включён, модель `ministral-3:3b`, base URL `http://127.0.0.1:11434`, timeout 120000 ms, input/output limits 6000 chars, max output 512 tokens; постоянный `config/llm.json` не менялся.

Client API использует цепочку `ClientApiConversationService → LLMToolRequestOrchestrator → LLMClient → Ollama provider`; CLI-команда `диалог` использует отдельный conversation-session path. `runtime-context.js` передаёт metadata провайдера/модели и tool-calling capability. `context-manager.js` проверяет лимиты, не переписывая сообщения. В просмотренной цепочке не найдена программная подстановка фразы «Недоступно данные для ответа»: orchestrator передаёт `response.result.content`, а Ollama provider — `body.message.content`. Raw Ollama response проблемного запроса не сохранён, поэтому источник фразы не установлен.

Обнаружен неподтверждённый source-review candidate в continuation flow: после approve/reject continuation может вернуть новые `result.proposals`, которые, по просмотренному пути, не добавляются в коллекцию proposals сессии. Текущие `testes/client-api.test.js` не проверяют continuation с новыми proposals. Это не воспроизведённый runtime failure; нужны отдельный regression test и контролируемый live probe. Исправление не выполнялось.

GitHub Actions [Tests #1023](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51914654538), Run ID `51914654538`, проверил точный HEAD `0571dec20b6d7ae96f14f09a3e9facadaee67de1`: Windows и Ubuntu Node.js 22 jobs завершились success; Run tests и Tekken token-ID diagnostic 343-case прошли на обеих платформах; Windows memory-storage replacement прошла, Windows-only шаг пропущен на Ubuntu. Это CI точного исходного HEAD, не приёмка полного Client API и не CI нового документационного коммита.

Открыты raw response capture, continuation regression, live message-rate 10/min, header/URL/JSON-depth/response-byte limits, полный `/api/v1/conversations/...`, SSE/reconnect, idempotency, полный Host lock/recovery, LIF/CAP/LCK acceptance и Web/Electron. Один HTTP 502 `REQUEST_FAILED` остаётся необъяснённым. **Implementation Gate остаётся NOT PASSED.**

Это дополнение фиксирует результаты повторного изучения исходников и не заменяет более ранние ручные результаты. Ранее пройденные сценарии message/proposal/approve/reject, межсессионная изоляция и HTTP boundary/TTL/лимиты сохраняют только ранее заявленный объём доказательств. Source, tests, config, workflows, permissions, secrets и Ollama settings не менялись; исторические записи сохранены.

## Дополнение от 2026-12-26 — точный CI checkpoint документации

GitHub Actions [Tests #1014](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51914258111), Run ID 51914258111, проверил точный HEAD `8e80d6f47ceadb41be9d92f99c46d220272cc698` (предыдущий документационный checkpoint): общий workflow завершился **success**. Jobs Node.js 22 на Windows и Ubuntu завершились успешно; шаги Run tests и оригинальная диагностика Tekken token-ID 343-case завершились успешно на обеих платформах. Windows memory-storage replacement verification также прошла; соответствующая Windows-only проверка была пропущена на Ubuntu. Это hosted CI для точного предыдущего HEAD, а не новый локальный запуск и не отдельная приёмка Client API.

## Дополнение от 2026-12-26 — полный локальный тестовый прогон и расширенная проверка Client API

**Полный локальный npm test: PASS — 791/791, 0 failed, 0 cancelled, 0 skipped, 0 todo; 60.966 s.** Результат предоставлен пользователем из Windows PowerShell; полный итоговый summary получен. Отдельный Client API suite node --test testes/client-api.test.js — 15/15 PASS.

GitHub Actions [Tests #1005](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51911803708), Run ID 51911803708, проверил точный предшествующий HEAD 39f3c776a205787db1790c8137b04005ba0768c6: Windows и Ubuntu по 791/791, 0 failed; Lab Tekken token-ID diagnostic 343/343 на обеих платформах. Этот CI предшествует данному документационному коммиту.

### Ручные проверки Client API

Локальный Host: 127.0.0.1:3210; временный внешний профиль Ollama использовал ministral-3:3b. Постоянный config/llm.json не менялся.

- Реальный message path, read-only memory.recall proposal, HTTP approve и reject через Gate — PASS.
- Два сеанса: cross-session token access отклонён HTTP 401; чужой токен не мог прочитать или подтвердить proposal; proposal оставался в исходном сеансе. Оба сеанса закрыты.
- Недоверенный Origin — 403; поддельный Host — 403; тело 70,000 символов — 413; неверный Content-Type — 415; некорректный JSON — 400; query-string token — 401; POST /memory/write — 404.
- 60 status reads прошли, 61-й вернул 429; 8 сессий созданы, 9-я отклонена 429; сообщение 16,385 UTF-8 bytes отклонено 413.
- Status вернул TTL deadlines: session idle 30 min, absolute 12 h; conversation idle 1 h, absolute 24 h. Status reads не продлевают TTL; absolute TTL не продлевается. Реальное ожидание истечения не проводилось.

### Ограничения

Live message-rate limit 10/min, header-size, URL-length, JSON-depth и response-byte limits не проверялись. Один предыдущий HTTP 502 REQUEST_FAILED остаётся без установленной причины. В одном approve-прогоне raw memory.recall payload не был сохранён отдельно. Полный /api/v1/conversations/... protocol, SSE/reconnect, idempotency, полный Host lock/recovery, LIF/CAP/LCK acceptance, Web/Electron и remote access не подтверждены.

**Итог:** локальный npm test — PASS (791/791); перечисленные ручные сценарии — PASS в ограниченном объёме; полный Client API v1 и Implementation Gate — **NOT PASSED**. Постоянный config/llm.json, source, tests, permissions, workflows и Ollama settings не менялись. Исторические записи сохранены.

## Дополнение от 2026-12-26 — реальный Ministral через Client API и approval probe

**Временный профиль:** приложение было перезапущено с `--llm-config D:\Kapuna_Smoke\llm.client-api.json`; профиль находится вне репозитория. В нём явно включён Ollama provider и выбрана модель `ministral-3:3b` (context window 4096). Read-only auto-approval выключен, список auto-approved actions пуст. Постоянный `config/llm.json` не менялся.

### Наблюдавшиеся результаты

| Сценарий | Наблюдение | Результат |
|---|---|---|
| Прямой `POST /api/chat` в Ollama с PowerShell JSON-строкой | Модель вернула нерелевантный ответ, ошибочно определив ввод как арабский | Не прошёл по смыслу |
| Повторный прямой запрос с явными UTF-8 bytes | `ministral-3:3b` ответила по-русски: «Соединение с вами установлено успешно!» | PASS |
| `POST /session/bootstrap` с временным профилем | Новая Client API сессия создана | PASS |
| `POST /session/{id}/message` с явным UTF-8 body | Модель вернула осмысленный ответ на русском; `awaitingApproval: false`, `proposals: []` | PASS |
| Запрос read-only `memory.recall` | Сформировано предложение `memory.recall` с permission `memory.read`, query о модели LLM в Kapuna_Core; `awaitingApproval: true` | PASS |
| `POST /session/{id}/proposals/{proposalId}/approve` | API вернул `decision: approve` и `success: true` | PASS |
| Последующее сообщение о результате поиска | Модель сообщила, что совпадений в доступной памяти не найдено | Ответ получен; сырой payload инструмента отдельно не сохранён |

Предложение было read-only (`memory.read`); write action не запрашивался. Результат последующего сообщения нельзя использовать как доказательство наличия записи: модель сообщила об отсутствии найденных данных. Поскольку сырой ответ инструмента не был отдельно захвачен, точное содержимое результата `memory.recall` независимо не проверено.

### Кодировка и ранее наблюдавшийся HTTP 502

Прямой Ollama тест и Client API тест с PowerShell прошли после сериализации JSON и передачи тела как UTF-8 byte array с `Content-Type: application/json; charset=utf-8`. Первоначальный прямой запрос со строковым телом дал нерелевантный ответ. Это подтверждает важность корректной UTF-8 передачи в тестовом клиенте, но не доказывает, что все предыдущие ошибки были вызваны только кодировкой.

Ранее в этой серии один Client API message request завершился HTTP 502 `REQUEST_FAILED`. В application log не было доступной request-level диагностики, позволяющей установить первопричину. Последующие корректно закодированные message и proposal/approval сценарии прошли; причина того 502 остаётся неустановленной.

### Границы доказательств

- Реальный LLM message path через Client API к `ministral-3:3b` — **PASS** с временным внешним профилем.
- Формирование read-only proposal и принятие approve через HTTP/Gate — **PASS**.
- Фактическое содержимое raw tool result `memory.recall` — **NOT INDEPENDENTLY CAPTURED**; последующий ответ модели сообщает, что записи не найдены.
- Это не подтверждает полноту Client API v1, все approval/rejection/expiry ветви, безопасность HTTP boundary, LIF/CAP/LCK, Host recovery или Web/Electron.
- Implementation Gate остаётся **NOT PASSED**.
- Постоянный `config/llm.json` и исходный код не менялись. Временный профиль расположен вне репозитория. Никаких write actions в этой проверке не запрашивали.
- Ранее полученные SHA-256 памяти совпадали с ранее записанными Stage 7 контрольными значениями, но свежая пара hash непосредственно до/после текущего Client API прогона не снималась; поэтому строгая неизменность памяти именно в этом прогоне не заявляется.

# Client API — результаты локальной проверки начального loopback subset

**Дата:** 2026-12-26  
**Репозиторий и проверенная версия:** `Tavern-traveler/Kapuna_Core`, ветка `main`, HEAD `5faddc8ed38d3cba1dc9121e8014582c833b7cd8`  
**Среда:** Windows PowerShell; локальный Runtime Host; HTTP loopback `127.0.0.1:3210`.  
**Модель проекта:** `ministral-3:3b` (Ministral 3:3B).

## 1. Область проверки

Проверялся уже реализованный начальный Host-owned Client API subset, а не полный целевой протокол `/api/v1/conversations/...`. Приложение было запущено штатной командой `npm start`; в startup log подтверждены инициализация ядра, MemoryStore и WorkingMemoryStore, регистрация 23 системных действий и успешный запуск. Успешный bootstrap подтвердил доступность HTTP API на loopback.

Ollama daemon работал отдельно от Karina. Однако эта проверка была выполнена с постоянной безопасной конфигурацией репозитория: `enabled: false`, `defaultProvider: "mock"`, `providers.ollama.enabled: false`. Поэтому наличие работающего процесса Ollama не означало, что Client API использовал модель. `ministral-3:3b` — выбранная модель проекта и модель предыдущего Stage 7 smoke test; **в этой проверке Client API реальный вызов Ministral не выполнялся**.

## 2. Результаты ручных HTTP-сценариев

| Сценарий | Наблюдение | Результат |
|---|---|---|
| `POST /session/bootstrap` | Сессия создана; session ID и session token получены; длина token — 43 символа | PASS |
| `GET /session/{id}/proposals` | Успешный JSON envelope; список предложений пуст | PASS |
| `GET /session/{id}/status` | Успешный JSON envelope с session, conversation и notifications | PASS |
| `POST /session/{id}/close` | Успешный JSON envelope, `closed: true` | PASS |
| `GET /session/{id}/status` после close | HTTP 401; закрытая сессия больше не авторизуется | PASS |
| Повторный `POST /session/bootstrap` | Создана новая сессия | PASS |
| `POST /session/{id}/message` при выключенной LLM | HTTP 503 | PASS — fail-closed |

Для защищённых запросов использовался `Authorization: Bearer ...`, а также ожидаемые `Host: 127.0.0.1:3210` и `Origin: http://127.0.0.1:3210`. Проверен положительный путь с корректными заголовками; отрицательные варианты Host/Origin в этой сессии не проверялись.

### Интерпретация HTTP 503

Исходный код `ClientApiConversationService.message()` возвращает `503 LLM_DISABLED`, если Host получил `llmEnabled: false`. `src/index.js` передаёт это значение из `llmConfig.enabled === true`. Наблюдавшийся HTTP 503 соответствует этой fail-closed ветке. PowerShell подтвердил статус, но тело ошибки не удалось надёжно извлечь из `Invoke-WebRequest`; поэтому строка `LLM_DISABLED` здесь подтверждается исходным кодом, а не отдельно сохранённым телом HTTP-ответа.

## 3. Что эта проверка подтверждает

- Host запустился с безопасной постоянной конфигурацией и обслужил bootstrap.
- Создание сессии, чтение списка предложений и статуса, закрытие сессии и последующий отказ в авторизации работают в проверенных ручных сценариях.
- При отключённой LLM отправка сообщения завершается HTTP 503, не переходя к обычной обработке запроса.
- Положительный путь с Bearer token и ожидаемыми Host/Origin заголовками прошёл.

## 4. Что не проверялось и остаётся открытым

- **Реальный запрос через Client API к `ministral-3:3b` не выполнялся.** Для него нужен отдельный временный профиль вне репозитория с явным включением LLM и выбором Ollama; постоянный `config/llm.json` менять нельзя.
- Штатный параметр запуска `--llm-config <path>` присутствует в `src/index.js` и позволяет передать отдельный профиль. В рамках этой сессии временный профиль ещё не создавался и с ним приложение не запускалось.
- Не проверялись реальный ответ модели, создание proposal моделью через Client API, approve/reject через HTTP, продолжение диалога после решения, лимиты/rate limits, expiry по часам, конкуренция, лимиты тела, отказанные Host/Origin, рестарт Host и другие LIF/CAP/LCK сценарии.
- Локальные `npm test` и полный автоматизированный Client API набор в рамках этой ручной сессии не запускались.
- Эта проверка не закрывает Implementation Gate и не подтверждает полноту Client API v1.

## 5. Связанные CI-свидетельства

- CI #991 / Run ID `51896331518` проверил corrective implementation HEAD `594cc263855b66846cf4af21981b35c8da01de5c`: Windows и Ubuntu — по **791 passed / 0 failed / 0 skipped**, Tekken token-ID diagnostic — **343/343**. Это автоматизированная проверка репозитория, а не ручной запуск Client API с реальной моделью.
- CI #994 / Run ID `51899435287` проверил базовый HEAD этого локального сеанса `5faddc8ed38d3cba1dc9121e8014582c833b7cd8`: workflow завершился success на Windows и Ubuntu. Этот CI предшествует документальному коммиту данного отчёта и не считается CI-проверкой его содержимого.

## 6. Итоговый статус

**Ручная проверка базового loopback/session lifecycle subset — PASS в перечисленном объёме. Реальный LLM message path через Client API — NOT TESTED. Полный Client API v1 и Implementation Gate — NOT PASSED.**

Постоянный `config/llm.json` не менялся. Исходный код, тесты, конфигурация, разрешения, workflows, секреты и Ollama settings в ходе этой ручной проверки не менялись. Следующий этап — отдельный запуск с временным внешним профилем Ollama для `ministral-3:3b`, затем проверка реального ответа через Client API.
