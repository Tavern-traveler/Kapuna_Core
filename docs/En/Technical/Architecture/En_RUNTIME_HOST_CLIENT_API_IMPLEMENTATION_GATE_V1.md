## Addendum dated 2026-12-26 — LIF-25b source review: conversation expiry invalidates the session

**Review scope:** read-only review of exact source HEAD `7271cfff4ac08a9bb99b4c268023f71e6833ad45`; inspected `src/client-api/conversation-service.js`, `testes/client-api.test.js`, and the approved rules in the Lifecycle Test Plan. No runtime expiry scenario was executed during this review.

### Observed source behaviour

- `#expire()` removes expired proposals, then checks session idle, session absolute, conversation idle, and conversation absolute deadlines in one condition.
- When any of the four deadlines is reached, it calls `#invalidate(s, 'expired')` and deletes the session from `#sessions`.
- `#invalidate()` closes the session, cancels and clears pending proposals, nulls the token hash, and records `client_api.session_invalidated`.
- Therefore, expiry of only the conversation deadline also closes the entire session in the current implementation. The code does not preserve a separate state in which the conversation has expired while its parent session remains active.

### Contract and test comparison

The approved policy separates session and conversation lifecycles: conversation expiry must reject new messages and start controlled conversation cleanup; session expiry separately revokes access to the whole session. The current `/session/...` subset creates one conversation per bootstrap and has no separate conversation-management route.

`testes/client-api.test.js` includes a session-idle expiry check after advancing the clock by 31 minutes and a check that discards an in-flight result after the same interval. It does not advance time to the conversation idle/absolute deadline while the session is still valid. The absolute-TTL test checks only the reported 12/24-hour values, not independent expiry.

### Status and limitations

**Source-review finding; LIF-25b: BLOCKED / NOT TESTED.** The review found a mismatch between the approved lifecycle independence and the current behaviour of `#expire()`. This is static source inspection, not a runtime PASS/FAIL and not a real 60-minute or 24-hour expiry test. Independent conversation expiry cannot be accepted with the current one-conversation-per-session model and route set.

A separate decision/implementation for independent conversation lifecycle and corresponding tests are required; this documentation fix does not authorize source changes. The **Runtime Host / Client API Implementation Gate remains NOT PASSED**. No code, tests, routes, or committed configuration changed.

---

## Addendum dated 2026-12-26 — CAP-01/CAP-02: repeated local capability and session-isolation checks (Windows)

**Verification scope:** local Kapuna Host at `127.0.0.1:3210`, Windows PowerShell, temporary profile `D:\Kapuna_Smoke\llm.client-api.json`. Checks used fresh sessions A and B. Secrets, tokens, and session IDs are omitted; Ollama was neither stopped nor restarted. No code, tests, routes, or committed configuration were changed.

### Actual results

- CAP-01: a valid Bearer token for its own session returned HTTP `200` earlier in this run; a request without Authorization and with a fake query token returned HTTP `401`. The query token did not provide capability.
- CAP-02: POST close for session A returned HTTP `200`, `closed:true`; a subsequent GET status with the old token A returned HTTP `401`.
- A new bootstrap created session B. Its token was 43 characters long, a CSRF token was present, and the new capability token differed from token A.
- GET status for session B with token A returned HTTP `401`; with B's own token it returned HTTP `200`.
- POST close for session B returned HTTP `200`, `closed:true`.

### Outcome and limitations

**CAP-01 and CAP-02: PASS for the listed local Windows scenarios.** The checks covered Bearer-header versus query-token authorization, revocation after close, issuance of a distinct capability on a new bootstrap, cross-session isolation, and clean closure of both test sessions.

This does not verify CAP-03 (idle/absolute expiry), CAP-04 (hash storage and timing-safe comparison), CAP-05 (capability boundaries versus OS identity), Ubuntu, or the full Client API protocol. The **Runtime Host / Client API Implementation Gate remains NOT PASSED**.

---

## Addendum dated 2026-12-26 — LIF-21c: validation, authorization, and read-only polling do not renew TTL (Windows)

**Verification scope:** local Client API Host at `127.0.0.1:3210`, Windows PowerShell, temporary profile `D:\Kapuna_Smoke\llm.client-api.json`. A fresh session was created through `POST /session/bootstrap`; secrets, session IDs, and tokens are omitted. The committed `config/llm.json`, production code, routes, and tests were not changed.

### Actual result

The initial GET status snapshot recorded:
- session idle: `2026-12-26T13:42:10.174Z`;
- session absolute: `2026-12-27T01:12:10.174Z`;
- conversation idle: `2026-12-26T14:12:10.174Z`;
- conversation absolute: `2026-12-27T13:12:10.174Z`.

Three checks then ran:
1. An authenticated repeat GET status succeeded. All four deadlines exactly matched the initial snapshot.
2. GET status without `Authorization` returned HTTP `401`.
3. POST message with valid Bearer and CSRF headers but an empty `text` returned HTTP `400`. Inspection of `conversation-service.js` confirms that empty text is rejected by the `INVALID_INPUT` validation before the orchestrator call; renewal occurs only in the successful message-processing branch.

A final authenticated GET status followed these requests. Session idle, session absolute, conversation idle, and conversation absolute deadlines all remained equal to their initial values.

### Outcome and limitations

**LIF-21c: PASS for the three tested cases on Windows.** Read-only status polling, a request without the capability token, and an empty/invalid message did not renew either session idle or conversation idle TTL; neither absolute deadline changed. The conclusion that the empty message did not invoke the model is based on source-code validation order (validation precedes the orchestrator), not on a separate model instrumentation/trace.

This is local evidence for the current `/session/...` subset on Windows. Ubuntu, a full TTL wait, the remaining LIF/CAP/LCK scenarios, and the full Client API protocol remain open. **The overall Runtime Host / Client API Implementation Gate remains NOT PASSED.** No code, tests, routes, DEC-01..DEC-05, or committed configuration changed.

---

## Addendum dated 2026-12-26 — local proposal-TTL expiry check (LIF-24, Windows)

**Scope:** local Client API Host at `127.0.0.1:3210`, Windows PowerShell, temporary profile `D:\Kapuna_Smoke\llm.client-api.json`, Ollama `ministral-3:3b`. The temporary profile was switched from IPv4 `127.0.0.1:11434` to the reachable IPv6 loopback `[::1]:11434`: IPv4 HTTP requests timed out while IPv6 returned HTTP 200. After restarting only the Kapuna Host, direct Ollama generation succeeded; both Ollama processes were left running. The committed `config/llm.json` was not changed.

