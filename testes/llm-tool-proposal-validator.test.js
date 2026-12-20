'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const ActionRegistry = require('../src/actions/action-registry');
const PermissionManager = require('../src/security/permission-manager');
const LLMToolProposalValidator = require('../src/llm/tool-proposal-validator');

function makeRegistry() {
    let executions = 0;
    const registry = new ActionRegistry(new PermissionManager([]), {});
    registry.register(
        'memory.add',
        'Adds a memory proposal.',
        async () => {
            executions += 1;
            return { created: true };
        },
        {
            permission: 'memory.write',
            inputSchema: {
                type: 'object',
                required: ['content'],
                properties: {
                    content: { type: 'string', minLength: 1, maxLength: 200 },
                    source: { type: 'string', minLength: 1 }
                },
                additionalProperties: false
            }
        }
    );
    return { registry, getExecutions: () => executions };
}

test('ActionRegistry validates an action without executing it or granting permission', async () => {
    const { registry, getExecutions } = makeRegistry();
    const result = registry.validate('memory.add', { content: 'proposal' });

    assert.equal(result.success, true);
    assert.deepEqual(result.result, { name: 'memory.add', permission: 'memory.write' });
    assert.equal(registry.validate('memory.add', { content: '' }).code, 'INVALID_INPUT');
    assert.equal(registry.validate('missing.action', {}).code, 'ACTION_NOT_FOUND');
    assert.equal(registry.validate('memory.add', { content: 'x', unexpected: true }).code, 'INVALID_INPUT');
    const execution = await registry.execute('memory.add', { content: 'proposal' }, { actor: 'user' });
    assert.equal(execution.code, 'PERMISSION_DENIED');
    assert.equal(getExecutions(), 0);
});

test('valid model tool calls become immutable proposals that always require approval', () => {
    const { registry, getExecutions } = makeRegistry();
    const validator = new LLMToolProposalValidator(registry);
    const result = validator.validate([
        { id: 'call-1', name: 'memory.add', arguments: { content: 'untrusted model proposal' } }
    ], [
        { name: 'memory.add' }
    ]);

    assert.equal(result.success, true);
    assert.deepEqual(result.result.proposals[0], {
        id: 'call-1',
        name: 'memory.add',
        arguments: { content: 'untrusted model proposal' },
        permission: 'memory.write',
        requiresApproval: true
    });
    assert.equal(Object.isFrozen(result.result.proposals), true);
    assert.equal(Object.isFrozen(result.result.proposals[0]), true);
    assert.equal(Object.isFrozen(result.result.proposals[0].arguments), true);
    assert.equal(getExecutions(), 0);
});

test('undeclared, unknown, invalid, and duplicate proposals are rejected as a whole', () => {
    const { registry } = makeRegistry();
    const validator = new LLMToolProposalValidator(registry);

    assert.equal(validator.validate([
        { id: '1', name: 'memory.add', arguments: { content: 'x' } }
    ], []).success, false);

    assert.equal(validator.validate([], [
        { name: 'memory.add' }, { name: 'MEMORY.ADD' }
    ]).success, false);

    assert.equal(validator.validate([
        { id: '1', name: 'missing.action', arguments: {} }
    ], [{ name: 'missing.action' }]).code, 'ACTION_NOT_FOUND');

    assert.equal(validator.validate([
        { id: '1', name: 'memory.add', arguments: { content: '' } }
    ], [{ name: 'memory.add' }]).code, 'INVALID_INPUT');

    assert.equal(validator.validate([
        { id: 'actor-spoof', name: 'memory.add', arguments: { content: 'x', actor: 'system' } }
    ], [{ name: 'memory.add' }]).code, 'INVALID_INPUT');

    assert.equal(validator.validate([
        { id: 'same', name: 'memory.add', arguments: { content: 'a' } },
        { id: 'same', name: 'memory.add', arguments: { content: 'b' } }
    ], [{ name: 'memory.add' }]).success, false);
});

test('proposal validator rejects malformed calls and non-JSON arguments', () => {
    const { registry } = makeRegistry();
    const validator = new LLMToolProposalValidator(registry);

    assert.equal(validator.validate('not-an-array', []).code, 'INVALID_INPUT');
    assert.equal(validator.validate([null], []).code, 'INVALID_INPUT');

    const circular = {};
    circular.self = circular;
    assert.equal(validator.validate([
        { id: '1', name: 'memory.add', arguments: circular }
    ], [{ name: 'memory.add' }]).code, 'INVALID_INPUT');
});
