# GGUF merge-table asset

The merge table exported from the user's local Ollama model `ministral-3:3b` is preserved as ordered byte-exact parts under `merge-table-parts/`. The parts are not independent tables; concatenate them in the listed order with no separators to restore the original JSON byte stream.

### Reproducible restoration

From the repository root, run:

```powershell
node .\Tokenizer_Lab\assemble-merge-table.cjs
```

The script restores `Tokenizer_Lab/ollama-ministral-3-3b-merges.json` and verifies the exact source SHA-256 and record count.

### Source asset identity

- Model tag: `ministral-3:3b`
- Exported file: `ollama-ministral-3-3b-merges.json`
- Original size: **3,680,903 bytes**
- Original SHA-256: `7663C1C25DB059ED473AB21D85BA53F3DF50C48747296737990F0CFABE58AE30`
- Records: **269,443**
- Tekken vocabulary entries (ordinary + special): **131,072**
- Structural checks: zero malformed entries, zero duplicate parsed pairs, and every decoded operand and concatenated result exists in the Tekken vocabulary.

### Provenance and license context

This is tokenizer metadata exported from the local GGUF model, not model weights and not original Karina-authored data. Mistral's official Ministral 3 model documentation lists the 3B model weights under Apache 2.0. Mistral's downstream-provider technical documentation describes model implementation assets such as tokenizers and static configuration files distributed through open-source repositories as Apache 2.0 assets. Preserve this provenance and the upstream license notices when redistributing the data.

References:
- https://docs.mistral.ai/models/ministral-3-3b-25-12
- https://legal.mistral.ai/documents/Ministral%203%20-%203B%20-%20Technical%20Documentation%20for%20Downstream%20Providers.pdf
