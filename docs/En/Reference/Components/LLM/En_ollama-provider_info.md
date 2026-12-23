# src/llm/providers/ollama-provider_info.md

File: src/llm/providers/ollama-provider.js

Purpose:
Local Ollama `/api/chat` adapter. It normalizes text responses and native function calls to the LLMClient contract.

Key rules:
- Only loopback HTTP (127.0.0.1 or ::1) is accepted; default endpoint is http://127.0.0.1:11434.
- The model is selected by trusted configuration and cannot be overridden by request data.
- `tools` are converted to Ollama function-tool format; `message.tool_calls` are normalized to `toolCalls`.
- If Ollama omits a call ID, the adapter creates a local ID for shared sequence validation. LLMClient validates the shared `toolCallId`; the native tool result is sent to Ollama using `tool_name` (the function name), not the OpenAI-only `tool_call_id` field.
- Tool-calling support depends on the selected model and Ollama runtime/version. Explicit API rejection maps to `LLM_CAPABILITY_UNSUPPORTED`.
- Follow-up history supports assistant tool calls and tool-result messages.
- The adapter never executes actions and receives no ActionRegistry, MemoryStore, permissions, or approval gate.
- AbortSignal is passed to fetch; construction makes no network requests.

Limitations:
- Streaming, vision, and embeddings are outside the contract. Thinking is not an active adapter setting; any future support must check model capabilities and Ollama version.
- Tool calling is not guaranteed for every installed model.
- The adapter does not download models, start Ollama, or download GGUF files.
- Real calls require explicit LLM and provider enablement.
