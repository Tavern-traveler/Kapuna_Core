# Third-Party Notices

This inventory reflects the tracked npm lockfile at the documented checkpoint. Re-check it whenever `package.json` or `package-lock.json` changes.

| Component | Version | Relationship | Licence | Copyright / upstream notice |
|---|---:|---|---|---|
| `iconv-lite` | 0.7.3 | Direct development dependency | MIT | Copyright (c) 2011 Alexander Shtuchkin — [upstream licence](https://github.com/pillarjs/iconv-lite/blob/v0.7.3/LICENSE) |
| `safer-buffer` | 2.1.2 | Transitive development dependency of `iconv-lite` | MIT | Copyright (c) 2018 Nikita Skovoroda — [upstream licence](https://github.com/ChALkeR/safer-buffer/blob/master/LICENSE) |

The listed components are dependencies, not original Kapuna_Core code. Their copyright and licence terms remain with their respective authors. When redistributing dependency files or bundled distributions, include the full corresponding upstream licence notices as required by those licences.

## Tokenizer metadata assets

| Asset | Provenance | Licence context | SHA-256 |
|---|---|---|---|
| `Tokenizer_Lab/tekken.json` — Tekken v13 tokenizer metadata | Identified as the official tokenizer asset for `Ministral-3-3B-Instruct-2512`; the pinned hash is recorded in the calibration log. | Apache 2.0, according to the upstream model and downstream-provider documentation linked below. | `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843` |
| `Tokenizer_Lab/merge-table-parts/` — ordered parts used to reconstruct `Tokenizer_Lab/ollama-ministral-3-3b-merges.json` | Exported tokenizer merge metadata from the local Ollama `ministral-3:3b` GGUF model; see [merge-table provenance](../Tokenizer_Lab/En_MERGE_TABLE_PROVENANCE.md). The parts must be concatenated in the documented order without separators. | Apache 2.0, according to the upstream model and downstream-provider documentation linked below. | `7663c1c25db059ed473ab21d85ba53f3df50c48747296737990f0cfabe58ae30` (reconstructed byte stream) |

The official [Ministral 3 model documentation](https://docs.mistral.ai/models/ministral-3-3b-25-12) identifies the model family and its Apache 2.0 licensing; Mistral's [downstream-provider technical documentation](https://legal.mistral.ai/documents/Ministral%203%20-%203B%20-%20Technical%20Documentation%20for%20Downstream%20Providers.pdf) describes tokenizer and static configuration assets distributed through open-source repositories as Apache 2.0 materials. The calibration log and merge-table provenance note preserve the exact asset identity and source context. These entries cover tokenizer metadata only: **no GGUF model weights are included in this repository or licensed by this notice**. The model-weight licence statement is provenance context, not a claim that model weights are present.

At this checkpoint, this inventory does not include third-party model weights, datasets, hosted model services, or media assets. It does include the tokenizer metadata assets described above; they are not model weights. Future integrations must be added only after provenance, licence, attribution, privacy, and usage restrictions have been reviewed.
