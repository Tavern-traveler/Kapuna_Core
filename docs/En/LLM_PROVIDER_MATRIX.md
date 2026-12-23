# LLM Provider and Model Compatibility

### Principle

Kapuna_Core is not tied to Phi-4-mini, Gemma, Ministral, Llama, or any other model family. `LLMClient` uses a normalized chat contract; each network protocol is implemented by a separate adapter. Provider and model selection belong to trusted host configuration, never to model-generated message content or output.

### Adapters supported by this checkpoint

| Adapter | Protocol | Compatible models | Endpoint |
|---|---|---|---|
| `mock` | Internal test contract | Deterministic test responses | No network |
| `ollama` | Ollama `/api/chat` | Any installed Ollama model that supports text chat | Loopback HTTP (127.0.0.1 or ::1) only; defaults to `127.0.0.1:11434` |
| `openai-compatible` | `/v1/chat/completions` | Models and servers implementing this compatible text API | Loopback HTTP (127.0.0.1 or ::1) or HTTPS |

Ollama can select different local models by their exact tag from `ollama list` / `ollama ls`: Phi, Gemma, Ministral, Llama, and others. No Phi-specific model selection exists in the code. Model context, quality, languages, speed, and quantization remain properties of the model and its runtime configuration.

The OpenAI-compatible adapter can connect servers implementing the compatible endpoint, such as LM Studio, vLLM, llama.cpp server, LocalAI, Ollama's OpenAI-compatible API, and compatible hosted APIs. Compatibility must be checked for each server; a similar URL format does not guarantee identical support for every parameter.

Native APIs with a different protocol (for example, Anthropic Messages or the Google Gemini API) require a dedicated adapter. Adding one must not change `LLMClient`, the conversation session, or the core. Custom adapters can be registered through `LLMProviderRegistry` by trusted host code.

### Shared chat v1 limitations

- Ordinary text chat only; streaming, vision, images, and embeddings are outside the current contract.
- Tool calling is disabled in both network adapters. A model cannot directly execute actions.
- The model is selected in provider configuration; a model message or response cannot switch provider or model.
- Input, output, timeout, and output-token ceilings are enforced by `LLMClient`.
- Ollama is restricted to loopback HTTP (127.0.0.1 or ::1). OpenAI-compatible allows loopback HTTP (127.0.0.1 or ::1) or HTTPS; insecure remote HTTP is rejected.
- Secrets are not stored in JSON. OpenAI-compatible config contains only an environment-variable name in `apiKeyEnv`; the secret value is read from the environment at request time.
- Adapter registration makes no network requests. All real providers remain disabled in `config/llm.json`.

### Selecting any installed Ollama model

```json
{
  "enabled": false,
  "defaultProvider": "ollama",
  "timeoutMs": 120000,
  "maxInputChars": 6000,
  "maxOutputChars": 12000,
  "maxOutputTokens": 512,
  "providers": {
    "ollama": {
      "enabled": false,
      "model": "exact-tag-from-ollama-list",
      "baseUrl": "http://127.0.0.1:11434"
    }
  }
}
```

This is a configuration shape example, not an enabled profile. Both `enabled` flags intentionally remain `false`; real integration is not activated during preparation.

### OpenAI-compatible endpoint example

```json
{
  "enabled": false,
  "defaultProvider": "openai-compatible",
  "timeoutMs": 120000,
  "maxInputChars": 6000,
  "maxOutputChars": 12000,
  "maxOutputTokens": 512,
  "providers": {
    "openai-compatible": {
      "enabled": false,
      "model": "model-id-from-server",
      "baseUrl": "http://127.0.0.1:1234/v1",
      "apiKeyEnv": null,
      "maxTokensField": "max_tokens"
    }
  }
}
```

For a hosted API, use HTTPS and set an environment-variable name such as `KARINA_LLM_API_KEY` in `apiKeyEnv`. The secret itself belongs only in the environment or a future secure secret store. Never put it in JSON, `.env`, Git, or logs.

### Not claimed as ready

Native Anthropic/Gemini APIs, streaming, vision, embeddings, automatic retries, provider tool calling, and automatic model selection are not implemented. They are separate stages requiring their own contracts and tests. “Any LLM support” means an extensible architecture with a suitable adapter, not a promise that every model supports every feature.
