# Configuration

This directory contains non-secret application configuration:

- `assistant.json` — assistant identity and presentation metadata.
- `permissions.json` — the permission names available to the core.
- `llm.json` — safe default LLM configuration; LLM integration is disabled and only the local mock provider is configured.
- `llm.mock.json` — opt-in local mock profile for development and tests.

Do not place API keys, passwords, access tokens, private certificates, or other credentials in tracked JSON files. When a real provider is added, credentials must be supplied through a dedicated secret mechanism (for example, environment variables or an OS-backed secret store) and documented without publishing their values. Local secret files must remain ignored by Git.
