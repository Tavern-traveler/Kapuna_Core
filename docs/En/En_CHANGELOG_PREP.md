## 2026-12-26 — LIF-25b source review: session/conversation expiry coupling

Read-only review of exact source HEAD `7271cfff4ac08a9bb99b4c268023f71e6833ad45` found that `ClientApiConversationService.#expire()` invalidates and deletes the whole session when any session or conversation idle/absolute deadline expires. `#invalidate()` closes the session, cancels pending proposals, clears the token hash, and audits session invalidation. The approved policy requires independent session and conversation lifecycles. Existing tests cover session idle expiry, not conversation expiry while the session remains valid; absolute TTL is checked only as a reported deadline. **LIF-25b: BLOCKED / NOT TESTED** — source-review finding only, not runtime PASS/FAIL. The current one-conversation-per-session subset has no independent conversation-management route. The Implementation Gate remains **NOT PASSED**. Documentation only; no source, tests, routes, or committed configuration changed.

## 2026-12-26 — CAP-01/CAP-02: repeated capability and session-isolation checks (Windows)

Local Host at `127.0.0.1:3210`, Windows PowerShell, temporary profile `D:\Kapuna_Smoke\llm.client-api.json`. CAP-02 evidence: closing session A returned HTTP 200 / `closed:true`; the old token A returned HTTP 401 after close; a new bootstrap created session B with a distinct 43-character token and a CSRF token; token A against B's GET status returned HTTP 401; B's own token returned HTTP 200; closing B returned HTTP 200 / `closed:true`. CAP-01 evidence: a valid Bearer token was accepted, while a request without Authorization and with a fake query token returned HTTP 401. **CAP-01 and CAP-02 are PASS only for these listed local Windows scenarios.** CAP-03/04/05, Ubuntu, and the full Client API remain open; the **Implementation Gate remains NOT PASSED**. Tokens and session IDs are omitted; Ollama was not stopped or restarted. No code, tests, routes, or committed configuration changed.

## 2026-12-26 — LIF-21c: validation/auth failures and read-only polling do not renew TTL (Windows)

On a fresh local session, a repeat GET status left session idle `13:42:10.174Z`, session absolute `2026-12-27T01:12:10.174Z`, conversation idle `14:12:10.174Z`, and conversation absolute `2026-12-27T13:12:10.174Z` unchanged. GET status without Authorization returned HTTP `401`; POST message with valid Bearer/CSRF headers and empty `text` returned HTTP `400`. The final status confirmed that all four deadlines remained unchanged. Source review confirms empty text is rejected before the orchestrator call; no separate model instrumentation was run. **LIF-21c — PASS for the three tested cases on Windows.** Ubuntu, a full TTL wait, the remaining LIF/CAP/LCK criteria, and the overall Implementation Gate remain open; **the Implementation Gate remains NOT PASSED**. No code, tests, routes, or committed configuration changed.

## 2026-12-26 — LIF-24: partial pass for proposal-TTL expiry (Windows)

A single `memory.search` / `memory.read` proposal was created through the local Client API with its own `expiresAt=13:01:39.568Z`; session idle expired at `13:30:39.570Z`, conversation idle at `14:00:39.570Z`, and absolute deadlines were later. After waiting 21 seconds beyond proposal expiry, the proposals list was empty, `proposalsPending=false`, and parent deadlines were unchanged. POST approve returned HTTP `404`; the proposal was not executed. Only the branch where the proposal's own TTL expires first was verified. Parent-expiry branches and the deadline-boundary race remain untested; LIF-24 remains **PARTIAL PASS**, and the full Implementation Gate remains **NOT PASSED**. Windows-only. The temporary Ollama profile was switched to IPv6 loopback after IPv4 timed out; only the Kapuna Host was restarted, and both Ollama processes were left running. No code, tests, routes, or committed configuration changed; IDs and tokens are omitted. Details are in the paired RU/EN Implementation Gate and Lifecycle Test Plan.

## 2026-12-26 — LIF-22 partial pass: session close blocks approve (Windows)

A fresh session produced two pending `memory.search` proposals with `memory.read` permission (POST message HTTP 200). POST session close returned `ok:true`; subsequent approve using the old Bearer token returned HTTP 401 with an empty response body. This confirms rejection of approve after session close, but not the proposal's internal state transition or a specific error.code; reject-after-close and expiry branches remain untested. LIF-22 is **PARTIAL PASS**; the overall Client API Implementation Gate remains **NOT PASSED**. Both test sessions were closed; the previously exposed token was revoked and not reused. No code, tests, routes, or committed configuration changed. See paired RU/EN Implementation Gate addenda.

## 2026-12-26 — isolated PASS for approve TTL (LIF-21b)

A repeated local Windows run confirmed the approve TTL effect using status snapshots immediately before and after the operation. For a new `memory.search` proposal with `memory.read` permission, POST approve returned `decision:approve`, `success:true`. The session idle deadline moved from `11:59:51.490Z` to `12:00:08.226Z` (an extension of 16 minutes 42.736 seconds); conversation idle remained `12:29:51.490Z`, session absolute remained `23:27:50.089Z`, and conversation absolute remained `2026-12-27T11:27:50.089Z`. `proposalsPending` changed from `true` to `false`. The previous approve attempt returned `NOT_FOUND` and did not change deadlines; it is not counted as a successful verification. Together with the previously tested message/reject operations, the expected TTL behavior for the tested operations is confirmed. LIF-21b overall remains **PARTIAL PASS** and the full Implementation Gate remains **NOT PASSED**. The actual action was `memory.search` / `memory.read`; tokens and identifiers are not published. No code, tests, routes, DEC-01..DEC-05, or committed configuration were changed. Details are in the RU/EN Implementation Gate.

## 2026-12-26 — additional LIF-21b / approve-reject TTL evidence

Approve and reject were locally exercised on real `memory.recall` proposals with `memory.read` permission; both decisions returned `success:true`. For reject, session idle moved from `11:49:15.187Z` to `11:49:15.194Z` (+7 ms), conversation idle did not change, and absolute deadlines did not change. Approve succeeded, but its TTL effect was not isolated with a status snapshot immediately before approve. LIF-21b remains **PARTIAL PASS** and the full Implementation Gate remains **NOT PASSED**. An attempt to approve a proposal that had already disappeared/expired returned `NOT_FOUND`; no API defect is inferred from that observation. Details and limitations are in the RU/EN Implementation Gate.

## 2026-12-26 — local Client API verification results (Windows)

The RU/EN Implementation Gate now records local verification evidence against HEAD `1bae638278daf99bebb9eaf652ee11223bbe6e4f`: Node.js `v22.23.4`, a temporary Ollama profile outside the repository, model `ministral-3:3b`, and the loopback Host. PASS is recorded for the tested portions of LIF-21a, LIF-21c, CAP-01, and CAP-02; LIF-21b is recorded as PARTIAL PASS (a successful message extended session/conversation idle TTL; approve/reject were not tested). Read-only status/proposals and rejected requests did not extend idle deadlines; a query token did not replace Bearer; close revoked token A; new token B worked only with its own session. Exact values and limitations are documented in the RU/EN Implementation Gate.

The check was Windows-only and local; the full Client API, full TTL expiry, approve/reject, remaining LIF/CAP/LCK criteria, and cross-platform scenarios remain open. **The Implementation Gate remains NOT PASSED.** Tokens were not included in documentation; production code, tests, routes, DEC-01..DEC-05, and committed configuration were not changed.

## 2026-12-26 — known v1 API limitations recorded and LIF-25a clarified

The RU/EN Implementation Gate documents now include Known v1 API limitations for LIF-25b, LCK-04, LCK-05, and LIF-23: independent conversation lifecycle and the 64-conversation cap cannot be fully verified through the current `/session/...` subset; the 33-proposal cap requires a controlled provider result with 33 tool calls; and the discarded in-flight audit event cannot be verified through the API alone without access to the local audit sink. All items remain **NOT TESTED** and the Implementation Gate remains **NOT PASSED**.

LIF-25a now clarifies that the permitted extending action must occur before the 30-minute idle TTL expires (for example, at approximately minute 25), not after waiting a full 30 minutes. The aligned limitations are also recorded in the RU/EN Client API Host Boundary ADR. Documentation-only change: no production code, routes, DEC-01..DEC-05, limits, token behavior, or configuration were changed.

## 2026-12-26 — local Implementation Gate checklist added (LIF/CAP/LCK)

The RU/EN Implementation Gate documents now include a local verification plan for lifetime (LIF), capability token (CAP), and locks/limits (LCK), with commands/HTTP requests, expected results, and an individual status for each item. The plan is intended for manual execution by the project owner on Windows with a temporary Ollama profile; results will be recorded after the scenarios are actually run.

All items in the new checklist are **NOT TESTED**; the Implementation Gate remains **NOT PASSED**. The plan records current /session/... subset limitations: independent conversation lifecycle and the 64-conversation cap are not reachable through existing routes; the 33-proposal scenario requires a controlled model result. No production code, DEC-01..DEC-05 values, routes, limits, token behavior, or configuration were changed. Committed config/llm.json remains enabled: false; policy and audio template remain disabled. No OS auth, vault, TLS, remote/multi-user, or GUI acceptance is claimed.

## 2026-12-26 — Web UI manual browser smoke test completed

The user completed a manual browser check from Windows/PowerShell against the local Host at `127.0.0.1:3210`, after fast-forwarding the checkout to HEAD `3fd8427f6ee784d51960fb8e9081f5fd2bf0bd88`.

- Static page load and bootstrap of a new temporary session: PASS; the UI showed connection to the local Host and session/conversation expiry data.
- Manual status refresh: PASS.
- UTF-8 counter: the sample `Привет, Карина! ❄️` was displayed as 26 bytes.
- Send guard: at 27048/16384 bytes, the Send button was disabled. The text area itself does not truncate input; the send action is guarded.
- Sending an ordinary message with the committed LLM configuration disabled: the Host returned the expected `LLM_DISABLED`; no real model was called.
- Session close: PASS; the UI showed “Session closed on Host”, and actions requiring an active session became unavailable.
- Reconnect: PASS; the active “Retry connection” control created a new temporary session and the UI returned to “Connected to local Host”.
- Proposal-list refresh after reconnect: PASS; the list correctly displayed “No pending proposals”. No artificial proposals were created.

The listed local smoke scope is complete. This does not test a real LLM, approve/reject with a live proposal, every HTTP error/boundary, or the full Client API. No endpoints were expanded, and the Runtime Host / Client API Implementation Gate is not closed. Electron and the Client API follow-up were not started as part of this smoke test; the Implementation Gate remains **NOT PASSED**.

## 2026-12-26 — CI exact-head confirmation #1044

