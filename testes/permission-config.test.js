'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const loadPermissionConfig = require('../src/security/permission-config');
const PermissionManager = require('../src/security/permission-manager');

const TEST_PERMISSION_CATALOG = Object.freeze(['files.read', 'system.read']);

function createTempConfig(content) {
    const directory = fs.mkdtempSync(
        path.join(os.tmpdir(), 'karina-permissions-')
    );

    const filePath = path.join(directory, 'permissions.json');

    fs.writeFileSync(filePath, content, 'utf8');

    return {
        filePath,
        cleanup() {
            fs.rmSync(directory, {
                recursive: true,
                force: true
            });
        }
    };
}

test('Загрузка корректной конфигурации работает', () => {
    const file = createTempConfig(
        JSON.stringify({
            permissions: ['files.read', 'system.read']
        })
    );

    try {
        const permissions = loadPermissionConfig(file.filePath, {
            allowedPermissions: TEST_PERMISSION_CATALOG
        });

        assert.deepEqual(
            permissions,
            ['files.read', 'system.read']
        );
    } finally {
        file.cleanup();
    }
});

test('Пустой список разрешений загружается', () => {
    const file = createTempConfig(
        JSON.stringify({ permissions: [] })
    );

    try {
        const permissions = loadPermissionConfig(file.filePath);

        assert.deepEqual(permissions, []);
    } finally {
        file.cleanup();
    }
});

test('Повреждённый JSON отклоняется', () => {
    const file = createTempConfig('{ invalid json }');

    try {
        assert.throws(
            () => loadPermissionConfig(file.filePath),
            /Не удалось прочитать конфигурацию/
        );
    } finally {
        file.cleanup();
    }
});

test('Отсутствующий файл отклоняется', () => {
    const missingPath = path.join(
        os.tmpdir(),
        'karina-missing-permissions.json'
    );

    assert.throws(
        () => loadPermissionConfig(missingPath),
        /Файл конфигурации разрешений не найден/
    );
});

test('Отсутствующий массив permissions отклоняется', () => {
    const file = createTempConfig(
        JSON.stringify({ settings: {} })
    );

    try {
        assert.throws(
            () => loadPermissionConfig(file.filePath),
            /ожидается массив permissions/
        );
    } finally {
        file.cleanup();
    }
});

test('Некорректные элементы списка разрешений отклоняются', () => {
    const file = createTempConfig(
        JSON.stringify({
            permissions: ['files.read', '', 123]
        })
    );

    try {
        assert.throws(
            () => loadPermissionConfig(file.filePath, {
                allowedPermissions: TEST_PERMISSION_CATALOG
            }),
            /некорректное разрешение/
        );
    } finally {
        file.cleanup();
    }
});


test('Default permissions include every permission required by memory actions', () => {
    const configPath = path.join(__dirname, '..', 'config', 'permissions.json');
    const permissions = loadPermissionConfig(configPath);

    assert.deepEqual(
        new Set(permissions),
        new Set([
            'memory.read',
            'memory.write',
            'memory.delete',
            'memory.confirm'
        ])
    );

    const permissionManager = new PermissionManager(permissions);
    assert.equal(permissionManager.has('memory.confirm'), true);
});


test('Разрешение вне доверенного каталога отклоняется', () => {
    const file = createTempConfig(JSON.stringify({ permissions: ['system.admin'] }));
    try {
        assert.throws(
            () => loadPermissionConfig(file.filePath),
            /отсутствует в доверенном каталоге/
        );
    } finally {
        file.cleanup();
    }
});

test('Дублирующиеся разрешения отклоняются', () => {
    const file = createTempConfig(JSON.stringify({ permissions: ['memory.read', 'MEMORY.READ'] }));
    try {
        assert.throws(
            () => loadPermissionConfig(file.filePath),
            /Повторяющееся разрешение/
        );
    } finally {
        file.cleanup();
    }
});


test('Неизвестные поля конфигурации разрешений отклоняются', () => {
    const file = createTempConfig(JSON.stringify({ permissions: ['memory.read'], allowAll: true }));
    try {
        assert.throws(
            () => loadPermissionConfig(file.filePath),
            /Неизвестное поле/
        );
    } finally {
        file.cleanup();
    }
});

test('Некорректные идентификаторы в доверенном каталоге отклоняются', () => {
    const configPath = path.join(__dirname, '..', 'config', 'permissions.json');
    assert.throws(
        () => loadPermissionConfig(configPath, {
            allowedPermissions: ['not-a-permission']
        }),
        /Каталог содержит некорректный идентификатор/
    );
});
