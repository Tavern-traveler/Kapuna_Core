
'use strict';

// Журналирование принадлежит экземпляру Application.
async function safeLog(logger, level, message, details = null) {
    if (!logger || typeof logger[level] !== 'function') {
        return;
    }

    try {
        await logger[level](message, details);
    } catch {
        // Ошибка записи не должна прерывать работу приложения.
    }
}

class Application {
    constructor(config = null, options = {}) {
        this.config = config || {
            name: 'Карина Хитори',
            technicalName: 'karina-core',
            description: 'Karina Hitori Personal Assistant Core'
        };
        
        if (
            !options ||
            typeof options !== 'object' ||
            (options.logger !== undefined && options.logger !== null && typeof options.logger !== 'object')
        ) {
            throw new TypeError('Некорректные параметры приложения.');
        }

        this.logger = Object.prototype.hasOwnProperty.call(options, 'logger')
            ? options.logger
            : require('./logger');
        this.isRunning = false;
        this.isStopping = false;
        this.startedAt = null;

        // Хранит текущую операцию запуска.
        this.startPromise = null;
        this.stopPromise = null;
    }

    start() {
    // Если остановка ещё выполняется, ждём её завершения.
    if (this.stopPromise) {
        return this.stopPromise.then(() => this.start());
    }

    if (this.isRunning) {
        return safeLog(this.logger, 'warn', 'Ядро уже запущено.');
    }

    // Не допускаем параллельных запусков.
    if (this.startPromise) {
        return this.startPromise;
    }

    const operation = this.performStart();

    this.startPromise = operation.finally(() => {
        this.startPromise = null;
    });

    return this.startPromise;
}

    async performStart() {
        await safeLog(this.logger, 'info', `Запуск ядра ${this.config.name}...`);

        try {
            this.startedAt = new Date();
            this.isRunning = true;

            await safeLog(this.logger, 'info', `Ядро ${this.config.name} успешно запущено.`);
            await safeLog(this.logger, 'info', 'Режим работы: базовый.');
            await safeLog(
                this.logger,
                'info',
                'Подключение LLM и интеллектуальных модулей определяется конфигурацией запуска.'
            );
        } catch (error) {
            this.isRunning = false;

            await safeLog(
                this.logger,
                'error',
                'Не удалось запустить ядро.',
                error.stack
            );

            throw error;
        }
    }

    getStatus() {
    const uptimeSeconds = this.startedAt
        ? Math.floor(
            (Date.now() - this.startedAt.getTime()) / 1000
        )
        : 0;

    if (this.isStopping) {
        return {
            state: 'stopping',
            uptimeSeconds,
            assistantName: this.config.name
        };
    }

    if (!this.isRunning) {
        return {
            state: 'stopped',
            uptimeSeconds: 0,
            assistantName: this.config.name
        };
    }

    return {
        state: 'running',
        uptimeSeconds,
        assistantName: this.config.name
    };
}

    async performStop() {
    this.isStopping = true;

    try {
        await safeLog(
            this.logger,
            'info',
            'Получена команда завершения работы.'
        );

        const status = this.getStatus();

        await safeLog(
            this.logger,
            'info',
            `Время работы ядра: ${status.uptimeSeconds} сек.`
        );

        this.isRunning = false;

        await safeLog(this.logger, 'info', `Ядро ${this.config.name} остановлено.`);        
        // Application owns the running-instance shutdown boundary: do not
        // report a completed stop while the logger still has queued writes.
        if (this.logger && typeof this.logger.flush === 'function') {
            await this.logger.flush();
        }
    } finally {
        this.isStopping = false;
    }
}
    
stop() {
    // Если остановка уже выполняется, присоединяемся к ней.
    if (this.stopPromise) {
        return this.stopPromise;
    }

    // Если запуск ещё выполняется, сначала дожидаемся его.
    if (this.startPromise) {
        return this.startPromise.then(() => this.stop());
    }

    if (!this.isRunning) {
        return Promise.resolve();
    }

    const operation = this.performStop();

    this.stopPromise = operation.finally(() => {
        this.stopPromise = null;
    });

    return this.stopPromise;
}

}

module.exports = Application;