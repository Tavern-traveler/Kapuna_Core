# Adding LLM providers

[🇬🇧 English](En_LLM_PROVIDER_GUIDE.md) | [🇷🇺 Русский](../Ru/Ru_LLM_PROVIDER_GUIDE.md)

## Principle

Kapuna_Core is not tied to a specific model or model family. The core calls the common `LLMClient`; an adapter translates that contract to a provider protocol and normalizes its response. A model cannot choose its provider, change its endpoint, or supply credentials.

## Built-in adapters

- `mock` — deterministic test adapter with no network access.
- `ollama` — local `/api/chat`; any installed compatible text model by its exact tag; loopback HTTP only.
- `openai-compatible` — `/v1/chat/completions`; compatible local servers and HTTPS APIs; remote HTTP is rejected, and credentials are read from an environment variable named by `apiKeyEnv`.

See [LLM_PROVIDER_MATRIX_RU_EN.md](En_LLM_PROVIDER_MATRIX.md) for the model/provider matrix, endpoints, limitations, and examples.

## Adapter contract

```js
{
  capabilities: { chat: true, toolCalling: false },
  async complete(request, { signal }) {
    return {
      content: 'Normalized response text',
      toolCalls: [],
      finishReason: 'stop',
      usage: { inputTokens: 0, outputTokens: 0 },
      model: 'provider-model-id'
    };
  }
}
```

An adapter must validate and normalize responses, bound transport reads, honor `AbortSignal`, avoid logging request/response bodies, and map errors to `LLMProviderError`. Unsupported capabilities must remain disabled and be covered by tests.

## Adding another protocol

1. Add an adapter under `src/llm/providers/`.
2. Declare only capabilities that are actually implemented.
3. Validate URLs, TLS, redirects, authentication, and secret-safe error handling.
4. Register the adapter in the trusted composition root in `src/index.js`.
5. Add strict configuration that defaults to `enabled: false`.
6. Test success, malformed/oversized responses, cancellation, timeout, auth/rate/context errors, and unsupported features.
7. Update RU/EN `_info.md`, provider guides, and the repository file index.

Native Anthropic or Gemini APIs require dedicated adapters. Similar message shapes do not make different provider APIs fully interchangeable.

## Security boundaries

- Network adapters receive no `MemoryStore`, `ActionRegistry`, or `PermissionManager` references.
- Tool calling is disabled in the current network adapters.
- Model output remains untrusted; tool proposals are never executed automatically.
- Provider configuration and selection belong to trusted host code.
- All real providers remain disabled in `config/llm.json`; adapter registration performs no network request.
