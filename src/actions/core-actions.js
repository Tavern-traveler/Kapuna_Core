
'use strict';

function requireMemory(services) {
    if (
        !services.memory ||
        typeof services.memory.initialize !== 'function'
    ) {
        throw new Error('Сервис памяти не подключён.');
    }

    return services.memory;
}

function requireKnowledge(services) {
    if (
        !services.knowledge ||
        typeof services.knowledge.analyze !== 'function'
    ) {
        throw new Error('Сервис анализа знаний не подключён.');
    }

    return services.knowledge;
}


function requireKnowledgeContextBuilder(services) {
    if (
        !services.knowledgeContextBuilder ||
        typeof services.knowledgeContextBuilder.build !== 'function'
    ) {
        throw new Error('Сервис подготовки контекста знаний не подключён.');
    }

    return services.knowledgeContextBuilder;
}


function createEventMetadata(context, input) {
    return {
        actor: context.actor,
        source: input.eventSource,
        reason: input.reason
    };
}

function registerCoreActions(actionRegistry) {
    actionRegistry.register(
        'system.status',
        'Получение состояния приложения.',
        async ({ services }) => {
            if (!services.application) {
                throw new Error('Сервис приложения не подключён.');
            }

            return services.application.getStatus();
        }
    );

    // --------------------------------------------------
    // Чтение памяти
    // --------------------------------------------------

    actionRegistry.register(
        'memory.list',
        'Получение списка записей памяти.',
        async ({ input, services }) => {
            const memory = requireMemory(services);
            return memory.list(input);
        },
        {
            permission: 'memory.read',
            inputSchema: {
                type: 'object',
                properties: {
                    type: {
                        type: 'string',
                        enum: [
                            'fact',
                            'preference',
                            'project',
                            'rule',
                            'note'
                        ]
                    },
                    confidence: {
                        type: 'string',
                        enum: [
                            'confirmed',
                            'unverified',
                            'rejected'
                        ]
                    },
                    limit: {
                        type: 'integer',
                        min: 1,
                        max: 100
                    }
                },
                additionalProperties: false
            }
        }
    );

    actionRegistry.register(
        'memory.search',
        'Поиск записей в памяти.',
        async ({ input, services }) => {
            const memory = requireMemory(services);

            return memory.search(input);
        },
        {
            permission: 'memory.read',
            inputSchema: {
                type: 'object',
                required: ['query'],
                properties: {
                    query: {
                        type: 'string',
                        minLength: 1
                    },
                    type: {
                        type: 'string',
                        enum: [
                            'fact',
                            'preference',
                            'project',
                            'rule',
                            'note'
                        ]
                    },
                    confidence: {
                        type: 'string',
                        enum: [
                            'confirmed',
                            'unverified',
                            'rejected'
                        ]
                    },
                    limit: {
                        type: 'integer',
                        min: 1,
                        max: 100
                    }
                },
                additionalProperties: false
            }
        }
    );

    actionRegistry.register(
        'memory.recall',
        'Подбирает релевантные записи памяти по словам запроса и показывает причины совпадения.',
        async ({ input, services }) => {
            if (!services.memoryRecall || typeof services.memoryRecall.recall !== 'function') {
                throw new Error('Сервис поиска воспоминаний не подключён.');
            }
            return services.memoryRecall.recall(input.query, { limit: input.limit });
        },
        {
            permission: 'memory.read',
            inputSchema: {
                type: 'object',
                required: ['query'],
                properties: {
                    query: {
                        type: 'string',
                        minLength: 1,
                        nonEmpty: true
                    },
                    limit: {
                        type: 'integer',
                        min: 1,
                        max: 50
                    }
                },
                additionalProperties: false
            }
        }
    );

    actionRegistry.register(
        'working-memory.list',
        'Получение активных краткосрочных задач, обещаний и напоминаний.',
        async ({ input, services }) => {
            if (!services.workingMemory || typeof services.workingMemory.list !== 'function') {
                throw new Error('Сервис краткосрочной памяти не подключён.');
            }
            const options = {};
            if (input.status !== undefined) options.status = input.status;
            if (input.includeExpired !== undefined) options.includeExpired = input.includeExpired;
            if (input.limit !== undefined) options.limit = input.limit;
            return services.workingMemory.list(options);
        },
        {
            permission: 'memory.read',
            inputSchema: {
                type: 'object',
                properties: {
                    status: { type: 'string', enum: ['active', 'completed', 'cancelled', 'all'] },
                    includeExpired: { type: 'boolean' },
                    limit: { type: 'integer', min: 1, max: 100 }
                },
                additionalProperties: false
            }
        }
    );

    actionRegistry.register(
        'working-memory.add',
        'Добавление краткосрочной задачи, обещания, напоминания или контекста.',
        async ({ input, services, context }) => {
            if (!services.workingMemory || typeof services.workingMemory.add !== 'function') {
                throw new Error('Сервис краткосрочной памяти не подключён.');
            }
            return services.workingMemory.add({
                kind: input.kind,
                content: input.content,
                source: input.source,
                expiresAt: input.expiresAt
            }, { actor: context.actor, reason: input.reason });
        },
        {
            permission: 'memory.write',
            inputSchema: {
                type: 'object',
                required: ['kind', 'content', 'source', 'reason'],
                properties: {
                    kind: { type: 'string', enum: ['task', 'promise', 'reminder', 'responsibility', 'context'] },
                    content: { type: 'string', minLength: 1, maxLength: 5000 },
                    source: { type: 'string', minLength: 1, maxLength: 256 },
                    reason: { type: 'string', minLength: 1, maxLength: 1000 },
                    expiresAt: { type: 'string', minLength: 1 }
                },
                additionalProperties: false
            }
        }
    );

    actionRegistry.register(
        'working-memory.update',
        'Обновить содержание, источник или срок краткосрочной записи.',
        async ({ input, services, context }) => {
            const changes = {};
            for (const field of ['content', 'source', 'expiresAt']) {
                if (input[field] !== undefined) changes[field] = input[field];
            }
            return services.workingMemory.update(
                input.id,
                changes,
                { actor: context.actor, reason: input.reason }
            );
        },
        {
            permission: 'memory.write',
            inputSchema: {
                type: 'object',
                required: ['id', 'reason'],
                properties: {
                    id: { type: 'string', minLength: 1, maxLength: 128 },
                    content: { type: 'string', minLength: 1, maxLength: 5000 },
                    source: { type: 'string', minLength: 1, maxLength: 256 },
                    expiresAt: { type: 'string', minLength: 1 },
                    reason: { type: 'string', minLength: 1, maxLength: 1000 }
                },
                additionalProperties: false
            }
        }
    );

    actionRegistry.register(
        'working-memory.history',
        'Получить историю изменений краткосрочной памяти.',
        async ({ input, services }) => services.workingMemory.getHistory(input.id ?? null),
        {
            permission: 'memory.read',
            inputSchema: {
                type: 'object',
                properties: {
                    id: { type: 'string', minLength: 1, maxLength: 128 }
                },
                additionalProperties: false
            }
        }
    );

    actionRegistry.register(
        'working-memory.complete',
        'Отметить краткосрочную запись как выполненную.',
        async ({ input, services, context }) => services.workingMemory.complete(
            input.id,
            { actor: context.actor, reason: input.reason }
        ),
        {
            permission: 'memory.write',
            inputSchema: {
                type: 'object',
                required: ['id', 'reason'],
                properties: {
                    id: { type: 'string', minLength: 1, maxLength: 128 },
                    reason: { type: 'string', minLength: 1, maxLength: 1000 }
                },
                additionalProperties: false
            }
        }
    );

    actionRegistry.register(
        'working-memory.cancel',
        'Отменить краткосрочную запись, сохранив её в истории.',
        async ({ input, services, context }) => services.workingMemory.cancel(
            input.id,
            { actor: context.actor, reason: input.reason }
        ),
        {
            permission: 'memory.delete',
            inputSchema: {
                type: 'object',
                required: ['id', 'reason'],
                properties: {
                    id: { type: 'string', minLength: 1, maxLength: 128 },
                    reason: { type: 'string', minLength: 1, maxLength: 1000 }
                },
                additionalProperties: false
            }
        }
    );

    actionRegistry.register(
        'knowledge.analyze',
        'Анализ знаний и связей в памяти.',
        async ({ input, services }) => {
            const knowledge = requireKnowledge(services);

            return knowledge.analyze(
                input.query,
                { limit: input.limit }
            );
        },
        {
            permission: 'memory.read',
            inputSchema: {
                type: 'object',
                required: ['query'],
                properties: {
                    query: {
                         type: 'string',
                        minLength: 1,
                        nonEmpty: true
                    },
                    limit: {
                        type: 'integer',
                        min: 1,
                        max: 100
                    }
                },
                additionalProperties: false
            }
        }
    );


    actionRegistry.register(
        'knowledge.context',
        'Подготовка компактного контекста знаний.',
        async ({ input, services }) => {
            const knowledge = requireKnowledge(services);
            const builder = requireKnowledgeContextBuilder(services);

            const analysisOptions = {};

            if (input.limit !== undefined) {
                analysisOptions.limit = input.limit;
            }

            const analysis = await knowledge.analyze(
                input.query,
                analysisOptions
            );

            const builderOptions = {};

            if (input.maxCharacters !== undefined) {
                builderOptions.maxCharacters = input.maxCharacters;
            }

            return builder.build(analysis, builderOptions);
        },
        {
            permission: 'memory.read',
            inputSchema: {
                type: 'object',
                required: ['query'],
                properties: {
                    query: {
                        type: 'string',
                        minLength: 1,
                        nonEmpty: true
                    },
                    limit: {
                        type: 'integer',
                        min: 1,
                        max: 100
                    },
                    maxCharacters: {
                        type: 'integer',
                        min: 1,
                        max: Number.MAX_SAFE_INTEGER
                    }
                },
                additionalProperties: false
            }
        }
    );


    actionRegistry.register(
        'memory.get',
        'Получение одной записи памяти.',
        async ({ input, services }) => {
            const memory = requireMemory(services);
            return memory.get(input.id);
        },
        {
            permission: 'memory.read',
            inputSchema: {
                type: 'object',
                required: ['id'],
                properties: {
                    id: {
                        type: 'string',
                        minLength: 1
                    }
                },
                additionalProperties: false
            }
        }
    );

    actionRegistry.register(
        'memory.history',
        'Получение истории изменений памяти.',
        async ({ input, services }) => {
            const memory = requireMemory(services);

            return memory.getHistory(
                input.id,
                { limit: input.limit }
            );
        },
        {
            permission: 'memory.read',
            inputSchema: {
                type: 'object',
                properties: {
                    id: {
                        type: 'string',
                        minLength: 1
                    },
                    limit: {
                        type: 'integer',
                        min: 1,
                        max: 100
                    }
                },
                additionalProperties: false
            }
        }
    );

    // --------------------------------------------------
    // Добавление и изменение записей
    // --------------------------------------------------

    actionRegistry.register(
        'memory.add',
        'Добавление новой записи в память.',
        async ({ input, services, context }) => {
            const memory = requireMemory(services);

            const {
                eventSource,
                reason,
                ...entryData
            } = input;

            return memory.add(
                entryData,
                createEventMetadata(context, input)
            );
        },
        {
            permission: 'memory.write',
            inputSchema: {
                type: 'object',
                required: [
                    'type',
                    'content',
                    'source',
                    'eventSource',
                    'reason'
                ],
                properties: {
                    type: {
                        type: 'string',
                        enum: [
                            'fact',
                            'preference',
                            'project',
                            'rule',
                            'note'
                        ]
                    },
                    content: {
                        type: 'string',
                        minLength: 1
                    },
                    source: {
                        type: 'string',
                        minLength: 1
                    },
                    eventSource: {
                        type: 'string',
                        minLength: 1
                    },
                    reason: {
                        type: 'string',
                        minLength: 1
                    }
                },
                additionalProperties: false
            }
        }
    );

    actionRegistry.register(
        'memory.update',
        'Изменение существующей записи памяти.',
        async ({ input, services, context }) => {
            const memory = requireMemory(services);

            const {
                id,
                eventSource,
                reason,
                ...changes
            } = input;

            return memory.update(
                id,
                changes,
                createEventMetadata(context, input)
            );
        },
        {
            permission: 'memory.write',
            inputSchema: {
                type: 'object',
                required: [
                    'id',
                    'eventSource',
                    'reason'
                ],
                properties: {
                    id: {
                        type: 'string',
                        minLength: 1
                    },
                    type: {
                        type: 'string',
                        enum: [
                            'fact',
                            'preference',
                            'project',
                            'rule',
                            'note'
                        ]
                    },
                    content: {
                        type: 'string',
                        minLength: 1
                    },
                    source: {
                        type: 'string',
                        minLength: 1
                    },
                    eventSource: {
                        type: 'string',
                        minLength: 1
                    },
                    reason: {
                        type: 'string',
                        minLength: 1
                    }
                },
                additionalProperties: false
            }
        }
    );

    // --------------------------------------------------
    // Подтверждение и отклонение
    // --------------------------------------------------

    actionRegistry.register(
        'memory.confirm',
        'Подтверждение достоверности записи памяти.',
        async ({ input, services, context }) => {
            const memory = requireMemory(services);

            return memory.confirm(
                input.id,
                createEventMetadata(context, input)
            );
        },
        {
            permission: 'memory.confirm',
            inputSchema: {
                type: 'object',
                required: [
                    'id',
                    'eventSource',
                    'reason'
                ],
                properties: {
                    id: {
                        type: 'string',
                        minLength: 1
                    },
                    eventSource: {
                        type: 'string',
                        minLength: 1
                    },
                    reason: {
                        type: 'string',
                        minLength: 1
                    }
                },
                additionalProperties: false
            }
        }
    );

    actionRegistry.register(
        'memory.reject',
        'Отклонение недостоверной записи памяти.',
        async ({ input, services, context }) => {
            const memory = requireMemory(services);

            return memory.reject(
                input.id,
                createEventMetadata(context, input)
            );
        },
        {
            permission: 'memory.confirm',
            inputSchema: {
                type: 'object',
                required: [
                    'id',
                    'eventSource',
                    'reason'
                ],
                properties: {
                    id: {
                        type: 'string',
                        minLength: 1
                    },
                    eventSource: {
                        type: 'string',
                        minLength: 1
                    },
                    reason: {
                        type: 'string',
                        minLength: 1
                    }
                },
                additionalProperties: false
            }
        }
    );

    // --------------------------------------------------
    // Удаление записей
    // --------------------------------------------------

    actionRegistry.register(
        'memory.delete',
        'Удаление записи памяти.',
        async ({ input, services, context }) => {
            const memory = requireMemory(services);

            return memory.delete(
                input.id,
                createEventMetadata(context, input)
            );
        },
        {
            permission: 'memory.delete',
            inputSchema: {
                type: 'object',
                required: [
                    'id',
                    'eventSource',
                    'reason'
                ],
                properties: {
                    id: {
                        type: 'string',
                        minLength: 1
                    },
                    eventSource: {
                        type: 'string',
                        minLength: 1
                    },
                    reason: {
                        type: 'string',
                        minLength: 1
                    }
                },
                additionalProperties: false
            }
        }
    );

    // --------------------------------------------------
    // Дубликаты
    // --------------------------------------------------

    actionRegistry.register(
        'memory.duplicates',
        'Поиск потенциальных дубликатов записей памяти.',
        async ({ services }) => {
            const memory = requireMemory(services);
            return memory.findDuplicates();
        },
        {
            permission: 'memory.read',
            inputSchema: {
                type: 'object',
                properties: {},
                additionalProperties: false
            }
        }
    );

    // --------------------------------------------------
    // Связи между записями
    // --------------------------------------------------

    actionRegistry.register(
        'memory.link',
        'Создание связи между двумя записями памяти.',
        async ({ input, services, context }) => {
            const memory = requireMemory(services);

            const {
                fromId,
                toId,
                type,
                source,
                eventSource,
                reason
            } = input;

            return memory.link(
                fromId,
                toId,
                type,
                source,
                createEventMetadata(context, input)
            );
        },
        {
            permission: 'memory.write',
            inputSchema: {
                type: 'object',
                required: [
                    'fromId',
                    'toId',
                    'type',
                    'source',
                    'eventSource',
                    'reason'
                ],
                properties: {
                    fromId: {
                        type: 'string',
                        minLength: 1
                    },
                    toId: {
                        type: 'string',
                        minLength: 1
                    },
                    type: {
                        type: 'string',
                        enum: [
                            'related',
                            'supports',
                            'contradicts'
                        ]
                    },
                    source: {
                        type: 'string',
                        minLength: 1
                    },
                    eventSource: {
                        type: 'string',
                        minLength: 1
                    },
                    reason: {
                        type: 'string',
                        minLength: 1
                    }
                },
                additionalProperties: false
            }
        }
    );

    actionRegistry.register(
        'memory.relations',
        'Получение связей записи памяти.',
        async ({ input, services }) => {
            const memory = requireMemory(services);
            return memory.getRelations(input.id);
        },
        {
            permission: 'memory.read',
            inputSchema: {
                type: 'object',
                required: ['id'],
                properties: {
                    id: {
                        type: 'string',
                        minLength: 1
                    }
                },
                additionalProperties: false
            }
        }
    );

    actionRegistry.register(
        'memory.unlink',
        'Удаление связи между записями памяти.',
        async ({ input, services, context }) => {
            const memory = requireMemory(services);
            
            const {
                relationId,
                eventSource,
                reason
            } = input;

            return memory.unlink(
                relationId,
                createEventMetadata(context, input)
            );
        },
        {
            permission: 'memory.delete',
            inputSchema: {
                type: 'object',
                required: [
                    'relationId',
                    'eventSource',
                    'reason'
                ],
                properties: {
                    relationId: {
                        type: 'string',
                        minLength: 1
                    },
                    eventSource: {
                        type: 'string',
                        minLength: 1
                    },
                    reason: {
                        type: 'string',
                        minLength: 1
                    }
                },
                additionalProperties: false
            }
        }
    );
}

module.exports = registerCoreActions;






