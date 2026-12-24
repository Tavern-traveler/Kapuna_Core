'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const createCliApprovalBridge = require('../src/llm/cli-approval-bridge');

function makeGate() {
    let authorizer;
    return {
        gate: {
            approve: async id => {
                const allowed = await authorizer({ proposalId: id });
                return { success: allowed, code: allowed ? 'OK' : 'LLM_TOOL_APPROVAL_REQUIRED' };
            },
            reject: id => ({ success: true, result: { proposalId: id, rejected: true } }),
            cancelPending: id => ({ success: true, result: { proposalId: id, cancelled: true } }),
            listPending: () => []
        },
        setAuthorizer(value) { authorizer = value; }
    };
}

test('CLI approval bridge denies direct gate approval without a human command permit', async () => {
    const bridge = createCliApprovalBridge();
    const { gate, setAuthorizer } = makeGate();
    setAuthorizer(bridge.approvalAuthorizer);
    bridge.attach(gate);

    const result = await gate.approve('proposal-1');
    assert.equal(result.success, false);
    assert.equal(result.code, 'LLM_TOOL_APPROVAL_REQUIRED');
});

test('CLI approval bridge grants one permit only for the exact manually supplied proposal ID', async () => {
    const bridge = createCliApprovalBridge();
    const { gate, setAuthorizer } = makeGate();
    setAuthorizer(bridge.approvalAuthorizer);
    bridge.attach(gate);

    const approved = await bridge.approveFromCli('proposal-2');
    assert.equal(approved.success, true);

    const replay = await gate.approve('proposal-2');
    assert.equal(replay.success, false);

    await assert.rejects(() => bridge.approveFromCli('proposal-2 extra'), /Некорректный ID/);
});

test('CLI approval bridge rejects concurrent confirmation requests', async () => {
    const bridge = createCliApprovalBridge();
    let release;
    const gate = {
        approve: async id => {
            await new Promise(resolve => { release = resolve; });
            return { success: await bridge.approvalAuthorizer({ proposalId: id }) };
        },
        reject: () => ({ success: true }),
        cancelPending: () => ({ success: true }),
        listPending: () => []
    };
    bridge.attach(gate);

    const first = bridge.approveFromCli('proposal-1');
    await new Promise(resolve => setImmediate(resolve));
    await assert.rejects(() => bridge.approveFromCli('proposal-2'), /Уже выполняется/);
    release();
    assert.equal((await first).success, true);
});


test('CLI approval bridge notifies trusted observers only after an explicit CLI decision', async () => {
    const bridge = createCliApprovalBridge();
    const { gate, setAuthorizer } = makeGate();
    setAuthorizer(bridge.approvalAuthorizer);
    bridge.attach(gate);
    const events = [];
    const unsubscribe = bridge.subscribe(event => events.push(event));

    await bridge.approveFromCli('proposal-approved');
    await bridge.rejectFromCli('proposal-rejected');
    await bridge.cancelFromCli('proposal-cancelled');

    assert.deepEqual(events.map(event => [event.proposalId, event.kind]), [
        ['proposal-approved', 'approved'],
        ['proposal-rejected', 'rejected'],
        ['proposal-cancelled', 'cancelled']
    ]);
    unsubscribe();
});