### Observed result

Exactly one proposal was obtained through `POST /session/{id}/message`:
- action: `memory.search`;
- permission: `memory.read`;
- arguments: `query=Kapuna_Core`, `type=fact`;
- proposal `expiresAt`: `2026-12-26T13:01:39.568Z`.

Status snapshot while the proposal was pending:
| Field | Value |
|---|---|
| Session idleExpiresAt | `2026-12-26T13:30:39.570Z` |
| Session absoluteExpiresAt | `2026-12-27T00:59:00.130Z` |
| Conversation idleExpiresAt | `2026-12-26T14:00:39.570Z` |
| Conversation absoluteExpiresAt | `2026-12-27T12:59:00.130Z` |
| `proposalsPending` | `true` |

In this run, the proposal's own deadline was earlier than both parent idle deadlines and both absolute deadlines. After waiting 21 seconds beyond `expiresAt`, GET status showed `proposalsPending=false`; GET proposals returned an empty array. All four session/conversation deadlines remained unchanged. A subsequent POST approve for that proposal returned HTTP `404 Not Found`. The proposal was not approved; no memory search was executed.

### Outcome and limitations

**PARTIAL PASS — the branch where the proposal's own TTL expires before both parent TTLs is confirmed: the proposal disappeared from the list and was unavailable for approve (HTTP 404).** This observation does not separately prove an internal `expired` state transition rather than removal/cleanup. The branches where session or conversation idle/absolute expiry occurs before proposal TTL were not tested, nor was a concurrent race at the deadline boundary. Full LIF-24 therefore remains open, and the Runtime Host / Client API Implementation Gate remains **NOT PASSED**.

This is local Windows-only evidence for the current `/session/...` subset. Proposal ID, session ID, and Bearer token are omitted. No code, tests, routes, or committed configuration changed; no Ollama process was stopped.

---

## Addendum dated 2026-12-26 — session revocation blocks approve (LIF-22, Windows)

**Verification scope:** local Host at `127.0.0.1:3210`, Windows/PowerShell, temporary profile `D:\Kapuna_Smoke\llm.client-api.json`, and Ollama with `ministral-3:3b`. No code, routes, or committed configuration were changed. Tokens, session IDs, and proposal IDs are omitted.

### Actual result

On a fresh session, POST message returned HTTP `200` and produced two pending `memory.search` proposals with `memory.read` permission. Before their TTL expired, POST `/session/{id}/close` returned `ok:true`. A subsequent POST `approve` for one exact proposalId using the previous Bearer token returned HTTP `401`. PowerShell exposed an empty response body. The second proposal was not used.

### Conclusion and limitations

**PARTIAL PASS — closing a session blocks a subsequent approve request using the old token.** This confirms that the old token cannot reach a successful approve after session closure; no approve/action execution succeeded. The empty `401` body does not reveal a specific `error.code`. This check does not independently prove the proposal's internal state transition: the request may have been rejected during authentication before proposal lookup. The post-close `reject` branch and session/conversation expiry were not tested in this run.

LIF-22 remains **PARTIAL PASS**, not full PASS. The overall Runtime Host / Client API Implementation Gate remains **NOT PASSED**. This is local Windows evidence; cross-platform verification and the remaining LIF/CAP/LCK criteria remain open. The earlier test session was closed; its token, which had appeared in terminal output, was revoked and is not reused. The new test session was also closed. No code, tests, routes, or committed configuration were changed.

---

## Addendum dated 2026-12-26 — isolated TTL verification after approve (Windows)

**Verification scope:** the same local Host at `127.0.0.1:3210`, Windows/PowerShell, Node.js `v22.23.4`, temporary profile `D:\Kapuna_Smoke\llm.client-api.json`, and Ollama with `ministral-3:3b`. No code or committed configuration was changed. Session IDs, proposal IDs, and tokens are omitted from this documentation.

### Actual result

One `memory.search` proposal was obtained on the active session with `memory.read` permission (its arguments contained only a search query and the `fact` type). A first, separate approve request for the previous proposal returned `NOT_FOUND`; its status snapshot showed that idle and absolute deadlines did not change and `proposalsPending` became `false`. That failed request is not counted as a successful approve and is not used as TTL PASS evidence.

For the new proposal, a status snapshot was taken immediately before approve; POST approve and an immediate GET status were then executed in one PowerShell block:

| Field | Before approve | After approve |
|---|---|---|
| Session idleExpiresAt | `2026-12-26T11:59:51.490Z` | `2026-12-26T12:00:08.226Z` |
| Session absoluteExpiresAt | `2026-12-26T23:27:50.089Z` | Unchanged |
| Conversation idleExpiresAt | `2026-12-26T12:29:51.490Z` | Unchanged |
| Conversation absoluteExpiresAt | `2026-12-27T11:27:50.089Z` | Unchanged |
| `proposalsPending` | `true` | `false` |

POST approve returned `decision:approve`, `success:true`. The session idle deadline moved by **16 minutes 42.736 seconds**; after execution it represented a new 30-minute window from the approve time, accounting for request execution time. Conversation idle and both absolute deadlines remained unchanged.

### Conclusion and status

**PASS — the TTL effect for the tested approve operation is isolated and confirmed.** Together with the previously recorded successful message and reject operations, this confirms the expected behavior for the tested LIF-21b operations: approve/reject renew session idle; only message renews conversation idle; absolute deadlines are not extended. The actual action label in this run was `memory.search`, not `memory.recall`; permission was `memory.read`.

This is local Windows evidence for the tested scenario, not closure of every LIF-21b variant or the full Client API. **LIF-21b overall remains PARTIAL PASS; the Runtime Host / Client API Implementation Gate remains NOT PASSED.** The full protocol, remaining LIF/CAP/LCK criteria, expiry branches, and cross-platform acceptance remain open. No code, tests, routes, DEC-01..DEC-05, or committed configuration were changed.

---

## Addendum dated 2026-12-26 — local approve/reject and TTL verification (Windows)

**Verification scope:** local Host at `127.0.0.1:3210`, Windows/PowerShell, Node.js `v22.23.4`, temporary profile `D:\Kapuna_Smoke\llm.client-api.json`, Ollama with `ministral-3:3b`. Checks were performed after syncing documentation HEAD `17dab28fb4540e78f0594d946523670836d892ce`; production code was unchanged from `1bae638278daf99bebb9eaf652ee11223bbe6e4f`. Tokens and session IDs are not included in this documentation.

