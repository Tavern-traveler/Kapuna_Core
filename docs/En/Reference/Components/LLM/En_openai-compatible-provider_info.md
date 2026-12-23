# src/llm/providers/openai-compatible-provider_info.md

File: src/llm/providers/openai-compatible-provider.js

Purpose:
Adapter for `/v1/chat/completions` compatible local servers and HTTPS APIs. It supports text chat and native function-tool transport.

Key rules:
- HTTPS is allowed for remote endpoints; HTTP is restricted to loopback (127.0.0.1, [::1]).
- URLs cannot contain userinfo, query, or fragment; redirects are disabled and response reads are bounded.
- The model is selected by trusted configuration and cannot be overridden by request data.
- API keys are not stored in JSON; `apiKeyEnv` contains only an environment-variable name.
- `tools` are converted to OpenAI function tools; `message.tool_calls` and tool-result messages are normalized.
- Tool calling depends on the specific server implementation and model. Explicit API rejection maps to `LLM_CAPABILITY_UNSUPPORTED`.
- The adapter never executes actions and receives no internal services or approval gate.
- Construction makes no network requests; real calls require explicit LLM and provider enablement.

Limitations:
- Streaming, vision, and embeddings are outside the contract.
- A compatible URL does not guarantee every feature; test each server.
- Native Anthropic and Gemini protocols require dedicated adapters.
