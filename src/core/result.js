
'use strict';

const ERROR_CODES = Object.freeze({
    OK: 'OK',
    COMMAND_NOT_FOUND: 'COMMAND_NOT_FOUND',
    COMMAND_FAILED: 'COMMAND_FAILED',
    ACTION_NOT_FOUND: 'ACTION_NOT_FOUND',
    ACTION_FAILED: 'ACTION_FAILED',
    PERMISSION_DENIED: 'PERMISSION_DENIED',
    PERMISSION_MANAGER_UNAVAILABLE: 'PERMISSION_MANAGER_UNAVAILABLE',
    INVALID_INPUT: 'INVALID_INPUT',
    INTERNAL_ERROR: 'INTERNAL_ERROR',
    LLM_DISABLED: 'LLM_DISABLED',
    LLM_PROVIDER_NOT_CONFIGURED: 'LLM_PROVIDER_NOT_CONFIGURED',
    LLM_PROVIDER_NOT_AVAILABLE: 'LLM_PROVIDER_NOT_AVAILABLE',
    LLM_PROVIDER_DISABLED: 'LLM_PROVIDER_DISABLED',
    LLM_CAPABILITY_UNSUPPORTED: 'LLM_CAPABILITY_UNSUPPORTED',
    LLM_PROVIDER_UNAVAILABLE: 'LLM_PROVIDER_UNAVAILABLE',
    LLM_AUTHENTICATION_FAILED: 'LLM_AUTHENTICATION_FAILED',
    LLM_RATE_LIMITED: 'LLM_RATE_LIMITED',
    LLM_TIMEOUT: 'LLM_TIMEOUT',
    LLM_ABORTED: 'LLM_ABORTED',
    LLM_CONTEXT_OVERFLOW: 'LLM_CONTEXT_OVERFLOW',
    LLM_INVALID_RESPONSE: 'LLM_INVALID_RESPONSE',
    LLM_REQUEST_FAILED: 'LLM_REQUEST_FAILED',
    LLM_INPUT_TOO_LARGE: 'LLM_INPUT_TOO_LARGE',
    LLM_OUTPUT_TOO_LARGE: 'LLM_OUTPUT_TOO_LARGE',
    LLM_TOOL_APPROVAL_REQUIRED: 'LLM_TOOL_APPROVAL_REQUIRED',
    LLM_TOOL_PROPOSAL_NOT_FOUND: 'LLM_TOOL_PROPOSAL_NOT_FOUND',
    LLM_TOOL_PROPOSAL_EXPIRED: 'LLM_TOOL_PROPOSAL_EXPIRED',
    LLM_TOOL_PROPOSAL_ALREADY_USED: 'LLM_TOOL_PROPOSAL_ALREADY_USED',
    LLM_TOOL_AUDIT_FAILED: 'LLM_TOOL_AUDIT_FAILED'
});

function success(result = null) {
    return {
        success: true,
        code: ERROR_CODES.OK,
        result
    };
}

function failure(code, message) {
    if (
        typeof code !== 'string' ||
        !Object.values(ERROR_CODES).includes(code) ||
        code === ERROR_CODES.OK
    ) {
        throw new TypeError('Некорректный код ошибки.');
    }

    if (typeof message !== 'string' || !message.trim()) {
        throw new TypeError('Сообщение об ошибке должно быть непустой строкой.');
    }

    return {
        success: false,
        code,
        message: message.trim()
    };
}

module.exports = {
    ERROR_CODES,
    success,
    failure
};





/*
### `src/core/result.js`

Модуль определяет единый формат результатов выполнения команд и действий.

`ERROR_CODES` содержит допустимые коды состояния и ошибок. Объект защищён через `Object.freeze()`.

Функция `success(result = null)` формирует успешный результат с полями:
- `success: true`;
- `code: ERROR_CODES.OK`;
- `result` — возвращаемые данные или `null`.

Функция `failure(code, message)` формирует неуспешный результат с полями:
- `success: false`;
- `code` — допустимый код ошибки, отличный от `OK`;
- `message` — непустое сообщение об ошибке.

Перед формированием неуспешного результата проверяются тип и допустимость кода, а также корректность сообщения. При нарушении контракта выбрасывается `TypeError`.

**Особенности и ограничения:**
- Содержимое успешного результата не валидируется.
- Создаваемые объекты результатов не заморожены.
- Соответствие кода ошибки конкретной ситуации контролируется вызывающим модулем.

**Связи:** `command-registry.js`, `action-registry.js`, `error-handler.js` и другие модули, использующие общий формат результатов.

**Экспорт:** `ERROR_CODES`, `success()`, `failure()`.
*/