### Results

| Check | Actual evidence | Result |
|---|---|---|
| LIF-21b — approve | Exactly one `memory.recall` proposal with permission `memory.read` was obtained; POST approve returned `ok:true`, `decision:approve`, `success:true`. After approve, session idle was `11:48:44.051Z` and conversation idle was `12:18:44.011Z`; neither absolute deadline changed. No status snapshot was taken immediately before approve, so an extension caused specifically by approve cannot be separated from the preceding message renewal. | **PASS — approve execution; TTL effect PARTIAL / not isolated.** |
| LIF-21b — reject | A single `memory.recall` / `memory.read` proposal was obtained on a separate fresh session. Before reject: session idle `11:49:15.187Z`, conversation idle `12:19:15.187Z`. POST reject returned `ok:true`, `decision:reject`, `success:true`. After reject: session idle `11:49:15.194Z` (+7 ms); conversation idle remained `12:19:15.187Z`; neither absolute deadline changed. `proposalsPending` became `false`. | **PASS for the tested reject operation and TTL effect.** |
| LIF-24 / proposal expiry | In a new local Windows run, a `memory.search` / `memory.read` proposal had `expiresAt=13:01:39.568Z`, earlier than session idle `13:30:39.570Z` and conversation idle `14:00:39.570Z`; absolute deadlines were also later. After waiting 21 seconds, GET proposals returned an empty array, `proposalsPending=false`, all deadlines remained unchanged, and POST approve returned HTTP `404`. The proposal was not executed. | **PARTIAL PASS — only proposal-own-TTL-first expiry is confirmed; parent-expiry and boundary-race branches remain untested.** |

**LIF-21b outcome:** overall status remains **PARTIAL PASS**. Successful message and reject showed the expected session idle renewal; message also renews conversation idle. Approve executed successfully, but a separate PASS for its TTL effect requires a status snapshot immediately before and after approve. Absolute deadlines did not change in the successful approve/reject cycles; reject did not renew conversation idle.

### Limitations

These checks were local and Windows-only. They do not close the full Client API protocol, all expiry scenarios, cross-platform criteria, or the Implementation Gate. The **Runtime Host / Client API Implementation Gate remains NOT PASSED**. No code, tests, routes, DEC-01..DEC-05, or committed configuration were changed.

---

## Addendum dated 2026-12-26 — local Client API verification results (Windows)

**Verification scope:** local Host at `127.0.0.1:3210`, Windows/PowerShell, Node.js `v22.23.4`, temporary profile `D:\Kapuna_Smoke\llm.client-api.json`, Ollama with `ministral-3:3b`. Verification was performed against code HEAD `1bae638278daf99bebb9eaf652ee11223bbe6e4f`; committed `config/llm.json` was not changed. Tokens remained in PowerShell variables and are not included in this documentation.

### Confirmed results

| ID | Actual check | Result |
|---|---|---|
| LIF-21a | Bootstrap; GET status and GET proposals; repeat status reads after read-only and unauthenticated requests. Idle deadlines were compared exactly. | **PASS for the tested read-only subset.** GET status, GET proposals, and unauthenticated attempts did not move session/conversation idle deadlines; values matched to the millisecond. This does not prove every possible heartbeat/polling variant or a full TTL wait. |
| LIF-21b | Successful POST message with a neutral request, followed by GET status. | **PARTIAL PASS.** Session idle moved from `11:15:47.981Z` to `11:17:46.714Z`; conversation idle moved from `11:45:47.981Z` to `11:47:46.714Z`; absolute deadlines remained unchanged. Approve/reject were not tested. |
| LIF-21c | Empty message returned HTTP `400 INVALID_INPUT`; missing Bearer and a fake query token returned HTTP `401 SESSION_REQUIRED`. Deadlines for session B were compared with their initial values after each rejection. | **PASS for the tested cases.** Session idle `11:24:40.865Z` and conversation idle `11:54:40.865Z` remained unchanged; absolute deadlines also remained unchanged. |
| CAP-01 | Valid Bearer provided access; a request with a fake `?token=` and no Authorization returned `401 SESSION_REQUIRED`. | **PASS for the header-vs-query check.** The real token was never placed in the URL. |
| CAP-02 | POST close for A returned `200`, `closed:true`; the old token A received `401` after close. Bootstrap B returned `201`; token A received `401` when used against B; B's own token received `200` on GET status. | **PASS for the tested close/reissue/isolation scenarios.** |

### Evidence limitations

The check was local and performed on Windows. It does not close cross-platform criteria, the full Client API protocol, or the Implementation Gate. In particular, approve/reject and their TTL effects, time-based expiry, LIF-22/23/24/25, CAP-03/04/05, remaining LCK scenarios, GUI/browser acceptance, and Ubuntu remain untested or subject to previously recorded limitations. For LIF-21a, the specific read-only requests and deadline comparisons are confirmed, but a full 30-minute observation interval was not performed.

**Outcome:** the results above are point PASS/PARTIAL PASS findings only within the stated scope. All other checklist rows retain their prior status; the **Runtime Host / Client API Implementation Gate remains NOT PASSED**. No routes, code, tests, DEC-01..DEC-05, limits, or configuration were changed by this addendum.

---

## Addendum dated 2026-12-26 — known v1 API limitations (/session/... initial subset)

**Verification status: NOT TESTED. The Implementation Gate remains NOT PASSED.** The items below are limitations of what can be verified through the current initial API subset, not asserted implementation defects. They must not be marked PASS based only on source review or CI.

| ID | Known limitation of the current v1 subset | Status and verification condition |
|---|---|---|
| LIF-25b | One conversation is created per bootstrap; there is no separate conversation creation/management route. Independent conversation idle/absolute lifecycle therefore cannot be isolated and verified through `/session/...`. | **NOT TESTED — known v1 limitation.** Revisit when the full conversation protocol or a separate conversation-management surface exists. |
| LCK-04 | The Host capacity limit of 64 conversations is specified in the DEC and implementation, but the current `/session/...` subset has no route to create separate conversations; the 65th conversation cannot be created through this API. | **NOT TESTED — known v1 limitation.** Do not treat the 64-conversation cap as API-verified until a suitable route/protocol exists. |
| LCK-05 | Verifying the limit of 32 pending proposals requires one controlled provider result containing 33 tool calls/proposals. A normal Ollama model and free-form prompt do not guarantee that response shape. | **NOT TESTED.** A deterministic controlled/mock provider capable of returning exactly 33 tool calls is required; without it, the scenario is not reliably reproducible. |
| LIF-23 | The API exposes no read-only endpoint for inspecting the Host audit sink. The recording of `client_api.inflight_result_discarded_after_expiry` therefore cannot be confirmed using only HTTP requests to the current API. | **NOT TESTED — known v1 observability limitation.** Verification requires access to the local Host log/audit sink outside the API, or a separate decision on a read-only audit surface; no endpoint is added in this task. |

