# src/llm/runtime-context_info.md

File: `src/llm/runtime-context.js`.

Purpose:
Builds a system message with trusted LLM configuration metadata for the ordinary conversation session and tool-request orchestrator.

Included metadata:
- provider-adapter identifier;
- configured model identifier/tag;
- adapter-level tool-calling capability and an explicit marker that support by the selected model has not yet been verified;
- model developer and architecture are marked unknown unless explicitly supplied by trusted configuration.

Security:
- Does not include base URLs, API keys, secret-variable names, local paths, or other configuration data.
- Makes no network request.
- Does not infer a developer from the provider name or model tag.
- Does not guarantee model compliance; it is trusted configuration context, not technical attestation of model weights.
