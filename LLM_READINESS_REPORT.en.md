# Kapuna_Core LLM Readiness Report

[🇬🇧 English](LLM_READINESS_REPORT.en.md) | [🇷🇺 Русский](LLM_READINESS_REPORT.md)

Checkpoint date: 2026-12-20  
Status: **the LLM Ready infrastructure milestone has been reached; no real provider is connected, and activation requires a separate decision and remaining safety reviews.**

## Verified environment

- Node.js 22.16.0
- npm 10.9.2
- The full local Windows run on the current tree passed **569/569**, with 0 failures and 0 skipped (user-provided PowerShell/Node.js test-runner output). `npm ci` completed successfully and installed 2 packages from the lockfile. An independent run of the same prepared archive in the Linux environment also passed **569/569**. GitHub Actions [#50645138427](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/50645138427) for commit `469027f` passed 569/569 on Ubuntu and 569/569 on Windows; this result applies to that exact commit.
- Test count is not code coverage.
- Original archives and user memory files were not modified.

## Implemented

- Provider-independent request/response contract.
- Private provider registry and capability declarations.
- Local Mock adapter; it does not call external services.
- Strict configuration, request, and response validation.
- Input/output size limits, timeout, and AbortSignal cancellation.
- Normalized error categories.
- Tool calls are returned only as untrusted proposals; LLMClient does not execute them.
- `LLMToolProposalValidator` checks proposals against the request allowlist and ActionRegistry schemas.
- `LLMToolApprovalGate` manages short-lived pending proposals, explicit trusted-host approval, synchronous audit before execution, one-time execution, expiry, replay protection, and permission rechecking through ActionRegistry.
- LLM is disabled by default. Mock, Ollama, and OpenAI-compatible adapters are registered, but network providers remain disabled in the default configuration and have no selected model.
- Provider identifiers `__proto__`, `prototype`, and `constructor` are rejected.
- `LLMConversationSession` provides the first text-only dialogue: in-memory history, fixed system instruction, bounded history, serialized sends, no declared tools, and rejection of tool-call responses.
- CLI `диалог <message>` uses only this safe session; `диалог очистить` clears history. With `enabled: false`, no provider is called.
- The first integration dialogue was tested with the local Mock provider; no real model or network was used.
- `MemoryRecallEngine` provides read-only lexical recall over confirmed and unverified records; rejected records are excluded, matches are explained, and no embeddings or network are used.
- A separate `WorkingMemoryStore` stores short-term tasks, promises, reminders, and context with expiry, status, hash-chain history, before/after state, and multi-process protection. The model cannot directly create, edit, or close records; only the read-only `working-memory.list` tool is exposed.
- The `memory.recall` action requires `memory.read`.
- `LLMToolRequestOrchestrator` builds a fixed read-only allowlist from ActionRegistry and reuses the same immutable declarations for the request and response validation. Callers cannot supply their own tools or replace the system instruction.
- CLI `инструменты <message>` stages model calls as proposals. Write/delete actions are not declared to the model. Execution requires the one-time CLI approval path.
- `config/llm.mock.json` and `npm run start:mock` provide an explicit local Mock profile. Ordinary `npm start` keeps `enabled: false`.
- A full Mock CLI smoke test verified core startup, storage, permissions, CLI, and a Mock request. A default-path initialization bug was fixed and covered by a regression test.
- No new npm dependencies or package-lock changes were required.

## Remaining blockers before a real provider

1. The initial actor-context review is complete: CLI assigns `user`, model arguments cannot replace the actor, and `assistant`/`system` are rejected. Final authentication remains the responsibility of the trusted host/composition root; a string label is not cryptographic proof.
2. The CLI approval bridge and trusted tool-request orchestration are implemented. GUI confirmation and accessible interactive dialogs remain future work.
3. The full suite passed locally on Windows and Linux (569/569 in each environment); tests include temporary-write failures, rename failures, cleanup after lock-metadata creation failure, and process concurrency. This does not replace verification on every target filesystem.
4. GitHub Actions for commit `469027f` passed 569/569 on Ubuntu and Windows. Later documentation commits require a separate CI run on their exact commit.
5. Complete the trusted-host authentication review and define an accessible approval interface before expanding beyond the CLI bridge.
6. Define backup, recovery, and user-data migration procedures.
7. Select a first real provider only through a separate decision, including secret storage and network-access policy.

## Tool proposal validation and approval

`LLMToolProposalValidator` receives tool calls and an allowlist created by trusted code from the original request. It checks call IDs and names, duplicates, allowlist membership, and argument validity through `ActionRegistry.validate()`. It returns frozen proposals marked `requiresApproval: true`.

`LLMToolApprovalGate` stores pending proposals in memory with a TTL. It requires `approve(proposalId)` through a trusted `approvalAuthorizer`, writes a synchronous audit event before execution, assigns `actor: "user"` only inside trusted code, and passes the action to ActionRegistry for another schema and permission check. Caller-selected `assistant` and `system` actors are rejected. Concurrent and replayed approvals are rejected. Audit failure blocks execution. Pending proposals are not persisted and disappear on restart. The gate holds at most 128 pending proposals and 10,000 unique proposal IDs during its lifetime.

The gate is connected to the CLI through `src/llm/cli-approval-bridge.js`. `предложения` displays the exact action, arguments, permission, and expiry. `подтвердить ID` creates a one-time internal permit for that ID; `отклонить ID` rejects it without execution. The gate and callback are not exposed to the model or provider adapters. CLI confirmation is an explicit user action, not OS-level cryptographic authentication.

## Multi-process MemoryStore protection

Two processes with a stale snapshot can no longer silently overwrite each other's changes. Writes use an exclusive lock file and SHA-256 revision comparison. A second writer receives `MEMORY_CONFLICT`; there is no automatic merge. A lock left after a crash is not removed automatically. A dedicated two-process Node.js test covers this behaviour.

## Intentionally not implemented

- Real LLM SDKs, HTTP clients, API keys, or external calls.
- Automatic execution of tool calls.
- Automatic request retries.
- Streaming, vision, and embeddings.
- Automatic LLM consolidation of long-term memory; a future implementation must use a proposal/diff with owner approval and rollback.
- Multi-task planner and multi-agent orchestration.

## Additional security review

Historical test checkpoints: provider-configuration validation — 9/9; memory writer protection, tool proposal validation, and approval gate — 470/470; text-only session, MemoryRecallEngine, trusted tool orchestration, and WorkingMemoryStore — 519/519; documentation guard — 520/520; subsequent changes brought the current suite to **569/569**. The current result is locally verified on Windows and Linux; GitHub Actions for commit `469027f` confirmed 569/569 on Ubuntu and Windows; later documentation changes require their own CI run.

Provider adapters receive only a frozen normalized request and an internal AbortSignal.

## Conclusion

Kapuna_Core has a provider-independent LLM boundary v1, a text-only Mock session, registered Mock/Ollama/OpenAI-compatible adapters, read-only memory recall, and a trusted tool-proposal path with a fixed allowlist. The full local suite passed 569/569 on Windows and Linux. This **does not authorize connecting a real provider or automatically executing actions**: trusted-host authentication review, further approval-interface work, and a separate first-provider decision remain outstanding. No real provider or API credentials are connected.

## Public source-tree cleanup

The historical source-tree cleanup removed diagnostic `test-actual-text.js`, which Node.js auto-discovered as a test file despite containing no assertions. This did not remove a functional test. Subsequent tests and fixes expanded the suite to 569 functional tests.