These items remain open limitations of the evidence available for the current v1 subset. They do not authorize API expansion as part of local verification and do not change DEC-01..DEC-05 requirements/values. No route or code is added. Full Implementation Gate acceptance is not claimed.

### LIF-25a scenario clarification

The session idle-TTL extension must be performed **before the current 30-minute idle period expires**—for example, at approximately minute 25. Do not wait a full 30 minutes and only then attempt the extending action: by that point the session should already have expired. After the successful permitted action, begin a new idle interval and let that full interval expire without further permitted activity.

---

## Addendum dated 2026-12-26 — local Implementation Gate verification plan (LIF/CAP/LCK)

**Status: NOT TESTED. The Implementation Gate remains NOT PASSED.** This is a checklist for a future local run by the project owner on Windows with a temporary Ollama profile. None of these scenarios has been executed as part of this plan. Source review, CI, and earlier partial smoke tests do not justify marking these items PASS.

### Safe conditions

- Use only the local Host at http://127.0.0.1:3210, with requests sent from the same Windows machine.
- For message/proposal scenarios, use a temporary Ollama profile outside the repository (for example, D:\Kapuna_Smoke\) and ministral-3:3b. Do not change committed config/llm.json: enabled=false; policy and audio template remain disabled.
- Start each independent scenario with POST /session/bootstrap. Keep sessionId and sessionToken only in variables in the current PowerShell process. Send the token only through Authorization: Bearer; never put it in a URL, file, screenshot, or report.
- Routes in the current subset: POST /session/bootstrap, POST /session/{id}/message, GET /session/{id}/status, GET /session/{id}/proposals, POST /session/{id}/proposals/{proposalId}/approve|reject, and POST /session/{id}/close. PowerShell without a browser Origin does not require a CSRF header; do not add an artificial Origin.
- Send JSON as UTF-8 bytes. Record HTTP status and the safe error.code; never record secrets or the full token.
- This is loopback + local Ollama only. It is not a remote-provider test, GUI/browser acceptance, or verification of OS authentication, vault, or TLS. Those mechanisms are not claimed as implemented. A Windows-only result does not close cross-platform LIF criteria that require both Windows and Ubuntu.

### PowerShell starter

~~~powershell
$base = 'http://127.0.0.1:3210'
$boot = Invoke-RestMethod -Method Post -Uri "$base/session/bootstrap" -ContentType 'application/json' -Body '{}'
$sid = $boot.data.sessionId
$token = $boot.data.sessionToken
$headers = @{ Authorization = "Bearer $token" }
Invoke-RestMethod -Method Get -Uri "$base/session/$sid/status" -Headers $headers
$text = 'A short neutral request that does not ask the model to call tools.'
$json = ConvertTo-Json -Compress @{ text = $text }
$bytes = [Text.Encoding]::UTF8.GetBytes($json)
Invoke-WebRequest -Method Post -Uri "$base/session/$sid/message" -Headers $headers -ContentType 'application/json; charset=utf-8' -Body $bytes
~~~

For expected HTTP 4xx/5xx responses PowerShell may throw; record the actual status code and JSON error body. The exception itself is not a test result.

### LIF — lifetime

| ID | Command / request | Expected result under DEC-01/02 | Status |
|---|---|---|---|
| LIF-21a | Bootstrap; record session idleExpiresAt and absoluteExpiresAt via GET status; repeat only GET status/proposals and wait through a controlled interval. | Reads, polling, and heartbeat do not move the session idle deadline. | **NOT TESTED** |
| LIF-21b | On a fresh session, send a successful POST message. Separately obtain a real proposal and approve it; use another fresh proposal cycle for reject. Read status after each action. | Successful message/approve/reject renew session idle to min(now+30m, absolute). Only an accepted message renews conversation idle to min(now+60m, absolute). Absolute deadlines do not move. | **PARTIAL PASS** — message, reject, and approve TTL tested; approve TTL confirmed by separate before/after snapshots. Remaining criterion limits and cross-platform verification are still open. |
| LIF-21c | Send an invalid message (empty text), a request without a token, and read-only status polls; compare deadlines. | Validation/auth failures and read-only requests renew neither idle TTL. | **PASS for the three tested cases on Windows** — GET status without Authorization: HTTP `401`; empty message: HTTP `400`; read-only polling and the final snapshot left all four deadlines unchanged. Ubuntu and the full 30-minute interval were not tested. |
| LIF-22 | Obtain a pending proposal; wait for session/conversation expiry or close the session via POST close; then retry approve/reject using the exact proposalId. | The proposal immediately becomes non-executable when either parent expires/is revoked; approve/reject cannot execute it. The old token returns 401 after revoke/expiry. | **PARTIAL PASS** — POST close returned `ok:true`; subsequent approve with the old token returned HTTP `401`. Response body was empty; specific error.code and post-close reject were not tested. |
| LIF-23 | Start a long-running message request through Ollama; while it is in flight, wait for parent TTL expiry, then inspect the response and available Host audit log. | The request is not represented as cancelled; its result is not delivered after expiry; the minimal event client_api.inflight_result_discarded_after_expiry is recorded. New actions are rejected. | **NOT TESTED** |
| LIF-24 | Obtain a proposal; compare expiresAt (60 seconds) with session/conversation deadlines; attempt approve before and after the earliest deadline. | Execution is allowed only before the earliest of the three deadlines; after any expiry, approve cannot execute the action. | **NOT TESTED** |
| LIF-25a | Session cycle: bootstrap → at approximately minute 25, before idle expiry, perform a permitted successful message/approve/reject → then 30 minutes without further permitted activity → status/message → new bootstrap. | The extending action must occur before the 30-minute idle TTL expires. After the subsequent idle expiry the old token no longer works; a new bootstrap issues a new sessionId/token. The 12-hour absolute TTL does not move. | **NOT TESTED** |
| LIF-25b | Separate conversation cycle: bootstrap → 60 minutes idle / check 24-hour absolute TTL → message → re-bootstrap. | The conversation expires independently of the session; new messages are rejected and history/temporary data are cleaned according to policy. | **NOT TESTED — BLOCKED by current subset model** |
| LIF-25c | Repeat applicable LIF-21..25 scenarios on Windows and separately on Ubuntu. | Evidence is recorded separately for each OS; Windows evidence is not carried over to Ubuntu. | **NOT TESTED** |

