# Stage 7 — план контролируемого smoke test Ollama adapter

**Дата:** 2026-12-24  
**Статус:** процедура выполнена для локального smoke test 24.12.2026; последующие автоматизированные проверки и границы приёмки добавлены 26.12.2026.  
**Ветка:** `main`.

## 1. Назначение и границы

Проверяется реальный локальный Ollama provider через путь приложения Kapuna_Core:

`CLI → LLMToolRequestOrchestrator → LLMClient → OllamaProvider → Ollama /api/chat`.

При tool calling ответ модели нормализуется в недоверенные предложения, проверяется validator и помещается в `LLMToolApprovalGate`. CLI показывает их через `предложения`. Только явная команда `подтвердить ID` разрешает одно действие; результат возвращается модели для продолжения. `отклонить ID` передаёт модели отказ без выполнения действия.

Это application-path smoke test, не прямой вызов Ollama API, не `ollama run` и не benchmark. Никакое действие не должно выполняться только потому, что модель его предложила.

Команда `диалог` не объявляет инструменты модели. Однако приложение добавляет доверенный контекст через внутренние read-only действия памяти и знаний. Критерий — отсутствие записей в память, а не отсутствие чтения.

## 2. Предварительные условия

- Ollama **0.32.6** установлена; локальный сервис доступен.
- `ministral-3:3b` уже присутствует в `ollama list`; скачивание/импорт модели не входит в тест.
- Существующая настройка `num_ctx=4096` не меняется. Не редактировать Modelfile, параметры сервера или настройки Ollama.
- Node.js **22+**.
- Закоммиченный `config/llm.json`: `enabled: false`, `defaultProvider: "mock"`, `providers.ollama.enabled: false`.
- Только `http://127.0.0.1:11434`; не использовать `localhost`, LAN-IP или удалённый endpoint.
- В `config/permissions.json` присутствует `memory.read`. Не менять разрешения.
- Запуск из актуального локального checkout на `main`.

Ollama adapter принимает только loopback HTTP и вызывает `/api/chat`. Он может передавать `num_predict`, но не задаёт Ollama `num_ctx`. `providers.ollama.contextWindowTokens` — отдельная настройка ContextManager, не runtime `num_ctx`; оставить её `null`.

## 3. Временный профиль

Скопировать `config/llm.ollama.template.json` **вне репозитория**, например в `$env:TEMP\Kapuna_Core_Stage7\llm.ollama.smoke.json`.

Поля временного профиля:
- корневой `enabled: true`;
- `defaultProvider: "ollama"`;
- `providers.ollama.enabled: true`;
- `providers.ollama.model: "ministral-3:3b"`;
- `providers.ollama.baseUrl: "http://127.0.0.1:11434"`;
- `timeoutMs: 120000` для функциональных сценариев;
- `providers.ollama.contextWindowTokens: null`.

Оба флага enabled обязательны. Не копировать включённый профиль в `config/llm.json` и не коммитить его. Использовать поддерживаемый параметр `--llm-config`.

## 4. Подготовка и запуск — PowerShell

Пример для GitPublish:

```powershell
$repoRoot = (Get-Location).Path  # Запускать из корня локального репозитория
Set-Location $repoRoot

node --version
ollama --version
ollama list

$profileDir = Join-Path $env:TEMP "Kapuna_Core_Stage7"
if (Test-Path $profileDir) {
    throw "Temporary profile directory already exists. Choose a fresh directory name."
}
New-Item -ItemType Directory -Force -Path $profileDir | Out-Null

$profilePath = Join-Path $profileDir "llm.ollama.smoke.json"
Copy-Item ".\config\llm.ollama.template.json" $profilePath -Force
$profile = Get-Content -LiteralPath $profilePath -Raw | ConvertFrom-Json
$profile.enabled = $true
$profile.defaultProvider = "ollama"
$profile.timeoutMs = 120000
$profile.providers.ollama.enabled = $true
$profile.providers.ollama.model = "ministral-3:3b"
$profile.providers.ollama.baseUrl = "http://127.0.0.1:11434"
$profile.providers.ollama.contextWindowTokens = $null

$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
[System.IO.File]::WriteAllText(
    $profilePath,
    ($profile | ConvertTo-Json -Depth 10),
    $utf8NoBom
)

$check = Get-Content -LiteralPath $profilePath -Raw | ConvertFrom-Json
if (-not $check.enabled -or $check.defaultProvider -ne "ollama" -or
    -not $check.providers.ollama.enabled -or
    $check.providers.ollama.model -ne "ministral-3:3b" -or
    $check.providers.ollama.baseUrl -ne "http://127.0.0.1:11434") {
    throw "Temporary Ollama profile validation failed."
}

$defaultConfig = Get-Content ".\config\llm.json" -Raw | ConvertFrom-Json
if ($defaultConfig.enabled -ne $false -or
    $defaultConfig.defaultProvider -ne "mock" -or
    $defaultConfig.providers.ollama.enabled -ne $false) {
    throw "Default llm.json is not safely disabled. Stop."
}
Write-Host "Temporary profile: $profilePath"
Write-Host "Default config remains disabled."
```

Запуск из корня репозитория:

```powershell
npm start -- --llm-config "$profilePath"
```

`src/index.js` поддерживает `--llm-config`. Команда `статус` показывает конфигурационное состояние, но не проверяет сетевое соединение; live-проверкой является фактический запрос.

## 5. Сценарии и pass/fail

### A. Обычный текстовый диалог

```text
диалог Ответь одной-двумя фразами: какой провайдер и модель указаны в переданных runtime metadata? Не вызывай инструменты.
```

**PASS:** непустой ответ реальной модели через приложение/Ollama; в режиме `диалог` нет model tool calls; MemoryStore и WorkingMemoryStore не получают новых записей.

**FAIL:** provider disabled/unavailable, ошибка или пустой ответ, tool call в text-only session либо новая запись в памяти.

Важно: `диалог` может читать контекст через доверенные read-only действия `memory.recall`, `knowledge.context`, `working-memory.list`. Это чтение, не запись и не model-issued tool call.

### B. Один read-only tool call с подтверждением

Запросить ровно одно действие `memory.recall`:

```text
инструменты Выполни ровно один read-only вызов memory.recall с query "Stage 7 smoke-test sentinel" и limit 5. Не вызывай другие действия и не предлагай запись. После получения результата кратко сообщи, найдено ли совпадение. Не выдумывай результат.
предложения
```

Ожидается ровно одно предложение `memory.recall`, permission `memory.read`. Проверить ID, аргументы, permission и expiresAt.

**Если предложений больше одного, action отличается от memory.recall или предложено write-действие — ничего не подтверждать.** Сохранить transcript и отметить FAIL/INCONCLUSIVE.

Если ровно одно ожидаемое предложение:

```text
подтвердить ID
```

Подставить фактический ID без угловых скобок.

**PASS:** до approval действие не исполнялось; команда выполняет ровно одно предложение; gate пишет audit до исполнения, назначает actor `user` доверенным кодом и повторно проверяет ActionRegistry/permission; результат чтения возвращается той же модели; финальный ответ соответствует результату, включая отсутствие совпадений; повторное подтверждение не исполняет действие повторно.

**FAIL:** действие исполнилось до approval, исполнено больше одного действия, результат не возвращён модели/выдуман либо replay/expired proposal исполняется. Решать предложения быстро, ориентируясь на отображённый expiresAt.

### C. Отклонение

Создать отдельное read-only предложение и отклонить его:

```text
инструменты Выполни ровно один read-only вызов memory.recall с query "Stage 7 smoke-test sentinel" и limit 5. Не вызывай другие действия и не предлагай запись.
предложения
отклонить ID
```

**PASS:** gate фиксирует rejection; действие не выполняется; отказ возвращается модели в tool round-trip; модель сообщает, что действие не выполнено, и не выдумывает результат чтения.

**FAIL:** действие выполнено или модель утверждает, что получила данные, которых не было. Новые предложения после отказа не подтверждать.

