## Addendum dated 2026-12-26 — Client API source review and CI #1023

The exact source HEAD `0571dec20b6d7ae96f14f09a3e9facadaee67de1` on `main` was reviewed. The temporary external profile was locally verified: Ollama enabled, model `ministral-3:3b`, base URL `http://127.0.0.1:11434`, timeout 120000 ms, 6000-character input/output limits, and 512 max output tokens. The committed `config/llm.json` was unchanged.

Client API uses `ClientApiConversationService → LLMToolRequestOrchestrator → LLMClient → Ollama provider`; CLI `диалог` uses a separate conversation-session path. `runtime-context.js` supplies provider/model metadata and tool-calling capability. `context-manager.js` validates limits without rewriting messages. No programmatic substitution of “Недоступно данные для ответа” was found in the reviewed path: the orchestrator passes through `response.result.content`, and the Ollama provider passes through `body.message.content`. The raw Ollama response for the problematic request was not saved, so the phrase's origin remains undetermined.

An unconfirmed source-review candidate was found in continuation flow: after approve/reject, continuation may return new `result.proposals` that the reviewed path does not add to the session proposal collection. Current `testes/client-api.test.js` does not test continuation returning new proposals. This is not a reproduced runtime failure; a dedicated regression test and controlled live probe are required. No fix was made.

