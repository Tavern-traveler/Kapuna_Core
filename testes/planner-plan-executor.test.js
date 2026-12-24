'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const ActionRegistry = require('../src/actions/action-registry');
const PermissionManager = require('../src/security/permission-manager');
const LLMToolProposalValidator = require('../src/llm/tool-proposal-validator');
const LLMToolApprovalGate = require('../src/llm/tool-approval-gate');
const createCliApprovalBridge = require('../src/llm/cli-approval-bridge');
const { createPlan } = require('../src/planner/plan-representation');
const PlanExecutor = require('../src/planner/plan-executor');

function harness({
    permissions = ['memory.write'],
    handler = async ({ input }) => ({ saved: input.value }),
    auditLogger = null,
    maxDurationMs = 300000
} = {}) {
    let now = Date.parse('2026-12-24T12:00:00.000Z');
    const events = [];
    const registry = new ActionRegistry(new PermissionManager(permissions), {});
    registry.register('test.write', 'Test write action.', handler, {
        permission: 'memory.write',
        inputSchema: {
            type: 'object',
            required: ['value'],
            properties: { value: { type: 'string', minLength: 1, maxLength: 100 } },
            additionalProperties: false
        }
    });
    let proposalIndex = 0;
    const bridge = createCliApprovalBridge();
    const gate = new LLMToolApprovalGate({
        validator: new LLMToolProposalValidator(registry),
        actionRegistry: registry,
        auditLogger: auditLogger || ((event, details) => events.push({ event, details })),
        approvalAuthorizer: bridge.approvalAuthorizer,
        clock: () => new Date(now),
        ttlMs: 60000,
        idGenerator: () => 'plan-proposal-' + (++proposalIndex)
    });
    bridge.attach(gate);
    const executor = new PlanExecutor({
        actionRegistry: registry,
        approvalGate: gate,
        approvalBridge: bridge,
        clock: () => now,
        maxDurationMs
    });
    const makePlan = steps => {
        const result = createPlan({ goal: 'Execute a bounded test plan.', steps }, {
            idGenerator: () => 'plan-test',
            clock: () => new Date(now)
        });
        assert.equal(result.success, true, result.message);
        return result.result.plan;
    };
    return {
        registry, gate, bridge, executor, events, makePlan,
        advance(ms) { now += ms; }
    };
}

function twoSteps() {
    return [
        {
            stepId: 'first',
            description: 'Perform the first operation.',
            proposal: { action: 'test.write', arguments: { value: 'first' } }
        },
        {
            stepId: 'second',
            description: 'Perform the second operation.',
            dependsOn: ['first'],
            proposal: { action: 'test.write', arguments: { value: 'second' } }
        }
    ];
}

test('executes strictly one proposal at a time through explicit CLI approval', async () => {
    const executed = [];
    const h = harness({ handler: async ({ input }) => {
        executed.push(input.value);
        return { saved: input.value };
    } });
    const started = h.executor.start(h.makePlan(twoSteps()));
    assert.equal(started.success, true);
    assert.equal(started.result.plan.status, 'awaiting_approval');
    assert.equal(h.gate.listPending().length, 1);
    assert.deepEqual(executed, []);

    const firstId = h.gate.listPending()[0].proposalId;
    const first = await h.bridge.approveFromCli(firstId);
    assert.equal(first.success, true);
    assert.deepEqual(executed, ['first']);
    assert.equal(h.gate.listPending().length, 1);
    let status = h.executor.getStatus();
    assert.equal(status.steps[0].status, 'succeeded');
    assert.equal(status.steps[1].status, 'awaiting_approval');

    const secondId = h.gate.listPending()[0].proposalId;
    const second = await h.bridge.approveFromCli(secondId);
    assert.equal(second.success, true);
    assert.deepEqual(executed, ['first', 'second']);
    status = h.executor.getStatus();
    assert.equal(status.status, 'completed');
    assert.deepEqual(status.steps.map(step => step.status), ['succeeded', 'succeeded']);
});

test('rejection stops the plan and never prepares dependent steps', async () => {
    const executed = [];
    const h = harness({ handler: async ({ input }) => { executed.push(input.value); return true; } });
    h.executor.start(h.makePlan(twoSteps()));
    const proposalId = h.gate.listPending()[0].proposalId;
    const rejected = await h.bridge.rejectFromCli(proposalId);
    assert.equal(rejected.success, true);
    const status = h.executor.getStatus();
    assert.equal(status.status, 'failed');
    assert.deepEqual(status.steps.map(step => step.status), ['rejected', 'skipped']);
    assert.equal(h.gate.listPending().length, 0);
    assert.deepEqual(executed, []);
});

test('cancels a pending plan proposal through an audited host cancellation', async () => {
    const h = harness();
    h.executor.start(h.makePlan(twoSteps()));
    const cancelled = await h.executor.cancel();
    assert.equal(cancelled.success, true);
    assert.equal(h.executor.getStatus().status, 'cancelled');
    assert.equal(h.gate.listPending().length, 0);
    assert.ok(h.events.some(item => item.event === 'llm.tool.proposal_cancelled'));
});

