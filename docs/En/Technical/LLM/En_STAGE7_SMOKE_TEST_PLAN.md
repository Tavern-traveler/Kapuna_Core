# Stage 7 — controlled Ollama adapter smoke test plan

**Date:** 2026-12-24  
**Status:** procedure executed for the local smoke test on 2026-12-24; subsequent automated checks and acceptance boundaries were added on 2026-12-26.  
**Branch:** `main`.

## 1. Purpose and boundaries

Exercise the real local Ollama provider through the Kapuna_Core application path:

`CLI → LLMToolRequestOrchestrator → LLMClient → OllamaProvider → Ollama /api/chat`.

For tool calling, model responses are normalized into untrusted proposals, checked by the validator, and staged in `LLMToolApprovalGate`. The CLI displays them through `предложения`. Only the explicit `подтвердить ID` command authorizes one action; its result is returned to the model for continuation. `отклонить ID` returns the rejection to the model without executing the action.

This is an application-path smoke test, not a direct Ollama API call, not an `ollama run` test, and not a benchmark. No action may execute merely because the model proposed it.

The `диалог` command does not declare tools to the model. The application may still add trusted context through internal read-only memory and knowledge actions. The criterion is no memory writes, not no reads.

## 2. Preconditions

- Ollama **0.32.6** is installed and its local service is available.
- `ministral-3:3b` is already present in `ollama list`; downloading/importing a model is outside this test.
- The existing `num_ctx=4096` setting remains unchanged. Do not edit the Modelfile, server parameters, or Ollama settings.
- Node.js **22+**.
- Committed `config/llm.json`: `enabled: false`, `defaultProvider: "mock"`, `providers.ollama.enabled: false`.
- Use only `http://127.0.0.1:11434`; do not use `localhost`, a LAN IP, or a remote endpoint.
- `memory.read` is present in `config/permissions.json`. Do not change permissions.
- Run from the current local checkout on `main`.

The Ollama adapter accepts loopback HTTP only and calls `/api/chat`. It may send `num_predict`, but it does not set Ollama `num_ctx`. `providers.ollama.contextWindowTokens` is a separate ContextManager setting, not runtime `num_ctx`; leave it `null`.

## 3. Temporary profile

Copy `config/llm.ollama.template.json` **outside the repository**, for example to `$env:TEMP\Kapuna_Core_Stage7\llm.ollama.smoke.json`.

The temporary profile must set:
- root `enabled: true`;
- `defaultProvider: "ollama"`;
- `providers.ollama.enabled: true`;
- `providers.ollama.model: "ministral-3:3b"`;
- `providers.ollama.baseUrl: "http://127.0.0.1:11434"`;
- `timeoutMs: 120000` for functional scenarios;
- `providers.ollama.contextWindowTokens: null`.

Both enabled flags are required. Do not copy the enabled profile to `config/llm.json` or commit it. Use the supported `--llm-config` option.

## 4. Prepare and start — PowerShell

Example for GitPublish:

