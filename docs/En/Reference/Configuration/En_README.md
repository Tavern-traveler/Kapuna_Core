# Configuration

This directory contains non-secret application configuration:

- `assistant.json` — assistant identity and presentation metadata.
- `permissions.json` — the initial permission set loaded at startup: `memory.read`, `memory.write`, `memory.delete`, and `memory.confirm`. The `desktop.capture` permission is not included by default and requires an explicit user action.
- `llm.json` — safe default LLM configuration; global LLM activation is disabled, Mock is the selected local default, and Ollama/OpenAI-compatible adapters are configured but disabled.
- `llm.mock.json` — opt-in local mock profile for development and tests.
- `llm.ollama.template.json` — opt-in local Ollama profile template; `providers.ollama.contextWindowTokens` is optional and must match the actually allocated runtime window, not the model-card maximum.
- `vision.json` — independent local image-analysis configuration; the default visual model is `ministral-3:3b` on loopback Ollama. It is separate from the active chat LLM.

Do not place API keys, passwords, access tokens, private certificates, or other credentials in tracked JSON files. When a real provider is added, credentials must be supplied through a dedicated secret mechanism (for example, environment variables or an OS-backed secret store) and documented without publishing their values. Local secret files must remain ignored by Git.
