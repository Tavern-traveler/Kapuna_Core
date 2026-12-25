# Tool Calling Integration

## 2026-12-25 — proposal lifetime clarification

Pending tool-call batches and proposals are held only in process memory, have a **60-second TTL**, and are lost when the process restarts. A proposal must be explicitly resolved before expiry; after expiry it cannot be used to execute an action. This adds the lifetime detail already recorded in the Russian reference above and does not change runtime behaviour.


### What is connected

- Ollama `/api/chat` and OpenAI-compatible `/v1/chat/completions` translate the shared tool catalog into each API's native format.
- Model `tool_calls` are normalized to a common structure. If Ollama omits a call ID, the adapter creates a local ID for shared-boundary sequence validation. Tool results are mapped to Ollama native `tool_name`; the shared `toolCallId` is validated by LLMClient because Ollama correlates native results by tool name.
- `LLMClient` validates call structure, arguments, IDs within pending sequences, and the relationship between each tool result and its originating call.
- After every proposal in a batch is approved or rejected, results return to the model as assistant tool calls followed by tool-result messages. The model can finish its answer or propose another batch.
- Providers receive no internal services and never execute actions themselves.

### Allowed actions

The model receives a restricted allowlist:

- Reads: `memory.recall`, `memory.search`, `memory.list`, `memory.get`, `knowledge.context`, `working-memory.list`.
- Narrow add proposals: `memory.add`, `working-memory.add`.

Every call, including reads, becomes a proposal and requires explicit CLI approval. Add operations require `memory.write`; new long-term entries default to `unverified`. Update, confidence confirmation/rejection, deletion, linking, and cancellation are not advertised. Read results are then sent to the same configured provider in the next model request; with a remote provider, memory content leaves the device. Use local Ollama for private memory unless the remote service's terms and data policy have been reviewed.

### Commands

- `статус` reports whether LLM is enabled, the configured provider/model, adapter registration, and adapter-level tool-calling capability. This trusted metadata is also included in model requests; developer and architecture are marked unknown unless separately configured. It does not probe the network or verify the selected model's actual tool support.
- `диалог <message>` is ordinary text dialogue with context supplied by trusted read actions; the model does not call tools in this mode.
- `инструменты <message>` allows the model to propose tool calls.
- `предложения` displays IDs, actions, arguments, permissions, and expiry.
- `подтвердить ID` executes exactly one proposal after explicit CLI approval. Once every proposal in the batch is resolved, Karina receives the results and continues the answer.
- `отклонить ID` performs no action; the rejection is returned to the model for a correct follow-up.

If the model returns no tool call, this does **not** mean memory was read. The CLI explicitly reports that no tool-based read occurred in that request.

### Limitations

- Adapter capability and model capability are different. Ollama/OpenAI-compatible can transport tool calls, but the selected model or server may not support them. Explicit API rejection maps to `LLM_CAPABILITY_UNSUPPORTED`; if a model simply ignores tools, no calls are returned.
- `статус` is configuration status, not a live health check. Actual compatibility requires a real request.
- Pending batches and results are process-memory only, expire after 60 seconds, and are lost on restart.
- Tool results are capped at 12,000 combined characters per batch and sent back to the same provider; a remote endpoint receives the retrieved record content. An oversized result is replaced with a safe limit message; narrow the query.
- Every new proposal requires separate approval. The model cannot approve, reject, or repeat an action by itself.
- Streaming and embeddings are outside this stage. Vision is implemented as a separate subsystem; its capabilities should not be conflated with direct image input through the text-based tool-calling interface.

### Verification

The last completed exact-head CI before this documentation-only follow-up was [Tests #424](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51110069418) on main commit `922b9caad7090689affc649bf0f3e1d0438c8ff3`: 657/657 on Windows and Ubuntu, 0 failures and 0 skips. The runtime/source/test baseline remains `ff718147f4c3ed909dc1562c19133a7e0d12c94c`.

Последний завершённый CI точного HEAD перед этим документационным обновлением — [Tests #424](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51110069418) для коммита main `922b9caad7090689affc649bf0f3e1d0438c8ff3`: 657/657 на Windows и Ubuntu, 0 ошибок и 0 пропусков. База runtime/исходников/тестов остаётся `ff718147f4c3ed909dc1562c19133a7e0d12c94c`.

The verified runtime/source/test baseline `ff718147f4c3ed909dc1562c19133a7e0d12c94c` passed GitHub Actions [Tests #421](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51108178925) with **657/657 tests on Windows and 657/657 on Ubuntu**, 0 failures and 0 skipped tests; subsequent main changes in this reconciliation are documentation-only. Tests cover both transport formats, tool-call normalization, follow-up after approval/rejection, multiple calls per batch, permitted MemoryStore access, and prevention of automatic execution.

The user directly tested Ministral 3:3B through Ollama, including a structured tool call and a complete manual round trip. This is not a live test of the adapter inside Kapuna_Core. The verified runtime/source/test baseline `ff718147f4c3ed909dc1562c19133a7e0d12c94c` passed GitHub Actions [Tests #421](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51108178925) with 657/657 on Windows and Ubuntu; subsequent main changes in this reconciliation are documentation-only; a live model call through the application remains a separate gate.
