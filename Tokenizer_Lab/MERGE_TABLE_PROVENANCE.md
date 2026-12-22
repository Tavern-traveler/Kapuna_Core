# GGUF merge-table asset / Asset merge-таблицы GGUF

The merge table exported from the user's local Ollama model `ministral-3:3b` is preserved as ordered byte-exact parts under `merge-table-parts/`. The parts are not independent tables; concatenate them in the listed order with no separators to restore the original JSON byte stream.

Экспортированная merge-таблица из локальной модели Ollama `ministral-3:3b` сохранена здесь как упорядоченные части исходного потока байтов в `merge-table-parts/`. Части не являются отдельными таблицами: для восстановления исходного JSON нужно соединить их в указанном порядке без дополнительных разделителей.

## Reproducible restoration / Восстановление

From the repository root, run:

```powershell
node .\Tokenizer_Lab\assemble-merge-table.cjs
```

The script restores `Tokenizer_Lab/ollama-ministral-3-3b-merges.json` and verifies both the exact source SHA-256 and the record count.

Скрипт восстанавливает `Tokenizer_Lab/ollama-ministral-3-3b-merges.json` и проверяет исходный SHA-256 и количество записей.

## Source asset identity / Идентичность исходного asset

- Model tag: `ministral-3:3b`
- Exported file: `ollama-ministral-3-3b-merges.json`
- Original size: **3,680,903 bytes**
- Original SHA-256: `7663C1C25DB059ED473AB21D85BA53F3DF50C48747296737990F0CFABE58AE30`
- Records: **269,443**
- Tekken vocabulary entries (ordinary + special): **131,072**
- Structural checks: zero malformed entries, zero duplicate parsed pairs, and every decoded operand and concatenated result exists in the Tekken vocabulary.

## Provenance and license context / Происхождение и лицензия

This is tokenizer metadata exported from the local GGUF model, not model weights and not original Karina-authored data. Mistral's official Ministral 3 model documentation lists the 3B model weights under Apache 2.0. Mistral's downstream-provider technical documentation describes model implementation assets such as tokenizers and static configuration files distributed through open-source repositories as Apache 2.0 assets. Preserve this provenance and the upstream license notices when redistributing the data.

Это tokenizer metadata, экспортированная из локальной GGUF-модели; это не веса модели и не оригинальные данные, созданные проектом Karina. В официальной документации Mistral веса Ministral 3 (3B) указаны под Apache 2.0. Техническая документация Mistral для downstream-провайдеров относит model implementation assets, включая токенизаторы и статические конфигурации в open-source репозиториях, к Apache 2.0. При распространении сохранять сведения о происхождении и upstream license notices.

References:
- https://docs.mistral.ai/models/ministral-3-3b-25-12
- https://legal.mistral.ai/documents/Ministral%203%20-%203B%20-%20Technical%20Documentation%20for%20Downstream%20Providers.pdf
