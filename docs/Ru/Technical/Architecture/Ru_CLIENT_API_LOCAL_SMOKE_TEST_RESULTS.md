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
