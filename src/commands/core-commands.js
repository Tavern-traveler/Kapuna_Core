
'use strict';

function formatActionResult(execution) {
    if (!execution.success) {
        return `Ошибка действия (${execution.code}): ${execution.message}`;
    }

    if (
        execution.result === null ||
        execution.result === undefined
    ) {
        return 'Операция выполнена. Запись не найдена или результат отсутствует.';
    }

    if (
        Array.isArray(execution.result) &&
        execution.result.length === 0
    ) {
        return 'Записей не найдено.';
    }

    return JSON.stringify(execution.result, null, 2);
}

function parseJsonArguments(rawArguments) {
    const source = rawArguments.trim();

    if (!source) {
        return {};
    }

    let parsed;

    try {
        parsed = JSON.parse(source);
    } catch {
        throw new Error(
            'Некорректный JSON. Проверьте кавычки, запятые и скобки.'
        );
    }

    if (
        parsed === null ||
        typeof parsed !== 'object' ||
        Array.isArray(parsed)
    ) {
        throw new Error(
            'Аргументы должны быть JSON-объектом.'
        );
    }

    return parsed;
}

function registerCoreCommands(registry, permissions, actionRegistry, approvalControl = null, llmConversationSession = null, llmToolRequestOrchestrator = null) {
    if (llmConversationSession) {
        registry.register(
            'диалог',
            'Отправляет текстовое сообщение в безопасную LLM-сессию без доступа к инструментам.',
            async ({ arguments: rawMessage = '' }) => {
                const message = typeof rawMessage === 'string' ? rawMessage.trim() : '';
                if (!message) {
                    return 'Использование: диалог <сообщение>\nОчистить историю: диалог очистить';
                }
                if (message.toLowerCase() === 'очистить') {
                    const cleared = llmConversationSession.clear();
                    return cleared.success
                        ? 'История текущего диалога очищена.'
                        : `Не удалось очистить диалог (${cleared.code}): ${cleared.message}`;
                }

                const response = await llmConversationSession.send(message);
                if (!response.success) {
                    return `Диалог не выполнен (${response.code}): ${response.message}`;
                }
                return response.result.content;
            }
        );
    }
    if (llmToolRequestOrchestrator) {
        registry.register(
            'инструменты',
            'Отправляет запрос Карине с ограниченным набором инструментов только для чтения; вызовы становятся предложениями и не выполняются автоматически.',
            async ({ arguments: rawMessage = '' }) => {
                const message = typeof rawMessage === 'string' ? rawMessage.trim() : '';
                if (!message) return 'Использование: инструменты <сообщение>\nПроверить ожидающие предложения: предложения';
                const response = await llmToolRequestOrchestrator.requestUserMessage(message);
                if (!response.success) {
                    return `Запрос не выполнен (${response.code}): ${response.message}`;
                }
                const proposalNotice = response.result.proposals.length > 0
                    ? `\n\nПодготовлено предложений: ${response.result.proposals.length}. Они не выполнялись. Используй команду «предложения» для просмотра.`
                    : '\n\nМодель не предложила действий.';
                return `${response.result.content || 'Модель не вернула текстовый ответ.'}${proposalNotice}`;
            }
        );
    }

    if (approvalControl) {
        registry.register(
            'предложения',
            'Показывает действия, предложенные моделью и ожидающие решения человека.',
            () => {
                const pending = approvalControl.listPending();
                if (pending.length === 0) return 'Нет предложений, ожидающих подтверждения.';
                return [
                    'Предложения модели (ничего не выполняется без отдельного подтверждения):',
                    ...pending.map(proposal => [
                        `ID: ${proposal.proposalId}`,
                        `Действие: ${proposal.name}`,
                        `Разрешение: ${proposal.permission}`,
                        `Аргументы: ${JSON.stringify(proposal.arguments)}`,
                        `Истекает: ${proposal.expiresAt}`,
                        `Для выполнения вручную введи: подтвердить ${proposal.proposalId}`,
                        `Для отказа введи: отклонить ${proposal.proposalId}`
                    ].join('\n'))
                ].join('\n\n');
            }
        );

        registry.register(
            'подтвердить',
            'Подтверждает ровно одно показанное предложение модели.',
            async ({ arguments: proposalId = '' }) => {
                const id = proposalId.trim();
                if (!id || /\s/.test(id)) return 'Укажи один ID предложения. Сначала используй команду «предложения».';
                const execution = await approvalControl.approveFromCli(id);
                return execution.success
                    ? `Подтверждённое действие «${execution.result.action}» выполнено.\n${JSON.stringify(execution.result.result, null, 2)}`
                    : `Действие не выполнено (${execution.code}): ${execution.message}`;
            }
        );

        registry.register(
            'отклонить',
            'Отклоняет одно предложение модели без выполнения.',
            ({ arguments: proposalId = '' }) => {
                const id = proposalId.trim();
                if (!id || /\s/.test(id)) return 'Укажи один ID предложения.';
                const result = approvalControl.rejectFromCli(id);
                return result.success
                    ? `Предложение ${id} отклонено. Действие не выполнялось.`
                    : `Не удалось отклонить предложение (${result.code}): ${result.message}`;
            }
        );
    }

    registry.register(
        'помощь',
        'Показывает список доступных команд.',
        ({ registry }) => {
            const commands = registry.getAll();

            return [
                'Доступные команды:',
                ...commands.map(command =>
                    `  ${command.name} — ${command.description}`
                )
            ].join('\n');
        }
    );

    registry.register(
        'статус',
        'Показывает состояние ядра.',
        ({ application }) => {
            const status = application.getStatus();

            return [
                `Состояние ядра: ${status.state}`,
                `Время работы: ${status.uptimeSeconds} сек.`
            ].join('\n');
        }
    );

    registry.register(
        'system.status',
        'Получает состояние ядра через реестр действий.',
        async () => {
            const execution = await actionRegistry.execute(
                'system.status',
                {},
                { actor: 'user' }
            );

            if (!execution.success) {
                return `Ошибка действия: ${execution.message}`;
            }

            return [
                'Результат системного действия:',
                JSON.stringify(execution.result, null, 2)
            ].join('\n');
        }
    );


    registry.register(
        'выполнить',
        'Запускает зарегистрированное системное действие.',
        async ({ arguments: actionArguments }) => {
            if (
                typeof actionArguments !== 'string' ||
                !actionArguments.trim()
            ) {
                return 'Не указано название действия.';
            }

            const normalizedArguments = actionArguments.trim();
            const separatorIndex = normalizedArguments.search(/\s/);

            const actionName = separatorIndex === -1
                ? normalizedArguments
                : normalizedArguments.slice(0, separatorIndex);

            const jsonArguments = separatorIndex === -1
                ? ''
                : normalizedArguments.slice(separatorIndex).trim();

            let input = {};

            if (jsonArguments) {
                try {
                    input = JSON.parse(jsonArguments);
                } catch {
                    return 'Некорректный JSON аргументов действия.';
                }

                if (
                    input === null ||
                    typeof input !== 'object' ||
                    Array.isArray(input)
                ) {
                    return 'Аргументы действия должны быть JSON-объектом.';
                }
            }

            const execution = await actionRegistry.execute(
                actionName,
                input,
                { actor: 'user' }
            );

            if (!execution.success) {
                return `Ошибка действия (${execution.code}): ${execution.message}`;
            }

            return [
                `Действие "${actionName}" выполнено.`,
                JSON.stringify(execution.result, null, 2)
            ].join('\n');
        }
    );


    registry.register(
        'память',
        'Управляет записями долговременной памяти.',
        async ({ arguments: rawArguments = '' }) => {
            if (typeof rawArguments !== 'string') {
                return 'Аргументы команды должны быть строкой.';
            }

            const trimmed = rawArguments.trim();

            if (!trimmed) {
                return [
                    'Команды памяти:',
                    '',
                    'Чтение:',
                    '  память список [JSON]',
                    '  память поиск {"query":"текст"}',
                    '  память получить {"id":"ID"}',
                    '  память история {"id":"ID","limit":20}',
                    '  память дубликаты',
                    '  память связи {"id":"ID"}',
                    '',
                    'Изменение:',
                    '  память добавить {"type":"fact","content":"текст","source":"источник записи","eventSource":"CLI","reason":"причина добавления"}',
                    '  память изменить {"id":"ID","content":"новый текст","eventSource":"CLI","reason":"причина изменения"}',
                    '  память подтвердить {"id":"ID","eventSource":"CLI","reason":"основание подтверждения"}',
                    '  память отклонить {"id":"ID","eventSource":"CLI","reason":"основание отклонения"}',
                    '  память удалить {"id":"ID","eventSource":"CLI","reason":"причина удаления"}',
                    '',
                    'Связи:',
                    '  память связать {"fromId":"ID","toId":"ID","type":"related","source":"источник","eventSource":"CLI","reason":"причина связи"}',
                    '  память отвязать {"relationId":"ID","eventSource":"CLI","reason":"причина удаления связи"}',
                    '',
                    'Варианты типа связи: related, supports, contradicts.',
                    'Варианты типа записи: fact, preference, project, rule, note.'
                ].join('\n');
            }

            const separator = trimmed.search(/\s/);

            const operation = separator === -1
                ? trimmed.toLowerCase()
                : trimmed.slice(0, separator).toLowerCase();

            const jsonArguments = separator === -1
                ? ''
                : trimmed.slice(separator).trim();

            const actionNames = {
                список: 'memory.list',
                поиск: 'memory.search',
                добавить: 'memory.add',
                получить: 'memory.get',
                история: 'memory.history',
                изменить: 'memory.update',
                подтвердить: 'memory.confirm',
                отклонить: 'memory.reject',
                удалить: 'memory.delete',
                дубликаты: 'memory.duplicates',
                связать: 'memory.link',
                связи: 'memory.relations',
                отвязать: 'memory.unlink'
            };

            const actionName = actionNames[operation];

            if (!actionName) {
                return `Неизвестная операция памяти: "${operation}". Используйте "память" для справки.`;
            }

            let input;

            try {
                input = parseJsonArguments(jsonArguments);
            } catch (error) {
                return error.message;
            }

            const execution = await actionRegistry.execute(
                actionName,
                input,
                { actor: 'user' }
            );

            return formatActionResult(execution);
        }
    );

    registry.register(
        'действия',
        'Показывает список зарегистрированных системных действий.',
        () => {
            const actions = actionRegistry.getAll();

            if (actions.length === 0) {
                return 'Системные действия пока не зарегистрированы.';
            }

            return [
                'Зарегистрированные системные действия:',
                ...actions.map(action => {
                    const permission = action.permission
                        ? ` [разрешение: ${action.permission}]`
                        : ' [без дополнительного разрешения]';

                    return `  ${action.name} — ${action.description}${permission}`;
                })
            ].join('\n');
        }
    );

    registry.register(
        'разрешения',
        'Показывает выданные разрешения.',
        () => {
            const granted = permissions.getAll();

            if (granted.length === 0) {
                return 'У Микки пока нет дополнительных разрешений.';
            }

            return [
                'Выданные разрешения:',
                ...granted.map(permission => `  - ${permission}`)
            ].join('\n');
        }
    );

    registry.register(
        'выход',
        'Завершает работу приложения.',
        ({ close }) => {
            close();
            return 'Завершение работы Микки...';
        }
    );
}

module.exports = registerCoreCommands;








