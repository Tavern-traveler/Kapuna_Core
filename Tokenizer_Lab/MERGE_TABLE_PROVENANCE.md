# GGUF merge-table asset / Asset merge-таблицы GGUF

[English version](#english-version) | [Русская версия](#русская-версия)

## English version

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

## Русская версия

Merge-таблица, экспортированная из локальной модели Ollama пользователя `ministral-3:3b`, сохранена в каталоге `merge-table-parts/` в виде упорядоченных частей исходного потока байтов. Эти части не являются отдельными таблицами: чтобы восстановить исходный JSON, соедините их в указанном порядке без дополнительных разделителей.

### Воспроизводимое восстановление

Из корневого каталога репозитория выполните:

```powershell
node .\Tokenizer_Lab\assemble-merge-table.cjs
```

Скрипт восстанавливает файл `Tokenizer_Lab/ollama-ministral-3-3b-merges.json` и проверяет точный исходный SHA-256 и количество записей.

### Идентичность исходного asset

- Тег модели: `ministral-3:3b`
- Экспортированный файл: `ollama-ministral-3-3b-merges.json`
- Исходный размер: **3 680 903 байта**
- Исходный SHA-256: `7663C1C25DB059ED473AB21D85BA53F3DF50C48747296737990F0CFABE58AE30`
- Количество записей: **269 443**
- Записей словаря Tekken (обычные и специальные токены): **131 072**
- Структурные проверки: некорректных записей нет, дублирующихся разобранных пар нет; каждый декодированный операнд и каждый объединённый результат присутствуют в словаре Tekken.

### Происхождение и лицензия

Это метаданные токенизатора, экспортированные из локальной GGUF-модели. Это не веса модели и не исходные данные, созданные Karina_Core. В официальной документации Mistral для Ministral 3 веса модели 3B указаны под лицензией Apache 2.0. В технической документации Mistral для downstream-провайдеров такие элементы реализации модели, как токенизаторы и статические файлы конфигурации, распространяемые через open-source репозитории, также описаны как материалы под Apache 2.0. При распространении этих данных сохраняйте сведения об их происхождении и уведомления об upstream-лицензиях.

Источники:
- https://docs.mistral.ai/models/ministral-3-3b-25-12
- https://legal.mistral.ai/documents/Ministral%203%20-%203B%20-%20Technical%20Documentation%20for%20Downstream%20Providers.pdf
