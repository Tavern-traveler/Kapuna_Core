# KnowledgeEngine and KnowledgeContextBuilder — справка / file guide

## Русский

### Назначение
Каталог `src/knowledge/` содержит компоненты анализа записей памяти и построения ограниченного контекста.

### KnowledgeEngine — `knowledge-engine.js`
Получает запрос и использует MemoryStore для поиска подходящих записей и связей. Различает подтверждённые, неподтверждённые и отклонённые сведения. Анализ не создаёт новые факты, не подтверждает записи автоматически и не изменяет память.

### KnowledgeContextBuilder — `knowledge-context-builder.js`
Преобразует результат анализа в структурированный контекст для последующего потребителя, например будущего LLM-запроса. Проверяет структуру записей и отношений, сохраняет источники и уровень достоверности, показывает противоречия и ограничивает размер результата. При достижении лимита часть данных может быть исключена; результат не гарантирует полноту всего хранилища.

Вспомогательная сериализация использует стабильное представление JSON-совместимых данных. Циклические ссылки не поддерживаются и должны быть отклонены на границе входных данных.

### MemoryRecallEngine
Отдельный `memory-recall-engine.js` выполняет ограниченный лексический поиск по памяти только для чтения. Он не использует embeddings, не вызывает LLM и не меняет записи. Подробности находятся в `MemoryRecall_info.txt`.

### Поток данных и ограничения
MemoryStore предоставляет записи и отношения; KnowledgeEngine анализирует их; KnowledgeContextBuilder формирует ограниченный контекст. Контекст не является проверкой истинности, разрешением на действие или инструкцией для модели. Источник и уровень достоверности должны сохраняться при дальнейшем использовании.

## English

### Purpose
The `src/knowledge/` directory contains components for analysing memory records and building bounded context.

### KnowledgeEngine — `knowledge-engine.js`
Receives a query and uses MemoryStore to find relevant records and relations. It distinguishes confirmed, unverified, and rejected information. Analysis does not create new facts, automatically confirm records, or modify memory.

### KnowledgeContextBuilder — `knowledge-context-builder.js`
Transforms an analysis result into structured context for a downstream consumer, such as a future LLM request. It validates record and relation structure, preserves sources and confidence, surfaces contradictions, and limits output size. When the limit is reached, some data may be omitted; the result is not guaranteed to represent the entire store.

Helper serialization uses a stable representation of JSON-compatible data. Circular references are not supported and must be rejected at the input boundary.

### MemoryRecallEngine
The separate `memory-recall-engine.js` performs bounded, read-only lexical retrieval over memory. It does not use embeddings, call an LLM, or modify records. See `MemoryRecall_info.txt`.

### Data flow and limitations
MemoryStore supplies records and relations; KnowledgeEngine analyses them; KnowledgeContextBuilder creates bounded context. Context construction is not truth verification, action authorization, or an instruction to a model. Source and confidence metadata must remain available to downstream consumers.
