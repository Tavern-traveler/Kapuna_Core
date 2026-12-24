'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createPlan } = require('../src/planner/plan-representation');
const { createPlanPreview, formatPlanPreview } = require('../src/planner/plan-preview');

function makePlan(steps) {
    const result = createPlan({
        goal: 'Prepare a bounded report.',
        steps
    }, {
        idGenerator: () => 'preview-plan-1',
        clock: () => new Date('2026-12-24T12:00:00.000Z')
    });
    assert.equal(result.success, true);
    return result.result.plan;
}

test('creates an immutable dry-run preview in dependency order', () => {
    const plan = makePlan([
        { stepId: 'second', description: 'Summarize the result.', dependsOn: ['first'] },
        { stepId: 'first', description: 'Collect the source data.' },
        { stepId: 'independent', description: 'Check the report format.' }
    ]);

    const result = createPlanPreview(plan);
    assert.equal(result.success, true);
    const preview = result.result.preview;
    assert.equal(preview.mode, 'dry-run');
    assert.equal(preview.executionStarted, false);
    assert.equal(preview.approvalGranted, false);
    assert.deepEqual(preview.dependencyOrder, ['first', 'second', 'independent']);
    assert.deepEqual(preview.steps.map(step => step.position), [1, 2, 3]);
    assert.equal(Object.isFrozen(preview), true);
    assert.equal(Object.isFrozen(preview.steps), true);
    assert.equal(Object.isFrozen(preview.steps[0].dependsOn), true);
});

test('shows exact action and JSON arguments without invoking an action', () => {
    let called = false;
    const plan = makePlan([{
        stepId: 'read',
        description: 'Read the requested record.',
        proposal: {
            action: 'memory.recall',
            arguments: { query: 'winter cabin', options: { limit: 3 } }
        }
    }]);

    const result = createPlanPreview(plan);
    assert.equal(result.success, true);
    const step = result.result.preview.steps[0];
    assert.deepEqual(step.proposal, {
        action: 'memory.recall',
        arguments: { query: 'winter cabin', options: { limit: 3 } }
    });
    assert.equal(step.approval, 'required_before_execution');
    assert.equal(called, false);
});

test('marks side effects, affected data, limits, and cost as undeclared', () => {
    const result = createPlanPreview(makePlan([
        { stepId: 'one', description: 'Prepare a summary.' }
    ]));
    assert.equal(result.success, true);
    const step = result.result.preview.steps[0];
    assert.equal(step.sideEffects, 'not_declared');
    assert.equal(step.affectedData, 'not_declared');
    assert.equal(step.limits, 'not_declared');
    assert.equal(step.expectedCost, 'not_declared');
    assert.equal(step.approval, 'not_assessed');
});

test('does not mutate the source plan or its lifecycle statuses', () => {
    const plan = makePlan([
        { stepId: 'one', description: 'Prepare a summary.' }
    ]);
    const before = JSON.stringify(plan);
    const result = createPlanPreview(plan);
    assert.equal(result.success, true);
    assert.equal(JSON.stringify(plan), before);
    assert.equal(plan.status, 'draft');
    assert.equal(plan.steps[0].status, 'pending');
});

test('formats a visible dry-run report and explicit non-execution warning', () => {
    const plan = makePlan([{
        stepId: 'read',
        description: 'Read a record.',
        proposal: { action: 'memory.recall', arguments: { query: 'test' } }
    }]);
    const result = createPlanPreview(plan);
    const output = formatPlanPreview(result.result.preview);

    assert.match(output, /PLAN PREVIEW — DRY RUN/);
    assert.match(output, /Execution started: NO/);
    assert.match(output, /Approval granted: NO/);
    assert.match(output, /Action: memory\.recall/);
    assert.match(output, /Arguments: {"query":"test"}/);
    assert.match(output, /existing approval gate/);
    assert.match(output, /This preview is not permission or approval/);
});

test('rejects a non-object plan and malformed dependency order', () => {
    assert.equal(createPlanPreview(null).success, false);
    const plan = makePlan([
        { stepId: 'first', description: 'First.' },
        { stepId: 'second', description: 'Second.', dependsOn: ['first'] }
    ]);
    const malformed = {
        ...plan,
        dependencyOrder: ['second', 'first']
    };
    assert.equal(createPlanPreview(malformed).success, false);
});

test('rejects unknown and duplicate entries in dependency order', () => {
    const plan = makePlan([
        { stepId: 'first', description: 'First.' },
        { stepId: 'second', description: 'Second.' }
    ]);
    assert.equal(createPlanPreview({ ...plan, dependencyOrder: ['first', 'unknown'] }).success, false);
    assert.equal(createPlanPreview({ ...plan, dependencyOrder: ['first', 'first'] }).success, false);
});

test('rejects invalid step status and unknown step fields', () => {
    const plan = makePlan([{ stepId: 'one', description: 'One.' }]);
    assert.equal(createPlanPreview({
        ...plan,
        steps: [{ ...plan.steps[0], status: 'approved-by-model' }]
    }).success, false);
    assert.equal(createPlanPreview({
        ...plan,
        steps: [{ ...plan.steps[0], unexpected: true }]
    }).success, false);
});

test('rejects malformed action proposals instead of displaying ambiguous data', () => {
    const plan = makePlan([{ stepId: 'one', description: 'One.' }]);
    assert.equal(createPlanPreview({
        ...plan,
        steps: [{
            ...plan.steps[0],
            proposal: { action: 'memory.recall', arguments: [], approved: true }
        }]
    }).success, false);
});

test('formatter rejects an object that is not a preview', () => {
    assert.throws(() => formatPlanPreview({ mode: 'execution', steps: [], planId: 'x' }), TypeError);
});