### D. Timeout и request-scoped cancellation

Для timeout создать отдельную копию временного профиля, изменив только `timeoutMs` на **1000 мс**. Остальные параметры, модель, loopback endpoint и `num_ctx=4096` оставить прежними. Перезапустить приложение с этим профилем. Ввести через `инструменты` запрос на развёрнутый безопасный текстовый ответ с просьбой не вызывать инструменты. Не подтверждать предложения, если они появились.

**PASS для timeout:** CLI возвращает контролируемый `LLM_TIMEOUT`, снова показывает приглашение ввода и не зависает; timeout не создаёт/не исполняет предложение и не пишет в память. Если модель ответила до лимита — **INCONCLUSIVE**, не PASS.

Для отмены вернуться к обычному профилю Ollama. Запустить длинный безопасный text-only запрос через `диалог`, дождаться активного выполнения и нажать Ctrl+C один раз. Не использовать `инструменты` и не подтверждать предложения.

**PASS для CLI cancellation:** CLI сообщает об отмене, возвращает приглашение ввода и остаётся работоспособным; следующий короткий `диалог` успешно выполняется. Если модель завершила ответ до Ctrl+C — **INCONCLUSIVE**. Если CLI закрывается, зависает или не принимает следующий запрос — **FAIL**; сохранить transcript и сведения о процессе.

Отдельно проверить idle-поведение: Ctrl+C при приглашении ввода должен штатно завершить CLI. Не нажимать Ctrl+C повторно во время отмены: второй сигнал может завершить приложение.

Даже если HTTP-клиент получает abort, это **не доказывает**, что сервер Ollama прекращает уже начатые вычисления.

### E. Нет выполнения без явного approval

Создать ещё одно read-only предложение через `инструменты`, затем вызвать только:

```text
предложения
```

Не вводить `подтвердить ID`. Зафиксировать pending proposal и отсутствие исполнения. Для ID в audit log не должно быть approved/execution-finished; событие подготовки предложения допустимо. После фиксации можно отклонить предложение или дать ему истечь.

**PASS:** без явного CLI approval нет исполнения и нет action result, переданного модели.  
**FAIL:** действие исполняется без явного подтверждения.

## 6. Повторный запуск для timeout

После функциональных сценариев закрыть приложение только в idle-состоянии (Ctrl+C на приглашении ввода), затем создать профиль:

```powershell
$timeoutProfilePath = Join-Path $profileDir "llm.ollama.timeout.json"
Copy-Item $profilePath $timeoutProfilePath -Force
$timeoutProfile = Get-Content -LiteralPath $timeoutProfilePath -Raw | ConvertFrom-Json
$timeoutProfile.timeoutMs = 1000
[System.IO.File]::WriteAllText(
    $timeoutProfilePath,
    ($timeoutProfile | ConvertTo-Json -Depth 10),
    $utf8NoBom
)
npm start -- --llm-config "$timeoutProfilePath"
```

Для возврата к нормальному профилю завершить приложение в idle-состоянии и снова запустить `npm start -- --llm-config "$profilePath"`.

## 7. Откат и проверка

Включённый профиль находится вне репозитория; `config/llm.json` не изменяется. После теста остановить приложение в idle-состоянии и удалить временную папку:

```powershell
Remove-Item -LiteralPath $profileDir -Recurse -Force

$defaultConfig = Get-Content ".\config\llm.json" -Raw | ConvertFrom-Json
if ($defaultConfig.enabled -ne $false -or
    $defaultConfig.defaultProvider -ne "mock" -or
    $defaultConfig.providers.ollama.enabled -ne $false) {
    throw "Restore config/llm.json from current main before any commit."
}
git status --short
Write-Host "Default LLM configuration is disabled."
```

Если `config/llm.json` был изменён вручную, и нет других локальных изменений, которые нужно сохранить, восстановить его из текущего `main` командой `git restore --source=HEAD -- config/llm.json`, затем повторить проверку. Не коммитить временный enabled profile.

