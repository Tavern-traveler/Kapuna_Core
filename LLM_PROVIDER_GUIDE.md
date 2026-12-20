# LLM Provider Guide

## Current state

Kapuna_Core now has a provider-independent LLM boundary, but **no real network provider is implemented or connected**.

The default `config/llm.json` is intentionally safe:

- `enabled` is `false`.
- Only the local `mock` adapter is registered.
- No API keys or secrets are stored in the file.
- The mock adapter is available for tests, not invoked by normal application startup.

## Main components

- `src/llm/provider-registry.js` — private provider registry and capability declarations.
- `src/llm/llm-client.js` — request validation, provider selection, timeout, cancellation, response validation and normalized errors.
- `src/llm/provider-error.js` — typed provider errors.
- `src/llm/tool-proposal-validator.js` — validates model tool proposals against the trusted request allowlist and ActionRegistry input schemas without executing them.
- `src/llm/tool-approval-gate.js` — stores short-lived proposals, requires explicit host-side approval, audits the approval, and executes once through ActionRegistry with a trusted actor.
- `src/llm/providers/mock-provider.js` — deterministic local adapter.
- `src/config/llm-config.js` — strict configuration loader.
- `config/llm.json` — safe default configuration.

## Provider contract

A provider adapter must expose:

```js
{
    capabilities: {
        chat: true,
        toolCalling: false
    },

    async complete(request, { signal }) {
        return {
            content: "Normalized response text",
            toolCalls: [],
            finishReason: "stop",
            usage: {
                inputTokens: 0,
                outputTokens: 0
            },
            model: "provider-model-id"
        };
    }
}
```

The adapter owns provider-specific HTTP requests, SDKs, authentication, and response parsing. It must translate provider errors into `LLMProviderError` categories and respect the supplied `AbortSignal`.

The v1 chat contract currently supports only `chat` and optional `toolCalling` capabilities. Streaming, vision and embeddings are deliberately not advertised as supported; embeddings will require a separate interface rather than being mixed into chat completion.

## Request format

```js
{
    messages: [
        { role: "system", content: "..." },
        { role: "user", content: "..." }
    ],
    tools: [],
    model: null,
    temperature: null,
    maxTokens: null
}
```

Allowed roles: `system`, `user`, `assistant`, `tool`.

Tool definitions use `{ name, description, inputSchema }`. Tool names must be unique.

## Response format

The client normalizes responses to:

```js
{
    provider: "mock",
    model: "mock-model",
    content: "Response text",
    toolCalls: [],
    finishReason: "stop",
    usage: {
        inputTokens: 0,
        outputTokens: 0
    }
}
```

A tool call is only a **proposal returned by the model**. It is not executed by `LLMClient`. The client rejects calls to tools that were not declared in the request. `LLMToolProposalValidator` validates a proposal against the same trusted request allowlist and the registered action input schema. It returns immutable proposals marked `requiresApproval: true`; it does not grant permissions or execute anything. `LLMToolApprovalGate` stages these proposals with a short expiry. The integrated CLI bridge requires an explicit `подтвердить ID` command, records a synchronous approval audit event, and executes the action once through `ActionRegistry` with `actor: "user"`. ActionRegistry validates the arguments and checks permission again at execution time. The gate and bridge are not exposed to model code or provider adapters.

## Registering an adapter

1. Implement the provider contract in a new file under `src/llm/providers/`.
2. Declare capabilities accurately.
3. Normalize the provider's response and error formats.
4. Register the adapter in the trusted application composition root.
5. Add its name to `config/llm.json` with `enabled: false` until deliberately configured.
6. Keep credentials outside JSON configuration (for example, in environment variables or a future secret store).
7. Add tests for normal responses, malformed responses, timeout, cancellation, provider errors, and unsupported capabilities.

Provider selection is a trusted host-level decision, not a model-generated field. The model cannot select a provider through message content or tool arguments. Provider selection is explicit:

```js
const result = await components.llmClient.complete(
    { messages: [{ role: "user", content: "Hello" }] },
    { provider: "mock" }
);
```

The selected provider must exist in both the trusted configuration and the registry.

## Trusted tool approval flow

`initializeComponents()` creates the validator, approval gate, and private CLI bridge. None of these objects, including the proposal-staging method, is exposed through the returned component object. Staging is intentionally disabled at this boundary until a trusted request orchestrator can bind model-produced tool calls to the exact tool declarations in the originating outbound request. Provider adapters receive none of the approval objects.

The CLI provides three explicit commands:

- `предложения` — lists pending proposals with exact action names, arguments, required permission, and expiry.
- `подтвердить ID` — explicitly approves and executes exactly the proposal whose ID was shown.
- `отклонить ID` — rejects the proposal without executing it.

