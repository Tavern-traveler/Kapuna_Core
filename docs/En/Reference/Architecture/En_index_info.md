# Application entry point

### Purpose
The root `src/index.js` is the application composition root. It loads configuration, creates dependencies, and wires the core, LLM boundary, and CLI components together.

### initializeComponents(options)
The function:
- loads assistant configuration;
- creates the application logger and security logger;
- loads the initial permission set and creates PermissionManager;
- creates MemoryStore, WorkingMemoryStore, KnowledgeEngine, KnowledgeContextBuilder, and read-only MemoryRecallEngine;
- loads `config/llm.json` or an explicitly supplied `llmConfigPath`;
- creates LLMProviderRegistry and registers Mock, Ollama, and OpenAI-compatible adapters;
- creates LLMClient, the text LLMConversationSession, and LLMToolRequestOrchestrator;
- loads independent `config/vision.json` and creates VisionProviderRegistry, OllamaVisionProvider, VisionService, and permission-gated DesktopCapture;
- creates ActionRegistry and registers core actions;
- creates private LLMToolApprovalGate and CLI approval bridge instances;
- creates CommandRegistry and the CLI;
- returns components for Application and tests.

### LLM boundary
The standard `config/llm.json` has `enabled: false`. The `config/llm.mock.json` profile is selected explicitly with `npm run start:mock`; ordinary `npm start` leaves LLM disabled. Real adapters are registered without a network request; a request is sent only when an enabled configuration and an explicit user command are both present. Provider identifiers must be lower-case; custom adapters remain supported.

LLMClient receives no direct references to MemoryStore, ActionRegistry, PermissionManager, the Gate, or the CLI approval bridge. The text session keeps bounded history and declares no tools. For ordinary dialogue, the composition root injects a contextProvider that retrieves compact information through permission-checked ActionRegistry actions; the session itself receives no direct MemoryStore or ActionRegistry references. Untrusted memory context and ephemeral supplementalContext (including visual descriptions) are added as user-level messages and are not stored in session history. The configured timeout/AbortSignal covers both context retrieval and the LLM request. The orchestrator accepts user text, adds a fixed system instruction, and builds an immutable allowlist: read actions (`memory.recall`, `memory.search`, `memory.list`, `memory.get`, `working-memory.list`, `knowledge.context`) plus narrow add proposals (`memory.add`, `working-memory.add`). The same list is used for the request and tool-call validation. Every call becomes a proposal and requires separate CLI approval. After all proposals in a batch are resolved, results return to the model for a follow-up turn. Other update/confirm/reject/delete/link/unlink actions are not advertised. The Gate and authorizer remain private; approval goes through the CLI bridge using a one-use permit.

### Vision and desktop capture
Vision is configured independently from the active chat LLM. `DesktopCapture` obtains a one-shot Windows virtual-screen screenshot only after the explicit `экран посмотреть` command and a granted `desktop.capture` permission. `VisionService` sends the image to the configured local Ollama vision model; its textual result is passed as ephemeral untrusted context to the active chat LLM. `экран разрешить` grants permission for the current process, `экран запретить` revokes it, and `экран статус` reports state. Screenshots are temporary and are not logged or stored in memory.

### main(argv)
Accepts only an explicit `--llm-config <path>` or `--llm-config=<path>`. Without either option, the standard configuration is used and LLM remains disabled. The entry point then assembles components, initializes memory, and starts Application and the CLI. Errors and shutdown are handled at the entry-point level.

### Security and limitations
- LLM configuration is validated before the client is created; invalid configuration stops initialization.
- Provider secrets are not stored in JSON configuration.
- Desktop capture permission is not granted by default; the screenshot is one-shot and no mouse/keyboard control is exposed.
- Memory reads through tools require `memory.read`.
- Approved execution is revalidated by ActionRegistry and PermissionManager.
- The composition root is a trusted application boundary; do not expose its internal objects to model adapters.