GitHub Actions [Tests #1044](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51926012647), Run ID `51926012647`, verified exact HEAD `3fd8427f6ee784d51960fb8e9081f5fd2bf0bd88`: success. Windows and Ubuntu: **793/793**, 0 failures, 0 skipped on each platform; Lab token-ID parity **343/343** on both. Windows memory-storage replacement passed; the corresponding Windows-only step was skipped on Ubuntu as expected. This CI verifies the preceding documentation HEAD, not the subsequent documentation-only update.

## 2026-12-26 — Web UI base-scope completion

Expanded the loopback Web UI over the existing `/session/...` subset: connection retry, manual status refresh, a 16 KiB UTF-8 input guard, duplicate proposal-decision protection, safer HTTP error handling, and same-origin requests. Added Node test assertions for UI assets. The full Client API was not expanded. Exact-commit CI and a manual browser smoke check are pending.

## 2026-12-26 — corrective fix: template-literal over-escaping

- Removed unnecessary escaping from template literals in `src/client-api/server.js` (Host and Origin) and `testes/client-api.test.js` (loopback test origin). Backslashes before backticks and `${...}` were removed; resulting values and behavior are unchanged.
- `src/client-api/web/app.js` contains no template literals; `src/client-api/web/index.html` contains no inline JavaScript. No matching over-escaping was found in the other changed JS/HTML files.
- Web UI behavior, endpoints, token model, CSRF, limits, and DEC-01..DEC-05 were not changed. CI #1039 failed with a SyntaxError while loading `server.js`; the six failing test files were consequences of one syntax error, not six independent defects.
- Local `npm ci` / `npm test` are unavailable in the publication environment; this correction awaits CI on the exact commit.

## 2026-12-26 — minimal Web UI on top of Client API

- Added a static Web UI without a framework or new dependencies; HTML/JS/CSS are served by the existing Client API server on `127.0.0.1:3210`.
- The UI uses the initial `/session/...` subset: bootstrap, message, proposals, status, approve/reject, and close. Proposal decisions use the existing approval gate.
- The session bearer capability and a separate CSRF token stay only in tab memory and are sent in headers; CORS and external origins are not enabled. CSP and browser Origin/CSRF checks are included.
- Added built-in Node tests for static serving, security headers, foreign-Origin rejection, CSRF, and loopback bind. No dependencies were added.
- Local `npm ci` / `npm test` are unavailable in the publication environment; verification awaits CI on exact COMMIT 1. Manual steps are documented in the Web ADR and README.
- No real LLM is enabled; committed `config/llm.json` remains `enabled: false`, and approval policy and audio template remain disabled. On `LLM_DISABLED`, the UI shows a clear message without a provider call.
- No OS auth, vault, TLS, remote/multi-user, Electron, Android, voice, policy UI, or full `/api/v1/conversations/...` protocol is claimed. Stage 4/5/7/10 statuses are unchanged; the Implementation Gate remains **NOT PASSED**.

## 2026-12-26 — Client API source review and CI #1023


## 2026-12-26 — local Client API verification with a real LLM and HTTP boundary checks

- A real message path was confirmed through the initial loopback Client API and Ollama ministral-3:3b; the model returned a memory.recall proposal, approval passed through the existing approval gate, and a subsequent model response was received. Rejection without execution was also checked.
- Verified session isolation and proposal ownership; Host/Origin rejection (403), body limit (413), Content-Type (415), malformed JSON (400), query-token rejection (401), absence of a direct memory-write route (404), read rate limit (the 61st of 61 requests returned 429), session cap (the 9th session returned 429), and user-text limit (16,385 bytes returned 413).
- Local results: npm test — 791/791; Client API suite — 15/15. GitHub Actions #1023 passed on source HEAD 0571dec20b6d7ae96f14f09a3e9facadaee67de1 on Windows and Ubuntu; this is not full Client API acceptance.
- Stage 7 is closed only within the agreed local Ollama/application-adapter scope. The Runtime Host / Client API Implementation Gate remains NOT PASSED. The full protocol, SSE/reconnect, idempotency, standalone Host, Web, and Electron remain unimplemented; the 10/min message rate and several HTTP limits remain untested; one HTTP 502 remains unexplained.
- The committed config/llm.json was not changed and remains disabled. Historical entries were not deleted or rewritten.

- Reviewed exact source HEAD `0571dec20b6d7ae96f14f09a3e9facadaee67de1`; documented the distinction between Client API and CLI `диалог` paths.
- No programmatic substitution of the problematic phrase was found in the reviewed path; the raw Ollama response was not captured, so its origin remains undetermined.
- Recorded an unconfirmed candidate: continuation after approve/reject may return new proposals that are not added to the session proposal collection. No test covers this; a regression test and controlled probe are needed.
- CI #1023 / Run ID `51914654538` for the exact HEAD: Windows and Ubuntu succeeded; tests and the 343-case Tekken check passed; Windows storage replacement passed.
- The Implementation Gate remains **NOT PASSED**. Only documentation changed; previous entries are preserved.

## 2026-12-26 — exact documentation checkpoint CI #1014

- GitHub Actions [Tests #1014](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51914258111), Run ID `51914258111`, verified exact HEAD `8e80d6f47ceadb41be9d92f99c46d220272cc698` and concluded success.
- Node.js 22 Windows and Ubuntu jobs, Run tests, and the 343-case Tekken token-ID diagnostic passed on both platforms; Windows memory-storage replacement verification passed, while the Windows-only step was skipped on Ubuntu.
- This CI confirms repository checks for the documentation checkpoint; it is not separate Client API acceptance and does not change the Implementation Gate status (**NOT PASSED**).

## 2026-12-26 — full local npm test and extended Client API verification

- User-provided local Windows PowerShell npm test: **791 tests / 791 pass / 0 fail / 0 cancelled / 0 skipped / 0 todo**, 60.966 s; complete final summary captured.
- Separate Client API suite: node --test testes/client-api.test.js — **15/15 PASS**.
- GitHub Actions [Tests #1005](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51911803708), Run ID 51911803708, exact HEAD 39f3c776a205787db1790c8137b04005ba0768c6: **791/791** on Windows and Ubuntu, 0 failed; Lab token-ID diagnostic **343/343** on both platforms. This CI applies to the HEAD before this documentation update.
- Added manual evidence: real Ministral message/proposal/approve/reject; cross-session isolation; Host/Origin, body, Content-Type, malformed JSON, query-token checks; read-rate, session-capacity, user-text limits; TTL deadlines.
- Live message rate 10/min, header/URL/JSON-depth/response-byte limits, and real-time TTL expiry were not tested. Full Client API v1 and the Implementation Gate remain **NOT PASSED**.
- Only paired RU/EN reports, Gate, changelogs, manifests, and roadmap were updated; source, tests, config, permissions, workflows, secrets, and Ollama settings were untouched.

## 2026-12-26 — live Ministral through Client API and approval probe

- A temporary profile outside the repository, `D:\Kapuna_Smoke\llm.client-api.json`, enabled Ollama and `ministral-3:3b`; read-only auto-approval was disabled. The committed `config/llm.json` was not changed.
- The direct Ollama request and Client API message path passed after explicitly sending JSON as UTF-8 bytes. Client API returned a meaningful Russian response.
- The model created a `memory.recall` proposal with permission `memory.read`; HTTP approval through the existing Gate returned `success: true`.
- The subsequent model response stated that no records were found. The raw tool payload was not separately captured; the exact tool result is not claimed as independently verified. No write action was requested.
- One earlier Client API request returned HTTP 502 `REQUEST_FAILED`; the cause remains undetermined. Later correctly encoded scenarios passed.
- The Implementation Gate remains NOT PASSED; full Client API v1 and LIF/CAP/LCK are not established. Source code, tests, and committed configuration were unchanged. Details: [EN](Technical/Architecture/En_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md) / [RU](../Ru/Technical/Architecture/Ru_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md).

## 2026-12-26 — manual local Client API verification (loopback subset)

- The application was started from Windows PowerShell with `npm start`; bootstrap confirmed Client API availability on `127.0.0.1:3210`.
- PASS: session creation; GET proposals and status; close; HTTP 401 when accessing a closed session; second bootstrap.
- With the committed configuration `enabled: false`, `defaultProvider: "mock"`, and `providers.ollama.enabled: false`, message submission returned HTTP 503. This is the expected fail-closed `LLM_DISABLED` path; the response body was not separately captured in PowerShell.
- The project's selected model is `ministral-3:3b`. The Ollama daemon was running, but no real model request was made through Client API during this test. A temporary profile via `--llm-config` has not yet been created or launched.
- The manual test covers only the basic loopback/session subset. HTTP approve/reject with real proposals, the LLM message path, LIF/CAP/LCK, negative Host/Origin cases, and the full target protocol remain untested. The Implementation Gate remains NOT PASSED.
- The committed config, source, tests, permissions, workflows, and Ollama settings were not changed. Details: [EN](Technical/Architecture/En_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md) / [RU](../Ru/Technical/Architecture/Ru_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md).

## 2026-12-26 — Stage 7 closure in the agreed local scope

- Stage 7 is closed only for the local loopback Ollama integration through the CLI/application adapter and the documented automated regression checks.
- Closed scenarios: local startup and dialogue; read-only `memory.recall` proposal with explicit approval and rejection; memory-file integrity across the recall interval; timeout/recovery; clean shutdown; automated Ctrl+C cancellation through AbortSignal; HTTP provider abort handling; and the `memory.add` / `working-memory.add` write-proposal lifecycle using controlled providers (no write before approval, exactly one write after approval, no write after rejection).
- CI #921 passed on Windows and Ubuntu; #988/#989 reported 776/776 tests on both platforms and Lab token-ID diagnostics 343/343. Lab 343/343 is not production token-ID parity.
- Caveats: production token-ID parity is not proven; counts 29/25/204/113 apply only to four fixtures; universal prompt parity is not claimed; remote provider and GUI confirmation were not tested; secret vault, OS authentication, and plugin/service authentication are not implemented; actor is not authentication; server-side provider-computation termination after abort is not proven. The real Ollama model did not produce a write proposal; write lifecycle was tested with controlled providers.
- Committed `config/llm.json` remains `enabled: false`; approval policy and audio template remain disabled. No production code/configuration/tests/workflows changed. Stage 4/5/10 statuses are unchanged.

## 2026-12-26 — fix two Client API tests after CI #990

- Fixed the bounded-history test: the mock orchestrator now captures `structuredClone()` of history at call time. Previously the test retained a reference to the Conversation Service-owned array and inspected it after the current user/assistant turns had been appended. This was a test-observation bug, not mutation of a caller-owned array by the service.
- Fixed the DEC-05 message-count test: the injected test clock advances by 60,001 ms between messages so the 40-message history bound is tested independently of the 10-messages/minute rate limit. The existing separate `429` rate-limit assertion is retained. Time advancement remains within session/conversation TTLs.
- Windows and Ubuntu in CI #990 reported the same two failures. Changes are limited to tests; implementation is unchanged. DEC-01—DEC-05, limits, routes, and token behavior are unchanged.
- Local `npm ci` and `npm test` are unavailable; CI on the exact SHA remains the verification gate.

## 2026-12-25 — Client API initial implementation (loopback only)

- Added a Host-owned Client API server bound only to `127.0.0.1` and the bounded `/session/...` subset: bootstrap, message, proposals, approve/reject, status, close.
- Implemented DEC-01/02 session/conversation lifetimes, DEC-03/04 limits, DEC-05 history bounds, and the `sessionToken` capability (randomBytes, Host-side SHA-256 hash, constant-time comparison, header-only).
- Approve/reject flow through the existing CLI approval bridge and the single approval gate. No direct memory-mutation or action-execution endpoints are exposed.
- The committed LLM configuration remains disabled; when LLM is disabled, requests fail closed and no provider is called.
- `/session/...` is the initial subset; the full `/api/v1/conversations/...` protocol is not claimed. OS auth/vault/TLS, remote/multi-user, Web/Electron/Android, SSE, history GET/pagination, and policy UI are not implemented. Stages 4/5/7/10 are not declared complete.
- Local `npm ci` and `npm test` were not run in this environment; CI on the exact SHA is the verification gate. CI results will be recorded after the workflow completes.

## 2026-12-25 — accepted commit-process deviation and CI #988

- The substantive work recording DEC-01/DEC-02 for local-only v1 and expanding the plan through LIF-21—LIF-25 was correct; CI #988 successfully checked the series' original final HEAD `843f197e92d7ba1ab5abcb584aed949a7715aacb`.
- A two-commit sequence was planned, but the series actually produced 35 commits, 23 of them per-file commits created through GitHub's Contents API. The two-commit requirement was not met.
- This deviation is accepted and documented without rewriting history: existing commits are preserved and no force-push was used. This does not change DEC-01/DEC-02, the LIF scenarios, or implementation status.
- Going forward, an atomic multi-file commit must use the Git Data API (blobs → tree → commit) or GraphQL `createCommitOnBranch`. Contents API per-file commits are allowed only when a separate single-file commit is intentional.
- CI #988 / Run ID `51822989775` applies specifically to the original HEAD `843f197e92d7ba1ab5abcb584aed949a7715aacb`, not to the new commit recording this entry. Results: Windows — 776 passed, 0 failed, 0 skipped; Ubuntu — 776 passed, 0 failed, 0 skipped; Lab token-ID parity — 343/343 on both platforms. LIF-21—LIF-25 remain planned verification scenarios and are not considered executed.

## 2026-12-25 — DEC-01/02 approval and LIF plan expansion

- DEC-01/02 approved for local-only loopback v1: session 30-minute idle / 12-hour absolute; conversation 60-minute idle / 24-hour absolute.
- Recorded idle-renewal events, immediate invalidation of pending proposals on parent expiry, the 60-second proposal TTL as a separate maximum, and discard/audit handling for in-flight results after expiry.
- Expanded the LIF plan to 25 scenarios; Windows and Ubuntu verification is mandatory. No LIF scenario has been executed.
- Implementation Gate remains NOT PASSED; implementation is not authorized. No code or configuration changed.

## 2026-12-25 — CI #952 and language-balance correction

## 2026-12-25 — Documentation path normalization

- Local checkout examples now use `E:/Project_AI/...` where an absolute path is necessary; otherwise workstation-specific paths are omitted. Historical Git commits are not rewritten, so earlier revisions may still contain previous local path strings.


- CI #952 for commit `3968d6c0f31174e80daf56ed0818509435bb9b33` failed on Windows and Ubuntu in the same bilingual documentation check: Latin technical terms dominated the new Russian register.
- Added a substantial Russian-language explanation and a corresponding section to the English version. Decision meaning and candidate values were not changed.

## 2026-12-25 — CI #951 verification

- GitHub Actions [Tests #951](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51792894381) completed successfully for commit `94ef035243717d77d26591bea947350c915b1b70`.
- Both Node.js 22 jobs passed on Windows and Ubuntu. This verifies repository checks for the capacity/backpressure test-plan commit; it does not execute LCK, LIF, or CAP scenarios.

## 2026-12-25 — Runtime Host / Client API v1 Architecture Decision Register

- Added the paired RU/EN Decision Register, separating the baseline, project-owner decisions, and items requiring prototypes/measurements.
- Numbered DEC-01—DEC-15 and TEST-01—TEST-10. Numeric parameters remain candidates; the Implementation Gate remains NOT PASSED and implementation is not authorized.

## 2026-12-25 — CI #950 verification

- GitHub Actions [Tests #950](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51791856245), Run ID `51791856245`, completed successfully for commit `a56b7f2776dc0eb3f37c68a36bcaf869220cd105`.
- Both Node.js 22 jobs passed on Windows and Ubuntu. This validates that commit's repository checks; it does not execute the 20 LIF scenarios or the capacity tests added in a later commit.

## 2026-12-25 — Runtime Host capacity, backpressure, and rate-limit test plan v1

- Added a paired RU/EN test plan with 25 CAP scenarios covering concurrency/caps, fairness, replay/history/idempotency bytes, HTTP/JSON boundaries, rate limits, recovery, and shutdown.
- All values from Resource Limits Proposal v1.1 remain candidates. No load tests were run; implementation and testing on a user environment are not authorized.

## 2026-12-25 — CI #949 verification

- GitHub Actions [Tests #949](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51790559270), Run ID `51790559270`, completed successfully for commit `fb744f9f5df3d39806f33d845392261e74e63ff0`.
- Windows and Ubuntu Node.js 22 jobs passed, including the test step and Lab token-ID parity 343/343. Windows memory-storage replacement verification passed; the Linux-specific C++ harness passed on Ubuntu and the Windows-specific harness passed on Windows.
- This verifies the documentation-link correction commit, not the new documents in this commit.

## 2026-12-25 — Host Session and Conversation Lifecycle v1 test plan

- Added a paired RU/EN plan with 20 scenarios covering idle/absolute TTL, renewal, expiry during active requests, bootstrap/revocation, SSE/idempotency, cleanup, restart, and races.
- All TTL values remain candidates from Resource Limits Proposal v1.1; none are accepted. Design only; tests have not run and implementation is not authorized.

## 2026-12-25 — CI #948 Markdown-link correction

- Corrected four related-document links in the English Host Lock Recovery Test Plan; each now targets its English counterpart rather than the Russian document.
- CI #948 exposed the same documentation-link failure on Windows and Ubuntu. This is a documentation-only correction; no runtime, source, tests, configuration, or architecture decisions changed.

## 2026-12-25 — Single-instance Lock / Recovery v1 test plan

- Added paired RU/EN test plan comparing OS advisory lock, atomic mkdir, exclusive file create, and cross-platform library candidates.
- Defined exclusive-ownership/fail-closed invariants, 18 scenarios, Windows/Ubuntu matrix, crash/concurrency/stale-state/path-substitution/ACL/packaging checks, and evidence requirements.
- No lock primitive selected; tests have not run; implementation and dependency changes remain unauthorized.

## 2026-12-25 — consolidated Runtime Host / Client API v1 Implementation Gate

- Added the paired control document consolidating the recorded architecture baseline, mandatory security policies, unapproved candidates, open blockers, admission sequence, and gate pass criteria.
- Status explicitly remains NOT PASSED: this document does not authorize Host/Client API/Web/Electron implementation; Stage 7 remains open.
- Numeric limits and the lock mechanism remain unapproved. Successful documentation CI alone does not close implementation verification.
- Documentation only; no source, tests, config, scripts, workflows, releases/tags, or settings changed.

## 2026-12-25 — Runtime Host and Client API v1 threat model

- Added the paired threat model for the local Runtime Host, Client API, Web, and Electron: trust boundaries, assets, threat actors, CSRF/DNS rebinding, session theft/replay, approval races, DTO/IPC/log leakage, local processes, DoS, and Host discovery spoofing.
- Defined residual risks and a required verification matrix; all future Host/Web/Electron integration checks are explicitly marked not run.
- Candidate limits and the single-instance lock mechanism remain unapproved; the implementation gate remains not passed.
- Documentation only; no implementation, source, tests, config, scripts, workflows, releases/tags, or settings changed.

## 2026-12-25 — single-instance lock options analysis

- Added paired analysis of OS advisory lock, atomic mkdir, exclusive file creation, and cross-platform libraries.
- No mechanism selected; defined acceptance criteria and Windows/Ubuntu prototype matrix covering crash, PID reuse, stale recovery, ACL, and concurrent startup.
- No dependencies added and no implementation performed.

## 2026-12-25 — Host/Client API resource limits proposal v1.1

- Added paired proposal for TTLs, Host-wide resource caps, HTTP/JSON/SSE limits, pagination, rate limits, and shutdown-budget allocation.
- All numeric values are candidates, not accepted settings or implementation authorization. Lock primitive remains open pending Windows/Ubuntu prototype tests.
- Added verification matrix for expiry, overflow, replay, pagination, lock/discovery, rate limiting, and shutdown. No code or configuration changed.

## 2026-12-25 — Architecture Review v1 language-check correction

- CI #942 exposed one failure: the new RU review did not satisfy the existing Russian-text-dominance check because it contained too many English technical phrases.
- Added a Russian-language explanatory section to the review; no architecture meaning or blocker status changed.
- CI #942 is not considered successful; verification is being rerun on the new HEAD.

## 2026-12-25 — Architecture Decision Review v1: Host/Client API gap register

- Added the paired Runtime Host/Client API v1 architecture review: recorded baseline, candidates, and open Web/Electron blockers.
- Listed unresolved decisions: lock primitive/recovery, session/conversation TTL, Host-wide memory/concurrency caps, pagination, SSE byte/event bounds, HTTP header/URL/response limits, proposal caps, rate-limit algorithm, and shutdown stage budgets.
- Candidate values (15 s shutdown, 10 min idempotency retention, 64 KiB body, 16 KiB text, 256 SSE events) are not accepted settings. The implementation gate has not passed.
- Updated paired Checkpoint Manifest and Repository File Index; historical entries are preserved.
- Documentation only; source, tests, config, scripts, workflows, releases/tags, and settings were not changed. Stage 7 remains open; Host/API/Web/Electron are not implemented.

## 2026-12-25 — Host lifecycle clarification and microphone-boundary parity; CI #940

- Clarified the distinction between Runtime Host shutdown and explicit user request cancellation. Host shutdown is a separate lifecycle operation; it does not mean `cancelled`, does not constitute proposal consent, does not fabricate cancellation confirmation, and does not replay incomplete operations after a new bootstrap.
- Synchronized the paired RU/EN Runtime Host Lifecycle, Client API v1, Client Surface Interaction Contract, and Electron Desktop Surface documents. The main clarification package is commit `d3e49d2aa01ba4c86fdb811f6ff60aa924d65a5c`; commit `5abb62707ab486a93b2d336c76bcdf9836e535d2` adjusted section placement and headings without changing meaning.
- Added the missing English counterpart for the Electron Desktop ADR microphone clarification and corrected the RU wording. Commit: `a0f9a93796433b53811e126d0b7957871f1c8ca7`.
- Structurally checked seven paired architecture documents: heading counts match in all 7/7 RU/EN pairs; all checked relative Markdown links resolve to existing files.
- GitHub Actions [Tests #940](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51785427838), Run ID `51785427838`, successfully verified exact HEAD `a0f9a93796433b53811e126d0b7957871f1c8ca7` on `main`. The Node.js 22 jobs on Windows and Ubuntu succeeded; test steps and Lab token-ID parity 343/343 passed on both platforms; the Windows memory-storage replacement check passed.
- Git tree: 174 Markdown files — 83 RU + 83 EN, all 83 pairs matching by relative path and filename, plus 8 root files.
- Documentation only. Source, tests, configuration, scripts, and workflows were not changed. Stage 7 remains open; Runtime Host, Client API, Web, and Electron are not implemented.

## 2026-12-25 — shared Client Surface interaction contract and CI #935

- Added the paired design-only `CLIENT_SURFACE_INTERACTION_CONTRACT` document (RU/EN), defining shared Host, conversation, request, and proposal states; submission and idempotency; cancellation; approve/reject; reconnect; temporary history; and accessibility requirements for CLI/TUI and future Web/Electron surfaces.
- This contract is not an implementation: no Host, Client API server, Web UI, Electron app, IPC, or new client adapters were added. CLI/TUI remains the current surface; Web and Electron remain design-only; Discord and Voice remain outside v1.
- Cross-links were added to the paired UI-agnostic runtime, Web Surface, and Electron Desktop ADRs. This package changed 8 Markdown files in total: two new documents and six existing RU/EN ADR files.
- GitHub Actions [Tests #935](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51783136268), Run ID `51783136268`, verified exact HEAD `678992adf411f556e01ab9549a94275897286aad` on `main` — **success**. The Node.js 22 jobs on Windows and Ubuntu succeeded; the test and Lab token-ID parity **343/343** steps passed on both platforms. The Windows memory-storage replacement check passed; Ubuntu skipped the Windows-only check. No aggregate individual test-case count is claimed.
- A repeat Git-tree check at this HEAD found **174 Markdown files**: 83 RU + 83 EN in paired directories (all 83 pairs match by path and filename), plus 8 root files.
- This package changes documentation only. Source, tests, configuration, scripts, and workflows were not changed; safe LLM, approval-policy, and audio-template settings were not changed. Stage 7 remains a separate open stage; this ADR does not close it or declare client surfaces ready.

## 2026-12-25 — Runtime Host and Client API v1 architecture specification expanded

## 2026-12-25 — Markdown file count correction

A repeat Git-tree check confirmed 164 Markdown files in the paired RU/EN directories (82 + 82, all 82 pairs match) and 7 root Markdown files. The correct total is **171**, not 172. The count of 8 root files in the immediately following entry was an arithmetic error; this new entry corrects it without rewriting the earlier text.


## 2026-12-25 — documentation checkpoint #925 and inventory clarification

- GitHub Actions [Tests #925](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51779551171), Run ID `51779551171`, successfully verified exact HEAD `f1fb6c81541ab4f434e1086483dd232606a56572` on `main`. Windows and Ubuntu jobs succeeded; the test and 343-case Lab token-ID parity steps passed on both platforms. The Windows storage replacement check passed; Ubuntu skipped the Windows-only check. No aggregate test-case count is claimed.
- Inventory clarification: `docs/Ru` and `docs/En` contain 164 Markdown files — 82 RU and 82 EN, forming 82 pairs. Together with 8 root Markdown files, the inspected tree contains 172 Markdown files. The 160/80 figure in the next historical entry described an earlier snapshot and does not describe the tree after four new paired documents were added.
- The Runtime Host lifecycle ADR and Client API v1 protocol specification are recorded as design-only; the Host, server, Conversation Service, Web UI, and Electron app are not implemented.
- Current checkpoints in the READMEs, Roadmap, Project Status, LLM Readiness, and Repository File Index were updated. Manual-test results not yet clarified by the user are not included in this entry.
- This package changes documentation only. Historical entries below were not rewritten.


- Audited the Markdown tree: 168 files, including 160 documents in paired RU/EN directories and 8 root Markdown files. All 80 Russian documents have matching English paths; path pairing is not proof of full semantic translation equivalence.
- Added paired design-only ADRs for the Runtime Host lifecycle and the Client API v1 specification: HTTP/JSON routes, request/conversation/proposal lifecycle, SSE events, errors, idempotency, cancellation, and security boundaries.
- Clarified that the current LLMConversationSession and LLMToolRequestOrchestrator have separate history models; a host-owned Conversation Service/session registry is required before connecting multiple UI clients. Web and Electron must not access runtime internals directly.
- Clarified Web/Electron dependencies on one Host and API, the future implementation order, and first local-version boundaries. Updated the README files, Roadmap, Project Status, LLM Readiness, and Repository File Index to exact CI checkpoint #924.
- This package changes documentation only. Production code, tests, configuration, scripts, and workflows were not changed. GitHub Actions [Tests #924](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51778977749), Run ID `51778977749`, verified exact HEAD `ac4becf23d2e7d762839fc7e4f7fec61a4336c39` — success on Windows and Ubuntu. The available summary does not support an aggregate individual test-case count.

## 2026-12-25 — Stage 7: CLI cancellation and approval-lifecycle regression coverage

- After the original local Ollama smoke test, request-scoped cancellation of an active CLI command through Ctrl+C was implemented. The signal is forwarded through dialogue/tools and screen/vision flows; idle Ctrl+C retains normal CLI shutdown behavior.
- Both HTTP adapters are tested for forwarding the active AbortSignal to `fetch` and normalizing an in-flight abort to `ABORTED`. This does not prove server-side computation stops.
- `working-memory.add` lifecycle tests with a controlled test provider confirm no write before approval, exactly one write after explicit CLI approval, and no write/history changes after rejection.
- GitHub Actions [Tests #921](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51749817495), Run ID `51749817495`, checked exact HEAD `99fbb979c32b72cd2c52f034a1814786049d5f1a` — success on Windows and Ubuntu; Lab token-ID parity was **343/343** on both platforms. The Windows memory-storage replacement check passed; Ubuntu skipped the Windows-only check.
- Updated the paired Stage 7 smoke-test plan/results, Roadmap, and LLM Readiness reports. A local Ollama retest of interactive Ctrl+C and real-provider write-proposal coverage remain open; Stage 7 is not closed. The committed LLM configuration remains disabled.
- This package is documentation-only; production code, tests, configuration, scripts, and workflows were not changed.

## 2026-12-25 — consolidated project documentation synchronization

- Updated both root READMEs, the Roadmap checkpoint date, paired Project Status and LLM Readiness reports, and paired Repository File Index files.
- Reconciled the summaries with the UI-agnostic runtime, Client API, local web-surface, and Electron decisions. All these surfaces remain design-only; no servers, applications, or adapters are represented as implemented.
- Clarified stage states: Stage 4 is closed only for its agreed hardening scope; Stage 5 is complete within its agreed initial scope; Stage 7 remains open; Stage 10 is incomplete; Stage 13 preparation continues even though read-only audit items F-01–F-06 are documented as closed with accepted risks.
- Exact verification of synchronization COMMIT 1: GitHub Actions [Tests #913](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51740050944), Run ID `51740050944`, exact HEAD `62c021a86e81eacb1a4d3b36489922b673f45e65` — success; Windows and Ubuntu **767/767**, 0 failures, 0 skipped; Lab token-ID parity **343/343** on both platforms. Windows storage replacement passed; Ubuntu skipped the Windows-only check. The informational C++ `std::regex` diagnostic reported 35 mismatches with `continue-on-error`.
- Safe configuration values are preserved: LLM disabled, read-only auto-approval policy disabled with an empty allowlist, and the audio template and STT/TTS disabled.
- Historical preparation and audit snapshots dated 2026-12-22 were not rewritten retroactively; their explicitly historical status is preserved. This package is documentation-only.

## 2026-12-25 — Electron desktop-surface ADR

- Added the paired RU/EN ADR selecting Electron over Tauri for the first desktop surface. The rationale records the bundled Chromium environment and a more predictable foundation for future Web Speech API / `getUserMedia` work; Tauri remains the lighter alternative and may be reconsidered through a separate ADR.
- Electron is defined only as a client shell around the existing runtime. The target architecture uses the bounded Client API and the same approval gate; a second runtime or approval mechanism is prohibited.
- Recorded future requirements for explicit microphone actions without always-on listening, separate local STT/TTS, voice confirmation, IPC, and renderer security: `contextIsolation`, sandbox, `nodeIntegration: false`, a narrow preload bridge, validation, and limits.
- Updated the roadmap and RU/EN entry-point inventories. The Electron app, renderer, preload, IPC, Client API integration, voice UI, STT/TTS, OS authentication, and vault are not implemented. Stage 10 remains incomplete; this ADR does not close Stage 4/5/7.
- Documentation only: production code, tests, configuration, scripts, and workflows were not changed. `config/llm.json` remains disabled; approval policy and audio template remain disabled.

## 2026-12-25 — Local web-surface ADR (loopback only)

- Added the paired ADR for a local web surface as the first shared browser UI for PC and Android. It uses only the bounded Client API and binds to `127.0.0.1` on the same device as the runtime; PC loopback does not expose the service to a separate Android device.
- Recorded use of the same approval gate as CLI/TUI: web displays a safe projection of pending proposals and forwards explicit approve/reject for the exact proposal ID. Actor remains a structural label, not authentication.
- Read-only actions from the closed allowlist may run without per-action confirmation only under a human-set host policy; web displays a policy-approved notice/audit marker. Write, delete, and external/side-effecting actions always require explicit confirmation.
- Recorded request-size limits, no secrets in URLs/logs/browser, strict CORS/origin/CSRF/session controls, no remote origins or provider credentials in the browser, and accessibility requirements.
- The web server/UI, Client API server, Android browser integration/local host, OS authentication, secret vault, and TLS are not implemented. No child-facing mode is claimed safe for unsupervised use. Stages 4/5/7/10 are not redefined; Stage 7 remains open and Stage 10 is not complete.
- Documentation-only design: production code, tests, configuration, scripts, and workflows were not changed. `config/llm.json` remains `enabled: false`; the approval policy and audio template remain disabled.

## 2026-12-25 — Client API ADR: host and surface boundary recorded

- Added the paired `Ru_CLIENT_API_HOST_BOUNDARY_DESIGN.md` / `En_CLIENT_API_HOST_BOUNDARY_DESIGN.md` ADR: in the target architecture, TUI, web, Electron, and future Android communicate with the runtime only through a bounded Client API.
- Recorded the API responsibilities (user input and runtime output, pending-proposal review, explicit approve/reject through the same approval gate, policy-approved notifications, and safe non-secret status/configuration) and prohibitions on direct memory access/mutation, action execution, permission management, gate internals, secrets, and provider credentials.
- The first target transport is HTTP on loopback only. Remote/multi-user access is deferred until OS-level authentication, a secret vault, TLS, and rate limiting. Actor remains a structural label, not authentication.
- Updated the entry-point inventory and roadmap: the Client API and future API-backed surfaces are recorded as future / not implemented. The existing CLI/TUI has not yet migrated to the Client API.
- Documentation-only design: the Client API server, web, Electron, and Android are not implemented; production code, tests, configuration, and workflows were not changed. Stage 4/5/7/10 statuses are not redefined; Stage 7 remains open and Stage 10 is not complete.

## 2026-12-25 — F-03 corrective fix: remaining DCO email removed from changelog prose

- Removed the final author-email occurrence from the explanatory changelog text; the wording now neutrally records that the author email and `Signed-off-by` match without repeating the address.
- F-03 is completed by this corrective change: the address is absent from documentation prose; existing commit trailers and Git history were not changed.
- Documentation-only change; no production code, tests, configuration, or workflows were changed.

## 2026-12-25 — Stage 13 follow-up: public audit disposition and accepted risks

- F-01 is closed with documented residual risks based on the user-provided local mirror scan. The listed text patterns and filename patterns had no matches; the top-30 blob review was a size-ranked sample, not a byte-for-byte review of every blob. Historical local absolute paths remain in public Git history; exact workstation paths are intentionally omitted from current documentation. No history rewrite will be performed. No tags existed at scan time; re-scan if tags or new refs are created. A scan for known text patterns cannot guarantee the absence of unknown secret formats.
- F-02–F-06 documentation fixes are applied across 13 files: local paths are replaced with neutral wording; author addresses are removed from explanatory prose without changing commit trailers; THIRD_PARTY_NOTICES now records Tekken v13 and the merge table with provenance, Apache 2.0 context, SHA-256 hashes, and links; the Roadmap distinguishes existing placeholder/skeleton contracts from real speech services, which are not implemented; RU/EN Project Status is synchronized with HEAD `e129782db98abce384f6a9ac1a80866be1cc43ae` and Tests #903.
- COMMIT 1 covers exactly 15 files: the 13 F-02–F-06 files plus the two RU/EN release checklists recording F-01. This changelog entry is included in the two F-03 changelog files and adds no files beyond that set.
- Documentation only: production code, tests, configuration, and workflows were not changed. `config/llm.json` remains `enabled: false`; approval policy and the audio template remain disabled. The local Stage 7 application-adapter smoke test passed, but Stage 7 remains open; Stage 10 is not complete. Stage 13 is not declared closed until CI for the exact COMMIT 1 head is green and the RU/EN checkpoint manifests are updated.

## 2026-12-24 — Stage 10: initial STT/TTS skeleton added

- Added isolated STT and TTS placeholder services with independent enable flags, both disabled by default; real audio input and synthesis are not implemented.
- STT accepts placeholder descriptors only and fails closed on real audio bytes with an explicit skeleton-only error. TTS returns a placeholder descriptor with `audio: null`.
- Added a separate `config/audio.template.json` with STT/TTS disabled by default; the template is not loaded automatically. Added tests for placeholder contracts, capabilities, module independence, and absence of network imports.
- No microphone access, real audio capture/processing, network calls, remote services, sound generation, voice confirmation, or production integration. The skeleton does not mean STT/TTS are implemented or working.
- No production behaviour changed: the modules are not connected to the runtime; `config/llm.json` remains `enabled: false`, and `approvalPolicy.readOnlyAutoApprove` remains `enabled: false`, `actions: []`. Stage 10 is not complete; local integration is deferred until model/service selection and licence review.

## 2026-12-24 — full Stage 4 documentation audit after the agreed Stage 5 scope and Stage 7 smoke-test closure

- Audited the Stage 4 documentation set: Roadmap, trust-boundary ADR, entry-point inventory, approval-policy ADR, UI-agnostic runtime ADR, command references, project status, LLM readiness, and Stage 7 results.
- Found and corrected stale status statements: the approval policy was still described as unimplemented; Stage 5 was still marked deferred; Stage 4 was described as ongoing hardening; the local live application-adapter smoke test was missing from inventory/readiness; current CI checkpoint and LLM readiness summaries were stale.
- Confirmed that CLI/TUI UX (numbered list, index alias, full UUID, and fail-closed handling), the closed read-only allowlist, policy-approved audit records, and the eight-round limit are documented as implemented. Write/delete/external actions still require explicit confirmation.
- GUI confirmation, OS-level authentication, a secret vault, and plugin/service authentication remain deferred; actor remains a structural label, not authentication. Stage 5 is closed only within its agreed initial scope; in-flight handler cancellation remains deferred. Stage 7 remains open with its recorded caveats; production token-ID parity and universal prompt parity are not claimed.
- Added a history-transparency clarification: the author email and `Signed-off-by` trailer email match on the documentation audit commits; the address is not repeated in explanatory prose. The trailer is added through a GitHub API web operation, not local `git commit -s`.
- Documentation only; no production code, tests, configuration, workflows, or application behaviour changed. `config/llm.json` remains `enabled: false`; `approvalPolicy.readOnlyAutoApprove` remains `enabled: false`, `actions: []`.

## 2026-12-24 — Stage 7: controlled local application-adapter smoke test passed

- A local smoke test was run through the CLI/application adapter with Ollama 0.32.6 and `ministral-3:3b`. Passed: CLI startup and plain dialogue (real model reply, no model tool calls, and no memory writes observed); exactly one read-only `memory.recall` proposal; explicit approval, one execution, and return of the result to the model; rejection by proposal ID without execution and return of the rejection to the model; unchanged SHA-256 values for all three memory files across the recall interval; `timeoutMs=1` returning `LLM_TIMEOUT` with CLI recovery; and `выход`, kernel shutdown, and no remaining Node processes.
- The memory-hash baseline was captured after plain dialogue. The hash check therefore establishes unchanged memory during the recall interval, not a separate before/after comparison for plain dialogue. The model did not create a write proposal, so write-action rejection was not tested.
- Remaining items: production token-ID parity is not proven; Ctrl+C does not cancel an active request through AbortSignal; provider-side HTTP cancellation is unproven; a remote provider was not tested; secure secret storage for a remote provider is not implemented; GUI confirmation was not tested; universal prompt parity is not claimed. End-to-end write-proposal coverage with the real provider also remains unverified.
- Lab token-ID parity `343/343` is a separate laboratory result, not production token-ID parity. Production prompt-count agreement on the four fixtures `29/25/204/113` is limited to those fixtures.
- Documentation only; production code, tests, configuration, and workflows were not changed. The committed `config/llm.json` remains `enabled: false`; `approvalPolicy.readOnlyAutoApprove` remains `enabled: false`, `actions: []`. Production token-ID parity is not claimed; universal prompt parity is not claimed. Stage 7 remains open.

## 2026-12-24 — translated the six remaining English prose headings

- Translated exactly six remaining English prose headings in `docs/Ru/Project/Checkpoints/Ru_CHECKPOINT_MANIFEST.md`, `docs/Ru/Ru_CHANGELOG_PREP.md`, and `docs/Ru/Tokenizer_Lab/Ru_CALIBRATION_LOG.md`.
- Documentation only; no production behaviour changed. Source code, tests, configuration, and workflows were not modified. **Stage 4 is not complete; Stage 5 remains deferred.**

## 2026-12-24 — translated English prose in Russian docs and documented the round limit

- Following the Latin-paragraph audit, translated all full English prose passages in `docs/Ru/Project/Checkpoints/Ru_CHECKPOINT_MANIFEST.md`, `docs/Ru/Ru_CHANGELOG_PREP.md`, and `docs/Ru/Tokenizer_Lab/Ru_CALIBRATION_LOG.md`. Technical identifiers, tables, links, and code fragments were preserved.
- Added the implemented orchestrator limit to the paired RU/EN approval-policy ADRs: no more than 8 consecutive automatic policy rounds (`MAX_AUTOMATIC_POLICY_ROUNDS = 8`); after the limit is reached, proposals return to explicit human confirmation.
- Documentation only; production code, tests, configuration, and workflows were not changed. **Stage 4 is not complete; Stage 5 remains deferred.**

## 2026-12-24 — added a Latin-dominance audit for Russian paragraphs

- Added the read-only script `scripts/audit-ru-latin-paragraphs.js`. It walks `docs/Ru/**/*.md` and flags paragraphs where Latin letters outnumber Cyrillic letters.
- Fenced code blocks and inline code spans delimited by backticks are excluded from counting; technical examples and identifiers are not treated as ordinary prose.
- The script only reads files and prints the path, paragraph number, both letter counts, and a short excerpt. The audit has not yet been run locally; no findings are claimed.
- Checked documentation for the maximum of 8 consecutive automatic policy rounds: the limit was not found in the reviewed RU/EN ADRs or dated RU/EN changelog entries. No documentation was corrected in this change.
- No production behaviour changes; production code, tests, configuration, and workflows are untouched.

## 2026-12-24 — implemented read-only approval policy

- Implemented trusted configuration key `approvalPolicy.readOnlyAutoApprove`; the committed `config/llm.json` keeps it disabled with `enabled: false` and `actions: []`.
- Closed allowlist: `memory.recall`, `memory.search`, `memory.list`, `memory.get`, `knowledge.context`, and `working-memory.list`. Only a read-only action explicitly listed by the human may execute without per-action confirmation.
- Write, delete, confirm/reject, state-changing, unknown, and all external/side-effecting actions are not covered and still require explicit human confirmation.
- The gate writes a distinct synchronous `llm.tool.proposal_policy_approved` event with the matched rule, action, arguments, and timestamp before execution. Audit failure blocks execution.
- Existing approval-gate guarantees for other proposals, actor as a structural label, and ActionRegistry permission checks remain unchanged. The model cannot read, set, or change the policy.
- GUI, OS-level authentication, secret vault, plugin/service authentication, policy UI, per-surface policy, and time-bounded policy remain outstanding. Stage 4 is not complete; Stage 5 remains deferred.
- `config/llm.json` remains `enabled: false`; production token-ID parity is not proven; universal prompt parity is not claimed.
- Local `npm ci` / `npm test` were not run as part of this remote operation; results will be recorded from GitHub Actions for the exact commit.

## 2026-12-24 — recorded the read-only approval-policy ADR

- Added paired RU/EN ADRs for a future human-set policy in trusted configuration; it is disabled by default and may cover only explicitly approved read-only actions.
- Write, delete, and external/side-effecting actions always require explicit human confirmation. The model cannot set policy or approve its own proposal.
- Documented trusted-host enforcement, fail-closed behaviour, mandatory audit of the policy-approved source, and preservation of permission checks and existing approval-gate guarantees.
- Updated the Stage 4 roadmap and RU/EN entry-point inventories. The policy, auto-approve, policy UI, and per-surface policy are not implemented; Stage 4 is not complete and Stage 5 remains deferred.
- Documentation only: production code, tests, configuration, and workflows were not changed. The committed `config/llm.json` remains `enabled: false`; production token-ID parity is not proven.

## 2026-12-24 — documentation sync after CLI approval UX

- Updated the paired command references, project status files, and LLM readiness reports; also synchronized PROJECT_ROADMAP, the entry-point inventory, the UI-agnostic ADR, and current CI checkpoint wording.
- The documentation now describes the minimal CLI/TUI interface: numbered pending list, index aliases, and continued full-UUID addressing. GUI/window confirmation remains future work.
- Documentation only: no production code, tests, configuration, or approval-gate changes.

## 2026-12-24 — systematic regex over-escaping correction in CLI approval tests

- Scanned the complete numbered-proposal test section. Fixed the remaining over-escaped dots in the permission `memory.read` and exact expiry-timestamp assertions.
- The assertions still require the exact permission name and exact timestamp; the index, action-name, and JSON-arguments assertions also retain their exact expected values.
- Only test regular expressions and this documentation entry changed. Production CLI behavior and the approval path were not changed.

## 2026-12-24 — corrected argument-regex over-escaping in the CLI approval test

- Fixed the over-escaped braces in the `memory.recall` proposal-arguments assertion. The regular expression still checks the exact JSON `{"query":"status"}`, not a loose substring.
- Only the test expression and this documentation entry changed; production CLI behavior was not changed.

## 2026-12-24 — corrected regex over-escaping in the CLI approval test

- Fixed the over-escaped dot in the new numbered-proposal output test for `memory.recall`. The assertion still checks the exact action name.
- Only the test and this documentation entry changed; production CLI behavior was not changed.

## 2026-12-24 — improved CLI proposal-approval UX

- The proposals command now displays pending proposals as a 1-based numbered list alongside each full ID; action, arguments, permission, and expiry remain visible.
- The approve and reject commands accept an index alias for the exact ID in the most recently displayed list. Before forwarding it to the CLI approval bridge, the ID is checked against the current pending list; an unknown, expired, or already-resolved index fails closed. Full UUID input remains supported.
- An index is not an ID and does not change the approval path: the bridge still issues a one-use permit only for the exact proposal ID; the approval gate retains one-time approval, expiry, audit, permission recheck, actor: user, and replay protection. The approval gate, bridge, permission manager, and action registry were not modified.
- Added tests for numbering, exact approval/rejection by index, fail-closed unknown/stale indices, and continued full-UUID support. Existing gate tests for replay, expiry, audit-failure blocking, and execution-time permission rechecks remain in the full suite.
- The real LLM remains disabled in committed configuration (config/llm.json: enabled: false).

## 2026-12-24 — accessibility and confirmation in the UI-agnostic runtime

- Added an accessibility and explicit-confirmation section to the UI-agnostic runtime ADR, covering exact-proposal binding, voice risks, future tactile surfaces, Braille, planned Android mobile surface, and child-safety limits.
- Added a note to the accessibility guide about future voice and tactile surfaces, confirmation without a mandatory CLI ID, Android, and the current iOS scope boundary.
- Added future voice and tactile entry points to the entry-point inventory; no implementation or test coverage is claimed.
- Documentation only. No surface, approval policy, voice confirmation, or tactile confirmation was implemented. Stage 4 is not complete; Stage 5 remains deferred. The real LLM remains disabled in committed configuration (`config/llm.json`: `enabled: false`). Production token-ID parity is not proven.

## 2026-12-24 — corrected Russian-language dominance in the checkpoint manifest

- Reworded Russian prose in `docs/Ru/Project/Checkpoints/Ru_CHECKPOINT_MANIFEST.md` so Cyrillic letters outnumber Latin letters under the `documentation-bilingual.test.js` rule. Technical identifiers, numbers, commit lists, CI results, and conclusions were preserved. The English manifest was not changed. No production code was changed.

## 2026-12-24 — corrected relative links in the UI-agnostic runtime ADR

- Corrected the relative links to the accessibility documents in the RU/EN ADRs after verifying the actual `docs/Ru/Guides/` and `docs/En/Guides/` directory contents. ADR content is otherwise unchanged; no production code was changed.

## 2026-12-24 — recorded the UI-agnostic runtime and pluggable-surfaces decision

- Added the paired ADR: the Kapuna_Core runtime is separated from user-facing surfaces; the CLI remains the first implemented terminal surface, while Electron, web, Discord, and voice are defined as future clients of one runtime.
- Recorded the boundary: surfaces submit input, display responses/proposals, and forward explicit approve/reject decisions through the shared runtime approval path; they do not duplicate core logic, decide permissions, assign actors, or bypass the approval gate. Internal stores/registries/gate objects must not be passed to clients.
- Documented current composition limits, the need for a constrained future client-facing adapter/API, local STT/TTS as separate services, accessibility, and safe age-appropriate/assistive-use requirements. Electron, web, Discord, voice services, and a universal surface API are not implemented.
- Documentation only: code, tests, configuration, and workflows were not changed. The committed `config/llm.json` remains `enabled: false`; production token-ID parity is not proven; universal prompt parity is not claimed. Stage 4 is not complete; Stage 5 remains deferred.

## 2026-12-24 — recorded the local-loopback trust-boundary decision

- The paired trust-boundary ADR records an explicit decision: for the local single-user scenario with Ollama on `127.0.0.1` and CLI confirmation, a structural actor label, explicit confirmation, and the existing approval-gate guarantees are sufficient. Actor remains a label, not authentication; the CLI does not verify OS identity.
- OS-level authentication is deferred to remote/multi-user scenarios: a remote provider, multiple human principals, and future plugin/service entry points. A future GUI will use the same model as the CLI (structural label + explicit confirmation through the approval gate), without claiming stronger identity verification.
- The decision establishes the trust model for GUI and planner design but implements nothing. GUI, OS-level authentication, secret vault, plugin/service authentication, and remote-provider enablement are not implemented. A secret vault and OS-level-authentication review remain required before real use of a remote provider.
- Stage 4 is not complete; Stage 5 remains deferred and incomplete. The committed `config/llm.json` remains `enabled: false`. Production token-ID parity is not proven; Lab token-ID parity 343/343 is not production parity; universal prompt parity is not claimed.
- Documentation only: production code, tests, configuration, and workflows were not changed.

## 2026-12-24 — added a design-only ADR for the multi-task planner

- Added the paired ADRs `docs/Ru/Technical/Planner/Ru_MULTI_TASK_PLANNER_DESIGN.md` / `docs/En/Technical/Planner/En_MULTI_TASK_PLANNER_DESIGN.md`: purpose, Stage 5 requirements, dry-run preview, dependencies, result composition, contradiction checks, cancellation, timeouts, resource limits, audit, and explicit confirmation for consequential operations.
- Plans are defined as untrusted proposals, not execution. The model receives no autonomous access; auto-confirmation is forbidden; every consequential action must pass the approval gate and execution-time permission check.
- Documented ContextManager, the tool request orchestrator, approval gate, audit, permissions, and working memory; covered partial failure, retry/idempotency, task independence, contradictions, in-flight cancellation, and state storage without silent memory writes.
- The roadmap records the Stage 5 design ADR while keeping implementation deferred and Stage 5 incomplete. The stale Stage 7 status was reconciled with the local smoke test and its limitations.
- No implementation was added: no planner, parallel execution, multi-agent orchestration, auto-retry, or GUI plan preview; no new actions, commands, configuration keys, or environment variables.
- The committed `config/llm.json` remains `enabled: false` (default provider `mock`, Ollama disabled). Production token-ID parity is not proven; Lab token-ID parity 343/343 is not production parity; universal prompt parity is not claimed.
- Documentation only: `src/**`, `testes/**`, `config/**`, and `.github/workflows/**` were not changed. Implementation requires separate agreement and resolution of the remaining Stage 4 items or their explicit documented deferral with accepted risk.

## 2026-12-24 — Stage 7 controlled smoke test run locally; results recorded

- Added paired RU/EN Stage 7 smoke-test results for the controlled local application-adapter path using Ollama 0.32.6 and `ministral-3:3b`, with `num_ctx=4096` unchanged.
- Recorded PASS results for CLI startup, plain model dialogue, staged read-only `memory.recall`, explicit approval, read-only proposal rejection, memory-file hash verification, timeout (`timeoutMs=1`), and clean shutdown. The document notes that the write-proposal attempt produced no proposal, plain dialogue had no exact before/after memory hash comparison, and the timeout JSON initially required UTF-8 BOM removal.
- Explicitly retained the limitations: no CLI request-scoped Ctrl+C cancellation, no proof of provider-side HTTP cancellation, no production token-ID parity, no universal prompt parity, no remote-provider test, and no GUI confirmation test. Lab token-ID parity 343/343 is not production parity.
- Documentation only. No production code, tests, configuration, tokenizer assets, permissions, memory schema, or workflow changes. Enabled profiles remained outside the repository; committed `config/llm.json` remains `enabled: false`.

## 2026-12-24 — prepared the Stage 7 Ollama adapter smoke test plan

- Added paired documents `docs/En/Technical/LLM/En_STAGE7_SMOKE_TEST_PLAN.md` and `docs/Ru/Technical/LLM/Ru_STAGE7_SMOKE_TEST_PLAN.md`: application-path scope, preconditions, temporary profile, PowerShell instructions, dialogue/tool proposal/approval/rejection/no-approval/timeout scenarios, pass/fail criteria, revert, and evidence.
- The temporary profile is created outside the repository from `config/llm.ollama.template.json` and launched with the supported `--llm-config` option. The committed `config/llm.json` was not changed and remains `enabled: false`; the enabled profile must not enter Git.
- Recorded the CLI limitation: Ctrl+C closes readline but does not cancel an active request through AbortSignal. The plan tests timeout; request-scoped cancellation through the CLI is not claimed as supported.
- The smoke test has not been run; no live results or successful execution are claimed. Production code, tokenizer, permissions, memory schema, Ollama settings, `num_ctx`, and workflow were not changed.

## 2026-12-23 — added Lab-only span-by-span diff diagnostic

- Added `Tokenizer_Lab/experiment_span_diff.cjs`. For the five existing fragments, it compares by index the spans from the exported-production-helper composition against Lab spans produced by the compatibility pattern + category collapse. It prints both list lengths and the first differing index with the preceding, current, and following entries.
- The production-side list is a diagnostic composition of exported `splitPreservingMatches()` and `splitGpt2Custom()` with source-verified private regex stages. It is not a public production spans API and does not directly extract spans from the complete production pipeline. Lab spans are not production spans or token IDs either.
- The script is published and the user's local run is pending. No new diff numbers or specific differing rule are recorded before inspecting the actual local output; the cause has not yet been localized to a particular rule.
- The script makes no Ollama request, performs no generation, assembles no prompt, and changes neither `num_ctx` nor Ollama settings. The production tokenizer and behavior are unchanged; no fix was applied. The production prompt counter remains open; `config/llm.json` remains `enabled: false`.

## 2026-12-23 — added Lab-only BPE priority-source experiment

- Added `Tokenizer_Lab/experiment_bpe_priority.cjs` to compare `merge-index` and `vocab-rank` on identical Lab fragments with unchanged pre-tokenization, whole-fragment lookup, and eligible merge-pair set.
- The script is published; the user's local run is pending. No experimental numbers are recorded and no causal conclusion is made.
- The production tokenizer and its default behavior were not changed; workflows and Ollama settings were not changed; `config/llm.json` remains `enabled: false`. The prompt-counter +2/+7 issue remains open.

## 2026-12-23 — production pre-tokenization span access analysis

- Audited the public `tekken-v13.js` surface: two splitting helpers are exported, but there is no public method returning spans from the complete production pipeline; the pattern array and per-piece BPE counter are private.
- Under the task guardrail, no span-comparison script was created. The paired RU/EN analysis instead records the available exports, the interface limitation, and why an external copy of the pipeline must not be presented as actual production spans.
- Recorded chunk-localization results: long System +3 on its first line; multiline User +1/+1/+1/+1/+2/0/0 by line, independent-line sum +5 versus +7 for the whole body; lexical fragments delta 0.
- The +2/+7 cause remains unproven. Production tokenizer, configuration, tests, and workflow were not changed; `config/llm.json` remains `enabled: false`.

## 2026-12-23 — corrected Ollama API addressing and runner diagnostics

- The local diagnostic now derives its API base from the existing prompt-parity script's `OLLAMA_URL`, preserving the `/api` prefix and targeting `/api/version` and `/api/show`. The previous root-level `/version` and `/show` paths caused HTTP 404 responses.
- Preflight checks are now staged: Ollama version and pinned template SHA-256 are verified before runner discovery. Version, show, runner-discovery, and health failures identify the specific stage and URL. Runner discovery checks Ollama command lines without requiring one exact executable name and accepts both `--port N` and `--port=N`.
- Changes are limited to the local diagnostic script and documentation. The production tokenizer, prompt rendering/counting, workflow, Ollama settings, and `config/llm.json` were not changed; the real LLM remains disabled and +2/+7 remain open.

## 2026-12-23 — cosmetic terminal-LF diagnostic display fix

- Fixed only the template-framing description line in `Tokenizer_Lab/diagnose_production_prompt_delta.py`: the terminal LF is now explicitly labeled as the `0x0A` byte, without an ambiguous literal `\\n` display.
- Display only was changed. Prompt rendering, prompt bytes, token-ID arrays, production/lab counts, and all comparison logic remain unchanged. The production prompt-counter +2/+7 issue remains open; `config/llm.json` remains `enabled: false`.

## 2026-12-23 — added production prompt-counter +2/+7 diagnostic

- Added local `Tokenizer_Lab/diagnose_production_prompt_delta.py`: compares runner `/tokenize` and lab token-ID arrays for the two affected fixtures, prints exact prompt bytes, the first difference, and System/User/LF breakdown against production counts.
- Lab IDs are a verified proxy for Ollama, not production IDs; the production Tekken API still returns counts only. The 343/343 lab parity result is not proof of production prompt parity.
- No production tokenizer or runtime logic changed. The script is for local execution; the CI workflow was not changed. Real LLM remains disabled (`config/llm.json: enabled=false`), and +2/+7 remain open pending the local run and analysis.

## 2026-12-23 — PROJECT_STATUS reconciliation with current main

- Updated only the paired `Ru_PROJECT_STATUS.md` and `En_PROJECT_STATUS.md` to the current GitHub `main` checkpoint: HEAD `77c4a435a442bebb17a4251770cb2edad907edd0`, GitHub Actions Tests #773, Run ID `51352201709`; Windows and Ubuntu — **700/700**, 0 failures, 0 skipped, token-ID parity **343/343** on both platforms.
- Clarified the Stage 4 boundary: the agreed hardening scope is closed, while GUI confirmation, OS-level authentication, authentication for future plugin/service entry points, and a secret vault remain deferred.
- Explicitly recorded that `config/llm.json` remains `enabled: false`, and the laboratory 343/343 result does not close the production prompt-counter +2/+7 deltas.
- Clarified the provider-independent boundary: provider/model selection remains in trusted host configuration; calibration against `ministral-3:3b` does not bind the core to one model.
- Documentation only; no runtime, source, test, configuration, tokenizer, or workflow files were changed.

## 2026-12-23 — Stage 4 hardening: agreed scope closed

- COMMIT 1: `8c2456c13327a9a69c1d1cd2bcf0974a2ea800cc`; CI #770, Run ID `51345099277`, exact HEAD — success: Windows **700/700**, Ubuntu **700/700**, 0 failures, 0 skipped; token-ID parity **343/343** on both platforms.
- COMMIT 2: `869ca613b1d06e101c02c04cdb180c4e43b8caf6`; CI #771, Run ID `51345804758`, exact HEAD — success: Windows **700/700**, Ubuntu **700/700**, 0 failures, 0 skipped; token-ID parity **343/343** on both platforms.
- The agreed scope includes paired trust-boundary ADRs, the paired entry-point inventory, and eight bypass regression tests. Review found no actual permission/approval-gate bypass; runtime enforcement was not changed.
- The automatic index insertion in COMMIT 1 missed the existing Security sections. This was caught during diff review; both RU/EN ADR and inventory entries were added to the indexes in COMMIT 2 alongside the manifests. The omission was not hidden, and no files were deleted.
- `actor`/`context` is a structural label, not authentication or proof of identity. The value `user` alone does not establish that a human made the call.
- GUI confirmation, OS-level authentication, plugin/service authentication, and a secret vault remain future work; Stage 4 is not declared fully complete.
- `config/llm.json` remains `enabled: false`; production prompt-counter +2/+7 deltas remain open. No new local `npm ci`/`npm test` was run as part of the remote operation; the results above are GitHub-hosted CI.

## 2026-12-23 — corrective commit for the vetted knowledge pilot

- Commit 1 (`8de3d70`) had a red CI result due to two documentation/test-formatting issues: the module README was outside the approved documentation tree, and the system-prompt test was case-sensitive.
- The corrective commit moves the module guide into paired RU/EN reference documents, removes the standalone README, and fixes the prompt assertion without changing the prompt itself.
- The checkpoint manifest must reference the corrected HEAD and the CI Run ID for the corrective commit.

## 2026-12-23 — vetted first-aid module skeleton

- Added a separate read-only local loader and lexical retrieval module; it is isolated from MemoryStore and is not wired into runtime context.
- Added strict JSON and constrained YAML-subset schema validation, rejection of unknown fields, bounded results, and fail-closed behaviour for unknown queries.
- The repository contains only an explicitly marked PLACEHOLDER record. No real medical content, reviewed sources, or approved licences are included; human curation is mandatory before any material is added.
- Added a system-prompt instruction to cite only applicable reviewed records and their disclaimer, never invent procedures/dosages/emergency numbers, and respect jurisdiction. This is a model instruction, not technical enforcement.
- Real LLM remains disabled (config/llm.json: enabled=false); production prompt-counter calibration (+2/+7) remains open. Retrieval is not wired into runtime.

# Preparation Changelog

[🇬🇧 English](En_CHANGELOG_PREP.md) | [🇷🇺 Русский](../Ru/Ru_CHANGELOG_PREP.md)

## 2026-12-23 — knowledge provenance design

- Added paired ADR documents describing current record provenance, temporal validity, confidence boundaries, and a future citation model.
- Recorded the decision to keep the MemoryStore v4 schema and confidence semantics unchanged; `source` remains a free-form non-empty string with a recommended, non-mandatory textual convention.
- Added regression coverage for source preservation through MemoryStore list/search and the original source string in KnowledgeContextBuilder; no source format is enforced and the v4 schema is not extended.
- Updated the RU/EN indexes and roadmap, including correction of the stale ±5-minute reminder description; the current implementation selects only records with `expiresAt <= now`.
- Runtime behaviour, MemoryStore, the system prompt, and LLM clients were not changed. External retrieval, embeddings, internet access, and a separate knowledge base remain deferred.
- Real LLM configuration remains disabled by default; production prompt-counter calibration (+2/+7) remains open.

## Preparation stage 1

- The CLI prompt now uses the assistant name from configuration.
- CommandRegistry keeps its command catalogue and permission-manager reference in private fields.
- Command names are validated before lookup and execution.
- Four regression tests were added.
- `.gitignore`, `AUDIT_REPORT.md`, and `PROJECT_ROADMAP.md` were added.
- The LLM readiness status was corrected: provider integration was deferred until the blockers were addressed.

## Data handling

Runtime files under `memory/` and `logs/` were not automatically rewritten. Memory history problems were not repaired by silently replacing user data.

## Stage 2 — intermediate increment

- Cascading relation deletion is now represented by separate `relation_deleted` history events.
- Event sequencing and hash-chain construction for multiple events in one delete operation were corrected.
- Two regression tests were added.
- Historical suite checkpoint: 359/359.
- Runtime memory files were not replaced; legacy-history compatibility remained a separate task.

## 2026-12-19 — MemoryStore v4

- Advanced the persisted memory format to v4.
- Added separate `legacyHistory` preservation and a checksummed `baseline` for pre-existing state not represented in modern history.
- Added safe v3 read behaviour: reading does not rewrite the file; conversion to v4 occurs on the next actual write.
- Reworked `verifyIntegrity()` to replay entry/relation transitions and compare replayed state with current state.
- Added `getLegacyHistory()` and integrity warnings for unverified legacy history/baseline state.
- Added tests for legacy compatibility, invalid transitions, restart lifecycle, and simulated rename failure.
- Historical suite checkpoint: 368/368; source syntax checks: 18/18.

## 2026-12-20 — LLM boundary hardening and memory writer protection

- Rejected prototype-sensitive provider identifiers (`__proto__`, `prototype`, `constructor`) and added negative configuration tests.
- Added an exclusive lock-file protocol for MemoryStore writes and a SHA-256 revision check under the lock.
- Stale MemoryStore instances now fail with `MEMORY_CONFLICT` instead of silently overwriting another process's committed state.
- Added a multi-process integration test; two independent Node.js processes load the same snapshot, one write succeeds, and the other receives a conflict.
- Repeated the multi-process test 10 times successfully.
- Added `ActionRegistry.validate()` for side-effect-free input validation without permission grants or handler execution.
- Added `LLMToolProposalValidator`, which validates model proposals against the trusted declared-tool allowlist and ActionRegistry schemas and returns immutable proposals that require approval.
- Historical test checkpoints: 447/447 before proposal validation; 451/451 after proposal validation.

## Trusted approval gate

- Added `LLMToolApprovalGate` with short-lived in-memory proposals, explicit approval, synchronous audit-before-execution, trusted `actor: user`, permission recheck, expiry, and one-time/replay protection.
- Added tests for audit failures, expiry, explicit confirmation, permission recheck, replay, and concurrent approval attempts.
- Added capacity limits: at most 128 pending proposals and 10,000 unique proposal IDs during the gate's lifetime.
- Hardened approval trust: the gate requires a host-supplied `approvalAuthorizer` callback and does not treat a caller-provided boolean as proof of consent.
- Hardened ActionRegistry execution context: caller-selected `assistant` and `system` actors are rejected.
- Historical test checkpoints: 460/460, 461/461, and 465/465 as the related hardening stages were completed.

## 2026-12-20 — CLI approval bridge

- Added `src/llm/cli-approval-bridge.js`, which keeps the approval gate behind a private closure and issues a one-use permit only for the exact proposal ID entered by a human in the CLI.
- Added CLI commands `предложения`, `подтвердить ID`, and `отклонить ID`.
- The pending list displays the exact action, arguments, required permission, and expiry.
- `initializeComponents()` wires the validator, gate, and CLI bridge while keeping staging and approval internals private.
- Added bridge and end-to-end integration tests for direct-call denial, one-use permits, exact IDs, concurrent requests, confirmation, replay rejection, and rejection without execution.
- Historical suite checkpoint: 470/470.
- The CLI confirmation is explicit human intent, not cryptographic OS identity verification. GUI confirmation remained future work.
- Removed the public `llmToolApproval.prepare()` facade; proposal staging remains behind trusted orchestration.

## 2026-12-20 — text-only Mock conversation

- Added `src/llm/conversation-session.js` with a fixed trusted system prompt, bounded in-memory history, serialized sends, safe clear behaviour, and text-only requests.
- The session does not declare tools and has no references to MemoryStore, ActionRegistry, PermissionManager, or approval internals.
- Tool-call responses are rejected; failed requests do not modify history.
- Added unit and integration coverage for successful Mock dialogue, failures, tool-call rejection, concurrent sends, history limits, and clearing history during requests.
- Historical suite checkpoint: 477/477 on Node.js 22.16.0.

## 2026-12-20 — safe CLI dialogue entry point

- Added `диалог <message>`, which delegates only to `llmConversationSession`; `диалог очистить` clears the in-memory session history.
- When LLM is disabled by default, the command reports `LLM_DISABLED` without invoking a provider.
- Added integration tests for enabled Mock dialogue, history clearing, and disabled-by-default behaviour.
- Historical suite checkpoint after CLI wiring: 481/481.
- The command has no tool, memory, permission, or approval-gate access.

## Public source-tree preparation

- Removed local diagnostic output, encoding-audit snapshots containing absolute workstation paths, backup copies of test files, and the diagnostic `test-actual-text.js` helper.
- The diagnostic helper had been auto-discovered by `node --test` despite containing no test assertions. Its removal did not remove a functional test.
- Added configuration documentation and preserved `logs/README.md`, `memory/README.md`, and empty directory placeholders.
- Runtime logs and memory state remain excluded from Git.
- The cleaned source tree had 519 functional tests. A bilingual-documentation guard was subsequently added.
- GitHub Actions at checkpoint commit `cb33f9d` passed **520/520 tests on Ubuntu and Windows**. Later documentation commits require a fresh CI run before merge.

Historical test counts above describe their own checkpoints and must not be interpreted as the current count.

## 2026-12-20 — Public documentation and permission audit

- Added bilingual public-project policy covering free use, self-hosting, third-party models, and privacy.
- Expanded the roadmap with separate future modules for text, image, audio, and video generation, plus learning and accessible interaction.
- Replaced stale guides for MemoryStore v4, ActionRegistry, CommandRegistry, core modules, knowledge, and security.
- Removed internal research references from current project files and from `.gitignore`.
- A cross-check of registered actions found that the initial permission set was missing `memory.confirm`; it was added to `config/permissions.json` and a regression test was added.
- GitHub Actions at commit `5719a65` confirmed 521/521 on Ubuntu and 521/521 on Windows, with no failures or skipped tests. Only Markdown documentation was changed in the PR after that run.


## 2026-12-20 — FOC × THHO charter and contributor policies

- Added bilingual FOC × THHO Community Charter and Names and Identity Policy.
- Added a separate FOC × THHO background and philosophy overview to preserve creative context without conflating it with the software licence.
- Explicitly stated that FOC × THHO documents are not legal software licences and do not amend Apache License 2.0.
- Added an explanatory licensing policy, DCO contribution process, young contributors safeguards, and third-party materials review policy.
- Added a bilingual release and security process describing GitHub Releases, SHA-256 checksums, and Security Advisories when available.
- Updated README, CONTRIBUTING, and SECURITY with links and clarifications. Distinguished unsupervised use of the assistant by children from young people's participation as contributors.
- LICENSE.txt, source code, and configuration were not changed as part of this documentation update.

## 2026-12-21 — independent Vision service and Windows desktop viewing

- Added a provider-independent `VisionService` and registry, with an independent Ollama image-analysis adapter configured in `config/vision.json`. The current default visual model is `ministral-3:3b`, separate from the active chat LLM.
- Added `DesktopCapture` for one-shot Windows virtual-desktop screenshots. Capture requires the explicit `desktop.capture` permission and is triggered only by the user's `экран посмотреть` command.
- Added CLI commands `экран статус`, `экран разрешить`, `экран запретить`, and `экран посмотреть [вопрос]`. A CLI grant lasts for the current process; `desktop.capture` is not present in the default granted-permissions file.
- Screenshots are held in a unique temporary directory and removed after processing. Image bytes are not written to memory or logs; audit records contain only event metadata.
- Vision analysis is passed as ephemeral, explicitly untrusted supplemental context to the active chat LLM. This keeps the visual model independent and allows another configured chat LLM to consume the same visual analysis.
- No background capture, mouse control, keyboard control, or autonomous screen access was added.
- Added configuration, provider, service, capture, CLI, cancellation, and context-handoff tests. Current suite: **625/625 passing** in Node.js 22.16.0 Linux container.
- Actual Windows desktop capture and a live request to the user's Ollama visual model still require an interactive Windows session; fresh GitHub Actions remain pending.


## 2026-12-21 — ContextManager foundation

- Added `ContextManager` and connected it to `LLMConversationSession` as the preflight context-validation boundary.
- Preserved existing hard limits and fail-closed behaviour; no history trimming, automatic summarization, or disk persistence was introduced.
- Added an injectable token-counter contract. The live session remains explicitly `character-guarded` until a Ministral-compatible counter is verified; no token-window accuracy is claimed.
- Kept Ollama `num_ctx`, model selection, and runtime settings unchanged.
- Added focused tests and bilingual ContextManager documentation; updated the repository file index.
- Full suite: **630/630 passed** in the Linux container. Windows desktop capture and live Ollama/tokenizer behaviour remain unverified here.

## 2026-12-21 — ContextManager guard alignment

- Corrected the history-character guard so the configured 80,000-character history limit is enforced independently rather than being absorbed into the aggregate context allowance.
- Aligned the maximum message count with the complete supported package: 40 dialogue messages plus up to four system/runtime/memory/vision messages.
- Included serialized tool schemas in the ContextManager preflight size calculation and passed them to the injected token counter, matching the LLMClient input boundary.
- Added regression tests for the independent history limit, full-capacity message assembly, tool-schema accounting, and malformed tool collections.
- Focused tests: 25/25 passed; full suite: 635/635 passed in the Linux container.

## 2026-12-21 — Tekken v13 token counting and ContextManager integration

- Identified the supplied `Tokenizer_Lab/tekken.json` as Tekken v13 for Ministral 3; its SHA-256 exactly matches the official `Ministral-3-3B-Instruct-2512` tokenizer asset.
- Added a dependency-free JavaScript BPE counter with strict Tekken v13 asset validation and an Ollama `ministral-3:3b` prompt renderer. The exact pre-tokenizer path is now under controlled parity investigation; the earlier assumption that the GGUF `pre=default` maps directly to the llama.cpp b10242 default pipeline is not treated as established.
- Connected `ContextManager` to both `LLMConversationSession` and `LLMToolRequestOrchestrator`; tool schemas contribute to preflight token counts as well as serialized-size checks.
- Added optional `providers.ollama.contextWindowTokens`, defaulting to `null`. No model-card maximum or temporary experiment is assumed to be the runtime context window; no `num_ctx` setting was changed.
- Added tokenizer golden-count, hash, tool-serialization, context-budget, configuration, and integration tests. The full suite passes **649/649** in the Node.js 22.16.0 Linux container.
- Live comparison against the user's Ollama 0.32.6 `prompt_eval_count`, actual allocated context-window verification, and Windows PowerShell run remain pending; this work did not connect a real LLM.


## 2026-12-21 — tokenizer parity investigation (diagnostic status)

The current preparation includes the official Tekken v13 vocabulary asset for `ministral-3:3b` and a dependency-free JavaScript tokenizer implementation. The asset SHA-256 is `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`.

Controlled comparisons now distinguish three paths: Mistral Common chat tokenization, the original Tekken pre-tokenizer pattern, and the current Karina JavaScript production counter, alongside Ollama `prompt_eval_count`. Across four System-present prompts, the original Tekken pattern matched Mistral Common (28, 24, 203, 112); the production JavaScript counter returned 29, 25, 206, 120; Ollama reported 29, 25, 204, 113. This is evidence of a remaining pre-tokenizer/template parity issue, not proof that one simple offset fixes every prompt.

All four Mistral token-ID sequences begin with BOS ID 1 and end with ID 4, so the observed +1 in the first two Ollama comparisons cannot be explained merely by adding BOS. The Ollama template also contains a built-in long `SYSTEM_PROMPT` fallback when a request has no SystemMessage: the User-only comparison is Mistral Common 13 versus Ollama 563. Exact token-by-token reproduction of that fallback is still pending. The template SHA-256 is `24c6226aca35b16350187fb9125e7cb4e746795c78edd3cb1de45654c7e77181`.

A trailing-newline explanation for the consistent System-present Ollama offset is under investigation and has not yet been accepted as proven. Production tokenizer behaviour has not been changed on the basis of this partial evidence. No Ollama `num_ctx` change or real LLM integration was performed.


## 2026-12-21 — publication-copy transfer and verification

The publication working copy was fast-forwarded to GitHub `main` at `ece5f6760b38df394d33ac74045be3d080a53db7`. A total of 47 non-documentation files (source, tests, and tokenizer assets) were copied from the canonical working tree. SHA-256 verification matched for all 47 files; 26 pre-existing destination files were backed up before replacement. No files were deleted and no commit or push was performed during this transfer.

The publication copy passed **649/649 tests** under Node.js 22.16.0 in Windows PowerShell. The same prepared snapshot passed 649/649 in the Linux environment. At that earlier prepared snapshot, fresh GitHub Actions were still pending. This was later superseded by the successful exact-baseline run [Tests #421](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51108178925); the documentation reconciliation is now merged into main.


## 2026-12-22 — Stage 2 tokenizer/context calibration

- Confirmed that the final LF emitted by the exact Ollama template explains the +1 count over Mistral Common in all four controlled explicit-System prompts; no generic +1 correction is introduced.
- Verified from Ollama v0.32.6 source that Mistral 3 compatibility handling can select Tekken even when the original GGUF metadata reports `default`.
- Inspected llama.cpp b10242 BPE merge handling: the merge-array pair index is the priority, distinct from the final token's vocabulary rank.
- Validated the exported 269,443-pair merge table against the 131,072-entry Tekken vocabulary; its SHA-256 and structural checks are recorded in the Tokenizer Lab.
- Identified two lab implementation gaps: pair priority currently derives from vocabulary rank, and the Tekken whole-fragment lookup is missing.
- Production tokenizer, Ollama configuration, `num_ctx`, and real LLM activation remain unchanged. Full token-ID parity is still open.


## 2026-12-22 — Windows tokenizer asset integrity

- GitHub Actions exposed a Windows-only checkout issue: automatic line-ending conversion changed the working bytes of `Tokenizer_Lab/tekken.json`, causing its pinned SHA-256 check to fail and forcing the context tokenizer into its character-guarded fallback.
- Added a path-specific Git attribute to preserve the tokenizer asset byte-for-byte on Windows and other platforms.
- This is a repository checkout-integrity fix; the tokenizer algorithm and model configuration are unchanged.


## 2026-12-22 — Preserve the complete GGUF merge table

- Added the complete 269,443-record merge-table export as ordered byte-exact parts so the original 3,680,903-byte stream can be reconstructed without alteration.
- Added `Tokenizer_Lab/assemble-merge-table.cjs`, which restores the JSON and verifies the original SHA-256 before writing it.
- Added provenance and license-context documentation for the exported tokenizer metadata.


## Final GitHub Actions verification — 2026-12-22

The complete research-data commit `02df573375b834d70cdc5c8e6fc21ef432fe2da3` passed the GitHub Actions matrix: **649/649 passed, 0 failed on Ubuntu; 649/649 passed, 0 failed on Windows**. Workflow run: [Tests #258](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51001803641). The byte-exact merge-table parts, restoration script, provenance note, and documentation updates are included in this tested commit.


## 2026-12-22 — current GitHub audit and prompt-count calibration

- Reconciled the current repository snapshot with GitHub `main` at the audited code/CI baseline `d93f648d642f3eef102dff072a4bd6fabcd5b515`; the documentation audit commits follow that baseline.
- GitHub Actions [Tests #330](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51082002575) passed on that exact baseline: 657/657 on Windows and 657/657 on Ubuntu, with no failures or skipped tests. Earlier 649/649 results in this changelog remain historical checkpoint results.
- The Tokenizer Lab's user-run comparison against the active Ollama 0.32.6 runner remains 343/343 exact token-ID matches. CI's 343-case diagnostic uses Mistral Common as its reference; these two checks are distinct.
- Live production prompt-count comparison: Ollama reports 29, 25, 204, 113, and 563 across the five cases; Karina JS reports 29, 25, 206, 120, and fails closed on user-only fallback. The +2 and +7 deltas remain open.
- Corrected the template note: terminal LF is present in the explicit-System rendered branch but absent from the no-System fallback branch.
- Repository branch inventory: `main`, `docs/public-readiness-refresh`, `fix/karina-khitory-name`. The two non-main branches are divergent; no branch was merged or deleted.
- No production source code or tokenizer logic was changed in this documentation reconciliation.


## 2026-12-22 — CI after repository audit documentation

GitHub Actions [Tests #366](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51085275923) passed for documentation checkpoint `fdd7535d032e4cbe8330979b15ec7b2d5d3a0dac`: **657/657 on Windows and 657/657 on Ubuntu**, 0 failures and 0 skipped. The original Tekken 343-case Mistral Common comparison passed 343/343 on both OS jobs. The native b10242 compatibility-regex differential was informational (308/343, 35 differences) and configured with `continue-on-error: true`; it did not fail the workflow. This is separate from the user's direct 343/343 active-Ollama-runner result.


## 2026-12-22 — documentation reconciliation and Stage 1 checkpoint

- Re-verified GitHub [`main`](https://github.com/Tavern-traveler/Kapuna_Core/tree/main); the verified runtime/source/test baseline is `ff718147f4c3ed909dc1562c19133a7e0d12c94c`. The subsequent changes in this pass affect documentation only.
- Historical exact-head verification for the earlier checkpoint: GitHub Actions [Tests #390](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51086152062) passed 657/657 on Windows and Ubuntu. This is no longer the latest main verification.
- Corrected the stale Roadmap wording: the review is complete for the current CLI, approval-bridge, and command entry points; repeat it when new entry points are added.
- Added the explicit SECURITY.md caveat that a string actor label/context is not cryptographic authentication or proof of identity.
- Stage 1 is not marked complete. A deterministic logger lifecycle/flush test and a separate process-interruption/recovery test remain open. Existing file-replacement (including simulated rename failure), restart-lifecycle, and live multi-process conflict tests are already covered and are not duplicated or misclassified as missing.
- Clarified that logger.flush() exists and is called by the CLI after application.stop(), but Application.stop() does not itself await the flush; the logger has no rotation/close API.
- This documentation pass does not imply runtime-code changes, Stage 1 completion, or the start of real LLM integration.


## 2026-12-22 — CI checkpoint before documentation-only follow-up

- The last completed exact-head CI before this documentation-only follow-up was [Tests #424](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51110069418) on main commit `922b9caad7090689affc649bf0f3e1d0438c8ff3`: 657/657 on Windows and Ubuntu, 0 failures and 0 skips. The runtime/source/test baseline remains `ff718147f4c3ed909dc1562c19133a7e0d12c94c`.
- The subsequent changes in this pass affect documentation only; runtime/source/tests are unchanged.


## 2026-12-22 — Stage 1 closure

- `Application.stop()` now awaits `logger.flush()` before shutdown completes.
- Added deterministic tests for pending flush completion, flush-error propagation, and leaving the application out of the stopping state.
- Added a controlled child-process interruption test before rename. It verifies the unchanged primary MemoryStore snapshot, the remaining lock owner, the detectable temporary file, owner-verified cleanup after process termination, successful reopen/integrity verification, and a subsequent successful write.
- Stage 1 is closed for the current CLI/approval-bridge/command surfaces and the documented lifecycle/recovery scope.
- GitHub Actions [Tests #438](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51130570699): **660/660 on Windows and Ubuntu**, 0 failures, 0 skipped.
- Stale/unknown locks remain fail-closed; automatic lock deletion was not added. Logger rotation/close APIs were not added.

## 2026-12-22 — Stage 1 completed

- Stage 1 is complete: added deterministic logger/flush lifecycle coverage and a controlled process-interruption test for MemoryStore persistence.
- SECURITY.md now states that a string actor label/context is not cryptographic authentication or proof of identity.
- PROJECT_ROADMAP.md records Stage 1 as completed and Stage 2 as in progress.

## 2026-12-21 — archive-wide LLM boundary audit and corrections

- Corrected Ollama tool-result serialization to use the native `tool_name` field while preserving correlation validation from the shared contract.
- Moved untrusted memory and knowledge context out of the system role and into a separate user-level message in ordinary dialogue.
- Extended conversation timeout and AbortSignal handling to include context retrieval. A request that is already aborted does not start memory reads; cancellation during retrieval stops the model call.
- Added short-lived replay tombstones for resolved proposal IDs and a stable `LLM_TOOL_PROPOSAL_ALREADY_USED` result.
- Enforced the aggregate character limit for tool results across the entire batch while reserving capacity for every unresolved call.
- Made rejection of an expired proposal return an explicit expiry result.
- Required canonical lower-case provider identifiers while retaining support for custom adapters.
- Replaced hard-coded Micky CLI messages with the configured assistant identity.
- Updated the local experimental Ollama profile to `ministral-3:3b`; the default `config/llm.json` remains disabled. Local profile and backup files are ignored by Git.
- Added an end-to-end mocked Ollama approval-and-continuation test. Historical automated suite checkpoint: **605/605 passed** in a Node.js 22.16.0 Linux container.
- The user performed direct Ministral/Ollama checks. Live application-adapter verification, Windows PowerShell testing, and fresh GitHub Actions were still pending at that historical checkpoint.

## 2026-12-23 — full Markdown audit and RU/EN reconciliation

- Audited all 75 tracked `.md` files, including root documentation, Tokenizer Lab records, and component guides.
- Checked filename language contracts against actual content: `*_RU_EN.md` must contain full Russian and English versions; `*_RU.md` / `.ru.md` contain Russian prose; `.en.md` contains English prose. Paired files are checked for equivalent coverage.
- Removed English-only prose from the Russian `LLM_READINESS_REPORT.md`; the English counterpart was completed with the missing sections. Both versions were updated to the 2026-12-23 checkpoint.
- Corrected the Roadmap Stage 9 mismatch: the Russian version now records the implemented basic Vision analysis and keeps image generation as future work.
- Updated current CI evidence in Project Status, Checkpoint Manifest, and Repository File Index.
- Reworked `RELEASING.md` into two separate language versions, English first and Russian last.
- Reordered `STAGE2_MEMORY_PROGRESS.md` into a complete English block followed by a complete Russian block, including the later checkpoint updates.
- Moved the authoritative-English-licence note in `NOTICE.md` into the corresponding language sections.
- Added the missing Russian equivalent of the permission notes in `COMMANDS_REFERENCE_RU_EN.md` and placed each language's notes in its own block.
- Extended `documentation-bilingual.test.js`: it checks `*_info.md` guides, substantial language blocks in `*_RU_EN.md` documents, and the dominant prose language for `.ru.md` / `.en.md` suffixes; the legacy `*_info.txt` guard remains.
- GitHub Actions [Tests #487](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51254658514) passed for the preceding documentation checkpoint: **663/663 on Windows and 663/663 on Ubuntu**, with no failures or skipped tests. The expanded guard runs on the next commit.

## 2026-12-23 — CI verification of the documentation language standard

- GitHub Actions [Tests #491](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51258238886) passed for documentation checkpoint `f5d3fc2f6bc2ab664c3d59814f8f4299a4209fe5`: **664/664 on Windows and 664/664 on Ubuntu**, with no failures or skipped tests.
- The original Tekken/Mistral Common 343-case diagnostic passed 343/343 on both platforms.
- The expanded documentation guard passed on both operating systems: language blocks in all 21 `*_RU_EN.md` documents, all 23 `*_info.md` guides, and the single-language `.ru.md` / `.en.md` suffix checks.


## 2026-12-23 — documentation language-tree migration and link audit

- Finalized the paired documentation layout: Russian files live under `docs/Ru/` with the `Ru_` prefix; English counterparts live under `docs/En/` with the `En_` prefix. Relative directory structures and filenames match after removing the language prefix. Each document contains only its designated language.
- Updated the contributor guidance and audit report to describe the current paired-file contract instead of the superseded bilingual `*_info.md` convention.
- Extended `testes/documentation-bilingual.test.js` with a repository-wide check that local Markdown links resolve to existing files or directories. Corrected the stale targets found by the check, including links to the third-party notices, contributor policies, and configuration directory.
- GitHub Actions [Tests #51288696738](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51288696738) passed on exact HEAD `b7bedd7c4d5b05a47d54c0d2f0962f923e9bac77`: **672/672 tests on Ubuntu and 672/672 on Windows**, with zero failures. The original Tekken/Mistral Common diagnostic also passed **343/343** on both platforms.
- The earlier `*_RU_EN.md`, `*_info.md`, and `.ru.md` / `.en.md` guard description above records a historical checkpoint and is superseded by the paired `Ru_*` / `En_*` layout and link audit described here.

## 2026-12-23 — Stage 2: persistent and working memory verification completed

- Stage 2 is marked complete after verifying the backup/restore/migration procedures, automated recovery and concurrency tests, and local Windows checks for both stores.
- On the actual Windows E: volume, `npm run memory:windows:verify` passed under Node.js v22.23.4: MemoryStore and WorkingMemoryStore replaced existing files, reopened, and passed integrity checks; no temporary or lock files remained.
- Six targeted test files passed on Windows: **35/35**, with no failures or skips. Separate manual stale-lock checks for both stores confirmed their store-specific timeout, preservation of the lock file, and an unchanged memory file.
- The last CI before this documentation checkpoint was [Tests #51289159765](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51289159765), exact HEAD `eb2226bf847f9f81fa21c8987ea52e8047456f3c`: **672/672 on Windows and 672/672 on Ubuntu**, with **343/343** Tekken token-ID parity on both platforms.
- Explicit limitations remain: unknown locks and backups are not automatically selected or deleted; the hash chain is not a digital signature; complete power-loss durability is not claimed because the parent directory is not separately synchronized after rename. Actual power loss and directory-metadata durability were not simulated.


## 2026-12-23 — announcing overdue reminders

- Added safe delivery of overdue reminders in ordinary dialogue. Host code reads WorkingMemoryStore only through the permission-checked `working-memory.list` action with `actor: user`; if the read is denied or fails, the reminders field is omitted and the dialogue continues.
- Host code selects only active reminders/promises whose `expiresAt <= now`; all future deadlines are excluded, including those within the next five minutes. Results are sorted by `expiresAt`, limited to 10 items, and capped at 500 text characters per item. Completed and cancelled records are not announced.
- Reminders are supplied separately from `activeWorkingMemory`; ContextManager’s overall context limit remains 12,000 characters. The system instruction permits Karina only to announce an overdue reminder: she must not execute, modify, confirm, or invent anything about it.
- Reminder creation, modification, and completion continue to use the existing proposal flow and separate explicit approval. This change adds regression coverage for the pre-existing approval-only behavior; the approval gate itself was not rewritten.
- Previous implementation and test commits: `87e8b97`, `0f1b96c`, `3f2ddb7`, `aec72e0`. The filter correction was made in `516e549`; GitHub Actions [Tests #761](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51318486111), Run ID `51318486111`, passed 680/680 on Windows and Ubuntu, with 343/343 token-ID parity. The manifest-only documentation commit `84c37ed` passed [Tests #762](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51319208529), Run ID `51319208529`, also 680/680 on both platforms.


## 2026-12-23 — Stage 3: provenance and vetted-knowledge pilot reconciliation

- First-aid pilot sequence: the initial commit `8de3d70` received a red CI result in [Tests #765](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51331412581) (690/692 on Windows and Ubuntu, two failures on each platform); corrective commit `c31cfe6` passed [Tests #766](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51333716833), Run ID `51333716833` (692/692 on both platforms); the manifest-only documentation commit `dabdb0f` passed [Tests #767](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51334338857), Run ID `51334338857` (692/692 on both platforms).
- The corrective commit moved the module README into the paired `Ru_VettedKnowledge_info.md` / `En_VettedKnowledge_info.md` references. The case-insensitive assertion was fixed in `testes/vetted-knowledge.test.js` only. The system prompt was not changed.
- The dataset still contains only a technical PLACEHOLDER. No real medical text, reviewed sources, or approved licences are included. Local read-only retrieval is not wired into runtime context; this is not a working first-aid assistant.
- Stage 3 is closed within the provenance-infrastructure and documented pilot-skeleton scope. MemoryStore v4 schema is unchanged; embeddings, internet access, automatic updates, and runtime integration remain deferred.
- DCO deviation: five earlier commits — `87e8b97`, `0f1b96c`, `3f2ddb7`, `aec72e0`, and `c3fd468` — do not contain a `Signed-off-by` trailer. Their history was not rewritten. Starting with `516e549`, DCO trailers have been added through the GitHub API using the noreply address; this is not a local `git commit -s` and is not a cryptographic commit signature.


## 2026-12-23 — Stage 3 documentation reconciliation CI

- Documentation commit `9f1ab72883ef0690bebb04c832305f397aef9be4` passed GitHub Actions [Tests #768](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51338553158), Run ID `51338553158`: **692/692 on Windows and 692/692 on Ubuntu**, 0 failures and 0 skips; token-ID parity **343/343** on both platforms.
- The Windows target-volume storage check passed. Changes were documentation-only; source code, tests, configuration, and workflows were not modified.


### 2026-12-23 — Read-only production countText analysis

- Added paired RU/EN analysis and a local offline chunk diagnostic for the two problematic prompt fixtures.
- Corrected the breakdown: production prompt assembly counts five framing tokens but does not append terminal LF; the previous framing count of 4 was incorrect. The specific causes of +2/+7 are not yet proven.
- Production tokenizer/runtime unchanged; the prompt-counter issue remains open; LLM configuration remains disabled.


### 2026-12-23 — RU analysis language-dominance correction

- Corrected Russian-language dominance in \`docs/Ru/Tokenizer_Lab/Ru_PRODUCTION_COUNT_DELTA_ANALYSIS.md\` after \`documentation-bilingual.test.js\` detected an insufficient Cyrillic share.
- Technical content, measurements, numeric values, conclusions, and production code were not changed.
- The analysis also records the earlier interpretation correction: the −1 difference is the terminal LF omitted by production prompt assembly; framing-token counts are equal at 5/5. This clarification remains unchanged.
- Because the initial analysis commit failed the language check, the series uses a separate corrective commit before the manifest update. The production prompt counter remains open.


## 2026-12-23 — Lab-only merge-priority result and whole-fragment lookup experiment

- Recorded the user's local result: two BPE priority experiment runs returned delta 0 on all five fragments (188, 10, 13, 94, and 162 in both modes). The merge-priority source does not explain the discrepancy on these fragments with whole-fragment lookup and Lab pre-tokenization held constant.
- Added a separate `Tokenizer_Lab/experiment_whole_fragment_lookup.cjs` to compare Lab `with-lookup` / `without-lookup`, keeping pre-tokenization, merge candidates, and `merge-index` priority unchanged; the baseline is checked against `TekkenBpeLab.countText()`.
- The new lookup experiment is pending the user's local run; no numbers have been recorded. No production code changed; `config/llm.json` remains `enabled: false`.


## 2026-12-23 — corrective fix: whole-fragment lookup experiment fixtures

- Fixed only the newline string literals in `Tokenizer_Lab/experiment_whole_fragment_lookup.cjs`: the long System fixture, multiline User fixture, and first-line extraction now use actual LF characters at runtime. Fixture text was checked against `diagnose_prompt_parity.py`; experiment logic, modes, counting algorithm, and previously measured experiment results were not changed.
- The publication plan was extended from two to three commits: initial publication `f541826`, a separate corrective commit for the literals, and a subsequent manifest-only commit. History was not rewritten and no force-push was used. This procedural deviation is recorded explicitly, following the approach used for earlier corrective sequences.
- The new whole-fragment lookup experiment is still pending the user's local run; no numeric results were added. Production code and configuration were not changed.


## 2026-12-23 — RU checkpoint manifest language-dominance correction

- Corrected Cyrillic dominance in `docs/Ru/Project/Checkpoints/Ru_CHECKPOINT_MANIFEST.md` after `documentation-bilingual.test.js` test #105 detected the language-balance violation.
- Only the Russian prose wording was changed; technical content, numbers, hashes, commit lists, CI results, and conclusions remain unchanged. No production code was changed.


## 2026-12-23 — whole-fragment lookup measured; pre-tokenization experiment added

- Recorded the user's local `experiment_whole_fragment_lookup.cjs` result: delta 0 on all five fragments (188/188, 10/10, 13/13, 94/94, and 162/162); the Lab default baseline passed in every case.
- Together with the previously measured merge-priority delta 0, both factors are excluded as standalone explanations for these five observations. This is bounded evidence, not universal proof; pre-tokenization remains a confirmed code-path difference and a candidate explanation for +2/+7, but causality is not proven.
- Audited production tokenizer exports: `splitPreservingMatches` and `splitGpt2Custom` return arrays of pieces, but there is no public full-pipeline spans method; regex stages are held in a private field. The new script uses the actual exported helpers with pattern literals checked against source and labels this as helper composition, not a public full-pipeline API.
- Added `Tokenizer_Lab/experiment_pretokenization_compare.cjs`: production-helper composition + Lab BPE and three Lab-only variants (original Tekken pattern without collapse, compatibility pattern without collapse, and compatibility pattern with category collapse). The new experiment is pending local execution; no experiment numbers are documented.
- The script does not call Ollama, generate, or change `num_ctx`. Production code and default Lab behavior remain unchanged; `config/llm.json` remains `enabled: false`.

## 2026-12-23 — pre-tokenization comparison result recorded

- Recorded the local measurements: production `countText()` and exported production-helper composition + Lab BPE matched on all five fragments — **191, 10, 14, 101, 164**, with delta **0** in every case.
- The three Lab-only variants (original Tekken pattern, compatibility pattern, and compatibility pattern with category collapse) returned **188, 10, 13, 94, 162**, with deltas against production of **−3, 0, −1, −7, −2**. Span counts: production **109, 6, 9, 61, 92**; Lab **106, 6, 8, 58, 90**.
- For these five body fragments, pre-tokenization is confirmed as the cause of the body delta. The earlier merge-priority and whole-fragment-lookup experiments returned delta 0 on the same fragments and are excluded as standalone explanations under the tested conditions. This conclusion is bounded to this fixture set.
- This is a composition of exported production helpers with source-verified regex stages followed by Lab BPE, not a direct call to a public production spans API. Lab spans/counts are not production token IDs.
- The missing terminal LF in production prompt assembly is a separate, already-known **−1 factor on the full prompt**, not on the body fragments. The earlier **165** and current **164** values for the first line of long System are recorded as a possible chunk-boundary difference (trailing LF included/excluded); the current run's measured value, 164, is recorded here.
- The production tokenizer and counter were not changed; no fix was applied, and a fix requires separate agreement. The production prompt counter remains open until such a fix. `config/llm.json` remains `enabled: false`; Ollama settings and `num_ctx` were not changed.


## 2026-12-23 — local span-by-span pre-tokenization diff recorded

- Recorded five span-diff results: full long System — 109/106 spans, first diff at index 1; full multiline System — 9/8, index 1; first line of long System — 92/90, index 1; full multiline User — 61/58, index 9; full long User — 6/6, identical sequences.
- Localized the concrete boundaries: production-side composition splits `" —"` into `" "` + `"—"`, and `".\\n"` into `"."` + `"\\n"`; Lab compatibility + category collapse keeps each pair together. On the measured fixtures, this explains the +3 body delta for long System and +7 for multiline User.
- Production-side spans are a composition of exported helpers and source-verified private regex stages, not a public production spans API; Lab spans are not production spans or production token IDs. The earlier 165 vs 164 observation for the first line of long System remains documented as a chunk-count difference that does not change the conclusion.
- The production tokenizer was not changed; no fix was applied, and a fix requires separate agreement. The production prompt counter remains open. `config/llm.json` remains `enabled: false`; Ollama settings and `num_ctx` were not changed.


## 2026-12-24 — fixed production tokenizer and terminal LF

- Production \`countText()\` now uses the pinned llama.cpp b10242 Tekken compatibility pattern with category collapse: ASCII remains unchanged, while non-ASCII letters, numbers, combining marks, and whitespace are mapped to one-code-unit markers/classes before applying the regex. The exported \`splitPreservingMatches()\` and \`splitGpt2Custom()\` helpers remain available.
- Added the single terminal LF emitted by the Ollama template to explicit-System prompt assembly. The no-explicit-System path remains fail-closed.
- Added regressions for \`" —"\` and \`".\\n"\` against Lab \`countText()\`, and for the four prompt fixtures: **29, 25, 204, and 113**.
- The production prompt counter is closed for the two previously divergent fixtures (204/113) and the two short controls (29/25); universal parity is not claimed. Lab token-ID parity remains **343/343**.
- Production BPE priority and whole-fragment lookup were not changed. The real LLM remains disabled: \`config/llm.json\` is \`enabled: false\`; Ollama settings and \`num_ctx\` were not changed.

## 2026-12-24 — Stage 4 hardening closed in the agreed scope

- Closed the agreed Stage 4 hardening scope: trust-boundary decision and entry-point inventory; eight bypass regression tests; CLI/TUI approval UX (numbered list, short index alias, full UUID, fail-closed handling); human-set read-only approval policy, disabled by default, limited to a closed allowlist, auditing policy-approved decisions, with an eight-round limit.
- Explicitly deferred until the corresponding components/scenarios exist, and not claimed as implemented: GUI window confirmation (TUI is implemented; GUI is a future component); OS-level authentication (remote/multi-user scenarios); secret vault (remote-provider credentials/secrets); plugin/service authentication (future entry points).
- The actor label is a structural audit/routing label, not authentication. A future GUI will use the same trust model as the CLI: actor label plus explicit confirmation through the approval gate.
- Documentation only: no production code, tests, configuration, or workflows changed. `config/llm.json` remains `enabled: false`; `approvalPolicy.readOnlyAutoApprove` remains `enabled: false`, `actions: []`.
- Stage 5 remains deferred; implementation requires a separate, explicitly agreed step. Stage 6/7 statuses were not changed.
- Production prompt counts were checked on four fixtures: 29/25/204/113; this does not prove universal prompt parity. Lab token-ID parity 343/343 is a separate result; production token-ID parity is not proven.

 
## 2026-12-24 — Stage 5: added data-only plan representation

- Added `src/planner/plan-representation.js`: an immutable plan model with host-generated ID/time, goal, steps, dependencies, draft/pending statuses, and deterministic dependency order.
- Added validation for unique IDs, dependency references, self-dependencies, cycles, JSON-compatible action proposals, and total serialized size; caller-supplied statuses are rejected.
- Added unit tests for the model. An action proposal remains data: no ActionRegistry, approval-gate, action, or memory-write call occurs.
- Updated the bilingual ADRs, roadmap, and file index. Dry-run, execution, cancellation, timeouts, resource limits, and persistence are not implemented. Stage 5 remains incomplete; Stage 6/7 are unchanged.


## 2026-12-24 — Stage 5 substep 1 CI verification

- GitHub Actions Tests #842 (Run ID 51573211935) passed on exact HEAD 0d62e59becd4175181809bcf90855f720b53415f.
- Windows and Ubuntu: 731/731 tests passed, 0 failures, 0 skipped on each platform. Lab token-ID parity remained 343/343. Windows storage replacement passed on Windows; it was skipped on Ubuntu.
- The informational C++ std::regex diagnostic remained 308 exact / 35 mismatches with continue-on-error; this is not a production token-ID parity claim.
- Stage 5 substep 1 is CI-verified. Stage 5 remains incomplete; Stage 6/7 are unchanged.


## 2026-12-24 — Stage 5 substep 2: dry-run preview

- Added `src/planner/plan-preview.js`: plan/dependency-order validation, an immutable dry-run object, and a deterministic text formatter for explicit host/UI display.
- The preview shows the plan and exact action arguments; it creates no approval and implies no permission. Side effects, affected data, limits, and cost are explicitly marked as undeclared rather than guessed.
- Added tests for dependency order, action proposals, source-plan immutability, non-execution, formatting, and malformed input.
- No CLI/GUI command, approval integration, execution, persistence, cancellation, timeouts, or plan-wide limits were added. Stage 5 remains incomplete.


## 2026-12-24 — Stage 5 substep 2 CI checkpoint and substep 3 design start

- GitHub Actions Tests #857, Run ID `51575321386`, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51575321386), verified exact HEAD `23df649fbcb57e08968f4938ec69f11d392303a7` — success.
- Windows / Node.js 22: **741/741 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**, 0 mismatches; Windows storage replacement passed.
- Ubuntu / Node.js 22: **741/741 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**, 0 mismatches; Windows-specific storage replacement was skipped.
- Informational C++ `std::regex` diagnostic: 308 exact / 35 mismatches; `continue-on-error: true`, so it does not block the workflow. This is not production token-ID parity.
- Substep 2 is CI-accepted. Substep 3 design has started: bounded sequential execution through the existing approval gate, separate approval per action, fail-closed errors, no parallelism/retries, and no automatic memory writes. Executor/runtime/CLI implementation, cancellation, timeouts, and plan budgets have not been added.
- Stage 5 remains incomplete; Stage 4, Stage 6, and Stage 7 are unchanged.


## 2026-12-24 — Stage 5 substeps 3/4: trust and cancellation boundary refinement

- Re-inspected the actual ActionRegistry, LLMToolApprovalGate, and CLI approval bridge contracts. Each plan step requires its own proposal ID and explicit CLI confirmation; the next step cannot be prepared until the previous action succeeds.
- Rejection, expiry, audit failure, permission denial, or action failure stops further execution; the outcome remains partial and must not be reported as full success.
- The executor must not call handlers directly, bypass approval/schema/permission/audit, or use read-only policy instead of confirmation. Parallelism, retries, consequential-action replay, and automatic memory writes are excluded.
- Recorded the current limitation: ActionRegistry does not yet pass AbortSignal to handlers. A Promise.race timeout stops waiting but does not guarantee operation/side-effect termination. Until handlers cooperatively support cancellation, cancellation is limited to pending approval and step boundaries.
- Refined future preflight limits: step/proposal count, argument/result sizes, and an overall deadline. Hard cancellation and strict CPU/memory budgets for arbitrary JavaScript handlers are not claimed.
- Documentation-only refinement; no executor, runtime/CLI wiring, or AbortSignal propagation was added, and CI was not run. Stage 5 remains incomplete.


## 2026-12-24 — Stage 5 implementation and CI closure

### Stage 5 — substeps 3/4 implementation and CI checkpoint (2026-12-24)

- Added host-owned `src/planner/plan-executor.js`: strictly sequential execution, one proposal per step, and separate confirmation through the existing CLI approval bridge; the next step is created only after a successful result.
- The CLI approval bridge publishes explicit approve/reject outcomes and supports audited cancellation of a pending proposal. The gate retains normal schema, permission, audit, and actor checks; the executor never calls handlers directly or uses policy approval to bypass the CLI.
- Added CLI commands `план просмотр`, `план выполнить`, `план статус`, and `план отменить`. The full dry-run preview is shown before the user can confirm the first step.
- Fail-closed stop on rejection, expiry, audit failure, permission denial, or action failure; partial outcomes use `partially_completed`. No parallelism, retries, consequential-action replay, or automatic memory writes.
- Limits: maximum 32 steps, 50,000 serialized plan characters, 16,000 characters for one action's arguments and one retained step result; the default 5-minute deadline is checked at step boundaries, while pending approval uses the gate TTL. In-flight handler cancellation is not claimed: ActionRegistry has no AbortSignal support; no hard CPU/memory budget is claimed.
- Added tests for bridge notifications, audited cancellation, sequencing, rejection, expiry, audit/permission/action failure, partial completion, deadline, argument/result limits, and CLI preview/execute.
- GitHub Actions [Tests #894](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51581515301), Run ID `51581515301`, exact code/test HEAD `23f0efd6ad98a23fe22d4696c088014224a34fdc`: Windows **757/757**, Ubuntu **757/757**, 0 failures, 0 skipped; token-ID parity 343/343 on both OSes.
- Stage 5 is complete within the agreed initial scope. Stage 4, Stage 6, and Stage 7 are unchanged.

### 2026-12-24 — Stage 10: STT/TTS design ADR

- Added the paired RU/EN ADR: speech-to-text (STT) and text-to-speech (TTS) are defined as separate optional local modules, independently enableable and disableable; both default to disabled and require explicit user action.
- Recorded audio-service/runtime separation, the shared approval path, the lower reliability of voice confirmation, consent and privacy requirements, licence review, synthetic-speech provenance, and accessibility requirements.
- No STT/TTS implementation, voice surface, or voice confirmation was added; Stage 10 is not complete and implementation is deferred to a separate, explicitly agreed step.
- Documentation only: production code, tests, configuration, and workflows were not changed. The real LLM remains disabled in committed configuration (enabled: false); STT/TTS are not enabled. Production token-ID parity is not proven; Lab 343/343 is not production parity.
