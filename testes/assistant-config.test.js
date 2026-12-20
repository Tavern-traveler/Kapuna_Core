'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');

const { loadAssistantConfig, validateAssistantConfig, DEFAULT_CONFIG } = require('../src/config/assistant-config');

test('Конфигурация помощника по умолчанию', async (t) => {
    const config = DEFAULT_CONFIG;

    assert.strictEqual(config.name, 'Карина Хитори');
    assert.strictEqual(config.technicalName, 'karina-core');
    assert.strictEqual(config.description, 'Karina Khitory Personal Assistant Core');
    assert.strictEqual(config.visualFeatures.eyeColor, 'огненно-оранжевые');
    assert.strictEqual(config.version, '0.1.0');
});

test('Валидация корректной конфигурации', async (t) => {
    const validConfig = {
        name: 'Тестовый помощник',
        technicalName: 'test-assistant',
        description: 'Тестовый помощник для проверки',
        visualFeatures: {
            eyeColor: 'синие'
        },
        version: '1.0.0'
    };

    const validated = validateAssistantConfig(validConfig);

    assert.strictEqual(validated.name, 'Тестовый помощник');
    assert.strictEqual(validated.technicalName, 'test-assistant');
    assert.strictEqual(validated.description, 'Тестовый помощник для проверки');
    assert.strictEqual(validated.visualFeatures.eyeColor, 'синие');
    assert.strictEqual(validated.version, '1.0.0');
});

test('Валидация конфигурации с пустыми полями', async (t) => {
    const invalidConfig = {
        name: '',
        technicalName: '  ',
        description: '',
        visualFeatures: {
            eyeColor: ''
        },
        version: ''
    };

    assert.throws(
        () => validateAssistantConfig(invalidConfig),
        {
            name: 'Error',
            message: /Ошибки в конфигурации помощника/
        }
    );
});

test('Валидация конфигурации без обязательных полей', async (t) => {
    const invalidConfig = {
        // Отсутствует name
        technicalName: 'test',
        description: 'test',
        visualFeatures: {
            eyeColor: 'test'
        },
        version: '1.0.0'
    };

    assert.throws(
        () => validateAssistantConfig(invalidConfig),
        {
            name: 'Error',
            message: /Имя помощника должно быть непустой строкой/
        }
    );
});

test('Загрузка конфигурации из файла', async (t) => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'karina-test-'));
    const configPath = path.join(tempDir, 'assistant.json');

    const testConfig = {
        name: 'Тестовый помощник',
        technicalName: 'test-core',
        description: 'Тестовый помощник',
        visualFeatures: {
            eyeColor: 'зелёные'
        },
        version: '1.0.0'
    };

    await fs.writeFile(configPath, JSON.stringify(testConfig, null, 2), 'utf8');

    t.after(async () => {
        try {
            await fs.rm(tempDir, { recursive: true, force: true });
        } catch {
            // Игнорируем ошибки очистки
        }
    });

    const config = await loadAssistantConfig(configPath);

    assert.strictEqual(config.name, 'Тестовый помощник');
    assert.strictEqual(config.technicalName, 'test-core');
    assert.strictEqual(config.visualFeatures.eyeColor, 'зелёные');
});

test('Загрузка конфигурации из некорректного JSON', async (t) => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'karina-test-'));
    const configPath = path.join(tempDir, 'assistant.json');

    await fs.writeFile(configPath, '{ некорректный json }', 'utf8');

    t.after(async () => {
        try {
            await fs.rm(tempDir, { recursive: true, force: true });
        } catch {
            // Игнорируем ошибки очистки
        }
    });

    await assert.rejects(
        () => loadAssistantConfig(configPath),
        {
            name: 'Error',
            message: /Некорректный JSON в конфигурации помощника/
        }
    );
});

test('Загрузка конфигурации при отсутствии файла', async (t) => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'karina-test-'));
    const configPath = path.join(tempDir, 'nonexistent.json');

    const config = await loadAssistantConfig(configPath);

    // Должна использоваться конфигурация по умолчанию
    assert.strictEqual(config.name, DEFAULT_CONFIG.name);
    assert.strictEqual(config.technicalName, DEFAULT_CONFIG.technicalName);
    assert.strictEqual(config.visualFeatures.eyeColor, DEFAULT_CONFIG.visualFeatures.eyeColor);
});

test('Загрузка конфигурации с дополнительными полями', async (t) => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'karina-test-'));
    const configPath = path.join(tempDir, 'assistant.json');

    const testConfig = {
        name: 'Тестовый помощник',
        technicalName: 'test-core',
        description: 'Тестовый помощник',
        visualFeatures: {
            eyeColor: 'зелёные',
            additionalField: 'дополнительное поле'
        },
        version: '1.0.0',
        extraField: 'дополнительное поле'
    };

    await fs.writeFile(configPath, JSON.stringify(testConfig, null, 2), 'utf8');

    t.after(async () => {
        try {
            await fs.rm(tempDir, { recursive: true, force: true });
        } catch {
            // Игнорируем ошибки очистки
        }
    });

    const config = await loadAssistantConfig(configPath);

    // Дополнительные поля должны игнорироваться
    assert.strictEqual(config.name, 'Тестовый помощник');
    assert.strictEqual(config.technicalName, 'test-core');
    assert.strictEqual(config.visualFeatures.eyeColor, 'зелёные');
    assert(!config.visualFeatures.additionalField); // Дополнительное поле не должно сохраняться
    assert(!config.extraField); // Дополнительное поле не должно сохраняться
});

test('Валидация конфигурации с некорректным типом поля', async (t) => {
    const invalidConfig = {
        name: 123, // Должно быть строкой
        technicalName: 'test',
        description: 'test',
        visualFeatures: {
            eyeColor: 'test'
        },
        version: '1.0.0'
    };

    assert.throws(
        () => validateAssistantConfig(invalidConfig),
        {
            name: 'Error',
            message: /Имя помощника должно быть непустой строкой/
        }
    );
});

test('Валидация конфигурации с отсутствующими визуальными особенностями', async (t) => {
    const invalidConfig = {
        name: 'Тестовый помощник',
        technicalName: 'test',
        description: 'test',
        visualFeatures: null, // Должно быть объектом
        version: '1.0.0'
    };

    assert.throws(
        () => validateAssistantConfig(invalidConfig),
        {
            name: 'Error',
            message: /Визуальные особенности должны быть объектом/
        }
    );
});