The bridge creates a private, one-use permit only while the human-entered `подтвердить ID` command is running. The gate's authorizer consumes that permit for the exact matching proposal ID. Direct calls to the gate without this CLI path are denied. A successful confirmation still passes through synchronous audit, ActionRegistry input validation, and permission checking. The gate assigns `actor: 'user'` internally.

Pending proposals are memory-only and expire (default 60 seconds, configurable from 1 second to 5 minutes). The gate holds at most 128 pending proposals and 10,000 unique proposal IDs during its lifetime. They are not restored after restart. Each proposal can be approved only once; concurrent/replayed approvals are rejected. The gate writes an audit event synchronously before execution. If that audit write fails, execution is blocked.

This CLI command is an explicit user action, not cryptographic proof of OS identity. Keep the bridge, command registry, ActionRegistry, and application orchestration inside the trusted host boundary. The GUI confirmation flow remains future work.

## Error behavior

The client returns the project's standard `success` / `failure` result shape. It distinguishes disabled integration, missing/disabled provider, unsupported capability, unavailable provider, authentication failure, rate limiting, timeout, cancellation, context overflow, invalid response, and unknown request failure.

Automatic retries are intentionally not implemented. Retrying a model request can incur cost or duplicate provider-side effects; a future retry policy must be explicit and must never replay an executed action.

## Security boundaries

- The LLM client has no reference to `MemoryStore`, `KnowledgeEngine`, `ActionRegistry`, or `PermissionManager`.
- Provider input is validated and frozen before being passed to an adapter.
- Provider output is validated before it leaves the LLM boundary.
- Tool calls remain untrusted data, even after structural validation.
- Proposal validation is not authorization: it does not grant permissions, create an approval, or execute an action.
- Pending approvals are in-memory only and are discarded on process restart; they are never restored as approved.
- Every model proposal requires explicit approval in v1; there is no automatic tool-execution policy.
- The client does not execute actions, write memory, change permissions, or alter application state.
- A future orchestrator must set `actor` from its trusted execution path; it must never copy an `actor` value from model arguments or provider output.
- Every tool call must pass ActionRegistry schema validation and PermissionManager checks. Destructive or sensitive actions need a separate confirmation policy; permission alone is not user confirmation.
- Request and response bodies are not written to logs by this layer.
- Real providers, API keys, streaming, vision, embeddings, and task planning remain out of scope until separate tests and decisions are complete.

## Первый безопасный диалог без инструментов

`initializeComponents()` предоставляет `llmConversationSession` — ограниченную текстовую сессию поверх `LLMClient`. Она хранит только успешные реплики текущего процесса в оперативной памяти, добавляет доверенную системную инструкцию, отклоняет параллельные отправки и не передаёт провайдеру список инструментов. Любой ответ с вызовами инструментов не превращается в действие. Ошибочные запросы и ответы не записываются в историю. История не является долговременной памятью и исчезает после очистки сессии или перезапуска приложения.

Для тестового диалога включите только `mock` в отдельной тестовой конфигурации и вызовите `components.llmConversationSession.send('Привет, Карина!')`. В штатной конфигурации `config/llm.json` интеграция остаётся выключенной (`enabled: false`). Реальный провайдер, сеть и API-ключи для этого сценария не требуются.


### CLI-проверка диалога

После включения только mock provider в отдельной тестовой конфигурации команда `диалог Привет, Карина!` отправляет текст в `llmConversationSession`. Команда `диалог очистить` очищает историю текущего процесса. При штатном `enabled: false` провайдер не вызывается, а команда возвращает понятное сообщение `LLM_DISABLED`. Команда не предоставляет модели инструменты и не открывает доступ к памяти или действиям.


## Ограниченный запрос с инструментами

Для первого безопасного сценария предусмотрена команда `инструменты <сообщение>`. Она использует `LLMToolRequestOrchestrator`, который самостоятельно добавляет системную инструкцию и объявляет только фиксированный набор read-only действий. Модель не получает инструменты записи или удаления. Один и тот же неизменяемый список объявлений используется при отправке запроса и проверке ответа. Возвращённые вызовы становятся предложениями; они не исполняются автоматически. Для просмотра и подтверждения используются `предложения`, `подтвердить ID` и `отклонить ID`.

По умолчанию `config/llm.json` оставляет LLM выключенной. Для локального ручного тестирования предусмотрен отдельный профиль `config/llm.mock.json`, запускаемый командой `npm run start:mock`. Он включает только встроенный Mock Provider и не использует сеть. Обычная команда `npm start` продолжает использовать отключённую конфигурацию. Реальный провайдер и сетевой адаптер в этом этапе не добавляются.
