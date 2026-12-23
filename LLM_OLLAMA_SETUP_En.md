# Ollama Setup Guide

### 1. Purpose

Ollama is the first local runtime for testing different model families through Kapuna_Core. The adapter at `src/llm/providers/ollama-provider.js` uses `/api/chat` and is not tied to Phi, Gemma, Ministral, Llama, or a particular GGUF. It accepts the exact local tag of any installed Ollama model that supports ordinary text chat.

Example lab tags include `phi4-mini-local`, `ministral3-local`, `gemma3-local`, and `llama3.2`. These are examples only; always confirm the actual tag with `ollama list`.

**Important:** the adapter is registered, but real integration remains disabled. Neither registration nor starting Kapuna_Core launches Ollama or sends requests.

### 2. Inspect an installed model

```powershell
ollama list
ollama show <exact-model-tag>
```

Inspect architecture, parameter count, context length, quantization, and capabilities. A model file's size does not by itself determine parameter count or usable context. A model advertising `vision` does not mean this Kapuna_Core adapter can send images: the current adapter is text-only.

### 3. Install a model

You can use a model from the Ollama library or import a compatible GGUF. Before importing, verify the weights' provenance, licence, exact revision, quantization, file size, and memory requirements.

For GGUF:

1. Save the model file in a separate local folder, for example `C:\Models\`.
2. Create a file named `Modelfile` without an extension.
3. Point it to the exact file:

```dockerfile
FROM C:/Models/model-file.gguf
```

4. Create a separate local tag:

```powershell
ollama create karina-test-model -f .\Modelfile
```

5. Verify the tag and run the model separately from Kapuna_Core:

```powershell
ollama list
ollama show karina-test-model
ollama run karina-test-model
```

`karina-test-model` is an example tag. You can create separate tags for different families and quantizations to keep comparisons reproducible. Avoid overwriting old tags if you want to repeat earlier results.

### 4. Kapuna_Core configuration (do not enable during preparation)

The `config/llm.ollama.template.json` template is disabled. Only after a separate owner decision should the exact tag from `ollama list` be placed in `providers.ollama.model`; the overall `enabled` flag and `providers.ollama.enabled` must remain off until we explicitly move to real model integration.

Example configuration shape (kept disabled):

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

Do not copy this example into an active configuration now. Kapuna_Core preparation must not invoke a real model before the user's separate approval.

### 5. Adapter limitations

- Text chat only; no streaming.
- Vision and images are unsupported, even if the model itself supports vision.
- Tool calling is disabled.
- The endpoint is restricted to loopback HTTP; remote Ollama endpoints are rejected.
- The adapter does not download or import models, start Ollama, or change local tags.
- Behaviour and quality depend on the exact model, its template, quantization, context window, and Ollama version.
