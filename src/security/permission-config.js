'use strict';

const fs = require('node:fs');
const path = require('node:path');
const DEFAULT_PERMISSION_CATALOG = require('./permission-catalog');

const CONFIG_PATH = path.join(
    __dirname,
    '..',
    '..',
    'config',
    'permissions.json'
);

function loadPermissionConfig(configPath = CONFIG_PATH, options = {}) {
    if (options === null || typeof options !== 'object' || Array.isArray(options)) {
        throw new TypeError('Параметры загрузчика разрешений должны быть объектом.');
    }

    for (const key of Object.keys(options)) {
        if (key !== 'allowedPermissions') {
            throw new TypeError(`Неизвестный параметр загрузчика разрешений: ${key}.`);
        }
    }

    const allowedPermissions = options.allowedPermissions ?? DEFAULT_PERMISSION_CATALOG;
    if (!Array.isArray(allowedPermissions)) {
        throw new TypeError('Каталог разрешений должен быть массивом.');
    }

    const catalog = new Set(allowedPermissions.map(permission => {
        if (typeof permission !== 'string' || !permission.trim()) {
            throw new TypeError('Каталог содержит некорректное разрешение.');
        }
        const normalized = permission.trim().toLowerCase();
        if (!/^[a-z][a-z0-9_-]*(\.[a-z][a-z0-9_-]*)+$/.test(normalized)) {
            throw new TypeError(`Каталог содержит некорректный идентификатор: ${permission}.`);
        }
        return normalized;
    }));

    if (!fs.existsSync(configPath)) {
        throw new Error(
            `Файл конфигурации разрешений не найден: ${configPath}`
        );
    }

    let config;

    try {
        const content = fs.readFileSync(configPath, 'utf8');
        config = JSON.parse(content);
    } catch (error) {
        throw new Error(
            `Не удалось прочитать конфигурацию разрешений: ${error.message}`
        );
    }

    if (
        !config ||
        typeof config !== 'object' ||
        Array.isArray(config) ||
        !Array.isArray(config.permissions)
    ) {
        throw new Error(
            'Некорректная конфигурация: ожидается массив permissions.'
        );
    }

    for (const key of Object.keys(config)) {
        if (key !== 'permissions') {
            throw new Error(`Неизвестное поле "${key}" в конфигурации разрешений.`);
        }
    }

    const normalized = [];
    const seen = new Set();
    for (const permission of config.permissions) {
        if (
            typeof permission !== 'string' ||
            !permission.trim()
        ) {
            throw new Error(
                'Конфигурация содержит некорректное разрешение.'
            );
        }

        const value = permission.trim().toLowerCase();
        if (!catalog.has(value)) {
            throw new Error(`Разрешение отсутствует в доверенном каталоге: ${value}.`);
        }
        if (seen.has(value)) {
            throw new Error(`Повторяющееся разрешение в конфигурации: ${value}.`);
        }
        seen.add(value);
        normalized.push(value);
    }

    return normalized;
}

module.exports = loadPermissionConfig;
