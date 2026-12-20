
'use strict';

class PermissionManager {
    #permissions;
    #auditLogger;

    constructor(initialPermissions = [], auditLogger = null) {
        this.#permissions = new Set();

        if (
            auditLogger !== null &&
            typeof auditLogger !== 'function'
        ) {
            throw new Error('Некорректный модуль аудита.');
        }

        this.#auditLogger = auditLogger;

        for (const permission of initialPermissions) {
            this.grant(permission);
        }
    }

    #writeAudit(event, details) {
        if (!this.#auditLogger) {
            return;
        }

        const result = this.#auditLogger(event, details);

        if (result && typeof result.then === 'function') {
            Promise.resolve(result).catch(() => {});
            throw new Error('Модуль аудита должен выполнять запись синхронно.');
        }
    }

    validatePermission(permission) {
        if (
            typeof permission !== 'string' ||
            !permission.trim()
        ) {
            throw new Error('Название разрешения должно быть непустой строкой.');
        }

        return permission.trim().toLowerCase();
    }

    grant(permission) {
        const normalized = this.validatePermission(permission);

        if (this.#permissions.has(normalized)) {
            return false;
        }

        // Сначала фиксируем событие, затем выдаём право.
        this.#writeAudit('permission.granted', {
            permission: normalized
        });

        this.#permissions.add(normalized);

        return true;
    }

    revoke(permission) {
        const normalized = this.validatePermission(permission);

        if (!this.#permissions.has(normalized)) {
            return false;
        }

        // Если журналирование не удалось, право остаётся активным.
        this.#writeAudit('permission.revoked', {
            permission: normalized
        });

        return this.#permissions.delete(normalized);
    }

    isAllowed(permission) {
        const normalized = this.validatePermission(permission);
        return this.#permissions.has(normalized);
    }

    require(permission) {
        if (!this.isAllowed(permission)) {
            throw new Error(
                `Доступ запрещён. Отсутствует разрешение: ${permission}`
            );
        }

        return true;
    }

    getAll() {
        return Array.from(this.#permissions);
    }

    // Метод для проверки наличия разрешений без изменения состояния
    has(permission) {
        return this.isAllowed(permission);
    }

    // Метод для получения количества разрешений
    get size() {
        return this.#permissions.size;
    }

    // Метод для проверки пустоты
    get isEmpty() {
        return this.#permissions.size === 0;
    }
}

module.exports = PermissionManager;