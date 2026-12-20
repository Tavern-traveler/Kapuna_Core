'use strict';

const DEFAULT_PERMISSION_CATALOG = require('./permission-catalog');

function normalizeCatalog(allowedPermissions) {
    if (!Array.isArray(allowedPermissions)) {
        throw new TypeError('Каталог разрешений должен быть массивом строк.');
    }

    const catalog = new Set();
    for (const permission of allowedPermissions) {
        if (typeof permission !== 'string' || !permission.trim()) {
            throw new TypeError('Каталог содержит некорректное разрешение.');
        }
        const normalized = permission.trim().toLowerCase();
        if (!/^[a-z][a-z0-9_-]*(\.[a-z][a-z0-9_-]*)+$/.test(normalized)) {
            throw new TypeError(`Некорректный идентификатор разрешения: ${permission}.`);
        }
        catalog.add(normalized);
    }

    return catalog;
}

class PermissionManager {
    #permissions;
    #allowedPermissions;
    #auditLogger;

    constructor(initialPermissions = [], auditLogger = null, options = {}) {
        this.#permissions = new Set();

        if (
            auditLogger !== null &&
            typeof auditLogger !== 'function'
        ) {
            throw new Error('Некорректный модуль аудита.');
        }

        if (options === null || typeof options !== 'object' || Array.isArray(options)) {
            throw new TypeError('Параметры PermissionManager должны быть объектом.');
        }

        for (const key of Object.keys(options)) {
            if (key !== 'allowedPermissions') {
                throw new TypeError(`Неизвестный параметр PermissionManager: ${key}.`);
            }
        }

        this.#allowedPermissions = normalizeCatalog(
            options.allowedPermissions ?? DEFAULT_PERMISSION_CATALOG
        );
        this.#auditLogger = auditLogger;

        if (!Array.isArray(initialPermissions)) {
            throw new TypeError('Начальные разрешения должны быть массивом.');
        }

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

        const normalized = permission.trim().toLowerCase();
        if (!this.#allowedPermissions.has(normalized)) {
            throw new Error(`Разрешение не входит в доверенный каталог: ${normalized}.`);
        }

        return normalized;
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

    has(permission) {
        return this.isAllowed(permission);
    }

    get size() {
        return this.#permissions.size;
    }

    get isEmpty() {
        return this.#permissions.size === 0;
    }
}

module.exports = PermissionManager;
