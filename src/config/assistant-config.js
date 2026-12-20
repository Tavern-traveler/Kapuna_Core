'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');

const DEFAULT_CONFIG = {
    name: 'Карина Хитори',
    technicalName: 'karina-core',
    description: 'Karina Khitory Personal Assistant Core',
    visualFeatures: {
        eyeColor: 'огненно-оранжевые'
    },
    version: '0.1.0'
};

function isPlainObject(value) {
    if (value === null || typeof value !== 'object') {
        return false;
    }

    const prototype = Object.getPrototypeOf(value);

    return prototype === Object.prototype || prototype === null;
}

function validateAssistantConfig(config) {
    if (!isPlainObject(config)) {
        throw new TypeError('Конфигурация помощника должна быть объектом.');
    }

    const errors = [];

    // Проверка обязательных полей
    if (typeof config.name !== 'string' || config.name.trim() === '') {
        errors.push('Имя помощника должно быть непустой строкой.');
    }

    if (typeof config.technicalName !== 'string' || config.technicalName.trim() === '') {
        errors.push('Техническое имя должно быть непустой строкой.');
    }

    if (typeof config.description !== 'string') {
        errors.push('Описание должно быть строкой.');
    }

    if (!isPlainObject(config.visualFeatures)) {
        errors.push('Визуальные особенности должны быть объектом.');
    }

    if (typeof config.version !== 'string' || config.version.trim() === '') {
        errors.push('Версия должна быть непустой строкой.');
    }

    // Проверка визуальных особенностей
    if (isPlainObject(config.visualFeatures)) {
        if (typeof config.visualFeatures.eyeColor !== 'string' || 
            config.visualFeatures.eyeColor.trim() === '') {
            errors.push('Цвет глаз должен быть непустой строкой.');
        }
    }

    if (errors.length > 0) {
        throw new Error(`Ошибки в конфигурации помощника:\n${errors.join('\n')}`);
    }

    return {
        name: config.name.trim(),
        technicalName: config.technicalName.trim(),
        description: config.description,
        visualFeatures: {
            eyeColor: config.visualFeatures.eyeColor.trim()
        },
        version: config.version.trim()
    };
}

async function loadAssistantConfig(configPath = null) {
    let filePath;

    if (configPath) {
        filePath = path.resolve(configPath);
    } else {
        filePath = path.join(
            __dirname,
            '..',
            '..',
            'config',
            'assistant.json'
        );
    }

    try {
        const raw = await fs.readFile(filePath, 'utf8');
        const config = JSON.parse(raw);
        return validateAssistantConfig(config);
    } catch (error) {
        if (error.code === 'ENOENT') {
            console.warn(`Файл конфигурации помощника не найден: ${filePath}. Используется конфигурация по умолчанию.`);
            return validateAssistantConfig(DEFAULT_CONFIG);
        }

        if (error instanceof SyntaxError) {
            throw new Error(`Некорректный JSON в конфигурации помощника: ${filePath}`, { cause: error });
        }

        throw error;
    }
}

module.exports = {
    loadAssistantConfig,
    DEFAULT_CONFIG,
    validateAssistantConfig
};