# config/llm_info.md

Purpose:
Safe configuration for the provider-independent Kapuna_Core LLM layer.

Default state:
- enabled=false: real LLM calls are disabled.
- defaultProvider=mock: the deterministic test adapter is selected.
- mock is local and network-free; ollama and openai-compatible are registered but disabled.
- No real model names are selected.
- API keys and secrets are never stored in JSON.

Adapters:
- mock — deterministic local tests.
- ollama — any installed compatible Ollama text-model tag, loopback HTTP only; native tool-call transport is available when the selected model supports it.
- openai-compatible — compatible /v1/chat/completions endpoint, loopback HTTP or HTTPS.

Limitations:
- Real adapters make no requests during registration or startup.
- Direct image input in LLMClient and text chat adapters is not supported. A separate Vision service in `config/vision.json` analyzes images and supplies bounded textual descriptions to any active conversational LLM. Streaming and embeddings are unsupported. Ollama and OpenAI-compatible adapters transport native tool calls when the selected model/server supports them; every call remains approval-gated.
- Secrets must come from environment variables or a secure secret store.