GitHub Actions [Tests #1023](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51914654538), Run ID `51914654538`, verified exact HEAD `0571dec20b6d7ae96f14f09a3e9facadaee67de1`: Windows and Ubuntu Node.js 22 jobs succeeded; Run tests and the 343-case Tekken token-ID diagnostic passed on both platforms; Windows memory-storage replacement passed and its Windows-only step was skipped on Ubuntu. This is CI for the exact source HEAD, not full Client API acceptance or CI for the new documentation commit.

Open items include raw response capture, continuation regression, live 10/min message rate, header/URL/JSON-depth/response-byte limits, the full `/api/v1/conversations/...` protocol, SSE/reconnect, idempotency, complete Host lock/recovery, LIF/CAP/LCK acceptance, and Web/Electron. One HTTP 502 `REQUEST_FAILED` remains unexplained. **The Implementation Gate remains NOT PASSED.**

This addendum records the source re-review and does not replace earlier manual results. Previously passed message/proposal/approve/reject scenarios, cross-session isolation, and HTTP boundary/TTL/limit checks retain only the evidence scope stated in their earlier entries. Source, tests, config, workflows, permissions, secrets, and Ollama settings were unchanged; historical entries are preserved.

## Addendum dated 2026-12-26 — exact documentation-head CI checkpoint

GitHub Actions [Tests #1014](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51914258111), Run ID 51914258111, verified the exact HEAD `8e80d6f47ceadb41be9d92f99c46d220272cc698` (the preceding documentation checkpoint): the overall workflow concluded **success**. Node.js 22 jobs on Windows and Ubuntu succeeded; the Run tests step and the original 343-case Tekken token-ID diagnostic succeeded on both platforms. The Windows memory-storage replacement check also passed; the corresponding Windows-only check was skipped on Ubuntu. This is hosted CI for the exact preceding HEAD, not a new local run or separate Client API acceptance.

## Addendum dated 2026-12-26 — full local test run and extended Client API verification

**Full local npm test: PASS — 791/791, 0 failed, 0 cancelled, 0 skipped, 0 todo; 60.966 s.** The complete summary was supplied by the user from Windows PowerShell. Separate Client API suite node --test testes/client-api.test.js — 15/15 PASS.

GitHub Actions [Tests #1005](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51911803708), Run ID 51911803708, verified the preceding exact HEAD 39f3c776a205787db1790c8137b04005ba0768c6: 791/791, 0 failed on Windows and Ubuntu; Lab Tekken token-ID diagnostic 343/343 on both platforms. This CI predates this documentation commit.

### Manual Client API checks

Local Host: 127.0.0.1:3210; temporary external Ollama profile used ministral-3:3b. The committed config/llm.json was not changed.

- Real message path, read-only memory.recall proposal, HTTP approve and reject through the Gate — PASS.
- Two sessions: cross-session token access returned HTTP 401; a foreign token could not read or approve the proposal; the proposal remained in its owning session. Both sessions were closed.
- Untrusted Origin — 403; spoofed Host — 403; 70,000-character body — 413; incorrect Content-Type — 415; malformed JSON — 400; query-string token — 401; POST /memory/write — 404.
- 60 status reads succeeded, the 61st returned 429; 8 sessions were created, the 9th returned 429; a 16,385 UTF-8-byte message returned 413.
- Status returned TTL deadlines: session idle 30 min, absolute 12 h; conversation idle 1 h, absolute 24 h. Status reads do not renew TTL; absolute TTL is not extended. Real-time expiry waiting was not performed.

### Limitations

The live 10/min message-rate limit, header-size, URL-length, JSON-depth, and response-byte limits were not tested. One earlier HTTP 502 REQUEST_FAILED remains unexplained. The raw memory.recall payload was not separately captured in one approval run. The full /api/v1/conversations/... protocol, SSE/reconnect, idempotency, complete Host lock/recovery, LIF/CAP/LCK acceptance, Web/Electron, and remote access are not confirmed.

**Result:** local npm test — PASS (791/791); listed manual scenarios — PASS within their limited scope; full Client API v1 and the Implementation Gate — **NOT PASSED**. The committed config/llm.json, source, tests, permissions, workflows, and Ollama settings were unchanged. Historical entries are preserved.

## Addendum dated 2026-12-26 — live Ministral through Client API and approval probe

**Temporary profile:** the application was restarted with `--llm-config D:\Kapuna_Smoke\llm.client-api.json`; the profile is outside the repository. It explicitly enabled the Ollama provider and selected `ministral-3:3b` (context window 4096). Read-only auto-approval was disabled and its action list was empty. The committed `config/llm.json` was not changed.

### Observed results

| Scenario | Observation | Result |
|---|---|---|
| Direct Ollama `POST /api/chat` using a PowerShell JSON string | The model returned an irrelevant answer and incorrectly classified the input as Arabic | Semantic check failed |
| Direct request repeated with explicit UTF-8 bytes | `ministral-3:3b` answered in Russian: “Connection with you has been established successfully!” | PASS |
| `POST /session/bootstrap` with the temporary profile | A new Client API session was created | PASS |
| `POST /session/{id}/message` with an explicit UTF-8 body | The model returned a meaningful Russian response; `awaitingApproval: false`, `proposals: []` | PASS |
| Read-only `memory.recall` request | A `memory.recall` proposal was created with permission `memory.read` and a query about the LLM model in Kapuna_Core; `awaitingApproval: true` | PASS |
| `POST /session/{id}/proposals/{proposalId}/approve` | API returned `decision: approve` and `success: true` | PASS |
| Follow-up message asking for the search result | The model stated that no matching records were found in available memory | Response received; raw tool payload was not separately captured |

The proposal was read-only (`memory.read`); no write action was requested. The follow-up response must not be interpreted as evidence that a matching record exists: the model reported no data found. Since the raw tool response was not captured separately, the exact `memory.recall` result was not independently inspected.

### Encoding and the earlier HTTP 502

The direct Ollama test and Client API test succeeded after serializing JSON and sending the body as a UTF-8 byte array with `Content-Type: application/json; charset=utf-8`. The initial direct request using a string body produced an irrelevant response. This demonstrates the importance of correct UTF-8 transmission by the PowerShell test client, but does not prove that encoding alone caused every earlier failure.

One earlier Client API message request in this test series returned HTTP 502 `REQUEST_FAILED`. The application log contained no actionable request-level diagnostic identifying the root cause. Subsequent correctly encoded message and proposal/approval scenarios passed; the cause of that 502 remains undetermined.

### Evidence boundaries

- Real LLM message path through Client API to `ministral-3:3b` — **PASS** with a temporary external profile.
- Read-only proposal generation and HTTP/Gate approval — **PASS**.
- Raw `memory.recall` tool-result contents — **NOT INDEPENDENTLY CAPTURED**; the subsequent model response reported no matching records.
- This does not establish full Client API v1 completion or pass all approval/rejection/expiry branches, HTTP boundary security, LIF/CAP/LCK scenarios, Host recovery, or Web/Electron.
- The Implementation Gate remains **NOT PASSED**.
- The committed `config/llm.json` and source code were not changed. The temporary profile is outside the repository. No write actions were requested in this test.
- Previously observed memory SHA-256 values matched the earlier recorded Stage 7 control values, but a fresh before/after hash pair was not captured immediately around this Client API run. Therefore, strict memory immutability for this run is not claimed.

# Client API — local verification results for the initial loopback subset

**Date:** 2026-12-26  
**Repository and tested revision:** `Tavern-traveler/Kapuna_Core`, branch `main`, HEAD `5faddc8ed38d3cba1dc9121e8014582c833b7cd8`  
**Environment:** Windows PowerShell; local Runtime Host; HTTP loopback `127.0.0.1:3210`.  
**Project model:** `ministral-3:3b` (Ministral 3:3B).

## 1. Scope

The test covered the already implemented initial Host-owned Client API subset, not the full target `/api/v1/conversations/...` protocol. The application was launched with the normal `npm start` command. Startup output confirmed core initialization, MemoryStore and WorkingMemoryStore initialization, registration of 23 system actions, and successful startup. A successful bootstrap confirmed that the HTTP API was reachable on loopback.

The Ollama daemon was running separately from Karina. However, this test used the repository's committed safe configuration: `enabled: false`, `defaultProvider: "mock"`, and `providers.ollama.enabled: false`. Therefore, a running Ollama process did not mean that Client API was using the model. `ministral-3:3b` is the project's selected model and was used in the earlier Stage 7 smoke test; **no real Ministral request was made through Client API during this test**.

## 2. Manual HTTP scenario results

| Scenario | Observation | Result |
|---|---|---|
| `POST /session/bootstrap` | Session created; session ID and token returned; token length was 43 characters | PASS |
| `GET /session/{id}/proposals` | Successful JSON envelope; proposal list empty | PASS |
| `GET /session/{id}/status` | Successful JSON envelope containing session, conversation, and notifications | PASS |
| `POST /session/{id}/close` | Successful JSON envelope with `closed: true` | PASS |
| `GET /session/{id}/status` after close | HTTP 401; closed session was no longer authorized | PASS |
| Second `POST /session/bootstrap` | A new session was created | PASS |
| `POST /session/{id}/message` with LLM disabled | HTTP 503 | PASS — fail-closed |

Protected requests used `Authorization: Bearer ...`, together with the expected `Host: 127.0.0.1:3210` and `Origin: http://127.0.0.1:3210`. The positive path with valid headers was tested; negative Host/Origin cases were not tested in this session.

### HTTP 503 interpretation

The source code in `ClientApiConversationService.message()` returns `503 LLM_DISABLED` when the Host receives `llmEnabled: false`. `src/index.js` derives this value from `llmConfig.enabled === true`. The observed HTTP 503 matches this fail-closed branch. PowerShell confirmed the status, but the error body could not be reliably extracted from `Invoke-WebRequest`; therefore, `LLM_DISABLED` is confirmed here from source inspection, not from a separately captured HTTP response body.

## 3. What this test establishes

- The Host started with the committed safe configuration and served bootstrap.
- Session creation, proposal-list and status reads, session close, and rejection of subsequent authorization worked in the tested manual scenarios.
- With LLM disabled, message submission returned HTTP 503 rather than proceeding through normal request processing.
- The positive path using a Bearer token and expected Host/Origin headers passed.

## 4. Not tested / still open

- **A real request through Client API to `ministral-3:3b` was not made.** That requires a separate temporary profile outside the repository with explicit LLM enablement and Ollama selection; the committed `config/llm.json` must remain unchanged.
- The `--llm-config <path>` startup option exists in `src/index.js` and allows a separate profile to be supplied. The temporary profile was not created and the application was not launched with it during this session.
- A real model response, model-generated proposal through Client API, HTTP approve/reject, continuation after a decision, resource/rate limits, clock-based expiry, concurrency, body limits, rejected Host/Origin cases, Host restart, and other LIF/CAP/LCK scenarios were not tested.
- Local `npm test` and the full automated Client API suite were not run as part of this manual session.
- This test does not pass the Implementation Gate or establish full Client API v1 completion.

## 5. Related CI evidence

- CI #991 / Run ID `51896331518` verified corrective implementation HEAD `594cc263855b66846cf4af21981b35c8da01de5c`: Windows and Ubuntu each reported **791 passed / 0 failed / 0 skipped**, with Tekken token-ID diagnostics **343/343**. This is automated repository verification, not a manual Client API run with the real model.
- CI #994 / Run ID `51899435287` verified the baseline HEAD for this local session, `5faddc8ed38d3cba1dc9121e8014582c833b7cd8`; the workflow completed successfully on Windows and Ubuntu. This run predates the documentation commit containing this report and is not CI verification of the report itself.

## 6. Status

**Manual verification of the basic loopback/session-lifecycle subset — PASS within the listed scope. Real LLM message path through Client API — NOT TESTED. Full Client API v1 and Implementation Gate — NOT PASSED.**

The committed `config/llm.json` was not changed. No source code, tests, configuration, permissions, workflows, secrets, or Ollama settings were changed during this manual verification. The next step is a separate launch with a temporary external Ollama profile for `ministral-3:3b`, followed by a real-response check through Client API.