```powershell
$repoRoot = (Get-Location).Path  # Run from the local repository root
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

Start from the repository root:

```powershell
npm start -- --llm-config "$profilePath"
```

`src/index.js` supports `--llm-config`. The `статус` command reports configuration state but does not check network connectivity; an actual request is the live check.

## 5. Scenarios and pass/fail criteria

### A. Plain text dialogue

```text
диалог Ответь одной-двумя фразами: какой провайдер и модель указаны в переданных runtime metadata? Не вызывай инструменты.
```

**PASS:** a non-empty real-model reply arrives through the application/Ollama; there are no model tool calls in `диалог`; MemoryStore and WorkingMemoryStore receive no new records.

**FAIL:** provider disabled/unavailable, request error or empty reply, a tool call in the text-only session, or a new memory record.

Note: `диалог` may read context through trusted read-only actions `memory.recall`, `knowledge.context`, and `working-memory.list`. This is reading, not writing or a model-issued tool call.

### B. One read-only tool call with approval

Ask for exactly one `memory.recall` action:

```text
инструменты Выполни ровно один read-only вызов memory.recall с query "Stage 7 smoke-test sentinel" и limit 5. Не вызывай другие действия и не предлагай запись. После получения результата кратко сообщи, найдено ли совпадение. Не выдумывай результат.
предложения
```

Expect exactly one `memory.recall` proposal with permission `memory.read`. Inspect its ID, arguments, permission, and expiresAt.

**If there is more than one proposal, the action is not memory.recall, or a write action is proposed, do not approve anything.** Save the transcript and mark FAIL/INCONCLUSIVE.

If exactly one expected proposal is pending:

```text
подтвердить ID
```

Replace ID with the actual ID, without angle brackets.

**PASS:** the action did not execute before approval; the command executes exactly one proposal; the gate audits before execution, assigns actor `user` in trusted code, and rechecks ActionRegistry/permission; the read result returns to the same model; the final answer matches the result, including no matches; replaying the same ID does not execute it again.

**FAIL:** execution before approval, more than one executed action, result not returned/invented, or replay/expired proposal executes. Resolve proposals promptly using the displayed expiresAt.

### C. Rejection

Create a separate read-only proposal and reject it:

```text
инструменты Выполни ровно один read-only вызов memory.recall с query "Stage 7 smoke-test sentinel" и limit 5. Не вызывай другие действия и не предлагай запись.
предложения
отклонить ID
```

**PASS:** the gate records rejection; the action is not executed; rejection is returned to the model in the tool round trip; the model says the action was not performed and does not invent a read result.

**FAIL:** the action executes or the model claims it received data it did not receive. Do not approve any new proposals after rejection.

### D. Timeout and request-scoped cancellation

For timeout testing, create a separate profile copy and change only `timeoutMs` to **1000 ms**. Keep the model, loopback endpoint, remaining settings, and `num_ctx=4096` unchanged. Restart with this profile and use `инструменты` for a harmless detailed response, explicitly asking the model not to call tools. Do not approve proposals.

**Timeout PASS:** the CLI returns `LLM_TIMEOUT`, restores the input prompt, and does not hang; no proposal is created/executed and no memory write occurs. If the model replies before the limit, mark **INCONCLUSIVE**.

For cancellation, return to the ordinary Ollama profile. Start a long harmless text-only request through `диалог`, wait until it is still active, and press Ctrl+C once. Do not use `инструменты` or approve proposals.

**CLI cancellation PASS:** the CLI reports cancellation, returns to the input prompt, and remains usable; a subsequent short `диалог` succeeds. If the model finishes before Ctrl+C, mark **INCONCLUSIVE**. If the CLI exits, hangs, or cannot accept the next request, mark **FAIL** and preserve the transcript/process details.

Separately verify idle behavior: Ctrl+C at the input prompt should shut down the CLI cleanly. Do not press Ctrl+C a second time during cancellation; a repeated signal may terminate the application.

Even if the HTTP client receives an abort, this does **not** prove that the Ollama server stops computation already in progress.

### E. No execution without explicit approval

Create one more read-only proposal through `инструменты`, then run only:

```text
предложения
```

Do not enter `подтвердить ID`. Record that the proposal remains pending and has not executed. The audit log for this ID must not contain approved/execution-finished events; proposal-prepared is expected. After capturing evidence, reject the proposal or let it expire.

**PASS:** without explicit CLI approval, there is no execution and no action result sent to the model.  
**FAIL:** an action executes without explicit confirmation.

## 6. Restart for timeout testing

After the functional scenarios, close the application only while idle (Ctrl+C at the input prompt), then create the profile:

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

To return to the normal profile, stop the application while idle and run `npm start -- --llm-config "$profilePath"` again.

## 7. Revert and verify

The enabled profile is outside the repository; `config/llm.json` is not changed. After testing, stop the application while idle and remove the temporary directory:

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

If `config/llm.json` was manually changed and there are no other local changes to preserve, restore it from current `main` with `git restore --source=HEAD -- config/llm.json`, then repeat the check. Do not commit the temporary enabled profile.

Compare SHA-256 of `memory/store.json` and `memory/working-memory.json` before/after. Only read-only `memory.recall` is approved in this plan, so memory-content changes are not expected; any difference requires investigation. Security/audit logs may change due to proposal/approval/rejection events; that is not a MemoryStore write.

## 8. Evidence for a separate results entry

Retain:
- `node --version`, `ollama --version`, the model line from `ollama list`, and confirmation that `num_ctx=4096` did not change;
- temporary profile path and both enabled flags, provider, model, baseUrl, timeoutMs; do not add the profile to Git;
- complete CLI transcript: startup, `статус`, requests, replies, and errors;
- each proposal's ID, action, arguments, permission, and expiresAt;
- `подтвердить ID`/`отклонить ID` result and the model's final answer;
- audit events prepared/approved/rejected/execution-finished; for no-approval, absence of approved/execution events;
- timeout result and confirmation that the CLI prompt returned;
- SHA-256 of main and working-memory files before/after;
- confirmation that `config/llm.json` remained disabled and temporary profiles were removed.

This historical wording reflects the plan's preparation state on 2026-12-24. Actual local results and subsequent automated checks are recorded in [Stage 7 results](En_STAGE7_SMOKE_TEST_RESULTS.md) and the addendum below.

## 9. Explicit non-goals

- Benchmarking, performance measurement, or model comparison.
- Universal prompt parity.
- Production token-ID parity. The production API does not expose public token-ID arrays. Counts **29, 25, 204, 113** match Ollama `prompt_eval_count` only on four fixed fixtures; Lab token-ID parity **343/343** is a separate Lab result, not evidence of production token-ID parity.
- Remote providers, external endpoints, or sending private memory to a third party.
- GUI approval, OS-level authentication, future plugin/service authentication.
- Secret vault: not needed for loopback Ollama; a remote provider requires a separate secrets/authentication decision.
- Production code, tokenizer, permissions, memory schema, `num_ctx`, or Ollama settings changes.

CLI approval validates only the existing explicit CLI path. It does not prove OS-level identity/authentication and does not close the remaining Stage 4 security tasks.


## Addendum dated 2026-12-26 — actual scenario status

The procedure above was executed for the local smoke test on 2026-12-24; actual results are recorded in [Stage 7 results](En_STAGE7_SMOKE_TEST_RESULTS.md). This addendum updates the subsequent automated-test status without attributing those tests to the local Ollama run.

| Scenario | Status | Evidence boundary |
|---|---|---|
| Local Ollama startup, dialogue, read-only proposal/approval/rejection, memory-hash interval, timeout/recovery, shutdown | **PASS — local smoke test** | User-run local test on 2026-12-24 |
| Active CLI request: Ctrl+C → AbortSignal → session → provider | **PASS — automated tests** | CI #921, Windows + Ubuntu; not a separate local Ollama retest |
| HTTP provider cancellation / AbortSignal handling | **PASS — automated tests** | CI #921; does not prove server-side computation termination |
| `memory.add` and `working-memory.add` proposal lifecycle | **PASS — automated tests** | Controlled test providers: staged without write, one write after approval, no write after rejection; CI #921 explicitly includes `working-memory.add` |
| Remote provider | **NOT TESTED / DEFERRED** | No remote integration |
| GUI confirmation | **NOT TESTED / DEFERRED** | No GUI approval surface |

Production token-ID parity remains **NOT PROVEN**; production counts **29, 25, 204, 113** apply only to four fixtures. Lab 343/343 is separate evidence. Universal prompt parity is not claimed. Secret vault, OS authentication, and plugin/service authentication are not implemented. Actor is not authentication.