**LIF limitation:** the current ClientApiConversationService stores one conversation per session, and #expire() invalidates the entire session if any session/conversation idle or absolute deadline expires. Therefore independent conversation expiry (including a 24h conversation absolute TTL when session absolute TTL is 12h) cannot be correctly verified through the current subset. LIF-25b is blocked until a separate conversation-management surface exists; DEC-01/02 are unchanged. LIF-23 requires a locally observable audit sink available to the test owner; without it, the result remains NOT TESTED.

### CAP — capability token

| ID | Command / request | Expected result | Status |
|---|---|---|---|
| CAP-01 | Bootstrap; GET status with Authorization: Bearer $token; then request without Authorization but with dummy ?token=not-a-valid-token. | Header token returns 200; query token does not authorize the request and returns 401. The real token is never put in a URL. | **PASS — tested local Windows scenarios; see addendum above** |
| CAP-02 | Bootstrap session A; close A; retry status with old id/token. Then bootstrap session B and try token A with id B. | After close, the old token is invalid (401); new bootstrap issues a different token; token A cannot access B. | **PASS — tested local Windows scenarios; see addendum above** |
| CAP-03 | Wait for idle/absolute expiry and retry with the old token; then bootstrap again. | The old token returns 401; a new capability is issued only by a new bootstrap. | **NOT TESTED** |
| CAP-04 | PowerShell source check: Select-String -Path .\src\client-api\conversation-service.js -Pattern 'tokenHash|createHash|timingSafeEqual'. | The Host stores a SHA-256 hash, not the original token; comparison uses crypto.timingSafeEqual. This is source-level evidence; private state is not exposed over HTTP. | **NOT TESTED** |
| CAP-05 | Check the contract: bearer token grants capability only for one session; verify no request/response claims OS identity. | A capability token is not authentication, is not proof of Windows account/user identity, and does not replace OS authorization. | **NOT TESTED** |

### LCK — locks, capacity, and limits

| ID | Command / request | Expected result | Status |
|---|---|---|---|
| LCK-01 | On one session, send 11 valid POST message requests within one rolling 60-second window; use neutral prompts that do not produce proposals. | First 10 submissions are admitted if no other limit blocks them; the 11th returns HTTP 429 RATE_LIMITED. | **NOT TESTED** |
| LCK-02a | In a separate session, accumulate 40 history entries (role messages; a normal user+assistant exchange adds two entries), then send another message. | More than 40 entries is rejected fail-closed: HTTP 413 CONVERSATION_HISTORY_LIMIT; no silent trim. | **NOT TESTED** |
| LCK-02b | In a fresh session, accumulate more than 80,000 Unicode code points in total history, respecting 16 KiB per user text; send the next message. | HTTP 413 CONVERSATION_HISTORY_LIMIT; no silent trim/rewrite. | **NOT TESTED** |
| LCK-02c | In another fresh session, accumulate more than 256 KiB UTF-8 in history (user and assistant entries); send the next message. | HTTP 413 CONVERSATION_HISTORY_LIMIT; no silent trim/rewrite. | **NOT TESTED** |
| LCK-03 | Create 8 sessions through bootstrap, then issue a 9th POST /session/bootstrap. | First 8 are created; the 9th returns HTTP 429 SESSION_LIMIT. | **NOT TESTED** |
| LCK-04 | Attempt to create the 65th conversation through the target conversation-creation API. | The 65th conversation must return HTTP 429; Host cap is 64. | **NOT TESTED — BLOCKED: conversation-creation route is absent from the current /session subset** |
| LCK-05 | Obtain 33 pending proposals in one message result; query GET proposals. | Host fails closed: HTTP 429 PENDING_PROPOSAL_LIMIT; proposals beyond the cap do not remain executable. | **NOT TESTED** |
| LCK-06 | POST a JSON body of 65,537 bytes to the local API (for example, bootstrap with a large unknown field). | HTTP 413 BODY_TOO_LARGE before JSON/runtime dispatch; body limit is 65,536 bytes. | **NOT TESTED** |
| LCK-07 | In a fresh session, send user text of 16,385 UTF-8 bytes; repeat at the 16,384-byte boundary in another session. | 16,385 bytes → HTTP 413 USER_TEXT_TOO_LARGE; 16,384 passes this boundary check (history/rate/model checks are separate). | **NOT TESTED** |
| LCK-08 | Start 4 long-running message requests concurrently in 4 different sessions (PowerShell background jobs + a slow local Ollama prompt); while active, send a 5th request from a fifth session. | Four Host-wide active requests are admitted; the 5th returns HTTP 429 ACTIVE_REQUEST_LIMIT. Record overlapping request intervals; an Ollama queue alone does not prove the Host cap. | **NOT TESTED** |

**Reproducibility limits:** the current subset has no route to create 64 conversations. The 32-proposal cap can be tested only if one controlled model result actually contains 33 proposals; a free-form prompt does not guarantee that output shape. The code counts history role entries, not HTTP message submissions. Use a fresh session for each independent limit and record exact UTF-8 sizes and HTTP status.

### Result record

For each ID, record separately: date/time; commit SHA; Windows build/PowerShell/Node.js versions; temporary Ollama profile and model tag; exact request/size/concurrency count; actual HTTP status and safe error code; expected vs actual result; redacted audit excerpt; PASS/FAIL/BLOCKED. Do not attach bearer/CSRF tokens, full headers, or private data.

**Current outcome:** all items remain **NOT TESTED**. LIF-25b and LCK-04 are additionally blocked by the missing independent conversation surface; LCK-05 depends on a deterministic 33-proposal result. This plan does not claim LIF/CAP/LCK acceptance and does not change **Implementation Gate: NOT PASSED**.

## Addendum dated 2026-12-26 — source review and CI #1023

