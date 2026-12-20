'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');

const PermissionManager = require('../src/security/permission-manager');

const TEST_PERMISSION_CATALOG = Object.freeze([
    'files.read', 'files.write', 'system.read', 'file.read'
]);

function createManager(initialPermissions = [], auditLogger = null) {
    return new PermissionManager(initialPermissions, auditLogger, {
        allowedPermissions: TEST_PERMISSION_CATALOG
    });
}

test('Новые разрешения по умолчанию отсутствуют', () => {
    const manager = new PermissionManager();

    assert.equal(manager.isAllowed('memory.read'), false);
});

test('Выдача разрешения работает', () => {
    const manager = createManager();

    manager.grant('files.read');

    assert.equal(manager.isAllowed('files.read'), true);
});

test('Отзыв разрешения работает', () => {
    const manager = createManager(['files.read']);

    const result = manager.revoke('files.read');

    assert.equal(result, true);
    assert.equal(manager.isAllowed('files.read'), false);
});

test('Запрещённое действие вызывает ошибку', () => {
    const manager = createManager();

    assert.throws(() => {
        manager.require('files.write');
    }, /Доступ запрещён/);
});

test('Разрешённое действие проходит проверку', () => {
    const manager = createManager(['system.read']);

    assert.equal(manager.require('system.read'), true);
});

test('Названия разрешений нормализуются', () => {
    const manager = createManager();

    manager.grant(' FILES.READ ');

    assert.equal(manager.isAllowed('files.read'), true);
});

test('Пустое название разрешения отклоняется', () => {
    const manager = createManager();

    assert.throws(() => {
        manager.grant('   ');
    }, /непустой строкой/);
});

test('Получение списка разрешений работает', () => {
    const manager = createManager([
        'files.read',
        'system.read'
    ]);

    assert.deepEqual(
        manager.getAll().sort(),
        ['files.read', 'system.read']
    );
});


test('Выдача разрешения записывается в журнал аудита', () => {
    const events = [];

    const manager = createManager([], (event, details) => {
        events.push({ event, details });
    });

    manager.grant('file.read');

    assert.equal(events.length, 1);
    assert.equal(events[0].event, 'permission.granted');
    assert.equal(events[0].details.permission, 'file.read');
});

test('Отзыв разрешения записывается в журнал аудита', () => {
    const events = [];

    const manager = createManager([], (event, details) => {
        events.push({ event, details });
    });

    manager.grant('file.read');
    manager.revoke('file.read');

    assert.equal(events.length, 2);
    assert.equal(events[1].event, 'permission.revoked');
    assert.equal(events[1].details.permission, 'file.read');
});

test('Ошибка аудита не позволяет выдать разрешение', () => {
    const manager = createManager([], () => {
        throw new Error('Ошибка записи журнала');
    });

    assert.throws(
        () => manager.grant('file.read'),
        /Ошибка записи журнала/
    );

    assert.equal(manager.isAllowed('file.read'), false);
});

test('Ошибка аудита не позволяет отозвать разрешение', () => {
    let shouldFail = false;

    const manager = createManager([], () => {
        if (shouldFail) {
            throw new Error('Ошибка записи журнала');
        }
    });

    manager.grant('file.read');
    shouldFail = true;

    assert.throws(
        () => manager.revoke('file.read'),
        /Ошибка записи журнала/
    );

    assert.equal(manager.isAllowed('file.read'), true);
});


test('Асинхронный audit logger отклоняется до изменения разрешений', () => {
    const manager = createManager([], async () => {});

    assert.throws(
        () => manager.grant('file.read'),
        /синхронно/
    );
    assert.equal(manager.isAllowed('file.read'), false);
});

test('Асинхронный audit logger не позволяет отозвать действующее разрешение', () => {
    let asyncMode = false;
    const manager = createManager([], () => {
        if (asyncMode) {
            return Promise.resolve();
        }
    });

    manager.grant('file.read');
    asyncMode = true;

    assert.throws(
        () => manager.revoke('file.read'),
        /синхронно/
    );
    assert.equal(manager.isAllowed('file.read'), true);
});


test('Неизвестные разрешения нельзя выдавать или проверять', () => {
    const manager = new PermissionManager();

    assert.throws(() => manager.grant('system.admin'), /не входит в доверенный каталог/);
    assert.throws(() => manager.isAllowed('system.admin'), /не входит в доверенный каталог/);
    assert.throws(() => manager.require('system.admin'), /не входит в доверенный каталог/);
});

test('Начальная конфигурация не может содержать разрешение вне каталога', () => {
    assert.throws(
        () => new PermissionManager(['system.admin']),
        /не входит в доверенный каталог/
    );
});
