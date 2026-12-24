'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
    createPlan,
    PLAN_STATUSES,
    STEP_STATUSES,
    MAX_PLAN_STEPS
} = require('../src/planner/plan-representation');

function fixedOptions(overrides = {}) {
    return {
        idGenerator: () => 'plan-test-1',
        clock: () => new Date('2026-12-24T12:00:00.000Z'),
        ...overrides
    };
}

function makePlan(steps, overrides = {}) {
    return createPlan({ goal: 'Complete a bounded task.', steps }, fixedOptions(overrides));
}

test('creates an immutable draft plan with pending steps and stable dependency order', () => {
    const result = makePlan([
        { stepId: 'step-b', description: 'Second step.', dependsOn: ['step-a'] },
        { stepId: 'step-a', description: 'First step.' },
        { stepId: 'step-c', description: 'Independent step.' }
    ]);

    assert.equal(result.success, true);
    const plan = result.result.plan;
    assert.equal(plan.planId, 'plan-test-1');
    assert.equal(plan.version, 1);
    assert.equal(plan.status, 'draft');
    assert.equal(plan.createdAt, '2026-12-24T12:00:00.000Z');
    assert.deepEqual(plan.dependencyOrder, ['step-a', 'step-b', 'step-c']);
    assert.deepEqual(plan.steps.map(step => step.status), ['pending', 'pending', 'pending']);
    assert.equal(Object.isFrozen(plan), true);
    assert.equal(Object.isFrozen(plan.steps), true);
    assert.equal(Object.isFrozen(plan.steps[0].dependsOn), true);
    assert.throws(() => { plan.steps[0].status = 'succeeded'; }, TypeError);
});

test('stores an action proposal as cloned data without executing it', () => {
    const args = { query: 'hello', options: { limit: 3 } };
    const result = makePlan([{
        stepId: 'read-memory',
        description: 'Read the requested memory.',
        proposal: { action: 'memory.recall', arguments: args }
    }]);

    assert.equal(result.success, true);
    assert.deepEqual(result.result.plan.steps[0].proposal, {
        action: 'memory.recall',
        arguments: { query: 'hello', options: { limit: 3 } }
    });
    args.options.limit = 99;
    assert.equal(result.result.plan.steps[0].proposal.arguments.options.limit, 3);
});

test('uses host-generated identity and time', () => {
    const result = createPlan({
        goal: 'A task.',
        steps: [{ stepId: 'one', description: 'Do nothing.' }]
    }, fixedOptions({
        idGenerator: () => 'host-plan-id',
        clock: () => '2026-12-24T13:00:00.000Z'
    }));

    assert.equal(result.success, true);
    assert.equal(result.result.plan.planId, 'host-plan-id');
    assert.equal(result.result.plan.createdAt, '2026-12-24T13:00:00.000Z');
});

test('rejects caller-supplied plan and step statuses', () => {
    assert.equal(createPlan({
        goal: 'A task.',
        status: 'completed',
        steps: [{ stepId: 'one', description: 'Do nothing.' }]
    }, fixedOptions()).success, false);

    assert.equal(createPlan({
        goal: 'A task.',
        steps: [{ stepId: 'one', description: 'Do nothing.', status: 'succeeded' }]
    }, fixedOptions()).success, false);
});

test('rejects a non-object plan, empty goal, and empty step list', () => {
    assert.equal(createPlan(null, fixedOptions()).success, false);
    assert.equal(createPlan({
        goal: ' ',
        steps: [{ stepId: 'one', description: 'Step.' }]
    }, fixedOptions()).success, false);
    assert.equal(createPlan({ goal: 'A task.', steps: [] }, fixedOptions()).success, false);
});

test('rejects more than the fixed maximum number of steps', () => {
    const steps = Array.from({ length: MAX_PLAN_STEPS + 1 }, (_, index) => ({
        stepId: 'step-' + index,
        description: 'Step.'
    }));
    assert.equal(makePlan(steps).success, false);
});

test('rejects plans above the aggregate serialized-size limit', () => {
    const steps = Array.from({ length: MAX_PLAN_STEPS }, (_, index) => ({
        stepId: 'step-' + index,
        description: 'x'.repeat(2000)
    }));
    assert.equal(makePlan(steps).success, false);
});

test('rejects duplicate and malformed step identifiers', () => {
    assert.equal(makePlan([
        { stepId: 'same', description: 'First.' },
        { stepId: 'same', description: 'Second.' }
    ]).success, false);
    assert.equal(makePlan([{ stepId: 'not valid', description: 'Step.' }]).success, false);
});

test('rejects missing, self-referential, and duplicate dependencies', () => {
    assert.equal(makePlan([
        { stepId: 'one', description: 'Step.', dependsOn: ['missing'] }
    ]).success, false);
    assert.equal(makePlan([
        { stepId: 'one', description: 'Step.', dependsOn: ['one'] }
    ]).success, false);
    assert.equal(makePlan([
        { stepId: 'one', description: 'Step.' },
        { stepId: 'two', description: 'Step.', dependsOn: ['one', 'one'] }
    ]).success, false);
});

test('rejects cyclic dependencies', () => {
    const result = makePlan([
        { stepId: 'one', description: 'First.', dependsOn: ['two'] },
        { stepId: 'two', description: 'Second.', dependsOn: ['one'] }
    ]);
    assert.equal(result.success, false);
    assert.match(result.message, /цикл/);
});

test('rejects malformed action proposals and unknown proposal fields', () => {
    assert.equal(makePlan([{
        stepId: 'one',
        description: 'Step.',
        proposal: { action: '../memory.recall', arguments: {} }
    }]).success, false);

    assert.equal(makePlan([{
        stepId: 'one',
        description: 'Step.',
        proposal: { action: 'memory.recall', arguments: {}, approved: true }
    }]).success, false);
});

test('rejects non-JSON proposal arguments and cycles', () => {
    assert.equal(makePlan([{
        stepId: 'one',
        description: 'Step.',
        proposal: { action: 'memory.recall', arguments: { value: Number.NaN } }
    }]).success, false);

    const circular = {};
    circular.self = circular;
    assert.equal(makePlan([{
        stepId: 'one',
        description: 'Step.',
        proposal: { action: 'memory.recall', arguments: circular }
    }]).success, false);
});

test('rejects malformed options, generated IDs, and clock values', () => {
    assert.equal(createPlan({
        goal: 'A task.',
        steps: [{ stepId: 'one', description: 'Step.' }]
    }, { unknown: true }).success, false);

    assert.equal(makePlan([{ stepId: 'one', description: 'Step.' }], {
        idGenerator: () => ''
    }).success, false);

    assert.equal(makePlan([{ stepId: 'one', description: 'Step.' }], {
        clock: () => 'not-a-date'
    }).success, false);
});

test('exports lifecycle vocabulary but no status mutation or execution API', () => {
    assert.ok(PLAN_STATUSES.includes('draft'));
    assert.ok(STEP_STATUSES.includes('pending'));
    assert.equal(typeof createPlan, 'function');
    assert.equal(Object.keys(require('../src/planner/plan-representation')).includes('executePlan'), false);
});
