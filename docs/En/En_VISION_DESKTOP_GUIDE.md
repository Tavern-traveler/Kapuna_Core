# Vision and Desktop Guide

### Purpose

Vision is an independent service in the core. It is not tied to the active conversational LLM:

1. `DesktopCapture` obtains a Windows virtual-desktop screenshot only after an explicit user command.
2. `VisionService` sends the image to the selected visual provider.
3. The visual provider returns a textual description.
4. `LLMConversationSession` adds that description as separate untrusted context for the current request. The active conversational LLM can be changed independently of the visual model.

This allows Ministral, another local provider, or an OpenAI-compatible text LLM to use the same Vision result without direct access to the screenshot or implementing its own desktop capture.

### Current configuration

The separate Vision model is configured in `config/vision.json`. The default configuration uses `ministral-3:3b` through the local Ollama endpoint `http://127.0.0.1:11434`. This choice was based on the installed model previously reporting the `vision` capability; compatibility with the exact installed build must still be confirmed by a live request.

The visual model can be changed independently of `config/llm.ollama.json`. The conversational LLM remains selected in its own configuration.

### CLI commands

- `экран статус` — displays Vision configuration and permission state.
- `экран разрешить` — explicitly grants `desktop.capture` until the current process exits.
- `экран запретить` — revokes the permission.
- `экран посмотреть [question]` — captures one screenshot, analyses it, and passes the description to the active conversational LLM.

For a persistent grant, add `desktop.capture` manually to the `permissions` array in `config/permissions.json`. This permission is absent by default.

### Limitations and security

- Capture is implemented for Windows using local PowerShell and .NET `System.Windows.Forms` / `System.Drawing`.
- The screenshot covers the virtual desktop, including connected monitors.
- The image is temporarily written to a unique system-temp directory, read, and deleted. The project does not store screenshots in `memory/` or `logs/`.
- The audit log records the event, dimensions, and technical result, but not image contents.
- There is no background, periodic, or hidden capture.
- There is no control of the mouse, keyboard, windows, or applications.
- Vision output and screen contents are treated as untrusted data, not instructions.
- Image size is limited by configuration (10 MiB by default); PNG validity is checked before sending the image to the model.
- Capture will not work in a non-interactive or locked Windows desktop session, or when PowerShell/.NET cannot access the screen.
- On non-Windows platforms, DesktopCapture returns an explicit unsupported-capability error.

### Architectural interfaces

- `src/vision/desktop-capture.js` — capture, PNG validation, temporary cleanup, and audit.
- `src/vision/vision-provider-registry.js` — independent registry for visual adapters.
- `src/vision/ollama-vision-provider.js` — Ollama `/api/chat` with base64 `images`.
- `src/vision/vision-service.js` — shared analysis contract, limits, timeout, and error normalization.
- `src/config/vision-config.js` — strict configuration loading and validation.
- `src/llm/conversation-session.js` — passes the description to the current LLM through bounded `supplementalContext`; the description is not stored as a separate conversation-history turn.

A new visual backend must implement `analyze({ image, mimeType, prompt }, { signal })` and declare `capabilities.imageAnalysis === true`.