The exact source HEAD `0571dec20b6d7ae96f14f09a3e9facadaee67de1` on `main` was reviewed. The temporary external profile was locally verified: Ollama enabled, model `ministral-3:3b`, base URL `http://127.0.0.1:11434`, timeout 120000 ms, 6000-character input/output limits, and 512 max output tokens. The committed `config/llm.json` was unchanged.

Client API uses `ClientApiConversationService → LLMToolRequestOrchestrator → LLMClient → Ollama provider`; CLI `диалог` uses a separate conversation-session path. `runtime-context.js` supplies provider/model metadata and tool-calling capability. `context-manager.js` validates limits without rewriting messages. No programmatic substitution of “Недоступно данные для ответа” was found in the reviewed path: the orchestrator passes through `response.result.content`, and the Ollama provider passes through `body.message.content`. The raw Ollama response for the problematic request was not saved, so the phrase's origin remains undetermined.

An unconfirmed source-review candidate was found in continuation flow: after approve/reject, continuation may return new `result.proposals` that the reviewed path does not add to the session proposal collection. Current `testes/client-api.test.js` does not test continuation returning new proposals. This is not a reproduced runtime failure; a dedicated regression test and controlled live probe are required. No fix was made.

GitHub Actions [Tests #1023](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51914654538), Run ID `51914654538`, verified exact HEAD `0571dec20b6d7ae96f14f09a3e9facadaee67de1`: Windows and Ubuntu Node.js 22 jobs succeeded; Run tests and the 343-case Tekken token-ID diagnostic passed on both platforms; Windows memory-storage replacement passed and its Windows-only step was skipped on Ubuntu. This is CI for the exact source HEAD, not full Client API acceptance or CI for the new documentation commit.

Open items include raw response capture, continuation regression, live 10/min message rate, header/URL/JSON-depth/response-byte limits, the full `/api/v1/conversations/...` protocol, SSE/reconnect, idempotency, complete Host lock/recovery, LIF/CAP/LCK acceptance, and Web/Electron. One HTTP 502 `REQUEST_FAILED` remains unexplained. **The Implementation Gate remains NOT PASSED.**

The continuation candidate requires a regression test and reproduction before it can be classified as a confirmed defect. No implementation change is made at this stage, and the Gate status is unchanged.

## Addendum dated 2026-12-26 — CI for the exact documentation HEAD

GitHub Actions [Tests #1014](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51914258111) verified the exact preceding HEAD `8e80d6f47ceadb41be9d92f99c46d220272cc698`: workflow success; Node.js 22 Windows and Ubuntu jobs, Run tests, and the 343-case Tekken token-ID diagnostic succeeded on both platforms. Windows memory-storage replacement verification passed; the Windows-only step was skipped on Ubuntu. This confirms CI for the preceding documentation checkpoint, but does not close Client API acceptance criteria. **The Implementation Gate remains NOT PASSED.**

## Addendum dated 2026-12-26 — new verification results

Full local npm test: **791/791 PASS, 0 failed, 0 cancelled, 0 skipped, 0 todo** (60.966 s); separate Client API suite — **15/15 PASS**. CI #1005 verified the preceding HEAD 39f3c776a205787db1790c8137b04005ba0768c6: 791/791 on Windows and Ubuntu, Lab token-ID diagnostic 343/343 on both platforms.

Manual HTTP checks confirmed Origin/Host 403, body 413, Content-Type 415, malformed JSON 400, query-token 401, no direct memory-write route 404, read rate 60/61 (429), capacity 8/9 sessions (429), user text 16,385 bytes (413), cross-session isolation, and proposal ownership. The temporary Ollama profile with ministral-3:3b passed message/proposal/approve/reject scenarios.

The live 10/min message rate, header/URL/JSON-depth/response-byte limits, and real-time TTL expiry were not tested. One HTTP 502 remains unexplained. The full protocol, SSE, idempotency, Host lock/recovery, and Web/Electron are not confirmed. **The Implementation Gate remains NOT PASSED.** Source code and committed configuration were unchanged; historical entries are preserved.

## Addendum dated 2026-12-26 — live Client API / Ministral approval probe

After the previous local check, a temporary profile outside the repository was used at `D:\Kapuna_Smoke\llm.client-api.json`: Ollama + `ministral-3:3b`, context window 4096; the committed `config/llm.json` was not changed. PowerShell sent JSON as a UTF-8 byte array.

Confirmed: a real Russian-language message path through Client API; model-generated `memory.recall` proposal with permission `memory.read`; and HTTP approval through the existing Gate, returning `success: true`. The subsequent model response stated that no matching records were found in available memory. The raw tool payload was not separately captured, so the exact tool result was not independently inspected. No write action was requested.

The first direct Ollama request using a string JSON body returned an irrelevant answer; the retry with explicit UTF-8 transmission succeeded. One earlier Client API request returned HTTP 502 `REQUEST_FAILED`; its root cause remains undetermined. Later UTF-8 message and proposal/approval scenarios passed.

Detailed evidence and limits: [local verification report](./En_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md). This adds evidence for the initial loopback subset but does not close the full protocol, HTTP boundary/security, LIF/CAP/LCK, Host lifecycle/recovery, or Web/Electron work. **The Implementation Gate remains NOT PASSED.** Earlier entries are preserved.

## Addendum dated 2026-12-26 — initial Client API implementation and local verification

The 2026-12-25 entry below records the state at the time the Gate was approved. After that checkpoint, the initial loopback-only Client API implementation was added: `/session/bootstrap`, `/session/{id}/message`, proposals, approve/reject, status, and close. The test-correction commit `594cc263855b66846cf4af21981b35c8da01de5c` was verified by CI #991 (Run ID `51896331518`): Windows and Ubuntu each reported 791/791, 0 failed, 0 skipped; Tekken token-ID diagnostics were 343/343.

Manual local verification on 2026-12-26 confirmed bootstrap, proposal/status reads, close, and HTTP 401 after close. With LLM disabled in the committed configuration, the message path returned HTTP 503 (the source branch identifies this as `LLM_DISABLED`). A real request through Client API to the selected model `ministral-3:3b` has not yet been made. Details: [local verification report](./En_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md).

This subsequent progress does not pass this Implementation Gate. The full protocol, HTTP approval lifecycle with real proposals, security/boundary tests, LIF/CAP/LCK evidence, Host lifecycle/recovery, Web/Electron, and remote access remain open. **The Implementation Gate remains NOT PASSED.** Earlier entries are preserved as historical snapshots.

# Runtime Host and Client API v1 Implementation Gate


## 2026-12-25 — Addendum: DEC-01/02 approved; implementation remains unauthorized

DEC-01 and DEC-02 are approved as v1 project requirements for local loopback at 127.0.0.1 only: session 30-minute idle / 12-hour absolute; conversation 60-minute idle / 24-hour absolute. Remote/multi-user operation is excluded pending a separate review after OS authentication + vault (Stage 4 deferred).

Session idle is renewed only by an accepted message/command, proposal approval, or proposal rejection. Conversation idle is renewed only by an accepted user message. Heartbeats, polling, history reads, SSE, failed requests, and retries do not renew TTL. Absolute TTL is never extended.

Expiry/revocation of either parent immediately invalidates pending proposals. The 60-second proposal TTL is an independent maximum; the earliest of proposal TTL and either parent deadline wins. An in-flight request is not cancelled; if a parent expires before completion, the result is discarded without user delivery and a minimal audit event is recorded.

Values are configurable defaults for future implementation; current configuration remains unchanged and no new mechanisms are enabled. LIF validation is mandatory on Windows and Ubuntu. DEC-01/02 are approved but NOT TESTED. **Implementation Gate remains NOT PASSED; implementation is not authorized.**

[Русская версия](../../../Ru/Technical/Architecture/Ru_RUNTIME_HOST_CLIENT_API_IMPLEMENTATION_GATE_V1.md)

## Addendum dated 2026-12-25 — consolidated Implementation Gate v1

**Status: NOT PASSED. Implementation is not authorized.** This document consolidates the decisions, candidates, blockers, and evidence required before implementing Runtime Host, Client API, Web, and Electron. It is a control register, not an immediate coding specification or a change to existing ADR decisions.

## Purpose and status rules

This document is the single checkpoint before implementation begins. Detailed contracts remain in their respective ADRs and specifications; this register identifies what is recorded, what still requires a decision, and what must prove readiness.

- **Recorded in design** — a boundary or behaviour is documented in the architecture; this does not prove implementation exists.
- **Security policy** — a mandatory boundary that future implementation must not bypass.
- **Candidate** — a proposed option or number not approved by the project owner.
- **Blocker** — an unresolved issue that prevents safe implementation of the affected scope.
- **Verification required** — a decision must be demonstrated by code and tests on target platforms.
- **Passed** — only when a specific verifiable result and evidence link exist.

An absent blocker entry does not mean the issue is resolved. A successful general CI does not close platform, browser, Electron, or load checks that CI does not run.

## Recorded architectural baseline

The following points are already documented and must be preserved during further design:

| Area | Recorded position | Boundary |
|---|---|---|
| Runtime ownership | One Runtime Host per user profile | Web/Electron do not create an independent runtime |
| Network | Loopback only; baseline 127.0.0.1 | LAN/WAN and external-interface fallback prohibited |
| Port | OS-assigned ephemeral port | Publish descriptor only after bind and readiness |
| Internal objects | Ownership remains inside Host | Clients receive allowlisted DTOs only |
| Web | UI and API are served by one Host/origin | Origin/Host/CSRF/DNS-rebinding protection required |
| Electron | Main owns spawn/attach; renderer never launches processes | Preload is a fixed typed allowlist |
| Sessions | Temporary and owned by one Host instance | Restart revokes sessions; credentials are not automatically recovered |
| Conversation/request | One active request per conversation | Host is the source of truth for state |
| Disconnect | Window/network/SSE/IPC loss is not cancellation | Cancel is a separate operation by request ID |
| Approval | One host-owned approval gate | Exact proposal ID only; at most one execution |
| Actor | Structural routing/audit label | Not authentication or proof of identity |
| Policy | Read-only auto-approval is constrained by host policy | Disabled by default; write/external actions require human approval |
| SSE | Event delivery and reconnect only | Not used for mutation or approval |
| Restart | No replay of unfinished requests or side effects | Unknown outcome is not presented as success/cancellation |
| Audio | Microphone does not activate at launch | Always-on/wake-word/background recording excluded from v1 |

This baseline does not mean that Host, API, Web, or Electron have been implemented.

## Mandatory security policies

The following constraints are hard project boundaries, not candidates for weakening:

1. The model, renderer, and browser receive no internal objects, permissions, provider credentials, permits, or direct MemoryStore/ActionRegistry access.
2. A client cannot assign a trusted actor, permission, action arguments, execution context, or approval permit.
3. Every consequential action passes through the existing approval gate; policy-approved read-only actions are clearly distinguished from human approval.
4. Error, timeout, disconnect, expiry, unknown ID, and no response are not consent.
5. Session credentials are never placed in URLs, fragments, localStorage/sessionStorage, descriptors, renderer, or ordinary logs.
6. Web mutations require strict Origin/Host and CSRF validation; wildcard CORS is prohibited.
7. Electron renderer receives no Node APIs, filesystem access, arbitrary IPC, arbitrary URL/HTTP proxy, or process-launch authority.
8. DTOs are built from allowlists; stack traces, secrets, internal paths, and sensitive arguments are not returned to clients and are redacted from logs.
9. All transport and resource limits fail closed; overflow must not trigger hidden retries or bypass the gate.
10. Remote/LAN/multi-user operation is prohibited without a separate principal model, OS-level authentication, secret vault, TLS, and a new threat assessment.

## Numeric limits: approved TTLs and remaining candidates

| Topic | Proposal | Why not accepted |
|---|---|---|
| Single-instance lock | OS-backed lock; if unsuitable, test atomic mkdir as an alternative | No completed prototype or crash/recovery tests on Windows/Ubuntu |
| Bind | 127.0.0.1 + ephemeral port; IPv6 ::1 separately | Platform behaviour and conflicts require testing |
| Session TTL | **APPROVED v1, local-only:** 30-minute idle; 12-hour absolute | LIF validation on Windows/Ubuntu remains required; remote/multi-user excluded |
| Conversation TTL | **APPROVED v1, local-only:** 60-minute idle; 24-hour absolute | LIF validation on Windows/Ubuntu remains required; active-request expiry behaviour must be tested |
| Idempotency | 16–128 ASCII characters; 10-minute retention | Record caps, scope, cleanup, and replay tests required |
| SSE replay | 256 events/conversation; proposed byte caps | Payload cap, heartbeat, idle timeout, and overflow tests required |
| HTTP/JSON | 64 KiB body; 16 KiB user text; 16 KiB headers; 4 KiB URL; depth 16 | Agreement and measurement of full response/serialization costs required |
| Session/Host caps | 8 sessions; 64 conversations; 4 active requests; 32 pending proposals; 16 SSE streams | Candidates require load evidence and fairness review |
| Other limits | Up to 50 messages/page; 256 KiB response; 16 KiB safe proposal projection; bounded replay/history/idempotency stores | Unified byte/count caps require agreement |
| Rate limits | 10 messages/min and 60 reads/min/session | Burst/window algorithm, Retry-After, and health/events budgets required |
| Shutdown | 15-second overall deadline with stage budgets | Stuck provider/action and real resource cleanup tests required |

DEC-01/02 TTLs are approved for local-only v1 but remain unvalidated. All other values and options above remain proposals from Resource Limits Proposal v1.1 and related ADRs. They must not be copied into runtime configuration or used to authorize implementation without a separate project-owner decision.

## Open blockers

| Blocker | Required decision | Minimum closure evidence |
|---|---|---|
| Lock and recovery | Concrete mechanism, ACL, descriptor ownership, stale recovery | Windows/Ubuntu prototype; crash, PID reuse, concurrent startup, stale-state tests |
| Host launcher/discovery | Web launcher/CLI contract; Electron packaged entrypoint and orphan-Host behaviour | Documented lifecycle and attach/spawn/stop ownership tests |
| Session lifecycle | Bootstrap, rotation, revoke/logout, idle/absolute expiry, multi-client semantics | Expiry, theft/replay, and restart contract tests |
| DTOs and errors | Complete allowlist schemas, unknown-field policy, safe errors | Schema tests and JSON/SSE/error secret scan |
| HTTP boundary | Header/URL/body/JSON-depth/response-byte limits, content types, bind validation | Boundary and malformed/oversized request tests |
| Pagination/history | Cursor, ordering, max page size, response cap, retention behaviour | Snapshot/cursor tests, including stale/foreign cursor |
| SSE | Event allowlist, event/byte caps, heartbeat, idle timeout, replay/reset | Reconnect, overflow, cross-instance cursor, and slow-client tests |
| Idempotency | Key format/scope, record cap, retention, payload equality | Same-key/same-payload and same-key/different-payload tests without repeated side effect |
| Approval | Atomic decision, exact proposal ID, expiry recheck, one-use execution | Concurrency, replay, expiry, and permission regression tests |
| Capacity/fairness | Host-wide concurrency, per-session caps, backpressure, rate-limit algorithm | Load tests and predictable 409/429/503 responses |
| Cancellation/deadlines | API deadline, provider timeout, cancellation grace, and unknown outcome | Integration tests for stuck operations and shutdown |
| Logging/privacy | Redaction policy, retention, minimal security events | Automated secret scan and error/log payload review |
| Threat model | Close the mandatory threat matrix against the concrete implementation | Browser/Electron/Host integration tests and a repeated threat review |

An affected surface is not ready while its blocker remains open. Isolated prototyping may be separately scoped only after explicit authorization and must not be enabled in the user-facing runtime.

## Admission sequence

Recommended order after explicit project-owner authorization:

1. **Close design decisions:** approve candidates, limits, schemas, lifecycle, and the exact first-implementation scope.
2. **Host foundation:** lock, runtime directory/ACL, descriptor, bind, readiness, instance ownership, launch/stop, and crash recovery.
3. **Client API contract:** session bootstrap, DTOs, errors, idempotency, pagination, request lifecycle, and bounded SSE.
4. **Browser security:** same-origin bootstrap, Origin/Host validation, CSRF, DNS-rebinding protection, cookie policy, and rate limits.
5. **Electron adapter:** packaged main spawn/attach, preload allowlist, renderer isolation, IPC validation, and orphan-Host policy.
6. **Security integration:** approval atomicity, replay/race, secret redaction, DoS/resource limits, and recovery.
7. **Cross-platform evidence:** repeatable Windows/Ubuntu tests, load measurements, bilingual documentation checks, and CI on the exact HEAD.
8. **Release review:** repeat threat assessment, dependency/license/packaging review, and a separate explicit decision to enable the surface.

This sequence does not authorize starting any stage. Implementation requires a separate explicit user instruction and closure of the relevant blockers.

## Implementation Gate pass criteria

The gate may change to PASSED only when all conditions are met:

- the project owner explicitly approves v1 scope, architecture decisions, and every candidate parameter that will enter implementation;
- all blockers required for the selected scope have documented decisions and owners;
- lock/discovery/lifecycle and credential handling are validated on Windows and Ubuntu;
- browser, Electron IPC, DTO/error/logging, approval replay/race, and resource-exhaustion tests are implemented and pass;
- the mandatory Threat Model matrix is completed; residual risks are explicitly accepted rather than hidden;
- CI verifies the exact commit, and results/limitations are recorded in paired RU/EN checkpoint documents;
- no unintended source/config/secrets/workflows/releases/tags changes exist and no current safe defaults are bypassed.

Until every condition is met, the status remains **NOT PASSED**. A successful documentation CI run alone does not change this status.

## Current outcome and related documents

**As of 2026-12-25: Implementation Gate NOT PASSED.** Host, Client API server, Web, and Electron remain design targets; this document does not claim they exist or authorize implementation. Stage 7 remains open. Safe defaults and existing configuration remain unchanged.

- [Architecture Decision Review v1](./En_ARCHITECTURE_DECISION_REVIEW_HOST_CLIENT_V1.md)
- [Runtime Host and Client API v1 Threat Model](../Security/En_RUNTIME_HOST_CLIENT_API_THREAT_MODEL_V1.md)
- [Resource Limits Proposal v1.1](./En_HOST_CLIENT_RESOURCE_LIMITS_PROPOSAL_V1_1.md)
- [Single-instance Host Lock Options](./En_HOST_SINGLE_INSTANCE_LOCK_OPTIONS_V1.md)
- [Client API v1 Specification](./En_CLIENT_API_PROTOCOL_SPEC.md)
- [Runtime Host Lifecycle](./En_RUNTIME_HOST_LIFECYCLE_DESIGN.md)
- [Client API and Host Boundary ADR](./En_CLIENT_API_HOST_BOUNDARY_DESIGN.md)
- [Client Surface Interaction Contract](./En_CLIENT_SURFACE_INTERACTION_CONTRACT.md)
- [Electron Desktop Surface](./En_ELECTRON_DESKTOP_SURFACE_DESIGN.md)
