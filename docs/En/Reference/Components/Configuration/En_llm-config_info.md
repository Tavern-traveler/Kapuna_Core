# src/config/llm-config_info.md

File: src/config/llm-config.js

Purpose:
Strict loading and validation for the provider-independent LLM boundary configuration.

Main function:
loadLLMConfig(configPath = null)

- Reads config/llm.json by default.
- Uses safe defaults when the file is absent: enabled=false, defaultProvider=mock.
- Rejects malformed JSON, unknown fields, and invalid limits.
- Validates mock, ollama, and openai-compatible provider settings while allowing configuration entries for custom adapters.
- Ollama accepts loopback HTTP only.
- OpenAI-compatible accepts loopback HTTP or HTTPS, an environment-variable name in apiKeyEnv, and a supported maxTokensField.
- API secrets are forbidden in JSON.
- When LLM is enabled, the selected provider must be declared and enabled.

The default configuration keeps the overall LLM integration disabled and all real network providers disabled.
