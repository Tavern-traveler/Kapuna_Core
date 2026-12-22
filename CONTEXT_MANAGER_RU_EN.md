# ContextManager — техническое управление контекстом

[Русский](#русский) | [English](#english)

## Русский

### Статус

`ContextManager` — координационный слой управления контекстом. Он подключён к `LLMConversationSession` и `LLMToolRequestOrchestrator`, проверяя собранный пакет сообщений и схемы инструментов до передачи в `LLMClient`. Текущая реализация сохраняет прежнюю политику жёстких ограничений: старые сообщения не удаляются автоматически, история не суммируется и не сохраняется на диск.

### Ответственность

- Проверить количество сообщений, число символов истории и размер всего пакета независимо.
- Проверить отдельные пределы контекста памяти и дополнительного визуального описания.
- Проверить сериализованный размер массива сообщений и схем инструментов; расчёт совпадает с границей `LLMClient`.
- При наличии явно предоставленного `tokenCounter` получить токенную оценку и применить заданный `contextWindowTokens`.
- Отказать в отправке, если оценка недоступна, некорректна или превышает бюджет.
- Сообщать режим работы: `character-guarded` или `token-aware`.

### Текущие пределы по умолчанию

| Параметр | Значение | Единица |
|---|---:|---|
| `maxMessages` | 44 | сообщения во всём пакете (40 сообщений диалога + до 4 служебных/контекстных) |
| `maxHistoryMessages` | 40 | сообщения диалога, включая текущий запрос |
| `maxHistoryChars` | 80 000 | символы содержимого |
| `maxContextChars` | 12 000 | символы сериализованного контекста памяти |
| `maxSupplementalContextChars` | 24 000 | символы дополнительного контекста |
| `maxInputChars` | 100 000 | символы сериализованных JSON-массивов `messages` и `tools` суммарно |

Это защитные ограничения приложения, а не размер токенного окна модели. Лимит истории в 80 000 символов применяется отдельно к сообщениям диалога, включая текущий запрос. Максимум 44 сообщения учитывает 40 сообщений диалога и до четырёх служебных/контекстных сообщений. Предварительная проверка учитывает JSON-массив `messages` и JSON-массив `tools`; `LLMClient` сохраняет независимую проверку тех же сериализованных входных частей по `maxInputChars` из конфигурации.

### Токенизация и Ministral 3

Для точного тега Ollama `ministral-3:3b` теперь подключён отдельный JavaScript-счётчик на основе **Tekken v13**:

- Используется `Tokenizer_Lab/tekken.json`. Его SHA-256 — `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`; хеш совпадает с опубликованным файлом `tekken.json` в официальной карточке `Ministral-3-3B-Instruct-2512-BF16`.
- Метаданные GGUF для `ministral-3:3b` указывают архитектуру `mistral3`, tokenizer model `gpt2`, vocabulary size `131072`, BOS ID `1` и `add_bos_token=true`. Это согласуется с предоставленным Tekken v13 asset.
- Счётчик использует byte-level BPE по таблице рангов из Tekken v13, но намеренно **не использует regex pattern из JSON**: GGUF модели объявляет `tokenizer.ggml.pre=default`. Вместо него портирован pipeline llama.cpp `b10242`: punctuation split, custom GPT-2 splitter, numeric split и разбиение ASCII-цифр на тройки (версия, закреплённая Ollama 0.32.6). Unicode-категории обрабатываются встроенными Unicode property escapes Node.js; окончательное live-сравнение с runtime ещё ожидает проверки. Python, `mistral_common`, сеть и отдельный сервис для работы не нужны.
- Для предварительного подсчёта воспроизводится Go-шаблон Ollama этого тега: BOS, `[SYSTEM_PROMPT]`, `[INST]`, `[/INST]`, EOS, компактная JSON-сериализация tools и объединение соседних сообщений одинаковой роли через `\n\n`, как делает `collate` Ollama. Счётчик требует явное system-сообщение (оно всегда есть в путях Karina) и не угадывает возможный model-level `SYSTEM` fallback.
- `ContextManager` применяется как к обычной диалоговой сессии, так и к запросам с инструментами. Если токенизатор отсутствует или его SHA-256/структура не совпадают с ожидаемыми, менеджер не подменяет его приблизительной формулой: остаётся `character-guarded` либо запуск отклоняется, если явно задан токенный бюджет.

**Важно о реальном бюджете окна.** В конфигурации `providers.ollama.contextWindowTokens` теперь есть необязательное поле. По умолчанию оно `null`: в этом случае Карина уже считает токены для диагностики, но не делает вид, что знает активный размер окна Ollama. Если поле задано, менеджер проверяет `promptTokens + maxOutputTokens` против указанного значения. Его нужно выставлять только по фактически подтверждённому runtime-окну, а не по максимальному контексту из карточки модели (262144) и не по временному эксперименту. `num_ctx` код не меняет.

Локальная рабочая среда не имеет доступа к пользовательскому Ollama endpoint, поэтому сравнение предварительного счёта с реальным `prompt_eval_count` ещё не выполнено. Следовательно, подтверждены правильный tokenizer asset, его хеш, формат Tekken v13 и реализация предварительного рендеринга; окончательная live-проверка совпадения с конкретной сборкой Ollama 0.32.6 остаётся отдельной проверкой на локальном runtime.

Источники модели, шаблона и tokenizer pipeline: `https://github.com/ollama/ollama/blob/v0.32.6/LLAMA_CPP_VERSION`, `https://github.com/ollama/ollama/blob/v0.32.6/template/template.go`, `https://github.com/ollama/ollama/blob/v0.32.6/api/types.go`, `https://github.com/ggml-org/llama.cpp/blob/b10242/src/llama-vocab.cpp`, `https://github.com/ggml-org/llama.cpp/blob/b10242/src/unicode.cpp`, `https://huggingface.co/mistralai/Ministral-3-3B-Instruct-2512-BF16/blob/main/tekken.json`, `https://ollama.com/library/ministral-3:3b/blobs/094eb0a75095`, `https://ollama.com/library/ministral-3:3b/blobs/6db27cd4e277`.

### Границы и безопасность

- Менеджер не меняет системные инструкции и порядок сообщений.
- Не удаляет историю, не делает автоматическое резюме и не изменяет постоянную память.
- Не исполняет содержимое сообщений и не расширяет полномочия инструментов.
- Не подключает и не загружает токенизатор из сети.
- Не меняет модель, настройки Ollama или `num_ctx`.
- Не заменяет серверную проверку `LLMClient`.

### Проверка

```bash
node --test testes/context-manager.test.js testes/llm-conversation-session.test.js testes/llm-tool-request-orchestrator.test.js testes/tekken-v13-tokenizer.test.js
npm test
```

Проверки выполнялись в Linux-контейнере. Они подтверждают целостность tokenizer asset, контрольные подсчёты и локальный preflight-рендеринг, но не подтверждают работу Windows desktop capture или live-совпадение с `prompt_eval_count` пользовательского Ollama endpoint.

## English

### Status

`ContextManager` is the implemented context-coordination layer. It is connected to both `LLMConversationSession` and `LLMToolRequestOrchestrator`, validating assembled messages and tool schemas before they reach `LLMClient`. The current implementation preserves the previous hard-limit policy: old messages are not silently dropped, history is not summarized, and conversation history is not persisted to disk.

### Responsibilities

- Validate message count, dialogue-history characters, and total package size independently.
- Enforce separate limits for memory context and supplemental visual descriptions.
- Validate the combined serialized size of the `messages` and `tools` arrays.
- Use an explicitly supplied `tokenCounter` and `contextWindowTokens` when a verified token counter is available.
- Reject the request if token estimation is unavailable, invalid, or over budget.
- Report its operating mode as `character-guarded` or `token-aware`.

### Current default limits

| Parameter | Value | Unit |
|---|---:|---|
| `maxMessages` | 44 | messages in the complete package (40 dialogue messages + up to 4 service/context messages) |
| `maxHistoryMessages` | 40 | dialogue messages, including the current request |
| `maxHistoryChars` | 80,000 | content characters |
| `maxContextChars` | 12,000 | serialized memory-context characters |
| `maxSupplementalContextChars` | 24,000 | supplemental-context characters |
| `maxInputChars` | 100,000 | combined serialized `messages` and `tools` JSON characters |

These are application safety limits, not the model's token-window size. The 80,000-character history limit is applied independently to dialogue messages, including the current request. The 44-message ceiling accommodates 40 dialogue messages plus up to four service/context messages. Preflight accounts for both the serialized `messages` array and serialized `tools` array; `LLMClient` retains an independent check of the same serialized input parts against configured `maxInputChars`.

### Tokenization and Ministral 3

The exact Ollama tag `ministral-3:3b` now uses a dedicated JavaScript counter based on **Tekken v13**:

- The asset is `Tokenizer_Lab/tekken.json`. Its SHA-256 is `600bb27946565481ecf51ba8aee252e49b9a68507866080ac9c30185bb312843`, matching the published `tekken.json` file in the official `Ministral-3-3B-Instruct-2512-BF16` model repository.
- GGUF metadata for `ministral-3:3b` identifies the `mistral3` architecture, `gpt2` tokenizer model, vocabulary size `131072`, BOS ID `1`, and `add_bos_token=true`. This agrees with the supplied Tekken v13 asset.
- The counter uses byte-level BPE ranks from Tekken v13, but intentionally **does not use the regex pattern stored in the JSON**: the model GGUF declares `tokenizer.ggml.pre=default`. Instead, it ports the llama.cpp `b10242` pipeline: punctuation split, custom GPT-2 splitter, numeric split, and ASCII digit triples (the revision pinned by Ollama 0.32.6). Unicode categories use Node.js built-in Unicode property escapes; final live parity with the runtime remains unverified. No Python runtime, `mistral_common`, network download, or separate service is required.
- Preflight reproduces the Ollama Go template for this tag: BOS, `[SYSTEM_PROMPT]`, `[INST]`, `[/INST]`, EOS, compact JSON tool serialization, and adjacent same-role message collation with `\n\n`, as performed by Ollama's `collate` function. The counter requires an explicit system message (present in both Karina request paths) and does not guess a possible model-level `SYSTEM` fallback.
- `ContextManager` is applied to both ordinary conversation sessions and tool-enabled requests. If the tokenizer is missing or its SHA-256/structure does not match, the manager does not substitute a character-ratio estimate: it stays `character-guarded`, or startup is rejected if a token window was explicitly configured.

**The active context window remains explicit.** The Ollama provider configuration now accepts optional `providers.ollama.contextWindowTokens`. Its default is `null`: Karina can count prompt tokens for diagnostics, but does not pretend to know Ollama's currently allocated context window. If configured, the manager checks `promptTokens + maxOutputTokens` against that value. Set it only from a confirmed runtime window, not from the model card's maximum context (262144) or a temporary experiment. This work does not change `num_ctx`.

The working container cannot access the user's Ollama endpoint, so comparison of the preflight count with real `prompt_eval_count` has not yet been performed. The tokenizer asset, its hash, Tekken v13 format, and local prompt-rendering implementation are verified; final live parity with the user's Ollama 0.32.6 runtime remains a separate check.

Model, template, and tokenizer-pipeline references: `https://github.com/ollama/ollama/blob/v0.32.6/LLAMA_CPP_VERSION`, `https://github.com/ollama/ollama/blob/v0.32.6/template/template.go`, `https://github.com/ollama/ollama/blob/v0.32.6/api/types.go`, `https://github.com/ggml-org/llama.cpp/blob/b10242/src/llama-vocab.cpp`, `https://github.com/ggml-org/llama.cpp/blob/b10242/src/unicode.cpp`, `https://huggingface.co/mistralai/Ministral-3-3B-Instruct-2512-BF16/blob/main/tekken.json`, `https://ollama.com/library/ministral-3:3b/blobs/094eb0a75095`, `https://ollama.com/library/ministral-3:3b/blobs/6db27cd4e277`.

### Boundaries and safety

- The manager does not alter system instructions or message order.
- It does not discard history, summarize automatically, or modify persistent memory.
- It does not execute message content or expand tool permissions.
- It does not download or load a tokenizer from the network.
- It does not change the model, Ollama settings, or `num_ctx`.
- It does not replace the independent `LLMClient` boundary validation.

### Verification

```bash
node --test testes/context-manager.test.js testes/llm-conversation-session.test.js testes/llm-tool-request-orchestrator.test.js testes/tekken-v13-tokenizer.test.js
npm test
```

The checks were run in a Linux container. They establish tokenizer-asset integrity, golden token counts, and local preflight rendering, but do not establish Windows desktop-capture behaviour or live `prompt_eval_count` parity against the user's Ollama endpoint.