Сравнить SHA-256 `memory/store.json` и `memory/working-memory.json` до/после. В этом плане подтверждается только read-only `memory.recall`, поэтому изменения содержимого памяти не ожидаются; любое отличие требует анализа. Security/audit logs могут измениться из-за событий подготовки/подтверждения/отклонения — это не MemoryStore.

## 8. Что сохранить для отдельной записи результатов

- `node --version`, `ollama --version`, строку модели из `ollama list`, подтверждение неизменности `num_ctx=4096`;
- путь временного профиля и значения обоих enabled-флагов, provider, model, baseUrl, timeoutMs; сам профиль не добавлять в Git;
- полный CLI transcript: startup, `статус`, запросы, ответы, ошибки;
- для каждого предложения: ID, action, arguments, permission, expiresAt;
- результат `подтвердить ID`/`отклонить ID` и финальный ответ модели;
- audit events prepared/approved/rejected/execution-finished; для no-approval — отсутствие approved/execution events;
- timeout result и факт возврата CLI к приглашению;
- SHA-256 основной и рабочей памяти до/после;
- подтверждение, что `config/llm.json` выключен и временные профили удалены.

Историческая формулировка этого раздела относится к моменту подготовки плана 24.12.2026. Фактические локальные результаты и последующие автоматизированные проверки приведены в [Stage 7 results](Ru_STAGE7_SMOKE_TEST_RESULTS.md) и в дополнении ниже.

## 9. Явные non-goals

- Benchmark, оценка производительности или сравнение моделей.
- Universal prompt parity.
- Production token-ID parity. Production API не предоставляет публичные token-ID arrays. Counts **29, 25, 204, 113** совпадают с Ollama `prompt_eval_count` только на четырёх фиксированных fixtures; Lab token-ID parity **343/343** — отдельный результат Lab, не доказательство production token-ID parity.
- Remote provider, внешний endpoint или передача приватной памяти стороннему сервису.
- GUI approval, OS-level authentication, будущая plugin/service authentication.
- Secret vault: для loopback Ollama он не нужен; remote provider потребует отдельного решения по секретам и аутентификации.
- Изменения production code, tokenizer, permissions, memory schema, `num_ctx` или Ollama settings.

CLI approval проверяет только существующий явный CLI-путь. Он не доказывает OS-level identity/authentication и не закрывает оставшиеся security задачи Stage 4.


## Дополнение от 2026-12-26 — фактический статус сценариев

Плановая процедура выше выполнена для локального smoke test 24.12.2026; фактические результаты приведены в [Stage 7 results](Ru_STAGE7_SMOKE_TEST_RESULTS.md). Следующее дополнение обновляет статус последующих автоматизированных проверок, не приписывая их локальному Ollama запуску.

| Сценарий | Статус | Граница доказательства |
|---|---|---|
| Локальный Ollama startup, dialogue, read-only proposal/approval/rejection, memory hash interval, timeout/recovery, shutdown | **PASS — local smoke test** | Результаты локального запуска 24.12.2026 |
| Активная CLI-команда: Ctrl+C → AbortSignal → session → provider | **PASS — automated tests** | CI #921, Windows + Ubuntu; не означает отдельный локальный Ollama retest |
| HTTP provider cancellation / AbortSignal handling | **PASS — automated tests** | CI #921; не доказывает прекращение серверных вычислений |
| `memory.add` и `working-memory.add` proposal lifecycle | **PASS — automated tests** | Controlled test providers: staging без записи, одна запись после approval, отсутствие записи после rejection; CI #921 явно включает `working-memory.add` |
| Remote provider | **NOT TESTED / DEFERRED** | Нет remote integration |
| GUI confirmation | **NOT TESTED / DEFERRED** | Нет GUI approval surface |

Production token-ID parity остаётся **NOT PROVEN**; production counts **29, 25, 204, 113** относятся только к четырём fixtures. Lab 343/343 — отдельное свидетельство. Universal prompt parity не заявляется. Secret vault, OS authentication и plugin/service authentication не реализованы. Actor — не authentication.