test('audit failure leaves the exact proposal pending and permits a later explicit retry', async () => {
    let failAudit = false;
    let executions = 0;
    const h = harness({
        handler: async () => { executions += 1; return { ok: true }; },
        auditLogger: event => {
            if (failAudit && event === 'llm.tool.proposal_approved') throw new Error('audit unavailable');
        }
    });
    h.executor.start(h.makePlan(twoSteps()));
    const proposalId = h.gate.listPending()[0].proposalId;
    failAudit = true;
    const blocked = await h.bridge.approveFromCli(proposalId);
    assert.equal(blocked.code, 'LLM_TOOL_AUDIT_FAILED');
    assert.equal(executions, 0);
    assert.equal(h.executor.getStatus().status, 'awaiting_approval');
    assert.equal(h.gate.listPending().length, 1);

    failAudit = false;
    const retried = await h.bridge.approveFromCli(proposalId);
    assert.equal(retried.success, true);
    assert.equal(executions, 1);
});

test('permission denial stops the plan before any later proposal is prepared', async () => {
    const h = harness({ permissions: [] });
    h.executor.start(h.makePlan(twoSteps()));
    const proposalId = h.gate.listPending()[0].proposalId;
    const result = await h.bridge.approveFromCli(proposalId);
    assert.equal(result.code, 'PERMISSION_DENIED');
    const status = h.executor.getStatus();
    assert.equal(status.status, 'failed');
    assert.deepEqual(status.steps.map(step => step.status), ['failed', 'skipped']);
    assert.equal(h.gate.listPending().length, 0);
});

test('action failure stops the plan and preserves explicit partial status', async () => {
    const h = harness({ handler: async () => { throw new Error('handler failed'); } });
    h.executor.start(h.makePlan(twoSteps()));
    const proposalId = h.gate.listPending()[0].proposalId;
    const result = await h.bridge.approveFromCli(proposalId);
    assert.equal(result.success, false);
    const status = h.executor.getStatus();
    assert.equal(status.status, 'failed');
    assert.equal(status.steps[0].status, 'failed');
    assert.equal(status.steps[1].status, 'skipped');
});

test('expired approval proposal fails the plan without executing the action', () => {
    let executions = 0;
    const h = harness({ handler: async () => { executions += 1; return true; } });
    h.executor.start(h.makePlan(twoSteps()));
    h.advance(60001);
    const status = h.executor.getStatus();
    assert.equal(status.status, 'failed');
    assert.equal(status.steps[0].status, 'failed');
    assert.equal(status.steps[1].status, 'skipped');
    assert.equal(executions, 0);
});

test('pending approval lifetime is governed by the approval gate TTL, not a false hard timeout', () => {
    const h = harness({ maxDurationMs: 1000 });
    h.executor.start(h.makePlan(twoSteps()));
    h.advance(1000);
    const status = h.executor.getStatus();
    assert.equal(status.status, 'awaiting_approval');
    assert.equal(h.gate.listPending().length, 1);
});


test('failure after an earlier success is reported as partial completion with retained results', async () => {
    const h = harness({
        handler: async ({ input }) => {
            if (input.value === 'second') throw new Error('second step failed');
            return { saved: input.value };
        }
    });
    h.executor.start(h.makePlan(twoSteps()));
    const firstId = h.gate.listPending()[0].proposalId;
    assert.equal((await h.bridge.approveFromCli(firstId)).success, true);
    const secondId = h.gate.listPending()[0].proposalId;
    assert.equal((await h.bridge.approveFromCli(secondId)).success, false);
    const status = h.executor.getStatus();
    assert.equal(status.status, 'partially_completed');
    assert.deepEqual(status.steps.map(step => step.status), ['succeeded', 'failed']);
    assert.deepEqual(status.results.first, { saved: 'first' });
});


test('oversized serialized arguments are rejected before any approval proposal is created', () => {
    const h = harness();
    const plan = h.makePlan([{
        stepId: 'oversized',
        description: 'Attempt an oversized action.',
        proposal: { action: 'test.write', arguments: { value: 'x'.repeat(17000) } }
    }]);
    const started = h.executor.start(plan);
    assert.equal(started.success, false);
    assert.equal(h.gate.listPending().length, 0);
    assert.equal(h.executor.getStatus().status, 'failed');
});

test('oversized action results are omitted from retained plan state with an explicit marker', async () => {
    const h = harness({
        handler: async () => ({ payload: 'x'.repeat(17000) })
    });
    const plan = h.makePlan([{
        stepId: 'large-result',
        description: 'Return a result above the retention limit.',
        proposal: { action: 'test.write', arguments: { value: 'small' } }
    }]);
    h.executor.start(plan);
    const proposalId = h.gate.listPending()[0].proposalId;
    assert.equal((await h.bridge.approveFromCli(proposalId)).success, true);
    const status = h.executor.getStatus();
    assert.equal(status.status, 'completed');
    assert.equal(status.results['large-result'].omitted, true);
    assert.equal(status.results['large-result'].reason, 'result_not_json_or_over_limit');
});


test('overall deadline is enforced after an action at the safe step boundary', async () => {
    const executed = [];
    const h = harness({
        maxDurationMs: 1000,
        handler: async ({ input }) => { executed.push(input.value); return { saved: input.value }; }
    });
    h.executor.start(h.makePlan(twoSteps()));
    h.advance(1000);
    const proposalId = h.gate.listPending()[0].proposalId;
    assert.equal((await h.bridge.approveFromCli(proposalId)).success, true);
    const status = h.executor.getStatus();
    assert.equal(status.status, 'partially_completed');
    assert.deepEqual(status.steps.map(step => step.status), ['succeeded', 'skipped']);
    assert.deepEqual(executed, ['first']);
    assert.equal(h.gate.listPending().length, 0);
    assert.equal(status.failure.code, 'PLAN_DEADLINE_EXCEEDED');
});
