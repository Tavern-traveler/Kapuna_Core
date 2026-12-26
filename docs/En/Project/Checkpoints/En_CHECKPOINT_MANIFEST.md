## 2026-12-26 — LIF-25b source-review Gate addendum; CI #1062

- **Documentation commit:** `a965e9485990075f3e8c5136cfa5a466fb8a85bc` (parent `7271cfff4ac08a9bb99b4c268023f71e6833ad45`). Exactly four Markdown files changed: the paired RU/EN Runtime Host / Client API Implementation Gate and paired RU/EN changelogs. The addendum records a source-review finding: current `#expire()` invalidates the whole session when any session or conversation deadline expires, contrary to the approved independent-lifecycle policy. **LIF-25b remains BLOCKED / NOT TESTED**; this is not a runtime PASS/FAIL. The overall Implementation Gate remains **NOT PASSED**.
- GitHub Actions [Tests #1062](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51955146283), Run ID `51955146283`, verified the exact documentation commit `a965e9485990075f3e8c5136cfa5a466fb8a85bc` — **workflow success**. Windows / Node.js 22: **793/793 passed, 0 failed, 0 skipped**. Ubuntu / Node.js 22: **793/793 passed, 0 failed, 0 skipped**.
- The original Tekken token-ID parity diagnostic passed **343/343** on both platforms. Windows target-volume memory-storage replacement passed; the Windows-only check was skipped on Ubuntu as expected.
- Informational native C++ `std::regex` differential: **308 exact / 35 mismatches of 343** on each platform. Its non-blocking diagnostic step returned exit code 1 under `continue-on-error`; this did not fail either job or the workflow and is not production tokenizer parity.
- Only documentation changed in the Gate commit; source, tests, configuration, scripts, workflows, releases/tags, and settings were not changed. The manifest-only commit containing this entry follows the verified documentation commit and is not itself the HEAD tested by CI #1062.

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

## 2026-12-26 — minimal loopback Web UI and CI #1040

## 2026-12-26 — Web UI base-scope verification

Web UI follow-up: implementation commit `d747c6f0237e4e9a6f3cd4f01d512a1fa5de8101`, test/documentation commit `9594263fe87029866b4cc26842371724f221d37f`, and changelog correction `0e9370d6cf7f3f10df1ea705df83a9c19c7de7be`. Exact-head GitHub Actions Tests #1043, Run ID `51925737795`, passed on HEAD `0e9370d6cf7f3f10df1ea705df83a9c19c7de7be`: Windows 793/793 and Ubuntu 793/793, 0 failures, 0 skips; Lab token-ID parity 343/343 on both. Windows memory-storage replacement passed; Ubuntu skipped the Windows-only check as expected. The UI remains limited to the loopback `/session/...` subset. Real-browser smoke test pending; full Client API and Implementation Gate remain open.

- **Web UI Commit 1:** `2b6bf2e8dd031c9f0cd2a0feefee5f23d170d0bb` added a minimal static Web UI over the existing Client API `/session/...`: bootstrap with the session ID/token held only in page memory, Bearer-token submission, message log, proposal display, approve/reject through the existing Gate, status, and close. Static assets are served loopback-only; no dependencies were added.
- Initial CI #1039 found one syntax error caused by over-escaped template literals in `src/client-api/server.js` and `testes/client-api.test.js`. Six test files failed to load because of that single shared SyntaxError; these were not six independent defects.
- **Corrective Commit 1:** `f59f1b90d79f1a12931aa4428450f8dc48eaa5c0` fixed only template-literal escaping for Host/Origin and the loopback test origin, and added dated RU/EN changelog notes. Exactly four files changed: the two JS files and the two changelogs. Behavior, endpoints, token model, CSRF, limits, and DEC-01..DEC-05 were unchanged.
- GitHub Actions [Tests #1040](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51924657913), Run ID `51924657913`, run number **1040**, verified the exact corrective HEAD `f59f1b90d79f1a12931aa4428450f8dc48eaa5c0` — **success**. Windows / Node.js 22: **793 passed / 0 failed / 0 skipped**; Ubuntu / Node.js 22: **793 passed / 0 failed / 0 skipped**. Both jobs and the full workflow succeeded. Original Tekken token-ID parity diagnostic: **343/343** on Windows and **343/343** on Ubuntu. The Windows memory-storage replacement check passed; the corresponding Windows-only step was skipped on Ubuntu.
- COMMIT 2 — this manifest entry — changes only this RU manifest and its paired EN manifest. It is based directly on the corrective HEAD above; CI #1040 does not verify this manifest-only COMMIT 2.
- The implementation scope remains strictly limited: loopback-only, the existing Client API subset, and the existing approval Gate. No real LLM was enabled; committed `config/llm.json` remains disabled. OS authentication, vault, TLS, remote/multi-user access, Electron, Android, voice, and the full `/api/v1/conversations/...` protocol are not claimed.
- The Runtime Host / Client API Implementation Gate remains **NOT PASSED**. This work does not declare Stage 4/5/7/10 complete.

## 2026-12-26 — Client API source review and CI #1023


## 2026-12-26 — remaining documentation audit and CI #1037

A documentation reconciliation covered the READMEs, Project Status, Roadmap, LLM Readiness, Repository File Index, changelogs, Client API protocol, entry-point inventory, Web/Electron ADRs, Runtime Host ADRs, decision register, threat model, and LIF/CAP plans. Dated RU/EN addenda were added; historical checkpoints were preserved.

GitHub Actions Tests #1037, Run ID 51919767822, verified exact documentation HEAD f66f3a572897a4b0a0f6b682f6a1f9656fb5584d — success. Windows and Ubuntu jobs succeeded; test steps and the 343-case Lab token-ID diagnostic passed on both platforms. The Windows memory-storage replacement check passed; Ubuntu skipped the Windows-only step. The available summary does not support a claim about the aggregate individual test-case count.

Between the preceding documentation HEAD 4c6c34ebbbd669065d457703072af0f70b708387 and HEAD f66f3a572897a4b0a0f6b682f6a1f9656fb5584d, only documentation changed: 31 Markdown files; source, tests, configuration, scripts, and workflows were not changed. Git tree: 194 Markdown files — 93 RU + 93 EN (all pairs match), plus 8 root files.

Stage 7 is closed only within the agreed local Ollama/application-adapter scope. The initial Client API /session/... subset is implemented and verified; the full API, standalone Runtime Host, SSE, idempotency, Web, and Electron remain open. The Runtime Host / Client API Implementation Gate remains NOT PASSED. The committed config/llm.json remains disabled.

- Source review covered exact HEAD `0571dec20b6d7ae96f14f09a3e9facadaee67de1`; the temporary Ollama/`ministral-3:3b` profile was locally verified, and committed `config/llm.json` was unchanged.
- No programmatic substitution of the problematic phrase was found in the reviewed path; the raw response was not saved, so its origin remains undetermined.
- Recorded an unconfirmed continuation candidate: new proposals may not enter the Client API session collection; a regression test and controlled reproduction are required.
- CI #1023, Run ID `51914654538`, exact HEAD `0571dec...`: Windows/Ubuntu succeeded; Run tests and the 343-case Tekken diagnostic passed; Windows storage replacement passed.
- The Implementation Gate remains **NOT PASSED**. Only documentation changed; previous checkpoint entries are preserved.

## 2026-12-26 — CI #1014 exact-head confirmation

- GitHub Actions #1014 / Run ID `51914258111` verified exact preceding HEAD `8e80d6f47ceadb41be9d92f99c46d220272cc698`; overall workflow success.
- Windows and Ubuntu Node.js 22 jobs and test steps succeeded; the 343-case Tekken token-ID diagnostic passed on both platforms. The Windows memory-storage replacement check passed; its Windows-only step was skipped on Ubuntu.
- This is repository CI evidence, not full Client API acceptance. The Implementation Gate remains **NOT PASSED**.

## 2026-12-26 — npm test and Client API checkpoint

- User-provided local npm test summary: **791 tests, 791 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo**, 60965.8629 ms; Client API subset — **15/15 PASS**.
- CI #1005 verified the preceding exact HEAD 39f3c776a205787db1790c8137b04005ba0768c6: 791/791 on Windows and Ubuntu; Lab Tekken token-ID 343/343 on both platforms. The new documentation commit is not included in that CI.
- Manual Client API checks: Ministral message/proposal/approve/reject; two-session isolation; Origin/Host 403; body 413; Content-Type 415; malformed JSON 400; query token 401; /memory/write 404; 60/61 reads; 8/9 sessions; user text 16,385 bytes 413; TTL deadlines.
- Not tested: live message rate 10/min, header/URL/JSON-depth/response-byte limits, real TTL expiry, full protocol, SSE, idempotency, Host recovery, Web/Electron. One HTTP 502 remains unexplained.
- Implementation Gate remains **NOT PASSED**. Source/config/tests/permissions/workflows/secrets/Ollama settings were unchanged; the temporary Ministral profile was outside the repository.

## 2026-12-26 — live Client API / Ministral verification (documentation checkpoint)

- The user manually verified the real Client API message path with a temporary external Ollama profile using `ministral-3:3b`; JSON was sent as explicit UTF-8 bytes.
- The model created a read-only `memory.recall` proposal (`memory.read`); HTTP approval through the Gate returned `success: true`. The subsequent model response stated that no records were found; the raw tool payload was not saved, so its exact contents are not claimed as independently verified.
- One earlier Client API request returned HTTP 502 `REQUEST_FAILED`; its cause remains unknown. Later correctly encoded message and approval checks passed.
- Paired RU/EN smoke reports, the Implementation Gate, and changelogs were updated. The committed `config/llm.json`, source, tests, workflows, permissions, and Ollama settings were unchanged; the temporary profile is outside the repository.
- This is manual integration evidence, not CI. Full Client API v1 and the Implementation Gate remain NOT PASSED. Raw memory result, LIF/CAP/LCK, Host recovery, and other open scenarios are not claimed as tested.

## 2026-12-26 — local Client API loopback smoke test; documentation commit and CI #995

- **Documentation Commit 1:** `eff381b2b041557f3d184fcda1ce958ae46881e9` — records the user's manual local verification of the initial Client API subset and updates the paired protocol specifications, Implementation Gate, changelogs, repository file indexes, and bilingual project roadmap. Two paired reports were added: `docs/Ru/Technical/Architecture/Ru_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md` and `docs/En/Technical/Architecture/En_CLIENT_API_LOCAL_SMOKE_TEST_RESULTS.md`.
- Commit 1 changed exactly 11 files. It was created as one atomic Git Data API commit (blobs → tree → commit), with the required DCO trailer. No source code, tests, configuration, permissions, workflows, secrets, or Ollama settings changed.
- GitHub Actions [Tests #995](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51903276811), Run ID `51903276811`, verified the exact Commit 1 HEAD `eff381b2b041557f3d184fcda1ce958ae46881e9` — **success**. Node.js 22 jobs on Windows and Ubuntu both succeeded. The test step, pinned Mistral Common reference installation, and original Tekken token-ID diagnostic **343/343** succeeded on both platforms. Windows memory-storage replacement verification succeeded; the Windows-only check was skipped on Ubuntu. The native compatibility-regex differential remained informational and completed successfully.
- The manual local test on 2026-12-26 used the committed safe LLM configuration (`enabled: false`, `defaultProvider: "mock"`, `providers.ollama.enabled: false`). Bootstrap, proposal/status reads, close, and post-close HTTP 401 passed. Message submission returned HTTP 503 through the fail-closed `LLM_DISABLED` branch. The project model is `ministral-3:3b`, but no real model request was made through Client API during this run.
- **Evidence boundary:** CI #995 verifies repository checks for Commit 1; it is not a live Client API/Ministral integration test. The local report records only the manual scenarios actually exercised. The real LLM message path, HTTP approve/reject with real proposals, negative Host/Origin cases, LIF/CAP/LCK scenarios, and the full `/api/v1/conversations/...` protocol remain untested or unimplemented to the relevant extent. The Implementation Gate remains **NOT PASSED**.
- This is a separate manifest-only documentation commit; historical entries and prior Stage 7 evidence remain unchanged.

## 2026-12-26 — Stage 7 local loopback closure; CI #993

- **Commit 1:** `883de4976f07a87c9964af3c140ca36730fabfdf` — documentation closure of Stage 7 within the agreed local loopback scope. Exactly nine files changed: roadmap; RU/EN LLM readiness reports; RU/EN Stage 7 smoke results; RU/EN Stage 7 smoke plans; RU/EN changelogs. No production code, tests, configuration, or workflow files changed.
- GitHub Actions [Tests #993](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51899142404), Run ID `51899142404`, run number **993**, verified the exact Commit 1 HEAD `883de4976f07a87c9964af3c140ca36730fabfdf` — **success**. Windows / Node.js 22: **791 passed / 0 failed / 0 skipped**; Ubuntu / Node.js 22: **791 passed / 0 failed / 0 skipped**. Lab Tekken token-ID diagnostic: **343/343** on both platforms. Both jobs and the full workflow succeeded. Windows memory-storage replacement verification passed; the Windows-only check was skipped on Ubuntu.
- CI #993 verifies the repository test suite and a separate Lab diagnostic. It is not a local Ollama smoke test and does not prove production token-ID parity. The native compatibility-regex differential remains informational and is not the Lab token-ID parity check.
- **Stage 7 is closed only within the agreed local loopback scope:** local Ollama application-adapter smoke test (startup, dialogue, read-only `memory.recall`, explicit approval/rejection, memory-hash interval, timeout/recovery, shutdown); automated Ctrl+C cancellation through CLI → AbortSignal → session → provider; HTTP provider abort handling; and automated write-proposal lifecycle for `memory.add` and `working-memory.add` (staged without a write, one write after approval, no write after rejection; controlled test providers).
- **Caveats and deferred items:** production token-ID parity is **not proven**; production counts **29/25/204/113** apply only to four fixtures; Lab **343/343** is separate evidence. Universal prompt parity is not claimed. A remote provider and GUI confirmation were not tested. Secret vault, OS-level authentication, and plugin/service authentication are not implemented. Actor is an audit/routing label, not authentication. The real Ollama model did not produce a write proposal; write lifecycle was tested with controlled providers. HTTP abort does not prove termination of server-side computation.
- Committed `config/llm.json` remains `enabled: false`; approval policy and audio template remain disabled. Stage 4/5/10 statuses are unchanged. The full `/api/v1/conversations/...` Client API protocol is not claimed implemented; the current initial `/session/...` subset remains loopback-only.
- Commit 1 was created as one atomic Git Data API commit (blobs → tree → commit); no Contents API per-file commits were used. Its DCO trailer was added through a GitHub API web-operation, not a local `git commit -s` command.

## 2026-12-26 — Client API initial implementation: corrective CI checkpoint

- **COMMIT 1 (initial implementation):** `436d991791c9c2ce2ad18ca9f582bba525be635f`. Added the initial loopback-only Client API subset and Host-owned Conversation Service, session capability tokens, bounded request/history handling, TTL and resource limits, plus paired architecture documentation and tests. The implemented initial route subset is `/session/...`; the broader `/api/v1/conversations/...` protocol is not claimed complete.
- **COMMIT 1 (test-only correction):** `594cc263855b66846cf4af21981b35c8da01de5c`, parent `436d991791c9c2ce2ad18ca9f582bba525be635f`. Exactly three files changed: `testes/client-api.test.js` and the paired RU/EN changelogs. Two test assumptions were corrected: the mock snapshots the service-owned history at invocation time, and the history-bound test advances its injected clock between messages so it does not trip the independent per-session rate limit. No implementation code or approved limits were changed.
- GitHub Actions [Tests #991](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51896331518), Run ID `51896331518`, verified the exact corrective HEAD `594cc263855b66846cf4af21981b35c8da01de5c` — **success**. Windows / Node.js 22: **791 passed / 0 failed / 0 skipped**; Ubuntu / Node.js 22: **791 passed / 0 failed / 0 skipped**. Original Tekken token-ID parity: **343/343** on both platforms. Both workflow jobs and the complete run concluded successfully.
- The native compatibility-regex differential is informational and configured not to fail the workflow; it is not the Tekken token-ID parity check. CI #991 verifies the repository test suite and diagnostic workflow, not the separate LIF/CAP/LCK architecture test-plan scenarios.
- DEC-01—DEC-05 values and policy remain as approved. The initial API subset is loopback-only; session tokens are capability tokens, not OS authentication. Real LLM remains disabled under the committed safe configuration. OS authentication, vault, TLS, remote/multi-user access, Web/Electron/Android clients, and the full target protocol are not claimed implemented.
- This is a CI-verified result, not a local workstation run: local `npm ci` / `npm test` were not run. Implementation Gate remains **NOT PASSED**; no Stage 4/5/7/10 completion is claimed. No LIF/CAP/LCK scenario completion is inferred from this CI.
- The DCO trailer on the two commits was added through GitHub API web-operations, not local `git commit -s` commands.

## 2026-12-25 — checkpoint provenance and accepted process deviation

- Original final series HEAD: `843f197e92d7ba1ab5abcb584aed949a7715aacb` on `main`. This exact commit was checked by GitHub Actions Tests #988, Run ID `51822989775`, run number **988**, conclusion **success**.
- Recorded CI #988 results: Windows Node.js 22 — **776 passed / 0 failed / 0 skipped**; Ubuntu Node.js 22 — **776 passed / 0 failed / 0 skipped**; Lab token-ID parity — **343/343** on both platforms.
- This manifest records the provenance of the original checkpoint. The subsequent commit containing this record is a separate documentation-only update and is not part of the HEAD verified by CI #988.
- The process deviation is accepted: instead of the planned two-commit sequence, the series contained **35 commits**, including **23 per-file commits through GitHub's Contents API**. History is preserved without rewriting or force-push. Going forward, atomic multi-file commits must use the Git Data API (blobs → tree → commit) or GraphQL `createCommitOnBranch`; the Contents API is allowed only for an intentional separate single-file commit.
- DEC-01/DEC-02 remain approved local-only v1 requirements; LIF-21—LIF-25 remain **NOT TESTED**. Session/conversation lifetime is not claimed to be implemented. The Implementation Gate remains **NOT PASSED**; no Stage 4/5/7/10 is claimed complete.

## 2026-12-25 — DEC-01/02 approval and LIF plan expansion

- DEC-01/02 approved for local-only loopback v1: session 30-minute idle / 12-hour absolute; conversation 60-minute idle / 24-hour absolute.
- Session idle renewal is limited to accepted message/command and proposal approve/reject; conversation idle renewal is limited to accepted user messages.
- Pending proposals are invalidated on parent expiry/revocation; the 60-second proposal TTL is a separate maximum. In-flight requests are not cancelled, but post-expiry results are discarded without user delivery and audited.
- LIF plan expanded to 25 scenarios. All remain NOT TESTED; Windows/Ubuntu verification is mandatory.
- Implementation Gate remains NOT PASSED; implementation is not authorized. Source/config/tests/workflows unchanged.

## 2026-12-25 — Decision Register language-balance correction

## 2026-12-25 — Documentation path normalization

- Local checkout examples now use `E:/Project_AI/...` where an absolute path is necessary; otherwise workstation-specific paths are omitted. Historical Git commits are not rewritten, so earlier revisions may still contain previous local path strings.


- CI #952 found the same Russian-language-dominance check failure on Windows and Ubuntu.
- Added a Russian-language explanation and a matching section to the English version. Candidates, architecture boundaries, and NOT PASSED status are unchanged.
- Documentation-only correction; source, tests, configuration, and settings were not changed.

## 2026-12-25 — Runtime Host / Client API v1 Architecture Decision Register

- Added the paired RU/EN Decision Register with BASE, DEC, and TEST groups: architecture baseline, project-owner decisions, and items requiring prototypes/measurements.
- TTLs, caps, rate limits, and shutdown budget remain candidates; this documentation update did not execute technical scenarios.
- Implementation Gate remains NOT PASSED; Stage 7 remains open. Historical entries are preserved.

## 2026-12-25 — CI #951 result

- CI #951 successfully verified commit `94ef035243717d77d26591bea947350c915b1b70` on Windows and Ubuntu.
- This run applies to the capacity/backpressure test-plan commit and does not execute LCK/LIF/CAP scenarios.

## 2026-12-25 — Runtime Host capacity, backpressure, and rate-limit test plan v1

- Added a paired RU/EN plan with 25 CAP scenarios for concurrency, fairness, count/byte limits, HTTP/JSON, rate limiting, backpressure, recovery, and shutdown.
- All values remain candidates; CAP scenarios have not run. The plan does not authorize implementation. Historical entries below are preserved.

## 2026-12-25 — CI #950 result

- CI #950 successfully verified commit `a56b7f2776dc0eb3f37c68a36bcaf869220cd105` on Windows and Ubuntu.
- That run applies to the previous commit and did not execute the new capacity test plan.

## 2026-12-25 — Host Session and Conversation Lifecycle v1 test plan

- Added a paired 25-scenario plan for session/conversation TTL, renewal, active requests at expiry, bootstrap/revocation, SSE/idempotency, cleanup, restart, and races.
- TTL and other numbers remain candidates; no value is accepted. The plan does not run tests or authorize implementation. Historical entries below are preserved.

## 2026-12-25 — CI #949 result

- CI #949 successfully verified commit `fb744f9f5df3d39806f33d845392261e74e63ff0` on Windows and Ubuntu.
- That run applies to the preceding documentation-link correction; this new test plan was not part of CI #949.

## 2026-12-25 — CI #948 documentation-link correction

- Corrected four related-document links in the English Host Lock Recovery Test Plan after the bilingual Markdown-link check failed on Windows and Ubuntu.
- Documentation-only correction; no source, runtime, tests, configuration, or implementation decisions changed. The lock primitive remains unselected and the test plan remains design-only.

## 2026-12-25 — Single-instance Lock / Recovery v1 test plan

- Added paired lock/recovery test plan: candidates, mandatory invariants, 18 test scenarios, platform matrix, and selection criteria.
- Design only; no mechanism selected, no tests executed, implementation not authorized.

## 2026-12-25 — consolidated Runtime Host / Client API v1 Implementation Gate

- Added the paired control register: architecture baseline, mandatory security policies, unapproved candidates, open blockers, admission sequence, and pass criteria.
- Gate remains NOT PASSED; implementation is not authorized. Numeric limits and the lock primitive remain unapproved. Stage 7 remains open.
- Historical entries below are preserved; documentation only.

## 2026-12-25 — Runtime Host and Client API v1 threat model

- Added the paired threat model for the local Host and future Client API/Web/Electron surfaces.
- Recorded assets, threat actors, trust boundaries, CSRF/DNS rebinding, session theft/replay, approval races, DTO/IPC/log leakage, local-process access, DoS, and Host-discovery spoofing.
- Added a verification matrix explicitly marked not run and admission conditions. Candidate limits and the lock primitive remain open; the implementation gate has not passed.
- Documentation only; historical entries below are preserved.

## 2026-12-25 — single-instance lock options analysis

- Added paired comparison of single-instance lock options; mechanism remains open pending prototype and Windows/Ubuntu validation.
- Recorded requirements for concurrent startup, crash recovery, PID reuse, ACL, descriptor, and packaging. No dependencies or code changed.

## 2026-12-25 — Host/Client API resource limits proposal v1.1

- New paired document proposes TTLs, Host-wide resource caps, HTTP/JSON/SSE limits, pagination, rate limits, and shutdown-budget allocation.
- Numbers remain candidates, not accepted settings; lock primitive selection is deferred until Windows/Ubuntu prototype validation. Verification matrix added. No code/configuration changed.

## 2026-12-25 — Architecture Review v1: language-check correction

- CI #942 found one failure in the existing bilingual documentation test: Latin characters dominated the new RU review. Added a Russian-language explanation without changing decision meaning.
- CI #942 is not considered successful; a rerun is expected on the new HEAD.
## 2026-12-25 — Architecture Decision Review v1: Host/Client API gap register

- Starting HEAD: 5ce73c29841fefefbc516cc2410eaee27bd162a5 on main. Added the paired Runtime Host/Client API v1 review; documentation only.
- Baseline: one Host per profile, loopback-only, ephemeral port, one approval gate, at most one active request per conversation; disconnect is not cancellation; restart revokes temporary sessions/conversations without replay.
- Blockers: lock primitive/recovery, session/conversation TTLs, Host-wide memory/concurrency caps, pagination, SSE byte/event bounds, HTTP header/URL/response limits, proposal caps, rate-limit algorithm, and shutdown stage budgets.
- Candidate values are not accepted. Implementation gate NOT PASSED. Host/API/Web/Electron remain design-only.
- DCO trailer included. Source/tests/config/scripts/workflows/settings/releases/tags were not changed; history below is retained.

## 2026-12-25 — Runtime Host shutdown semantics: CI #940 checkpoint

- Current verified HEAD: `a0f9a93796433b53811e126d0b7957871f1c8ca7` on `main`. The architecture package includes `d3e49d2aa01ba4c86fdb811f6ff60aa924d65a5c` (8 RU/EN ADR files), `5abb62707ab486a93b2d336c76bcdf9836e535d2` (structural correction in 4 files), and `a0f9a93796433b53811e126d0b7957871f1c8ca7` (paired microphone note).
- Host shutdown is separated from explicit request cancellation: do not present shutdown as user cancellation, treat it as consent, or replay incomplete operations after a new bootstrap; an unconfirmed outcome remains unknown.
- The microphone does not activate at application startup; always-on listening, background recording, and wake-word mode are outside the design. OS permission does not replace the consent of other people being recorded.
- CI [Tests #940](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51785427838), Run ID `51785427838`, successfully verified exact HEAD `a0f9a93796433b53811e126d0b7957871f1c8ca7`: Node.js 22 jobs on Windows and Ubuntu succeeded; tests and Lab token-ID parity 343/343 passed on both platforms; the Windows memory-storage replacement check passed.
- Documentation check: 7/7 architecture RU/EN pairs have matching heading counts; checked relative links resolve. Git tree: 174 Markdown files, 83 RU + 83 EN (all pairs match), plus 8 root files.
- Documentation changes only; no `src/**`, `testes/**`, `config/**`, scripts, or workflows changed. Stage 7 remains open; no Host/API/Web/Electron implementation is claimed.

## 2026-12-25 — Client Surface Interaction Contract: CI #935 checkpoint

- Architecture documentation commit: `678992adf411f556e01ab9549a94275897286aad` on `main`; DCO trailer is present. Added the paired `Ru_CLIENT_SURFACE_INTERACTION_CONTRACT.md` / `En_CLIENT_SURFACE_INTERACTION_CONTRACT.md`; updated six existing RU/EN ADR files with cross-links. 8 Markdown files in total.
- The contract defines shared Host, conversation, request, and proposal lifecycles; submission, idempotency, cancellation, and approve/reject semantics; reconnect behaviour; temporary history; accessibility; and CLI/TUI, Web, and Electron boundaries. This is design-only, not an implementation.
- GitHub Actions [Tests #935](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51783136268), Run ID `51783136268`, successfully verified exact HEAD `678992adf411f556e01ab9549a94275897286aad`. Both Node.js 22 jobs on Windows and Ubuntu completed successfully; test steps and Lab token-ID parity 343/343 passed on both platforms. The Windows memory-storage replacement check passed; Ubuntu skipped the Windows-only check. No aggregate individual test-case count is claimed.
- Git tree: 174 Markdown files — 83 RU + 83 EN, all 83 pairs matching by relative path and filename; plus 8 root Markdown files.
- Documentation-only changes: no `src/**`, `testes/**`, `config/**`, scripts, or workflows changed. Existing safe defaults were preserved. Stage 7 remains open; Web/Electron and Host/API are not implemented.

## 2026-12-25 — Runtime Host and Client API v1 architecture documentation expansion

## 2026-12-25 — Markdown inventory correction

A repeat Git-tree check found 164 Markdown files under `docs/Ru` and `docs/En` (82 RU + 82 EN; all 82 pairs match by relative path and filename), plus 7 root Markdown files. The total is **171 Markdown files**. The previous entry's count of 8 root files was incorrect; the historical entry is preserved and clarified by this correction.


## 2026-12-25 — exact CI #925 verification and current inventory

- GitHub Actions [Tests #925](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51779551171), Run ID `51779551171`, completed successfully on exact HEAD `f1fb6c81541ab4f434e1086483dd232606a56572` on `main`.
- The Node.js 22 jobs on Windows and Ubuntu succeeded; the test and 343-case Lab token-ID parity steps passed on both platforms. The Windows storage replacement check passed; Ubuntu skipped the Windows-only check. No aggregate individual test-case count is claimed.
- The current tree contains 164 Markdown files under `docs/Ru` and `docs/En`: 82 Russian and 82 English, forming 82 paired paths. Together with 8 root Markdown files, that is 172 Markdown files. The earlier 160/80 figure in the #924 entry is preserved as historical and does not describe the current tree.
- Dated #925 entries were added to the bilingual Project Status and LLM Readiness reports, root READMEs, Roadmap, and Repository File Index. New entries do not rewrite historical data.
- The subsequent documentation synchronization does not change source, tests, configuration, scripts, or workflows.


- Documentation commit: `ac4becf23d2e7d762839fc7e4f7fec61a4336c39` on `main`; DCO trailer is present.
- Modified 23 Markdown files; added four new paired documents: the Runtime Host lifecycle ADR and Client API v1 protocol specification (RU/EN).
- Updated the Client API host boundary, UI-agnostic runtime, Web and Electron ADRs, root READMEs, Roadmap, Project Status, LLM Readiness, Repository File Index, and changelog.
- After adding the new documents, the `docs/Ru` and `docs/En` trees contain 164 Markdown files: 82 Russian and 82 English; all 82 pairs match by relative path and filename prefix.
- Relative Markdown links in all 23 changed files were checked against the repository tree; no missing targets were found.
- GitHub Actions [Tests #924](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51778977749), Run ID `51778977749`, verified exact HEAD `ac4becf23d2e7d762839fc7e4f7fec61a4336c39` — success. The Node.js 22 jobs on Windows and Ubuntu succeeded; the test-run and 343-case token-ID verification steps succeeded on both platforms. The Windows storage replacement check passed; Ubuntu skipped the Windows-only check. No aggregate individual test-case count is claimed.
- Source code, tests, configuration, scripts, and workflows were not changed. Safe defaults were preserved.

## 2026-12-25 — Stage 7: CLI cancellation and approval-lifecycle regression coverage — CI checkpoint

- **COMMIT 1:** `bc323e243a6e3e542a38f76566585dfe260946cf`, published directly to `main`; exactly 9 documentation files: paired Stage 7 smoke-test plans/results, `PROJECT_ROADMAP.md`, paired LLM Readiness reports, and paired changelogs.
- GitHub Actions **Tests #922**, Run ID **`51752799463`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51752799463), checked the exact COMMIT 1 HEAD — **success**. Both Node.js 22 jobs on Windows and Ubuntu succeeded. No aggregate individual test-case count is claimed from the available summary.
- Lab token-ID parity was **343/343** on both platforms. The Windows memory-storage replacement check passed; Ubuntu skipped the Windows-only check. The native compatibility-regex diagnostic completed as informational; its mismatches are not production token-ID parity.
- The updated documents distinguish the 2026-12-24 local smoke test from subsequent automated CI #921 coverage. CLI Ctrl+C cancellation is implemented and tested; a local Ollama check of the new interactive behavior remains pending. HTTP abort is established only on the client side; server computation termination is not proven. Stage 7 remains open.
- The `working-memory.add` write-proposal lifecycle is tested with a controlled provider: no write before approval, one write after explicit approval, and no write after rejection. A real-provider write proposal remains untested.
- COMMIT 1 changed documentation only; no `src/**`, `testes/**`, `config/**`, scripts, or workflows changed.
- **COMMIT 2 (this checkpoint):** paired checkpoint manifests and a clarification of the Stage 7 result boundary. No production code or configuration changed. The DCO trailer is added through the GitHub API; it is not a cryptographic commit signature.

## 2026-12-25 — consolidated documentation synchronization: CI checkpoint

- **COMMIT 1:** `62c021a86e81eacb1a4d3b36489922b673f45e65`, published directly to `main`; exactly 9 documentation files: both root READMEs, `PROJECT_ROADMAP.md`, paired Project Status reports, paired LLM Readiness reports, and paired Repository File Index files.
- GitHub Actions **Tests #913**, Run ID **`51740050944`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51740050944), checked the exact COMMIT 1 HEAD — **success**. Windows and Ubuntu: **767/767 tests, 0 failures, 0 skipped** on each platform; Lab token-ID parity was **343/343** on both. Windows storage replacement passed; Ubuntu skipped the Windows-only check. The informational C++ `std::regex` diagnostic reported 35 mismatches and did not block CI (`continue-on-error`).
- **COMMIT 2:** `7f7ff3f6dec01e7f664e1dca6a9441fb264080f4`, published directly to `main`; exactly 9 documentation files: both READMEs now reference CI #913; the Roadmap records the F-01–F-06 audit result in Russian and English; paired Project Status and LLM Readiness reports were synchronized; paired changelogs received the consolidated entry.
- GitHub Actions **Tests #914**, Run ID **`51740587037`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51740587037), checked the exact COMMIT 2 HEAD — **success**. Windows and Ubuntu: **767/767 tests, 0 failures, 0 skipped** on each platform; Lab token-ID parity was **343/343** on both. Windows storage replacement passed; Ubuntu skipped the Windows-only check. The informational C++ `std::regex` diagnostic reported 35 mismatches and did not block CI.
- The synchronized summaries state: Stage 4 is closed only within its agreed scope; Stage 5 is complete within its agreed initial scope; Stage 7 remains open; Stage 10 is incomplete; Stage 13 continues. The read-only F-01–F-06 audit is closed with accepted risks, but this is not release approval.
- Client API, web, and Electron remain design-only. No Client API server, web server/UI, Electron app, renderer, preload, or IPC is implemented. Actor remains a structural label, not authentication. Real STT/TTS, microphone capture, voice UI, and voice confirmation are not implemented.
- Safe configuration is preserved: `config/llm.json enabled:false`; `approvalPolicy.readOnlyAutoApprove enabled:false`, `actions:[]`; the audio template and STT/TTS remain disabled. No `src/**`, `testes/**`, `config/**`, scripts, or workflows were changed.
- Historical preparation and audit snapshots dated 2026-12-22 were not rewritten retroactively. In particular, PREPARATION_STATUS_UPDATE and REPOSITORY_AUDIT retain their explicitly historical scope.
- **COMMIT 3 (this checkpoint):** only the paired checkpoint manifests are changed to record COMMIT 1/2 and their exact-head CI. The DCO trailer is added through the GitHub API — a web operation, not a local `git commit -s`; the trailer is not a cryptographic commit signature.

## 2026-12-25 — Electron desktop-surface ADR: CI checkpoint

- **COMMIT 1:** `1cd03969dd7d37c570c9cf96e453bf292df4327c`, published directly to `main`. Exactly seven documentation files changed: the paired Electron ADR, `PROJECT_ROADMAP.md`, paired entry-point inventories, and paired changelogs. Production code, tests, configuration, scripts, and workflows were not changed.
- GitHub Actions **Tests #911**, real Run ID **`51738446162`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51738446162), checked the exact COMMIT 1 HEAD — **success**. Windows and Ubuntu jobs completed successfully; the Run tests step succeeded on both platforms. No aggregate individual test-case count is claimed from the available summary.
- Lab token-ID parity — **343/343** on Windows and Ubuntu. The Windows storage replacement check passed; Ubuntu skipped the Windows-only check as not applicable.
- The informational C++ `std::regex` diagnostic completed successfully as informational/continue-on-error; 35 mismatches were recorded. This is not production token-ID parity and does not change the main CI result.
- Decision: Electron is selected over Tauri for the first desktop surface because its bundled Chromium environment is a more predictable foundation for future Web Speech API / `getUserMedia` scenarios. Tauri remains the lighter alternative and may be reconsidered through a separate ADR.
- Electron is defined as a client of the existing runtime through the bounded Client API, not a second runtime. Explicit approve/reject is forwarded for the exact proposal ID through the same approval gate; actor remains a structural label, not authentication. Read-only policy remains host-owned; write/delete/external actions require explicit confirmation.
- Recorded future Electron constraints: `contextIsolation`, renderer sandbox, `nodeIntegration: false`, a narrow allowlisted preload/IPC bridge, sender/origin validation, and bounded payloads. Microphone access is explicit-action only; always-on listening is prohibited. STT/TTS remain separate local services; voice confirmation is not implemented.
- The Electron app, renderer, preload, IPC, Client API server/adapter, voice UI, microphone integration, real STT/TTS, OS-level authentication, and secret vault are not implemented. Stage 10 is incomplete. This ADR is not evidence that Stage 4, Stage 5, or Stage 7 is complete and does not change their statuses.
- Configuration was not changed: `config/llm.json` remains `enabled: false`; `approvalPolicy.readOnlyAutoApprove` remains `enabled: false`, `actions: []`; the audio template and STT/TTS remain disabled.
- **COMMIT 2 (this entry):** checkpoint manifests record the CI result; the paired changelogs have their new Electron/web headings reordered for clarity, without changing entry content.
- The DCO trailer is added through the GitHub API — a web operation, not a local `git commit -s`; the trailer is not a cryptographic commit signature.

## 2026-12-25 — Local web-surface ADR: CI checkpoint (COMMIT 2 manifest)

- **COMMIT 1:** `ec500cfa3871d6726f6f9a8fa1375f4cd1ada9a2`, published directly to `main`. Exactly seven documentation files changed: the paired web-surface ADR, `PROJECT_ROADMAP.md`, paired entry-point inventories, and paired changelogs. Production code, tests, configuration, scripts, and workflows were not changed.
- GitHub Actions **Tests #909**, real Run ID **`51736613448`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51736613448), checked the exact COMMIT 1 HEAD — **success**. Both platform jobs completed successfully: Windows and Ubuntu; the Run tests step succeeded on both platforms. The available GitHub Actions summary does not expose an aggregate count of individual test cases, so no such count is claimed here.
- Lab token-ID parity — **343/343** on Windows and Ubuntu. The Windows storage replacement check passed; Ubuntu skipped the Windows-only check as not applicable.
- The informational C++ `std::regex` diagnostic completed successfully; it remains an informational `continue-on-error` diagnostic, not production token-ID parity.
- Decision: web is the first target shared browser UI for PC and Android, but access is same-device loopback `127.0.0.1` only. An Android browser cannot access a PC loopback service; a local Android host/runtime is not implemented.
- The web UI uses only the bounded Client API and the same approval gate as CLI/TUI. Explicit approve/reject is forwarded for the exact proposal ID; actor remains a structural label, not authentication. Read-only policy may authorize only the closed allowlist after human configuration; web must show a policy-approved marker. Write/delete/external actions require explicit confirmation.
- The web server/UI, Client API server, Android browser integration/local host, browser security controls, OS-level authentication, secret vault, and TLS are not implemented. Remote/LAN access is prohibited. No child-facing mode is claimed safe for unsupervised use.
- Stage 4 is not expanded beyond its previously agreed scope; Stage 5 is not redefined; Stage 7 remains open; Stage 10 is not complete. Real STT/TTS and runtime integration are not implemented.
- Configuration was not changed: `config/llm.json` remains `enabled: false`; the approval policy and audio template remain disabled.
- **COMMIT 2 (this entry):** only the paired RU/EN checkpoint manifests are changed.
- The DCO trailer is added through the GitHub API — a web operation, not a local `git commit -s`; the trailer is not a cryptographic commit signature.

## 2026-12-25 — Client API / host-boundary ADR: COMMIT 1 and exact CI checkpoint (COMMIT 2 manifest)

- **COMMIT 1:** `763829697a2e99b0949126a46bf3088e11a78ad4`, published directly to `main`. Exactly seven documentation files changed: the paired Client API / host-boundary ADR, `PROJECT_ROADMAP.md`, the paired entry-point inventory, and paired changelogs. Production code, tests, configuration, scripts, and workflows were not changed.
- GitHub Actions **Tests #907**, real Run ID **`51732700069`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51732700069), verified the exact COMMIT 1 HEAD — **success**.
- Windows / Node.js 22: **767/767 tests, 0 failures, 0 skipped**; Lab token-ID parity — **343/343**, 0 mismatches; Windows storage replacement check passed.
- Ubuntu / Node.js 22: **767/767 tests, 0 failures, 0 skipped**; Lab token-ID parity — **343/343**, 0 mismatches; the Windows-only storage replacement check was skipped as not applicable to Ubuntu.
- Informational C++ `std::regex` diagnostic: **308 exact / 35 mismatches**. The step uses `continue-on-error: true`, does not affect the green CI result, and is not production token-ID parity.
- Recorded decision: the TUI adapter, web, Electron, and future Android must use the bounded Client API in the target architecture. The current CLI/TUI integration remains in-process and has not migrated to the Client API. The API server, adapters, and all listed new surfaces are not implemented.
- The designed Client API is limited to user input/output, pending-proposal review, explicit approve/reject through the same approval gate, policy-approved notifications, and non-secret status/configuration. Direct memory access, action execution, permission management, gate internals, secrets, and provider credentials are prohibited.
- The first target transport is HTTP on loopback only. Remote/multi-user access is deferred until OS-level authentication, a secret vault, TLS, and rate limiting; loopback itself is not authentication. Actor remains a structural label, not authentication.
- Stage statuses were not redefined: Stage 4 hardening remains limited to its previously agreed scope, with future security requirements deferred; Stage 5 remains at its previously agreed initial scope, with in-flight cancellation deferred; Stage 7 remains open; Stage 10 is not complete. Real STT/TTS and runtime integration are not implemented.
- Configuration guarantees are unchanged: `config/llm.json` remains `enabled: false`; approval policy and the audio template remain disabled.
- **COMMIT 2 (this entry):** only the paired RU/EN checkpoint manifests are changed to record COMMIT 1 and its exact CI result.
- The DCO trailer is added through the GitHub API — a web operation, not a local `git commit -s` command.

## 2026-12-25 — Stage 13: final F-01–F-06 disposition (COMMIT 3)

- **COMMIT 1:** `ff02bb0eb8f508e9f823f44e1c8083d5db794d5d` — exactly 15 agreed documentation files. GitHub Actions **Tests #904**, Run ID **`51729893894`**, checked that exact HEAD — **success**.
- **COMMIT 2 (F-03 correction):** `5f4e84a705de106c07ac92477550fba5afe36df4` — only `docs/Ru/Ru_CHANGELOG_PREP.md` and `docs/En/En_CHANGELOG_PREP.md` changed. The remaining discovered email references were removed from explanatory prose and paired correction entries were added. Existing commit trailers and Git history were not changed.
- GitHub Actions **Tests #905**, real Run ID **`51730518158`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51730518158), checked the exact COMMIT 2 HEAD — **success**.
- Windows / Node.js 22: **767/767 tests, 0 failures, 0 skipped**; Lab token-ID parity — **343/343**, 0 mismatches; Windows memory-storage replacement check passed.
- Ubuntu / Node.js 22: **767/767 tests, 0 failures, 0 skipped**; Lab token-ID parity — **343/343**, 0 mismatches; the Windows-only storage check was skipped as not applicable to Ubuntu.
- Informational C++ `std::regex` differential: **308 exact cases / 35 mismatches**. The step uses `continue-on-error: true`, does not affect the green CI result, and is not production token-ID parity.
- **F-01 closed with accepted residual risks:** historical local absolute paths remain in public history; exact workstation paths are intentionally omitted from current documentation; no history rewrite was performed. No tags existed at audit time; re-scan if new tags/refs are created. Known-pattern scanning cannot guarantee detection of unknown secret formats. The top-30 blob review was a size-ranked sample, not a byte-for-byte audit of every object.
- **F-02 applied:** local absolute paths were replaced with neutral wording.
- **F-03 completed by COMMIT 2:** the DCO email was removed from explanatory prose in both changelogs; commit trailers were preserved. Documentation search surfaced four candidate files (RU/EN DCO and RU/EN changelog); all four were checked at the exact COMMIT 2 HEAD — **zero matches**. GitHub's code-search index still pointed to the earlier `e129782...` snapshot; final content checks were made directly against COMMIT 2.
- **F-04, F-05, and F-06 applied** in COMMIT 1: notices/provenance/licence/hash records; Stage 10 placeholder-only status; RU/EN project status and exact CI checkpoint.
- No corrective work remains open under F-01–F-06. The F-01 residual risks above are accepted; this is not a claim that every unknown secret format is absent and is not a general release approval.
- Other project statuses are unchanged: Stage 7 remains open with its recorded limitations; Stage 10 is not complete, and real STT/TTS, audio capture/processing, synthesis, voice surface, and runtime integration are not implemented. GUI confirmation, OS-level authentication, and a secret vault are not implemented; actor is a structural label, not authentication.
- Configuration guarantees remain: `config/llm.json` remains `enabled: false`; approval policy and audio template remain disabled. COMMIT 1–3 are documentation-only; no production code, tests, configuration, or workflows were changed.
- **COMMIT 3 (this entry):** only the paired RU/EN checkpoint manifests are changed.
- The COMMIT 3 DCO trailer is added through the GitHub API — a web operation, not a local `git commit -s` command.

### 2026-12-24 — Stage 10: initial STT/TTS skeleton (COMMIT 2)

- **COMMIT 1:** `2793a14f3e53fed5de349b292e5f786a28ed1092`, published directly to `main`; added isolated STT/TTS placeholder modules, a separate disabled audio configuration template, 10 tests, and updates to the paired RU/EN ADRs, file indexes, and changelogs.
- GitHub Actions **Tests #902**, real Run ID **`51641671534`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51641671534), verified the exact COMMIT 1 HEAD — **success**.
- Windows / Node.js 22: **767/767 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**, 0 mismatches; Windows target-volume storage replacement passed.
- Ubuntu / Node.js 22: **767/767 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**, 0 mismatches; the Windows-specific storage replacement check was skipped as not applicable to Ubuntu.
- Informational C++ `std::regex` diagnostic: **308 exact cases / 35 mismatches** on both platforms. The step uses `continue-on-error: true`; it does not affect the successful CI result and is not production token-ID parity.
- The skeleton provides placeholder contracts only: STT rejects real audio bytes with an explicit skeleton-only error; TTS returns `audio: null`; capabilities declare `realAudio: false`. STT and TTS are independent and disabled by default.
- Real STT/TTS, microphone access, audio capture/processing, network calls, remote services, sound synthesis, voice confirmation, and runtime integration were not added. Stage 10 is not complete; the next step is separate local integration after model/service selection and licence review.
- No production behaviour changed: the audio modules are not connected to the runtime; `config/llm.json` remains `enabled: false`; `approvalPolicy.readOnlyAutoApprove` remains `enabled: false`, `actions: []`. Stage 4/5/7 statuses were not reclassified.
- Local `npm ci` and `npm test` were not run because this work was performed through the GitHub API without the local PC; both CI runners completed dependency installation and the full test suite successfully.
- **COMMIT 2 (this entry):** only the paired RU/EN checkpoint manifests changed.
- DCO trailers for COMMIT 1 and COMMIT 2 were added through GitHub API web operations, not local `git commit -s` commands.

### 2026-12-24 — Stage 10: audio and speech ADR (COMMIT 2)

- **COMMIT 1:** `2aced148e7b6df6af888cb7852f6ca0c591c8538`, published directly to `main`; added the paired STT/TTS ADR and updated the Roadmap, RU/EN Entry Point Inventory, and RU/EN changelogs.
- GitHub Actions **Tests #900**, real Run ID **`51639355612`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51639355612), verified the exact COMMIT 1 HEAD — **success**.
- Windows / Node.js 22: **757/757 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**, 0 mismatches; Windows target-volume storage replacement passed.
- Ubuntu / Node.js 22: **757/757 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**, 0 mismatches; the Windows-specific storage replacement check was skipped as not applicable to Ubuntu.
- Informational C++ `std::regex` diagnostic: **308 exact cases / 35 mismatches** on both platforms. The step uses `continue-on-error: true`; this is not production token-ID parity and did not affect the successful CI result.
- The Stage 10 ADR defines STT and TTS as separate optional local services with independent enable/disable states; both default to disabled. Microphone capture and speech output require explicit user action. Stage 10 is not complete; implementation is deferred.
- Voice surfaces, STT/TTS, and voice confirmation are not implemented. Voice decisions must use the shared runtime and approval path; deferred voice/tactile entry points have no test coverage.
- Documentation only: production code, tests, configuration, and workflows were not changed. `config/llm.json` remains `enabled: false`; `approvalPolicy.readOnlyAutoApprove` remains `enabled: false`, `actions: []`. Production token-ID parity is not proven; Lab 343/343 is not production parity.
- **COMMIT 2 (this entry):** only the paired RU/EN checkpoint manifests changed.
- DCO trailers for COMMIT 1 and COMMIT 2 were added through GitHub API web operations, not local `git commit -s` commands.

### 2026-12-24 — Stage 4 full documentation audit CI verification (COMMIT 2)

- **COMMIT 1:** `303be2ceb328058263e56e9ed6ca351809a13dd2`, published directly to `main`; paired trust-boundary, entry-point, approval-policy, UI-agnostic runtime, project-status, LLM-readiness, DCO, and changelog documents were reconciled.
- GitHub Actions **Tests #898**, real Run ID **`51636227822`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51636227822), verified the exact COMMIT 1 HEAD — **success**.
- Windows / Node.js 22: **757/757 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**, 0 mismatches; Windows target-volume storage replacement passed.
- Ubuntu / Node.js 22: **757/757 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**, 0 mismatches; the Windows-specific storage replacement check was skipped as not applicable to Ubuntu.
- Informational C++ `std::regex` diagnostic: **308 exact cases / 35 mismatches** on both platforms. The step uses `continue-on-error: true`; this separate diagnostic is not production token-ID parity and did not affect the successful CI result.
- The full Stage 4 documentation audit after the agreed Stage 5 scope and the local Stage 7 smoke test was performed. Stale status statements were corrected in the paired documents; CLI/TUI approval UX, the approval policy, the closed read-only allowlist, policy-approved audit records, and the eight-round limit are documented as implemented.
- Deferred capabilities remain deferred and are not claimed as implemented: GUI confirmation; OS-level authentication; a secret vault; plugin/service authentication. The actor remains a structural label, not authentication.
- Stage 5 is complete only within its agreed initial scope; AbortSignal cancellation of an already-running handler remains deferred. Stage 7 remains open with its recorded caveats: production token-ID parity is not proven, Ctrl+C cancellation is not implemented, provider-side HTTP cancellation is unproven, a remote provider and GUI confirmation were not tested, and universal prompt parity is not claimed.
- Documentation only; production code, tests, configuration, and workflows were not changed. `config/llm.json` remains `enabled: false`; `approvalPolicy.readOnlyAutoApprove` remains `enabled: false`, `actions: []`.
- **COMMIT 2 (this entry):** only the paired RU/EN checkpoint manifests changed.
- DCO trailers for COMMIT 1 and COMMIT 2 were added through GitHub API web operations, not local `git commit -s` commands.

### 2026-12-24 — Stage 7 smoke-test closure CI verification (COMMIT 2)

- **COMMIT 1:** `52c6f9cf20403c18fe0ba3cf1a83506daa291ab9`, published directly to `main`; only `PROJECT_ROADMAP.md`, the paired RU/EN checkpoint manifests, and the paired RU/EN changelogs changed.
- GitHub Actions **Tests #896**, real Run ID **`51633335637`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51633335637), verified the exact COMMIT 1 HEAD — **success**.
- Windows / Node.js 22: **757/757 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**, 0 mismatches; Windows target-volume storage replacement passed.
- Ubuntu / Node.js 22: **757/757 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**, 0 mismatches; the Windows-specific storage replacement check was skipped as not applicable to Ubuntu.
- Informational C++ `std::regex` diagnostic: **308 exact cases / 35 mismatches** on both platforms. The step uses `continue-on-error: true`, so its non-zero exit code does not make CI red; this diagnostic is not production token-ID parity.
- The Stage 7 smoke test is recorded as passed locally only within its tested scope and with caveats; Stage 7 remains open. Production token-ID parity is not proven; Ctrl+C cancellation is not implemented; provider-side HTTP cancellation is unproven; a remote provider was not tested; remote-provider secret storage is not implemented; GUI confirmation was not tested; universal prompt parity is not claimed. Real-provider write-proposal coverage remains unverified.
- Documentation only; production code, tests, configuration, and workflows were not changed. `config/llm.json` remains `enabled: false`; `approvalPolicy.readOnlyAutoApprove` remains `enabled: false`, `actions: []`. Stage 4/5/6 were not changed; deferred capabilities are not claimed as implemented. An actor label is not authentication.
- **COMMIT 2 (this entry):** only the paired RU/EN checkpoint manifests changed.
- DCO trailers for COMMIT 1 and COMMIT 2 were added through GitHub API web operations, not local `git commit -s` commands.

### 2026-12-24 — Stage 7 controlled smoke test closure (local pass; COMMIT 1)

- The controlled smoke test of local Ollama 0.32.6 / `ministral-3:3b` through the CLI/application adapter is recorded as passed within its tested scope: startup and plain dialogue; one read-only `memory.recall` proposal, explicit approval, and one execution; rejection by proposal ID without execution; unchanged SHA-256 values for all three memory files across the recall interval; a 1 ms timeout with CLI recovery; and clean shutdown with no Node processes.
- Caveats: no separate before/after memory hash comparison was made for plain dialogue; the absence of writes there was observed in the transcript. The model did not produce a write proposal, so write-proposal rejection was not tested. Ctrl+C does not cancel an active request through AbortSignal; provider-side HTTP cancellation is unproven.
- Production token-ID parity is not proven; Lab 343/343 is not production parity. Universal prompt parity is not claimed. A remote provider and GUI were not tested; secure secret storage for a remote provider is not implemented.
- Stage 7 remains open. Deferred items are not claimed as implemented. An actor label is not authentication.
- Documentation only; production code, tests, configuration, and workflows were not changed. `config/llm.json` remains `enabled: false`; `approvalPolicy.readOnlyAutoApprove` remains `enabled: false`, `actions: []`.

### 2026-12-24 — final English heading fixed in the RU changelog (COMMIT 1 CI)

- **COMMIT 1:** `c766f6e9f8506882344a9c838f69d87eac17383b`, published directly to `main`. Exactly one heading was replaced in `docs/Ru/Ru_CHANGELOG_PREP.md`: `Read-only production countText analysis` → `анализ production countText только для чтения`. Exactly one file and one line changed; production code, tests, configuration, and workflows were not changed.
- GitHub Actions **Tests #837**, real Run ID **`51569090856`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51569090856), tested the exact COMMIT 1 HEAD — **success**.
- Windows / Node.js 22: **717/717 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**, mismatches **0**; Windows target-volume storage replacement passed.
- Ubuntu / Node.js 22: **717/717 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**, mismatches **0**; Windows-only target-volume storage replacement was skipped as platform-specific.
- Additional informational C++ `std::regex` diagnostic on both platforms: **308 exact cases, 35 mismatches**. The step is configured with `continue-on-error: true`; this is a separate pre-tokenizer diagnostic, not production token-ID parity, and it did not affect the successful CI status.
- **COMMIT 1** contains only the one documentation-heading correction. **Stage 4 is not complete; Stage 5 remains deferred.**
- The COMMIT 1 DCO trailer was added through the GitHub API — a web operation, not local `git commit -s`.

### 2026-12-24 — RU changelog correction CI checkpoint (COMMIT 2)

- **COMMIT 2 (this entry):** only the paired RU/EN checkpoint manifests are changed. They record the exact COMMIT 1 SHA, GitHub Actions #837 / Run ID `51569090856`, both platform results, and the informational diagnostic boundary.
- Exactly one file and one line changed in COMMIT 1; only these two manifests change in COMMIT 2. Production code, tests, configuration, and CI workflows were not changed.
- **Stage 4 is not complete; Stage 5 remains deferred.**
- The COMMIT 2 DCO trailer was added through the GitHub API — a web operation, not local `git commit -s`.

### 2026-12-24 — six remaining Russian documentation headings translated (COMMIT 1 CI)

- **COMMIT 1:** `d1565eea4a23dedfe263bd3b5a24c7195afe0424`, published directly to `main`. Exactly six remaining English prose headings were translated across three Russian-language documents. Exactly four files changed: the three RU documents and the paired RU/EN changelog entry. No other lines or files changed.
- GitHub Actions **Tests #835**, real Run ID **`51565990060`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51565990060), tested the exact COMMIT 1 HEAD — **success**.
- Windows / Node.js 22: **717/717 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**, mismatches **0**; Windows target-volume storage replacement passed.
- Ubuntu / Node.js 22: **717/717 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**, mismatches **0**; Windows-only target-volume storage replacement was skipped as platform-specific.
- Additional informational C++ `std::regex` diagnostic on both platforms: **308 exact cases, 35 mismatches**. The step is configured with `continue-on-error: true`; the diagnostic command's exit code does not change the successful status of either job or the overall run. This is a separate pre-tokenizer check, not production token-ID parity.
- COMMIT 1 contains only the six heading translations and changelog records. Production code, tests, configuration, and workflows were not changed. **Stage 4 is not complete; Stage 5 remains deferred.**
- The COMMIT 1 DCO trailer was added through the GitHub API — a web operation, not local `git commit -s`.

### 2026-12-24 — six-heading translation CI checkpoint (COMMIT 2)

- **COMMIT 2 (this entry):** only the paired RU/EN checkpoint manifests are changed. They record the exact COMMIT 1 SHA, GitHub Actions #835 / Run ID `51565990060`, both platform results, and the informational diagnostic boundary.
- Exactly four files changed in COMMIT 1; only these two manifests change in COMMIT 2. Production code, tests, configuration, and CI workflows were not changed.
- **Stage 4 is not complete; Stage 5 remains deferred.**
- The COMMIT 2 DCO trailer was added through the GitHub API — a web operation, not local `git commit -s`.

### 2026-12-24 — Russian documentation translation and automatic-round limit (COMMIT 1 CI)

- **COMMIT 1:** `7fe12ce5b45e5afacb62c4e2e534c2f36853c71b`, published directly to `main`. Exactly six documentation files changed: full English prose passages were translated in three RU files, the 8-consecutive-round limit was added to the paired RU/EN ADRs, and paired changelogs were updated. Production code, tests, configuration, and workflows were not changed.
- GitHub Actions **Tests #833**, real Run ID **`51561883486`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51561883486), tested the exact COMMIT 1 HEAD — **success**.
- Windows / Node.js 22: **717/717 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**, mismatches **0**; Windows target-volume storage replacement passed.
- Ubuntu / Node.js 22: **717/717 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**, mismatches **0**; Windows-only target-volume storage replacement was skipped as platform-specific.
- Additional informational C++ `std::regex` diagnostic on both platforms: **308 exact cases, 35 mismatches**. This is a separate pre-tokenizer diagnostic, not production token-ID parity; its informational step did not affect the successful CI result.
- The RU/EN ADRs now record the implemented orchestrator limit: at most 8 consecutive automatic policy rounds (`MAX_AUTOMATIC_POLICY_ROUNDS = 8`); after the limit is reached, proposals return to explicit human confirmation (`awaitingApproval: true`).
- The changelogs record the translation following the Latin-paragraph audit. Existing technical identifiers, numeric values, SHAs, Run IDs, URLs, and inline-code fragments in translated paragraphs were preserved. **Stage 4 is not complete; Stage 5 remains deferred.**
- The `scripts/audit-ru-latin-paragraphs.js` script, EN docs (except paired ADR/changelog), production code, tests, config, and workflows were not changed. The COMMIT 1 DCO trailer was added through the GitHub API — a web operation, not local `git commit -s`.

### 2026-12-24 — Russian paragraph audit checkpoint (COMMIT 2)

- **COMMIT 1:** `85921d41c7b5b11263a85c298f13efcce737352b`, published directly to `main`. Exactly three files changed: added the read-only script `scripts/audit-ru-latin-paragraphs.js` and updated the paired RU/EN changelogs.
- GitHub Actions **Tests #831**, real Run ID **`51548067475`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51548067475), tested the exact COMMIT 1 HEAD — **success**.
- Windows / Node.js 22: **717/717 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**.
- Ubuntu / Node.js 22: **717/717 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**.
- Additional informational C++ `std::regex` diagnostic on both platforms: **308 exact cases, 35 mismatches**. This is not production token-ID parity.
- The script reads Markdown under `docs/Ru/`, excludes fenced and inline code, and reports paragraphs where Latin letters outnumber Cyrillic letters. **The audit has not yet been run locally**; no findings are claimed.
- The check for the maximum of 8 consecutive automatic policy rounds is recorded in the changelog: the limit was absent from the reviewed RU/EN ADRs and the original dated RU/EN changelog entries. The ADRs and other documentation were not changed in this task.
- No production behaviour changed. `src/**`, `testes/**`, `config/**`, and `.github/workflows/**` were not changed; `config/llm.json` remains `enabled: false`, and `readOnlyAutoApprove` remains disabled with an empty action list.
- The DCO trailer was added through the GitHub API — a web operation, not local `git commit -s`.

### 2026-12-24 — read-only approval policy implemented (COMMIT 1)

- **COMMIT 1:** `84198b092fa80ba03971b3b4a1b6d011152d996d`. Implemented trusted policy configuration, approval-gate/orchestrator enforcement, a distinct policy-approved audit event, regression tests, and RU/EN ADR, command-reference, Roadmap, and Changelog updates.
- GitHub Actions **Tests #829**, real Run ID **`51544979408`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51544979408), tested the exact COMMIT 1 HEAD — **success**.
- Windows / Node.js 22: **717/717 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**.
- Ubuntu / Node.js 22: **717/717 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**.
- Additional informational C++ `std::regex` diagnostic on both platforms: **308 exact cases, 35 mismatches**. This is not production token-ID parity.
- Trusted configuration key: `approvalPolicy.readOnlyAutoApprove`. Closed allowlist: `memory.recall`, `memory.search`, `memory.list`, `memory.get`, `knowledge.context`, and `working-memory.list`. The policy defaults to disabled; committed `config/llm.json` contains `enabled: false` and `actions: []`.
- Only human-listed read-only actions may run without per-action confirmation. Write, delete, confirm/reject, state-changing, and external/side-effecting actions still require explicit confirmation. ActionRegistry's `memory.read` check remains in force.
- Approval-gate guarantees for other proposals are unchanged: one-time authorization, expiry, synchronous audit before execution, permission recheck, trusted actor label, and replay protection. Actor remains a structural label, not authentication; the model cannot read, set, or change the policy.
- GUI, OS-level authentication, secret vault, plugin/service authentication, policy UI, per-surface policy, and time-bounded policy are not implemented. **Stage 4 is not complete; Stage 5 remains deferred.**
- Local `npm ci` / `npm test` were not run in this remote session because the project working copy was not mounted. The results above are GitHub Actions results for the exact COMMIT 1.
- The DCO trailer was added through the GitHub API — a web operation, not local `git commit -s`.

### 2026-12-24 — read-only approval policy ADR recorded, COMMIT 1

- **COMMIT 1:** `229f5add26048ff15df5131650ba27126349b41d`. Added the paired approval-policy ADRs and updated the roadmap, entry-point inventories, and bilingual changelogs. Exactly seven documentation files changed; source code, tests, configuration, and CI workflows were not changed.
- GitHub Actions **Tests #827**, real Run ID **`51541847651`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51541847651), tested the exact COMMIT 1 HEAD — success.
- Windows / Node.js 22: **707/707 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**.
- Ubuntu / Node.js 22: **707/707 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**. Windows-only steps were skipped as platform-specific.
- Additional native C++ `std::regex` diagnostic on both platforms: **308 exact cases, 35 mismatches**. This step is informational and does not change the successful CI result.
- The ADR records a design decision only: a human may eventually set a bounded policy in trusted configuration for explicitly approved read-only actions. It is disabled by default. Write, delete, and external actions always require explicit confirmation. The model cannot set policy or approve its own proposals.
- The approval policy, auto-approve, policy UI, and per-surface policy are **not implemented**. **Stage 4 is not complete; Stage 5 remains deferred.**
- The committed `config/llm.json` remains `enabled: false`. Production token-ID parity is not proven; universal prompt parity is not claimed.
- The DCO trailer was added through the GitHub API (a web operation), not by local `git commit -s`.

## 2026-12-24 — CLI approval UX documentation sync (COMMIT 1)

- **COMMIT 1:** `81ef14550eded956f3d33692100b7224a80a1621` — documentation sync after the CLI approval UX change. Updated command references, project status, LLM readiness reports, PROJECT_ROADMAP, the entry-point inventory, the UI-agnostic ADR, and changelogs. No production code, tests, configuration, or approval-gate changes.
- GitHub Actions **Tests #825**, real Run ID **`51536858699`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51536858699), tested the exact COMMIT 1 HEAD `81ef14550eded956f3d33692100b7224a80a1621` — **success**.
- Windows / Node.js 22: **707/707 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**; the Windows target-volume storage replacement check passed.
- Ubuntu / Node.js 22: **707/707 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**. The Windows-only storage replacement step was skipped as platform-specific.
- The documentation records the minimal CLI/TUI confirmation interface: numbered pending list with index and full UUID, index aliases, and fail-closed handling for invalid/unknown/expired indices; full UUID remains supported. GUI/window confirmation remains future work.
- Approval-gate guarantees are unchanged: one-time approval, expiry, synchronous audit, execution-time permission recheck, trusted-code assignment of actor `user`, and replay protection. Actor remains a structural label, not authentication.
- **Stage 4 is not complete; Stage 5 remains deferred.** The committed `config/llm.json` remains `enabled: false`. Lab parity does not prove universal prompt parity or production token-ID parity.
- The DCO trailer is present on COMMIT 1 and was added through the GitHub API (a web operation), not by local `git commit -s`.

## 2026-12-24 — systematic CLI approval test-regex correction (COMMIT 7)

- **COMMIT 7:** `5cfb17f7c792485c35ddf0d0730ad1df3f235685`. A full scan of the numbered-proposal test section found and corrected the remaining over-escaped dots in two regular expressions: the exact `memory.read` permission and exact expiry timestamp. Earlier corrective commits in this sequence fixed the `memory.recall` action-name expression and the exact `{"query":"status"}` arguments JSON expression. The 1-based index and full-UUID checks were left unchanged.
- GitHub Actions **Tests #823**, real Run ID **`51532872617`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51532872617), tested the exact COMMIT 7 HEAD `5cfb17f7c792485c35ddf0d0730ad1df3f235685` — **success**.
- Windows / Node.js 22: **707/707 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**; the Windows target-volume storage replacement check passed.
- Ubuntu / Node.js 22: **707/707 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**; the Windows-only storage replacement check was skipped as platform-specific.
- Changes are limited to test regular expressions and paired changelog entries. Production CLI, output formatting, approval gate, CLI approval bridge, permission manager, and action registry were not changed. The approval path and exact-ID revalidation remain unchanged.
- This is a test-only corrective for the CLI approval UX, not an application behavior change. **Stage 4 is not complete; Stage 5 remains deferred.** The committed `config/llm.json` remains `enabled: false`; the real LLM is not enabled. The Lab result does not establish production token-ID parity.
- The DCO trailer is present on COMMIT 7 and was added through the GitHub API (a web operation), not by local `git commit -s`.

## 2026-12-24 — accessibility and confirmation in the UI-agnostic runtime

- **COMMIT 1:** `7aac66a688d2cde90ad0b65eab8a0d76ae7d9950`. Added the accessibility and confirmation section to the paired RU/EN UI-agnostic runtime ADRs, a note to the accessibility guides, and a record of future voice and tactile entry points. Documentation only; no surface or approval policy was implemented.
- GitHub Actions **Tests #818**, real Run ID **`51524047684`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51524047684), tested the exact COMMIT 1 HEAD `7aac66a688d2cde90ad0b65eab8a0d76ae7d9950` — **success**.
- Windows / Node.js 22: **702/702 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**; Windows target-volume storage check passed.
- Ubuntu / Node.js 22: **702/702 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**; the Windows-only target-volume storage check was skipped as platform-specific.
- Documentation test #105 passed on Windows and Ubuntu. Informational native compatibility-regex diagnostic on both platforms: **308 exact cases, 35 mismatches**; the step is informational with `continue-on-error`, and the workflow succeeded.
- The section records requirements for exact-proposal confirmation, voice-input risks, future tactile surfaces, Braille, and the planned Android mobile surface. Voice confirmation, tactile surfaces, Braille, Android surface, iOS support, GUI, and approval policy are not implemented. Auditing exact arguments is recorded as a future-flow requirement, not an existing guarantee.
- The UI-agnostic runtime ADR is documented without implementation. Actor/context remains a structural label, not authentication. **Stage 4 is not complete; Stage 5 remains deferred.** The committed `config/llm.json` remains `enabled: false`; production token-ID parity is not proven, and universal prompt parity is not claimed. No child-facing mode is claimed to be safe for unsupervised use.
- The DCO trailer is present on COMMIT 1 and was added through the GitHub API (a web operation), not by local `git commit -s`.

### 2026-12-24 — Russian checkpoint manifest language-dominance correction, COMMIT 5

- **COMMIT 5:** `feee5afc12aceefbdc3133c6e559199f5574da33`. Corrected language dominance in the Russian checkpoint manifest: Cyrillic letters now outnumber Latin letters under the `documentation-bilingual.test.js` check. Only Russian prose wording and paired changelog entries changed; the English manifest was not changed. Technical identifiers, numbers, commit lists, CI results, and conclusions were preserved.
- GitHub Actions **Tests #816**, real Run ID **`51522561804`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51522561804), tested the exact COMMIT 5 HEAD `feee5afc12aceefbdc3133c6e559199f5574da33` — **success**.
- Windows / Node.js 22: **702/702 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**; Windows target-volume storage check passed.
- Ubuntu / Node.js 22: **702/702 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**; the Windows-only target-volume storage check was skipped as platform-specific.
- Informational native compatibility-regex diagnostic on both platforms: **308 exact cases, 35 mismatches**; the step is informational with `continue-on-error`, and the workflow succeeded. This is not production token-ID parity.
- This is a language-dominance corrective for the RU manifest only. UI-agnostic runtime ADR content is unchanged; no implementation was added. **Stage 4 is not complete; Stage 5 remains deferred.** The committed `config/llm.json` remains `enabled: false`; production token-ID parity is not proven, and universal prompt parity is not claimed.
- The DCO trailer is present on COMMIT 5 and was added through the GitHub API (a web operation), not by local `git commit -s`.

### 2026-12-24 — corrective: UI-agnostic runtime ADR relative links fixed

- **COMMIT 3 (corrective):** `ab5f17a0821a07962ad87a0090385cb79649e11f`. Fixed only the two relative links to the accessibility documents in the RU/EN UI-agnostic runtime ADRs; added paired changelog entries. ADR content and technical decisions are unchanged.
- Before editing, the actual `docs/Ru/Guides/` and `docs/En/Guides/` directories were listed through the GitHub Contents API and checked against the recursive repository tree. Correct links from `docs/{Ru,En}/Technical/Architecture/` are `../../Guides/Ru_ACCESSIBILITY_AND_ASSISTIVE_USE.md` and `../../Guides/En_ACCESSIBILITY_AND_ASSISTIVE_USE.md`. All local Markdown links in both ADRs were checked: **4/4 resolve**.
- GitHub Actions **Tests #814**, real Run ID **`51521266416`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51521266416), tested the exact COMMIT 3 HEAD `ab5f17a0821a07962ad87a0090385cb79649e11f` — **success**.
- Windows / Node.js 22: **702/702 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**; Windows target-volume storage replacement passed.
- Ubuntu / Node.js 22: **702/702 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**; the Windows-only target-volume storage replacement was skipped as platform-specific.
- Informational native compatibility-regex diagnostic on both platforms: **308 exact cases, 35 mismatches**; the step is informational with `continue-on-error`, and the workflow succeeded. This is not production token-ID parity.
- This is a link-fix corrective; UI-agnostic runtime ADR content is unchanged. No implementation was added. **Stage 4 is not complete; Stage 5 remains deferred.** The committed `config/llm.json` remains `enabled: false`; production token-ID parity is not proven, and universal prompt parity is not claimed.
- The DCO trailer is present on COMMIT 3 and was added through the GitHub API (a web operation), not by local `git commit -s`.

### 2026-12-24 — local-loopback trust-boundary decision recorded

- **COMMIT 1:** `c6dbf55d565d2692865cb5b82101f88623c006be`. Updated the paired trust-boundary ADRs and entry-point inventories, the roadmap, and the changelogs. Documentation only; no implementation was added.
- GitHub Actions **Tests #811**, real Run ID **`51512556268`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51512556268), tested the exact COMMIT 1 HEAD `c6dbf55d565d2692865cb5b82101f88623c006be` — **success**.
- Windows / Node.js 22: **702/702 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**; Windows target-volume storage replacement passed.
- Ubuntu / Node.js 22: **702/702 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**; the Windows-only target-volume storage replacement was skipped as platform-specific.
- Informational native compatibility-regex diagnostic on both platforms: **308 exact cases, 35 mismatches**. The step uses `continue-on-error: true`; both jobs and the workflow succeeded. This result is not production token-ID parity.
- Decision: for the local single-user Ollama loopback on `127.0.0.1` with CLI confirmation, a structural actor label, explicit confirmation, and approval-gate guarantees are sufficient. Actor remains a label, not authentication; OS-level authentication is deferred to remote/multi-user scenarios. A future GUI will use the same model as the CLI. GUI and plugin/service entry points remain future/gap and are not implemented.
- No implementation was added. **Stage 4 is not complete; Stage 5 remains deferred and incomplete.** The committed `config/llm.json` remains `enabled: false`; production token-ID parity is not proven, and universal prompt parity is not claimed.
- The DCO trailer is present on COMMIT 1 and was added through the GitHub API (a web operation), not by local `git commit -s`.

### 2026-12-24 — Stage 5 multi-task planner design ADR recorded

- **COMMIT 1:** `8c17f15cbefa378c54ac5f3e3dfc1da47a641e90`. Added paired design-only planner ADRs, updated the bilingual roadmap, and reconciled the Stage 7 status with the controlled local Ollama adapter smoke test. Documentation only; Stage 5 implementation remains deferred and Stage 5 is not complete.
- Exact-head GitHub Actions **Tests #809**, real Run ID **`51510139437`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51510139437), tested COMMIT 1 HEAD `8c17f15cbefa378c54ac5f3e3dfc1da47a641e90` — **success**.
- Windows / Node.js 22: **702/702 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**; Windows target-volume storage replacement passed.
- Ubuntu / Node.js 22: **702/702 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**; Windows-only target-volume storage replacement was skipped as platform-specific.
- Native compatibility-regex diagnostic reported **308 exact cases and 35 mismatches** on each platform. Its exit code was 1, but the step is informational and configured with `continue-on-error: true`; both jobs and the workflow succeeded.
- The ADR and roadmap preserve the design-only boundary: no planner, parallel execution, multi-agent orchestration, auto-retry, or GUI plan preview was implemented. The committed `config/llm.json` remains `enabled: false`; production token-ID parity is not proven, and universal prompt parity is not claimed.
- The DCO trailer is present on COMMIT 1. It was added through the GitHub API (a web operation), not by local `git commit -s`.

### 2026-12-24 — Stage 7 controlled Ollama adapter smoke test results recorded

- **COMMIT 1:** `e20307871944fcf54a87e21977d243dde3562d64`. Added paired RU/EN measured smoke-test results and updated the paired LLM readiness reports and preparation changelogs. Documentation only.
- The user ran the controlled local application-adapter smoke test on Windows at prior HEAD `2986ec4ced73786f234501dc51914806162cc182`, using Ollama **0.32.6**, model `ministral-3:3b`, and unchanged `num_ctx=4096`. Enabled profiles were outside the repository. The test covered CLI launch, real plain dialogue, staged read-only `memory.recall`, explicit approval, read-only proposal rejection, memory-file hashes, timeout (`timeoutMs=1`), and clean shutdown.
- The results document records the limitations: no exact before/after memory hash comparison for plain dialogue; the attempted write request produced no write proposal, so write-action rejection was not tested; CLI Ctrl+C does not cancel an active request via AbortSignal; provider-side HTTP cancellation is unproven; no remote provider or GUI confirmation was tested. Production token-ID parity and universal prompt parity are not claimed. Lab token-ID parity is a separate **343/343** result.
- The initial timeout-profile launch failed because PowerShell wrote a UTF-8 BOM. Rewriting the temporary JSON as UTF-8 without BOM allowed the profile to load and the timeout test to pass. The committed `config/llm.json` remains `enabled: false`, `defaultProvider: "mock"`, and `providers.ollama.enabled: false`.
- Exact-head GitHub Actions **Tests #806**, real Run ID **`51506061956`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51506061956), tested COMMIT 1 HEAD `e20307871944fcf54a87e21977d243dde3562d64` — **success**.
- Windows / Node.js 22: **702/702 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**; Windows target-volume storage replacement passed.
- Ubuntu / Node.js 22: **702/702 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**; Windows-only target-volume storage replacement was skipped as platform-specific.
- Native compatibility-regex diagnostic reported **35 mismatches** on each platform (308 exact cases). Its step is informational and configured with `continue-on-error: true`; both jobs and the workflow succeeded.
- No production code, tests, configuration, tokenizer assets, permissions, memory schema, Ollama settings, `num_ctx`, or workflow was changed. The live model was enabled only through temporary profiles outside the repository; the committed real-LLM configuration remains disabled.
- **COMMIT 2 (this commit):** only the paired RU/EN checkpoint manifests are changed to record COMMIT 1, exact-head CI #806, and its results.
- DCO trailers for COMMIT 1 and COMMIT 2 were added through GitHub API web-operations, not local `git commit -s` commands.

### 2026-12-24 — Stage 7 Ollama adapter smoke test plan, COMMIT 1 CI

- **COMMIT 1:** `58d571eabc4286d5dfc05847dbd1a7646adce4b1`. Added the paired RU/EN application-path smoke test plan and PowerShell run instructions; updated the paired RU/EN changelogs. Documentation only.
- The plan covers plain dialogue, one read-only `memory.recall` proposal with explicit approval, rejection, no execution without approval, and timeout. It defines preconditions, pass/fail criteria, evidence capture, and revert steps. The live smoke test has **not** been run; this commit records no live result.
- The temporary Ollama profile is to be created outside the repository and passed through `--llm-config`. On this HEAD, committed `config/llm.json` was verified to remain `enabled: false`, `defaultProvider: "mock"`, and `providers.ollama.enabled: false`.
- The plan records that CLI Ctrl+C closes readline but does not abort an active request through AbortSignal. Timeout is included in the smoke plan; request-scoped CLI cancellation is not claimed as supported. `num_ctx=4096` and Ollama settings must not be changed.
- Exact-head GitHub Actions **Tests #804**, real Run ID **`51491596923`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51491596923), tested COMMIT 1 HEAD `58d571eabc4286d5dfc05847dbd1a7646adce4b1` — **success**.
- Windows / Node.js 22: **702/702 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**; Windows target-volume storage replacement passed.
- Ubuntu / Node.js 22: **702/702 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**; the Windows-only target-volume storage replacement check was skipped as platform-specific.
- The native compatibility-regex diagnostic reported **35 mismatches** on each platform (308 exact cases). Its step is informational and configured with `continue-on-error: true`; both jobs and the workflow succeeded.
- The 343/343 result is the Lab token-ID diagnostic, not production token-ID parity. The four known production prompt-count fixtures remain bounded evidence only; no universal prompt parity is claimed.
- No production code, tokenizer, permissions, memory schema, `config/llm.json`, Ollama settings, `num_ctx`, or workflow was changed. The enabled temporary profile was not committed.
- **COMMIT 2 (this commit):** only the paired RU/EN checkpoint manifests are changed to record COMMIT 1, exact-head CI #804, and its results.
- DCO trailers for COMMIT 1 and COMMIT 2 were added through GitHub API web-operations, not local `git commit -s` commands.

#### 2026-12-23 — Lab-only span-by-span pre-tokenization diff, COMMIT 1 CI

- **COMMIT 1:** `46654e6fb4b374695fb1c8b054c924ff2420468f`. Changed only `Tokenizer_Lab/experiment_span_diff.cjs` and the paired RU/EN changelogs. The script compares, by index, the five fixture span lists from the exported-production-helper composition and from the Lab compatibility-pattern + category-collapse path. It prints list lengths, the first differing index, and the previous/current/next span text; identical lists are reported explicitly.
- Production-side diagnostic spans are composed from exported `splitPreservingMatches()` and `splitGpt2Custom()` plus source-verified private regex stages. There is no public full-pipeline production spans API; these must not be described as direct production spans. Lab spans are diagnostic output, not production spans or token IDs.
- The user has **not** run the span-diff script locally. No new span-diff numbers and no specific differing rule are recorded. The cause of the body count delta is confirmed at the pre-tokenization level for the previously measured fragments, but the particular rule/segment causing it is not yet localized. Local span-diff output is pending.
- Exact-head GitHub Actions **Tests #798**, real Run ID **`51407557601`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51407557601), tested COMMIT 1 HEAD `46654e6fb4b374695fb1c8b054c924ff2420468f` — **success**.
- Windows / Node.js 22: **700/700 tests, 0 failures, 0 skipped**; token-ID parity **343/343**; Windows target-volume storage replacement passed.
- Ubuntu / Node.js 22: **700/700 tests, 0 failures, 0 skipped**; token-ID parity **343/343**; the Windows-only storage replacement check was skipped as platform-specific.
- The native compatibility-regex diagnostic reported **35 mismatches** on each platform. This is informational and configured with `continue-on-error: true`; both jobs and the workflow succeeded. The span-diff script itself is a user-run local diagnostic and was not executed by this CI run.
- Pre-tokenization remains the confirmed cause of the body delta in the tested fragments; merge priority and whole-fragment lookup were excluded as standalone explanations by the earlier measured experiments. The specific differing pre-tokenization rule is still unknown.
- No production tokenizer, prompt counter, prompt assembly, workflow, or runtime behavior was changed. No fix was applied; a fix requires separate explicit agreement. The production prompt counter remains open. The missing terminal LF remains a separate known full-prompt factor. `config/llm.json` was verified to remain `enabled: false`; Ollama settings and `num_ctx` were not changed.
- **COMMIT 2 (this commit):** only the paired RU/EN checkpoint manifests are changed to record COMMIT 1, exact-head CI #798, and its results.
- The DCO trailers for COMMIT 1 and this COMMIT 2 were added through GitHub API web-operations, not local `git commit -s` commands.

# Checkpoint Manifest

### 1. Current verification

#### 2026-12-23 — Ollama API preflight correction, COMMIT 1

- Exact HEAD: `4f481ec079bdba3f511ba6853597b17fb32dc0dd`. GitHub Actions [Tests #780](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51375491447), Run ID `51375491447`, completed successfully on this exact HEAD.
- Windows / Node.js 22: **700/700 passed, 0 failed, 0 skipped**; token-ID parity **343/343**; Windows target-volume storage replacement passed.
- Ubuntu / Node.js 22: **700/700 passed, 0 failed, 0 skipped**; token-ID parity **343/343**; the Windows-only storage check was skipped as platform-specific.
- The native compatibility-regex diagnostic returned exit code 1 on both platforms. Its step is explicitly `continue-on-error: true`; both jobs and the workflow completed successfully. This is informational, not a blocking test failure.
- Fixed the HTTP 404 cause: API base is derived from `OLLAMA_URL` and retains `/api`, so requests target `/api/version` and `/api/show`. Version and template-SHA checks now run before runner discovery; version/show/discovery/health failures are reported by stage. Runner discovery checks Ollama command lines and accepts both `--port` forms.
- Only the local diagnostic script and bilingual changelog changed. The production tokenizer, prompt rendering/counting, configuration, Ollama settings, and workflow were not changed. The new local script is not in the workflow's explicit `py_compile` list and was not executed in CI; after syncing, a local `python -m py_compile` and user-run diagnostic are still required.
- The production prompt-counter +2/+7 issue remains open and unlocalized. Lab IDs remain a proxy, not production IDs. `config/llm.json` remains `enabled: false`; runner health/tokenize still need verification against a live local runner.
- The DCO trailer was added through a GitHub API web operation, not local `git commit -s`.

#### 2026-12-23 — corrective display fix, COMMIT 3

- Exact HEAD: `77e836a1784e94325abf8b16b7a4f4f9aa3d5eb7`. GitHub Actions [Tests #778](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51371519559), Run ID `51371519559`, completed successfully on this exact HEAD.
- Windows / Node.js 22: **700/700 passed, 0 failed, 0 skipped**; token-ID diagnostic **343/343**; Windows target-volume storage check passed.
- Ubuntu / Node.js 22: **700/700 passed, 0 failed, 0 skipped**; token-ID diagnostic **343/343**; the Windows-only storage check was skipped as platform-specific.
- The native compatibility-regex diagnostic returned exit code 1 on both platforms. Its workflow step is explicitly `continue-on-error: true`; both jobs and the workflow completed successfully. This informational result is not a blocking test failure.
- COMMIT 3 changes only the diagnostic's displayed template-framing label, now identifying the terminal LF as byte `0x0A`. Prompt rendering, prompt bytes, token-ID arrays, production/lab counts, and comparison logic are unchanged. The local diagnostic itself was not executed in CI.
- The production prompt-counter +2/+7 issue remains open and unlocalized. Lab IDs remain a proxy, not production token IDs or proof of production parity. `config/llm.json` remains `enabled: false`. No production tokenizer or workflow changes were made. The DCO trailer was added through a GitHub API web operation, not local `git commit -s`.

#### 2026-12-23 — production prompt delta diagnostic, COMMIT 1

- Exact HEAD: `42317121b03801b3ee757988da1e5052d584a153`. GitHub Actions [Tests #776](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51368079883), Run ID `51368079883`, completed successfully on this exact HEAD.
- Windows / Node.js 22: **700/700 passed, 0 failed, 0 skipped**; token-ID diagnostic **343/343**; Windows target-volume storage check passed.
- Ubuntu / Node.js 22: **700/700 passed, 0 failed, 0 skipped**; token-ID diagnostic **343/343**; the Windows-only storage check was skipped as platform-specific.
- The native compatibility-regex diagnostic returned exit code 1 on both platforms. Its workflow step is explicitly `continue-on-error: true`; both jobs and the workflow completed successfully. This informational result is not a blocking test failure.
- The new production prompt diagnostic is local-only and was not executed in CI. The existing workflow syntax step does not list this new file; no workflow change was made. A local `py_compile` syntax check passed under Python 3.13.5; the user can also run it under their Python 3.11 environment.
- The production prompt counter remains open: the observed +2 long-System and +7 multi-line-User deltas are not localized or fixed by this commit. Lab token IDs are a verified proxy for the tested runner fixtures, not production token IDs or proof of production parity. Production Tekken continues to expose counts only.
- `config/llm.json` remains `enabled: false`. No production tokenizer, runtime logic, workflow, or model settings changed. The DCO trailer was added through a GitHub API web operation, not local `git commit -s`.

#### 2026-12-23 — Stage 4 hardening, COMMIT 1

- Exact HEAD: \`8c2456c13327a9a69c1d1cd2bcf0974a2ea800cc\`. GitHub Actions [Tests #770](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51345099277), Run ID \`51345099277\`, completed successfully on this exact HEAD.
- Windows / Node.js 22: **700/700 passed, 0 failed, 0 skipped**. Ubuntu / Node.js 22: **700/700 passed, 0 failed, 0 skipped**.
- Token-ID parity: **343/343** on Windows and Ubuntu. The Windows target-volume storage replacement check passed. The informational native compatibility-regex diagnostic also completed successfully.
- All eight new bypass regression tests passed. They cover actor labels, action/command denial without a required permission, an undeclared model tool, missing approvalAuthorizer, proposal-ID replay, unknown permission IDs, and mandatory-audit failure.
- Local \`npm ci\`/\`npm test\` were not run from the remote GitHub operation; the result is from GitHub-hosted CI, not a local user run.
- The DCO trailer is present in COMMIT 1 and was added through a GitHub API web operation, not local \`git commit -s\`. GitHub verification \`unsigned\` refers to a cryptographic signature and does not negate the DCO trailer.
- COMMIT 1 changed only documentation, roadmap, and a test file; runtime code, configuration, production tokenizer, and workflows were not changed. The RU/EN indexes are completed in the following documentation commit.

- Verified branch: GitHub `main`; no side branch or pull request was created for this work.
- First pilot commit: `8de3d7019ca0f0d3dcebbe8f2b3dd6755640a750`. Its initial CI [Tests #765](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51331412581), Run ID `51331412581`, failed: **690/692 on Windows and 690/692 on Ubuntu**, with 2 failures and 0 skipped on each platform. The causes were the module README being outside the approved documentation tree and a case-sensitive system-prompt assertion.
- Both issues were fixed in a separate corrective commit: **`c31cfe601d5b51a1390abf11da74dd83399ef9b1`**. The prompt itself was not changed; the README was moved into paired RU/EN reference guides and the test's case assertion was corrected.
- GitHub Actions [Tests #766](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51333716833) completed successfully for the exact corrective HEAD `c31cfe601d5b51a1390abf11da74dd83399ef9b1`:
  - Windows / Node.js 22: **692/692 passed, 0 failed, 0 skipped**.
  - Ubuntu / Node.js 22: **692/692 passed, 0 failed, 0 skipped**.
- Both CI jobs successfully ran `npm ci` and `npm test`.
- Tekken token-ID parity passed **343/343** on both CI platforms. The informational native compatibility-regex diagnostic also completed successfully and is not a blocking workflow criterion.
- The Windows target-volume storage check passed: MemoryStore and WorkingMemoryStore replaced existing files, reopened, and passed integrity checks.
- GitHub Actions Run ID: `51333716833`; run number: `766`. These are distinct identifiers.
- Local `npm ci`/`npm test` on the user's computer were not run as part of this remote operation; the verified result here is from GitHub-hosted CI.
- Previous provenance checkpoint: commit `26caa2a5d922d3501566937de35b239ba530c1db`, CI [Tests #763](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51327293828), **683/683 on Windows and Ubuntu**, 0 failures and 0 skips; token-ID parity 343/343 on both platforms.
- Manifest documentation commit `dabdb0fd79b68284587bb84d2544e8edc9b80b89` changed no code or tests. GitHub Actions [Tests #767](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51334338857), Run ID `51334338857`, passed on that exact HEAD: **692/692 on Windows and Ubuntu**, 0 failures and 0 skips; token-ID parity 343/343.
- Stage 3 documentation reconciliation commit `9f1ab72883ef0690bebb04c832305f397aef9be4` passed GitHub Actions [Tests #768](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51338553158), Run ID `51338553158`, on the exact HEAD: **692/692 on Windows and Ubuntu**, 0 failures and 0 skips; token-ID parity 343/343. The Windows target-volume storage check also passed.
- DCO deviation: five commits — `87e8b97`, `0f1b96c`, `3f2ddb7`, `aec72e0`, and `c3fd468` — do not contain a `Signed-off-by` trailer. Their history was not rewritten. Starting with `516e549`, DCO trailers have been added through the GitHub API using the noreply address, not by local `git commit -s`. A DCO trailer is not a cryptographic signature.

### 2. Runtime and code boundaries

- Stage 1 is complete for the currently implemented CLI, approval-bridge, command, logger lifecycle, and controlled MemoryStore interruption/recovery scope.
- Stage 2 is complete for the documented backup/migration, persistence/recovery, target-volume replacement, concurrency, and stale-lock verification scope.
- MemoryStore and WorkingMemoryStore flush completed temporary snapshots with FileHandle.sync() and close the handle before rename. The parent directory is not separately synchronized after rename; complete power-loss durability is not claimed.
- An explicit-path backup validator uses isolated temporary copies, and bilingual backup/restore/migration procedures are provided. The validator does not modify source backup files.
- The user ran the target-volume Windows verification locally on the actual E: volume with Node.js v22.23.4. Both MemoryStore and WorkingMemoryStore replaced existing files, reopened, and passed integrity checks; no temporary or lock files remained.
- The user ran six targeted Windows test files: **35/35 passed, 0 failed, 0 skipped**, covering persistence lifecycle, multi-instance conflicts, backup validation, legacy compatibility, relation migration, and v3 baseline recovery.
- Separate manual Windows stale-lock checks passed for both MemoryStore and WorkingMemoryStore. Each store returned its own lock-timeout error, preserved the lock file, and left the memory file unchanged. Unknown/stale locks remain fail-closed; automatic deletion is not implemented.
- The logger has no rotation or explicit close API.
- Real LLM integration through the Kapuna_Core application remains deferred. The default LLM configuration is disabled.
- Multi-task planning/orchestration, streaming, embeddings, and native Anthropic/Gemini adapters remain deferred or unimplemented.
- Vision is an independent subsystem. Desktop capture is one-shot, user-initiated, and requires the explicit `desktop.capture` permission, which is not granted by default. Background capture and mouse/keyboard control are not implemented.
- Stage 4 hardening COMMIT 1 documents the trust boundary and entry-point inventory; all eight new bypass tests passed CI #770. The code review and these tests found no actual permission/approval-gate bypass; runtime enforcement was not changed.
- Actor/context remains a structural label, not cryptographic authentication. GUI confirmation, OS-level authentication, plugin/service entry points, and a secret vault are deferred; Stage 4 is not declared fully complete.

### 3. Tokenizer and context calibration

- Model/runtime used for the confirmed local comparison: `ministral-3:3b`, Ollama `0.32.6`, context size `num_ctx=4096`. Do not change this context size.
- The user's Tokenizer Lab comparison against the active Ollama llama.cpp runner achieved **343/343 exact token-ID matches** on the diagnostic corpus.
- Four explicit-System prompt fixtures also matched exactly against the active runner: **4/4** (29, 25, 204, 113 tokens).
- These direct user-run results are distinct from CI's 343-case Mistral Common reference comparison.
- Production prompt counting remains unresolved:
  - Short explicit-System fixtures match.
  - Long-System fixture: Karina JavaScript counter 206 vs Ollama 204 (+2).
  - Multiline-User fixture: Karina JavaScript counter 120 vs Ollama 113 (+7).
  - User-only fallback: the production counter fails closed without an explicit System message; Ollama inserts its model-level fallback and reports 563 tokens.
- The explicit-System template branch ends with a terminal LF; the no-System fallback branch does not.
- The production tokenizer has not been changed to conceal the remaining prompt-rendering/counting differences.
- Tekken asset SHA-256: `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`.
- GGUF merge-table SHA-256: `7663C1C25DB059ED473AB21D85BA53F3DF50C48747296737990F0CFABE58AE30`.
- The merge-table export contains 269,443 validated records. The exact diagnostic parity result does not establish universal parity for arbitrary prompts, tools, images, histories, model versions, or the full Kapuna_Core application path.

### 4. Prepared capabilities

- Provider-independent LLM boundary with Mock, Ollama, and OpenAI-compatible adapters.
- Native tool-call transport and response validation. Model proposals are untrusted and must pass the declared-tool allowlist, schema validation, permission checks, and explicit CLI approval before execution.
- ContextManager is connected to ordinary dialogue and the tool-request path.
- Host-side reminder context is enabled for ordinary dialogue through the permission-checked `working-memory.list` action only. It selects only active reminders/promises with `expiresAt <= now` (overdue or due exactly now); all future deadlines, including those within the next five minutes, are excluded. Records are sorted by expiry and limited to 10 items and 500 characters each; completed/cancelled records are excluded. Read failures omit reminders without failing the dialogue.
- Reminder text is separate from active working memory and remains within the 12,000-character ContextManager cap. Karina may announce a due reminder but must not execute or mutate it. Reminder creation, changes, and completion remain approval-gated proposals. Runtime context exposes only bounded trusted configuration metadata.
- MemoryStore, WorkingMemoryStore, KnowledgeEngine, and KnowledgeContextBuilder remain separate components. The model does not receive unrestricted direct mutation access.
- Independent VisionService, provider registry, Ollama image-analysis adapter, and one-shot Windows desktop capture.
- Knowledge provenance design is documented in paired ADRs. `source` remains a free-form non-empty string, `confidence` semantics and the MemoryStore v4 schema are unchanged; `createdAt`/`updatedAt` describe the record, not external-source validity dates.
- `testes/knowledge-provenance.test.js` verifies source preservation through `MemoryStore.list()`/`search()` and exposure through `KnowledgeContextBuilder.sources`; minimal source labels remain valid and no schema fields were added.
- A separate read-only `src/knowledge/vetted/` skeleton has been added: a local JSON/constrained-YAML loader with strict schema validation and lexical retrieval bounded to 10 results. The module is isolated from MemoryStore, is not connected to runtime context, and uses neither network access nor embeddings; unknown queries return an empty result.
- The data bundle contains only an explicitly marked PLACEHOLDER record: no real medical content, reviewed sources, or approved licences are included. Any content requires human review of its source, licence, jurisdiction, and currency; this skeleton is not a medical or rescue assistant.
- The system prompt now instructs a future first-aid context consumer to use only applicable reviewed records, cite the source and disclaimer, respect jurisdiction, and never invent procedures, dosages, or emergency numbers. This is a model instruction, not a technical guarantee; retrieval is not yet supplied to runtime.
- Documentation includes the CLI command reference, provider guide, readiness report, roadmap, and Tokenizer Lab research records.

### 5. Data handling and publication gates

- Do not commit runtime memory stores, logs, local model weights, archives, credentials, secrets, or local provider profiles.
- Keep only safe configuration templates and documentation in the public repository. Do not commit `node_modules`, Python virtual environments, `__pycache__`, user memory stores, or local Ollama profiles.
- Preserve unique public documents already present on GitHub `main`.
- Before each publication update, inspect the current `main` HEAD and the exact target paths. Use the current blob SHA and expected branch SHA; do not overwrite concurrent changes.
- All changes must be committed directly to `main`. Do not create branches or pull requests for this workflow. Do not force-push.
- Run GitHub Actions against the exact resulting commit and record the actual result. A GitHub-hosted Windows job must not be described as a local Windows PowerShell test.

### 2026-12-23 — Stage 4 documentation reconciliation (COMMIT 1)

- COMMIT 1: `2cb59ae5a32c3967c19c9a8de675f7d5d6b04db9` (parent `869ca613b1d06e101c02c04cdb180c4e43b8caf6`); committed directly to `main`. Exactly nine documentation files changed: RU/EN Project Status, Changelog Prep, Repository File Index, CONTRIBUTOR_DCO, and root `PROJECT_ROADMAP.md`.
- Exact CI: GitHub Actions **Tests #772**, real Run ID **`51351045011`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51351045011), HEAD `2cb59ae5a32c3967c19c9a8de675f7d5d6b04db9` — **success**.
- Windows: **700/700**, 0 failures, 0 skipped; token-ID parity **343/343**; Windows storage replacement — success; C++ std::regex diagnostic — informational step completed.
- Ubuntu: **700/700**, 0 failures, 0 skipped; token-ID parity **343/343**; Windows-only storage replacement step — skipped as platform-specific; C++ std::regex diagnostic — informational step completed.
- COMMIT 1 changed documentation only. No code, tests, configuration, tokenizer, approval gate, permission manager, registries, or workflow files were changed. No local `npm test` was run as part of this remote operation.
- The DCO `Signed-off-by` trailer was added to the commit message through a GitHub API web-operation; this was not a local `git commit -s`.


### 2026-12-23 — PROJECT_STATUS reconciliation (COMMIT 1)

- COMMIT 1: `bc534d99665219de6e396e2f90c5f9f06de2b665` (parent `77c4a435a442bebb17a4251770cb2edad907edd0`); committed directly to `main`. Exactly four documentation files changed: RU/EN Project Status and RU/EN Changelog Prep.
- Exact CI: GitHub Actions **Tests #774**, real Run ID **`51360340686`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51360340686), HEAD `bc534d99665219de6e396e2f90c5f9f06de2b665` — **success**.
- Windows: **700/700**, 0 failures, 0 skipped; token-ID parity **343/343**; Windows storage replacement — success.
- Ubuntu: **700/700**, 0 failures, 0 skipped; token-ID parity **343/343**; the Windows-only storage replacement step — skipped as platform-specific.
- The C++ std::regex differential is informational and configured with `continue-on-error`; its process returned exit code 1 on both platforms, while the step and both jobs completed successfully. This diagnostic is not represented as a passing parity gate.
- COMMIT 1 changed documentation only. No `src/**`, `testes/**`, `config/**`, `.github/workflows/*`, runtime logic, or tokenizer files changed. No local `npm test` was run as part of the remote GitHub API operation.
- The DCO `Signed-off-by` trailer was added to the commit message through a GitHub API web-operation; this was not a local `git commit -s`.


### 2026-12-23 — production countText() delta analysis, three-commit sequence

- **COMMIT 1:** \`2b4654d585ee5b8b4d221f75e26ff31c23c1f592\` added the bilingual analysis, local chunk diagnostic, and calibration-log/changelog entries. Its CI **Tests #782**, Run ID \`51380657397\`, failed on both platforms: **699/700**, 1 failure, 0 skipped. The first failure was the Cyrillic-dominance check for the new RU analysis in \`testes/documentation-bilingual.test.js\`. This was a documentation-language failure, not a tokenizer failure.
- **Corrective COMMIT 3:** \`5f4da13315d629728db7f425760c00d835bed4c3\` changed only RU document language dominance and added RU/EN changelog entries. GitHub Actions **Tests #783**, Run ID \`51381792363\`, completed successfully on the exact HEAD.
- Windows / Node.js 22: **700/700 passed, 0 failed, 0 skipped**; token-ID parity **343/343**; Windows target-volume storage check passed.
- Ubuntu / Node.js 22: **700/700 passed, 0 failed, 0 skipped**; token-ID parity **343/343**; Windows-only storage check skipped as platform-specific.
- The native compatibility-regex diagnostic returned exit code 1 on both platforms. Its step is configured with \`continue-on-error: true\`; this is informational, not a CI failure.
- The correction changed only RU document language; the EN analysis remained unchanged and passed the Latin-dominance check. Measurements, technical conclusions, diagnostic script, and production code were unchanged.
- The analysis also corrected the earlier interpretation: production counts five framing tokens, matching Lab; the −1 difference is the terminal LF omitted by production prompt assembly. This clarification was not changed by the corrective commit.
- **COMMIT 4 (this manifest):** only RU/EN checkpoint manifests. The production prompt counter remains open: +2 for long System and +7 for multiline User are not fixed. Next step is the local run of \`Tokenizer_Lab/analyze_production_count_delta.py\`.
- The specific causes on individual chunks remain unproven. Lab IDs are a verified proxy for Ollama, not production token IDs. \`config/llm.json\` remains \`enabled: false\`.
- The three-commit sequence (initial analysis → language correction → manifest) differs from the original two-commit plan because CI required a corrective change.
- DCO trailers for COMMIT 1 and corrective COMMIT 3 were added through GitHub API web operations, not local \`git commit -s\`. The manifest commit's DCO trailer is added through the same method.



### 2026-12-23 — production pre-tokenization span access audit (COMMIT 1)

- **COMMIT 1:** `c1c0ad799685e3e1ab8321633197e777fe8a35c9`, parent `b5604ac0eebf615b8d7faeffe177d14aba9c7ae5`; committed directly to `main`. Exactly six RU/EN documentation files changed: delta analysis, calibration logs, and changelogs. No span diagnostic script was created: the complete production pre-tokenization pipeline has no public spans-returning entry; the exported helpers do not expose the full pipeline, while `#preTokenizerPatterns` and `#countPiece` are private.
- Exact CI: GitHub Actions **Tests #785**, real Run ID **`51385350951`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51385350951), HEAD `c1c0ad799685e3e1ab8321633197e777fe8a35c9` — **success**.
- Windows / Node.js 22: **700/700 tests, 0 failures, 0 skipped**; original Tekken token-ID parity **343/343**; Windows target-volume storage replacement — success.
- Ubuntu / Node.js 22: **700/700 tests, 0 failures, 0 skipped**; original Tekken token-ID parity **343/343**; Windows-only storage replacement skipped as a platform-specific step.
- The native compatibility-regex diagnostic reported 35 mismatches and returned exit code 1 on both platforms. Its step is configured with `continue-on-error: true`; this is informational, not a CI failure or part of the 343/343 gate.
- From the local chunk output: long System — first line +3, second 0; multiline User — lines +1/+1/+1/+1/+2/0/0, independent-line sum +5 versus +7 for the whole body; lexical fragments — delta 0. This is not an additive decomposition and does not prove a specific cause.
- **The +2/+7 cause remains unproven.** Without actual production spans, the pre-tokenization-boundary hypothesis cannot be separated from the BPE merge-priority hypothesis. No span lists, first differing span, or independent BPE counts are claimed.
- Production tokenizer, tests, configuration, and workflow were not changed. `config/llm.json` was checked at the parent HEAD and remains `enabled: false`.
- The DCO trailer for COMMIT 1 was added through a GitHub API web-operation, not a local `git commit -s`.

### 2026-12-23 — production spans analysis checkpoint (COMMIT 2)

- **COMMIT 2 (this commit):** only the paired RU/EN checkpoint manifests are changed; they record COMMIT 1, its exact CI run, and the still-unproven cause.
- This commit's DCO trailer is added through a GitHub API web-operation, not a local `git commit -s`.


### 2026-12-23 — Lab-only BPE priority experiment published (COMMIT 1)

- **COMMIT 1:** `811c85e78b9e8d5c65155f3268e19aeb110a5ee1`, parent `9c9a330a6304faed587c6f3fd860e1094482ced6`; pushed directly to `main`. Exactly five files changed: the new `Tokenizer_Lab/experiment_bpe_priority.cjs`, paired RU/EN calibration logs, and paired RU/EN changelogs.
- Exact CI: GitHub Actions **Tests #787**, real Run ID **`51391864551`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51391864551), exact HEAD `811c85e78b9e8d5c65155f3268e19aeb110a5ee1` — **success**.
- Windows / Node.js 22: **700/700 tests, 0 failures, 0 skipped**; original Tekken token-ID parity **343/343**; Windows target-volume storage replacement — success.
- Ubuntu / Node.js 22: **700/700 tests, 0 failures, 0 skipped**; original Tekken token-ID parity **343/343**; Windows-only storage replacement skipped as a platform-specific step.
- The native compatibility-regex diagnostic returned exit code 1 on both platforms. Its step uses `continue-on-error: true`; this is informational and did not fail either job.
- The new Lab-only script was not run by CI and has not yet been run locally. It compares `merge-index` and `vocab-rank` on identical Lab pre-tokenization fragments, with the same whole-fragment lookup and eligible merge-pair set. **No experimental numbers are recorded; no conclusion is established.** Its output is not production spans or production token IDs.
- No production tokenizer, runtime, configuration, workflow, or Ollama settings were changed. `config/llm.json` was verified at this HEAD and remains `enabled: false`. The prompt-counter +2/+7 issue remains open pending the user's local experiment.
- The DCO trailer for COMMIT 1 was added through a GitHub API web-operation, not a local `git commit -s`.


### 2026-12-23 — Lab-only whole-fragment lookup experiment: corrective publication checkpoint (COMMIT 1 → corrective → manifest)

- **Initial COMMIT 1:** `f541826191addfa20c7fe653a42c4b34b1058ed5`; published directly to `main`. It added the Lab-only whole-fragment lookup experiment and recorded the previously user-measured negative merge-priority result. GitHub Actions **Tests #789**, Run ID **`51394142898`**, exact HEAD `f541826191addfa20c7fe653a42c4b34b1058ed5` — **success**: Windows **700/700**, 0 failures, 0 skipped; Ubuntu **700/700**, 0 failures, 0 skipped; original Tekken token-ID parity **343/343** on both platforms. Windows storage replacement passed; Ubuntu skipped the Windows-only check.
- **Corrective COMMIT 3:** `32936efc9e362d6b3debc14ed675fb41c5cfd12c`, parent `f541826191addfa20c7fe653a42c4b34b1058ed5`. Exactly three files changed: the Lab experiment script and paired RU/EN changelogs. Only escaped newline string literals were corrected; the long System and multiline User fixture strings were checked against `diagnose_prompt_parity.py`, and first-line extraction now splits on LF. Experiment logic, modes, merge-index priority, counts, and production code were not changed.
- Exact CI for corrective COMMIT 3: GitHub Actions **Tests #790**, real Run ID **`51395377155`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51395377155), exact HEAD `32936efc9e362d6b3debc14ed675fb41c5cfd12c` — **success**. Windows: **700/700**, 0 failures, 0 skipped; token-ID parity **343/343**; Windows storage replacement passed. Ubuntu: **700/700**, 0 failures, 0 skipped; token-ID parity **343/343**; Windows-only storage check skipped. The native compatibility-regex diagnostic is informational and configured with `continue-on-error: true`.
- The planned two-commit sequence was extended to three commits: initial publication `f541826`, corrective script-literal fix `32936ef`, then this manifest-only checkpoint. This deviation is also recorded in the RU/EN changelogs. No history rewrite or force-push occurred.
- The earlier user-run BPE priority experiment remains recorded as a bounded negative result: delta 0 on all five tested Lab fragments; the merge-priority source alone did not explain the discrepancy on those fragments. The whole-fragment lookup experiment script is now corrected but remains **pending the user's local run**. No numeric results for that experiment have been recorded; CI does not execute it. No cause is claimed as proven.
- No production tokenizer, runtime, tests, workflow, configuration, or Ollama settings were changed. `config/llm.json` remains `enabled: false`.
- DCO trailers for the initial publication, corrective COMMIT 3, and this manifest commit are added through GitHub API web-operations, not local `git commit -s` operations and not cryptographic commit signatures.


### 2026-12-23 — checkpoint manifest language-dominance correction (COMMIT 5 → COMMIT 6)

- **Corrective COMMIT 5:** `5e450eba9db4b090b89fe6677cac8bf4cd0cc87f`, published directly to `main`. Only the Russian checkpoint manifest and paired changelogs were changed. Russian prose was adjusted to satisfy Cyrillic-dominance validation; technical content, numbers, hashes, commit lists, CI results, and conclusions were not changed.
- Exact CI for COMMIT 5: GitHub Actions **Tests #792**, real Run ID **`51396988789`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51396988789), exact HEAD `5e450eba9db4b090b89fe6677cac8bf4cd0cc87f` — **success**.
- Windows / Node.js 22: **700/700 tests, 0 failures, 0 skipped**; Tekken token-ID parity **343/343**; Windows target-volume storage replacement passed.
- Ubuntu / Node.js 22: **700/700 tests, 0 failures, 0 skipped**; Tekken token-ID parity **343/343**; Windows-only storage replacement was skipped as platform-specific.
- The native compatibility-regex diagnostic returned exit code 1 on both platforms. Its step is configured with `continue-on-error: true`; this is informational, and both jobs and the complete workflow succeeded.
- Language-dominance validation now passes: the RU manifest has more Cyrillic than Latin letters; the EN manifest was unchanged and passes Latin-dominance validation.
- **COMMIT 6 (this commit):** only the paired RU/EN checkpoint manifests are changed to record COMMIT 5, its exact CI run, and both platform results. This is the manifest update following the language-dominance correction.
- The Lab-only whole-fragment lookup experiment remains **pending the user's local run**. No numeric results are recorded; CI does not execute it. The cause of the production prompt-counter +2/+7 discrepancy remains unproven.
- No production tokenizer, runtime, tests, workflow, or configuration were changed. `config/llm.json` remains `enabled: false`.
- DCO trailers for COMMIT 5 and COMMIT 6 were added through GitHub API web-operations, not local `git commit -s` commands.


## 2026-12-23 — pre-tokenization comparison Lab checkpoint (COMMIT 1)

- **COMMIT 1:** `2dd86e0cccdf4fb96ff0e9db18f3406cdff43e3f`, published directly to `main`. Exactly five files changed: the new Lab script `Tokenizer_Lab/experiment_pretokenization_compare.cjs`, paired RU/EN calibration logs, and paired RU/EN changelogs.
- Recorded the user's negative whole-fragment lookup result: delta 0 on all five fragments (188/188, 10/10, 13/13, 94/94, 162/162). The earlier merge-priority experiment also measured delta 0 on the same five fragments. Under the conditions tested, these two factors do not explain the observations as standalone causes; this is not a universal conclusion for all inputs.
- Production exports were inspected: `splitPreservingMatches` and `splitGpt2Custom` return arrays of pieces, but there is no public full-pipeline spans method. The new mode uses the actual exported helpers with regex stages checked against private source literals; this is helper composition, not a call to a public full-pipeline spans API. All BPE counts for these spans are performed by Lab.
- The new pre-tokenization experiment prints production `countText()`, production-helper composition + Lab BPE, and three Lab-only variants: original Tekken pattern without collapse, compatibility pattern without collapse, and compatibility pattern with category collapse. Each mode prints its count, span count, and delta against the production count. The script is pending local execution; no new experiment numbers are documented.
- Exact CI for COMMIT 1: GitHub Actions **Tests #794**, real Run ID **`51401360494`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51401360494), exact HEAD `2dd86e0cccdf4fb96ff0e9db18f3406cdff43e3f` — **success**.
- Windows / Node.js 22: **700/700 tests, 0 failures, 0 skipped**; token-ID parity **343/343**; Windows target-volume storage replacement passed.
- Ubuntu / Node.js 22: **700/700 tests, 0 failures, 0 skipped**; token-ID parity **343/343**; Windows-only storage replacement was skipped as platform-specific.
- The native compatibility-regex diagnostic reported **35 mismatches** on Windows and Ubuntu. Its step is informational and configured with `continue-on-error: true`; both jobs and the complete workflow succeeded. This is not a failure of the main CI.
- Pre-tokenization remains a candidate explanation for production delta +2/+7, not a proven cause. The experiment makes no Ollama request, performs no generation, and does not change `num_ctx`. Production code, tests, workflow, and configuration were not changed; `config/llm.json` remains `enabled: false`.
- **COMMIT 2 (this commit):** only the paired RU/EN checkpoint manifests are changed to record COMMIT 1, exact-head CI #794, and its results. The new experiment is still pending local execution; no experiment numbers have been recorded.
- DCO trailers for COMMIT 1 and COMMIT 2 were added through GitHub API web-operations, not local `git commit -s` commands.

## 2026-12-23 — measured pre-tokenization result and COMMIT 1 CI checkpoint

- **COMMIT 1:** `265c85c18f12223dcfd94cb26171a07e7b83ffa5` — documentation-only update to the four paired RU/EN calibration-log and changelog files. The measured pre-tokenization comparison was recorded: production `countText()` and exported production-helper composition + Lab BPE matched on five body fragments (191, 10, 14, 101, 164; delta 0); the three Lab variants returned 188, 10, 13, 94, 162 (delta −3, 0, −1, −7, −2).
- For these five fragments, pre-tokenization is confirmed as the cause of the body delta. Merge priority and whole-fragment lookup, both measured at delta 0, are excluded as standalone explanations under the tested conditions. The helper composition is not a public production spans API; Lab spans and counts are not production token IDs.
- The missing terminal LF in production prompt assembly remains a separate −1 factor on the full prompt. The 165/164 difference for the first line of long System is recorded as a possible chunk-boundary observation; the current run measured 164.
- Exact-head GitHub Actions **Tests #796**, real Run ID **`51404069812`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51404069812), tested COMMIT 1 HEAD `265c85c18f12223dcfd94cb26171a07e7b83ffa5` — **success**.
- Windows / Node.js 22: **700/700 tests, 0 failures, 0 skipped**; token-ID parity **343/343**; target-volume memory storage replacement check passed.
- Ubuntu / Node.js 22: **700/700 tests, 0 failures, 0 skipped**; token-ID parity **343/343**; the Windows-only storage replacement check was skipped as platform-specific.
- The native compatibility-regex diagnostic reported **35 mismatches** on each platform. This step is informational and configured with `continue-on-error: true`; both jobs and the workflow succeeded.
- The production tokenizer and prompt counter were not changed. No fix was applied; a fix is pending separate explicit agreement, and the production prompt counter remains open. `config/llm.json` remains `enabled: false`; Ollama settings and `num_ctx` were not changed.
- **COMMIT 2 (this commit):** only the paired RU/EN checkpoint manifests are changed to record COMMIT 1 and its exact CI #796 / Run ID / results.
- The DCO trailer was added through a GitHub API web-operation, not a local `git commit -s` command.


## 2026-12-23 — measured span diff: pre-tokenization difference localized (COMMIT 1 checkpoint)

- **COMMIT 1:** `6918f3c6381814f9461336fed6aef9950491999f`, published directly to `main`. Only the paired RU/EN calibration logs and changelogs were updated.
- Recorded local span diff: full long System — production-helper composition **109**, Lab **106**, first diff **1**; full multiline System — **9/8**, first diff **1**; first line of long System — **92/90**, first diff **1**; full multiline User — **61/58**, first diff **9**; full long User — **6/6**, identical sequences.
- The concrete segmentation rule is localized: production-side composition splits space + em dash (`" —"`) into `" "` and `"—"`, and period + LF (`".\\n"`) into `"."` and `"\\n"`. The Lab compatibility pattern with category collapse keeps both pairs together. On the measured fragments, this explains the body count differences of **+3** for long System and **+7** for multiline User.
- The methodological limitation remains explicit: production-side spans are a composition of exported production helpers and source-verified private regex stages, not a public full-production-pipeline API. Lab spans are not production spans or production token IDs. The earlier **165/164** observation for the first line of long System does not change the conclusion.
- Exact-head CI for COMMIT 1: GitHub Actions **Tests #800**, real Run ID **`51409349744`**, exact HEAD `6918f3c6381814f9461336fed6aef9950491999f` — **success**.
- Windows / Node.js 22: **700/700 tests, 0 failures, 0 skipped**; original Tekken token-ID parity **343/343**; Windows target-volume storage replacement check passed.
- Ubuntu / Node.js 22: **700/700 tests, 0 failures, 0 skipped**; original Tekken token-ID parity **343/343**; Windows-only storage replacement check was skipped as platform-specific.
- The native compatibility-regex diagnostic reported **35 mismatches** on each platform. Its step is informational and configured with `continue-on-error: true`; both jobs and the complete workflow succeeded.
- **COMMIT 2 (this checkpoint):** only the paired RU/EN manifests are changed. The pre-tokenization rule difference is localized for the measured fragments; no fix was applied, and a fix is pending a separate explicit agreement. The production prompt counter remains open.
- No production tokenizer, prompt counter, runtime, tests, workflow, or configuration was changed. `config/llm.json` remains `enabled: false`; Ollama settings and `num_ctx` were not changed.
- DCO trailers for COMMIT 1 and COMMIT 2 were added through GitHub API web-operations, not local `git commit -s` commands.


## 2026-12-24 — production tokenizer pre-tokenization and terminal-LF fix (COMMIT 1)

- **COMMIT 1:** \`94a2168fa1d8af79a1caf66b7539b80769804725\`, published directly to \`main\`. Exactly six files changed: the production tokenizer, its production tests, paired RU/EN calibration logs, and paired RU/EN changelogs.
- Production \`countText()\` now uses the pinned llama.cpp b10242 Tekken compatibility pattern with category collapse. The exported \`splitPreservingMatches()\` and \`splitGpt2Custom()\` helpers remain exported but are no longer the production counting pipeline. Explicit-System prompt assembly adds the single terminal LF emitted by the Ollama template. The no-System fallback remains fail-closed.
- Regression tests assert equality with Lab \`countText()\` for \`" —"\` and \`".\\n"\`, and exact production prompt counts **29**, **25**, **204**, and **113** for the four pinned fixtures. Both new regression tests passed.
- Exact-head GitHub Actions **Tests #802**, real Run ID **\`51488412521\`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51488412521), tested exact COMMIT 1 HEAD \`94a2168fa1d8af79a1caf66b7539b80769804725\` — **success**.
- Windows / Node.js 22: **702/702 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**; Windows target-volume storage replacement passed.
- Ubuntu / Node.js 22: **702/702 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**; Windows-only target-volume storage replacement was skipped as platform-specific.
- The native compatibility-regex diagnostic reported **35 mismatches** on each platform and exited with code 1. Its workflow step is configured with \`continue-on-error: true\`; this is informational and did not fail either job or the workflow.
- Local \`npm ci\` / \`npm test\` were not run from the GitHub API web operation. GitHub Actions installed dependencies and executed the full suite on both platforms. This is CI evidence, not a local workstation run.
- Lab's 343/343 result remains the Lab encoder's token-ID parity, not a claim that production exposes matching token IDs. Production BPE vocabulary-rank priority and whole-fragment lookup were unchanged; the bounded prompt-count result does not establish universal parity.
- \`config/llm.json\` remains \`enabled: false\`. No \`Tokenizer_Lab/*\`, workflow, Ollama settings, or \`num_ctx\` values were changed.
- The DCO trailer for COMMIT 1 was added through a GitHub API web operation, not a local \`git commit -s\` command.

### 2026-12-24 — Stage 4 hardening closed in the agreed scope (COMMIT 1)

- Stage 4 hardening is closed in the agreed scope: the trust-boundary decision and entry-point inventory are recorded; eight bypass regression tests are covered; CLI/TUI approval UX includes a numbered list, short index alias, full UUID, and fail-closed handling; the human-set read-only approval policy is disabled by default, limited to a closed allowlist, audits policy-approved decisions, and enforces an eight-round limit.
- Deferred and not claimed as implemented: GUI window confirmation (TUI exists; GUI depends on a future GUI component); OS-level authentication (deferred until remote/multi-user scenarios); secret vault (deferred until remote-provider credentials/secrets exist); plugin/service authentication (deferred until those entry points exist).
- The actor label is a structural audit/routing label, not authentication. A future GUI will use the same trust model as the CLI: structural actor label plus explicit confirmation through the approval gate.
- Documentation only. Production code, tests, configuration, and workflows were not changed. `config/llm.json` remains `enabled: false`; `approvalPolicy.readOnlyAutoApprove` remains `enabled: false`, `actions: []`.
- Stage 5 remains deferred; implementation may be considered only as a separate, explicitly agreed step. Stage 6/7 statuses were not changed. Lab token-ID parity 343/343 does not prove production token-ID parity; production token-ID parity is not proven. Universal prompt parity is not claimed.

### 2026-12-24 — Stage 4 agreed-scope closure CI checkpoint (COMMIT 2)

- **COMMIT 1:** `0155c981eaa15c6daa76597c5c51c439a2155a5b`, pushed directly to `main`; changed the roadmap, paired checkpoint manifests, and paired changelogs. **COMMIT 2 (this entry):** changed only the two checkpoint manifests.
- GitHub Actions **Tests #839**, real Run ID **`51571209513`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51571209513), verified the exact COMMIT 1 HEAD — **success**.
- Windows / Node.js 22: **717/717 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**, 0 mismatches; Windows target-volume storage replacement passed.
- Ubuntu / Node.js 22: **717/717 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**, 0 mismatches. The target-volume storage replacement check was skipped as Windows-specific.
- Additional informational C++ `std::regex` diagnostic on both platforms: **308 exact cases, 35 mismatches**. The step uses `continue-on-error: true` and does not affect CI success; this is not production token-ID parity.
- Stage 4 hardening is closed in the agreed scope. Deferred and not claimed as implemented: GUI window confirmation (TUI implemented; GUI depends on a future component); OS-level authentication (remote/multi-user scenarios); secret vault (until remote-provider credentials/secrets); plugin/service authentication (until those entry points exist). The actor label is not authentication.
- Documentation only; production code, tests, configuration, and workflows were not changed. `config/llm.json` remains `enabled: false`; `approvalPolicy.readOnlyAutoApprove` remains `enabled: false`, `actions: []`. Stage 5 remains deferred; Stage 6/7 statuses were not changed.
- Production token-ID parity is not proven; Lab 343/343 does not prove production token-ID parity. Universal prompt parity is not claimed.
- DCO trailers for COMMIT 1 and COMMIT 2 were added through GitHub API web operations, not local `git commit -s` commands.


### 2026-12-24 — Stage 5 substep 1 Plan representation CI checkpoint

- Verified exact implementation HEAD: `0d62e59becd4175181809bcf90855f720b53415f` (data-only Plan representation, tests, and bilingual documentation).
- GitHub Actions **Tests #842**, Run ID **`51573211935`**, [result](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51573211935) — **success**, both jobs completed successfully.
- Windows / Node.js 22: **731/731 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**, 0 mismatches; Windows storage replacement check passed.
- Ubuntu / Node.js 22: **731/731 tests, 0 failures, 0 skipped**; Lab token-ID parity **343/343**, 0 mismatches. The Windows-specific storage replacement check was skipped.
- Informational C++ `std::regex` diagnostic on both platforms: **308 exact cases, 35 mismatches**; the step uses `continue-on-error: true`, does not affect CI success, and is not production token-ID parity.
- Substep 1 is implemented and verified: immutable data-only model, dependency-graph validation, initial statuses, topological order, and unit tests. Execution, preview, approval integration, persistence, and resource scheduling were not added. Stage 5 remains incomplete; Stage 6/7 are unchanged.
- The DCO trailer was added through a GitHub API web operation, not a local `git commit -s` command.


### 2026-12-24 — Stage 5 substep 2 implementation checkpoint

- Added an immutable data-only dry-run preview API and deterministic text formatter in `src/planner/plan-preview.js`.
- Preview displays dependency order, statuses, proposal action/arguments, and explicitly undeclared side-effect/data/limit/cost metadata.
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

- Re-inspected the actual ActionRegistry, LLMToolApprovalGate, CLI approval bridge, and confirm/reject command contracts.
- Fixed the rule: exactly one proposal and one explicit CLI confirmation per step; the next step is created only after the previous action succeeds; rejection/expiry/audit/permission/action failure stops the plan with an explicit partial result.
- The executor must not call action handlers directly or bypass schema, permission, audit, or the approval gate. No parallelism, retries, consequential-action replay, or automatic memory writes.
- The current ActionRegistry does not pass AbortSignal to handlers. A Promise.race/timer does not stop a handler or guarantee that side effects cease.
- Cancellation in the current safe scope is limited to pending approval and step boundaries. In-flight cancellation requires explicit AbortSignal propagation and cooperative handler support/tests. Hard cancellation of arbitrary JavaScript handlers is not claimed.
- Planned pre-execution limits: step/proposal count, serialized argument/result sizes, and an overall deadline; reaching a limit prevents creation of further steps. No hard CPU/memory budget is claimed for arbitrary handlers.
- This is a documentation-only threat-review refinement. The executor, runtime wiring, CLI plan commands, and AbortSignal propagation are not implemented; CI for these substeps has not run. Stage 5 remains incomplete; Stage 4/6/7 are unchanged.


### 2026-12-24 — Stage 5 implementation checkpoint

### Stage 5 — substeps 3/4 implementation and CI checkpoint (2026-12-24)

- Added host-owned `src/planner/plan-executor.js`: strictly sequential execution, one proposal per step, and separate confirmation through the existing CLI approval bridge; the next step is created only after a successful result.
- The CLI approval bridge publishes explicit approve/reject outcomes and supports audited cancellation of a pending proposal. The gate retains normal schema, permission, audit, and actor checks; the executor never calls handlers directly or uses policy approval to bypass the CLI.
- Added CLI commands `план просмотр`, `план выполнить`, `план статус`, and `план отменить`. The full dry-run preview is shown before the user can confirm the first step.
- Fail-closed stop on rejection, expiry, audit failure, permission denial, or action failure; partial outcomes use `partially_completed`. No parallelism, retries, consequential-action replay, or automatic memory writes.
- Limits: maximum 32 steps, 50,000 serialized plan characters, 16,000 characters for one action's arguments and one retained step result; the default 5-minute deadline is checked at step boundaries, while pending approval uses the gate TTL. In-flight handler cancellation is not claimed: ActionRegistry has no AbortSignal support; no hard CPU/memory budget is claimed.
- Added tests for bridge notifications, audited cancellation, sequencing, rejection, expiry, audit/permission/action failure, partial completion, deadline, argument/result limits, and CLI preview/execute.
- GitHub Actions [Tests #894](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51581515301), Run ID `51581515301`, exact code/test HEAD `23f0efd6ad98a23fe22d4696c088014224a34fdc`: Windows **757/757**, Ubuntu **757/757**, 0 failures, 0 skipped; token-ID parity 343/343 on both OSes.
- Stage 5 is complete within the agreed initial scope. Stage 4, Stage 6, and Stage 7 are unchanged.
