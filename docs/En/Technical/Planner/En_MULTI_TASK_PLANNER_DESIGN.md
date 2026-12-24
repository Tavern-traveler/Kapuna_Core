# ADR: Multi-task planner design

[Русская версия](../../../Ru/Technical/Planner/Ru_MULTI_TASK_PLANNER_DESIGN.md)

## Decision status

**Design ADR; initial implementation covers substeps 1 and 2.** Substep 1 is data-only Plan representation; substep 2 is a data-only dry-run preview and display formatter. Stage 5 is not complete. This ADR continues to govern the boundaries of every later substep.

Expansion into execution, new entry points, GUI, remote/multi-user, vault, or plugin/service scenarios may proceed only after the remaining Stage 4 questions are addressed or separately deferred with documented compensating controls and risk acceptance. A data-only preview with no new entry point and no execution remains within the narrow, already agreed local scenario.

## Purpose and scope

A future multi-task planner should turn a complex user request into an inspectable plan: identify subtasks, describe dependencies, order dependent steps, combine results, and detect contradictions. Its purpose is to let the user review proposed work before it starts, not to turn the model into an autonomous executor.

This ADR covers planning and the design of future controlled execution. It does not select a library, scheduling algorithm, configuration format, interface, or runtime API. It does not assume that every task should run in parallel.

Stage 5 was deferred until after real LLM integration. The controlled local Stage 7 smoke test through the CLI and Ollama adapter has now passed with caveats; it validates only the tested local path and scenarios. See the [Stage 7 results](../LLM/En_STAGE7_SMOKE_TEST_RESULTS.md) and [LLM readiness report](../../En_LLM_READINESS_REPORT.md).

## Requirements from Roadmap Stage 5

A future design must cover:

1. **Task decomposition:** identify subtasks and explicitly show independence or consumption of other steps' outputs.
2. **Dependencies and ordering:** represent dependencies as a checkable structure (for example, a DAG); a dependent step cannot start before its required results exist.
3. **Result composition:** preserve provenance, status, and errors; do not hide partial results or omissions.
4. **Contradiction checks:** detect incompatible conclusions, inputs, and state changes. Unresolved conflicts remain visible.
5. **Dry-run preview:** before execution, show the plan, dependencies, tools, side effects, affected data, limits, expected costs, and confirmation points. A preview is not permission.
6. **Cancellation:** cancel the plan and propagate a signal to running subtasks; define treatment of completed and irreversible operations.
7. **Timeouts:** set per-subtask and whole-plan deadlines, including approval waits and stalled external calls.
8. **Resource limits:** bound subtask count, dependency depth, concurrency, total time, context/tokens, result size, tool calls, and retries.
9. **Audit records:** record plan creation and versions, preview, approval/rejection, state transitions, action starts, results, errors, cancellation, retries, and contradiction decisions; minimize sensitive data.
10. **Explicit confirmation:** every consequential operation must pass through the existing trusted approval boundary. Plan confirmation must not silently authorize new or changed actions.

## Trust and execution boundaries

- A plan and each node are **proposals**, not commands for immediate execution.
- Model output, the plan, dependencies, and subtask results are untrusted data until checked by host code.
- The model receives no direct access to ActionRegistry, PermissionManager, audit internals, MemoryStore, or WorkingMemoryStore.
- Autonomous execution is forbidden: the model cannot approve its own proposals, invoke actions directly, or change approval state.
- No auto-confirmation, default approval, or reuse of old approval for a changed plan.
- Each consequential sub-operation becomes a concrete validated proposal and passes the current approval gate, execution-time permission check, and audit. Changing an action or its arguments requires a new proposal and confirmation.
- A dry-run preview is not approval: the user must see the exact action and arguments before confirming.
- Rejection, expiry, mandatory audit failure, cancellation, or failed permission validation must not cause the corresponding action to execute.

The [trust-boundary ADR](../Security/En_TRUST_BOUNDARY_DESIGN.md) describes the host composition root, untrusted model proposals, and approval-gate guarantees. The [entry-point inventory](../Security/En_ENTRY_POINT_INVENTORY.md) records that the CLI approval bridge is not a GUI or OS authentication. The `user` actor is a structural label, not proof of identity.

## Current dependencies and evidence

### LLM and Stage 7

The local smoke test through the Kapuna_Core CLI and Ollama adapter passed for plain dialogue, a read-only `memory.recall` proposal, explicit approval, rejection of a read-only proposal, memory hash checks after recall, timeout, and clean shutdown. Limitations: no exact before/after hash comparison was captured for plain dialogue; the model did not produce a write proposal, so write-action rejection was not tested; remote provider and GUI confirmation were not tested. CLI Ctrl+C does not cancel an active request through AbortSignal.

Lab token-ID parity **343/343** is a separate laboratory comparison. **Production token-ID parity is not proven**, and universal prompt parity is not claimed. Production prompt counts matched on four tested fixtures (**29, 25, 204, 113**); this is a bounded count check, not proof of token-ID equality for all prompts or models.

The committed `config/llm.json` remains `enabled: false`, `defaultProvider: "mock"`, and `providers.ollama.enabled: false`. The smoke test used a separate profile outside the repository.

### ContextManager

The current [ContextManager](../../../../src/llm/context-manager.js) bounds an individual request: by default 44 messages, 40 history messages, 80,000 history characters, 12,000 context characters, 24,000 supplemental-context characters, and 100,000 serialized input characters. A token budget is available only with an explicitly configured token counter and context window. These are not plan-wide limits: a future planner must account for aggregate consumption across subtasks.

### Orchestrator and approval gate

The current [tool request orchestrator](../../../../src/llm/tool-request-orchestrator.js) implements a bounded cycle for one request: it builds a host-defined allowlist, checks context size, treats tool calls as proposals, correlates them with original calls, and waits for the entire batch to be resolved before the model follow-up turn. It limits pending batches and aggregate result size. It is not a DAG planner, scheduler, or parallel-execution mechanism for independent tasks.

The current [approval gate](../../../../src/llm/tool-approval-gate.js) validates proposals, limits pending proposals, assigns expiry, requires a trusted approvalAuthorizer, synchronously records approval before calling ActionRegistry, and rechecks schema/permission at execution. It protects against replay and concurrent approval. Rejection and expiry do not execute the action. Failure of the mandatory pre-execution approval audit blocks action start; failure of the later result audit does not undo an action that has already happened.

A future planner must use these mechanisms rather than bypass them. Existing permissions, audit, and read-only memory/working-memory actions remain access boundaries. A task's presence in a plan does not grant permission to write memory.

## Risks and open questions

- **Task independence:** define checkable criteria for absence of data dependencies, write conflicts, shared mutable resources, ordering constraints, and hidden side effects. A model's assertion is insufficient. Sequential execution is safer until such criteria exist.
- **Partial failure:** if some nodes finish, one fails, and later nodes depend on it, preserve actual statuses, block dependent steps, and never present a partial result as complete.
- **Retries:** define idempotency rules and error classes. Automatic retry is dangerous for side-effecting operations and is not allowed by default. Repeating a consequential action requires a new decision and, where needed, new approval.
- **Contradictions:** it remains open when conflicts can be resolved through source validation, when the user must clarify, and when the plan must stop. The model must not hide a conflict or declare a disputed fact resolved by itself.
- **In-flight cancellation:** the orchestrator accepts request-level `signal` and `timeoutMs`, but CLI Ctrl+C does not abort an active request through AbortSignal. Plan-level cancellation, fan-out cancellation, and confirmation that a provider actually stopped are not implemented.
- **Timeouts and budgets:** define a whole-plan deadline, per-node limits, approval-wait limits, and provider/tool time accounting. A timeout on one LLM call does not bound the whole chain.
- **Resources:** define hard caps for node count, concurrency, tokens/characters, time, results, tools, and intermediate-state retention. Per-component limits are not an aggregate plan budget.
- **Plan state and memory:** the store for versions and statuses is undecided. The safe starting point is transient session-scoped state without automatic writes to long-term or working memory. Persistence, if needed, must be a separate explicit operation through an authorized action and approval gate.
- **Plan changes:** changing the goal, dependencies, arguments, or side effects must invalidate affected old approvals and require a new preview/confirmation.
- **Audit and privacy:** define what to record, how to correlate plan records with current audit events, and how to avoid duplicating secrets or personal data.

## What is not implemented

The current HEAD contains no multi-task planner or DAG plan representation, parallel subtask execution, multi-agent orchestration, automatic retries, plan-wide cancellation, resource scheduler, or GUI plan preview. No new actions, commands, configuration keys, or environment variables were added. This ADR does not change runtime behaviour and does not establish that these capabilities exist.

## Conditions before implementation

Before implementation is separately approved:

1. Address the remaining Stage 4 items or explicitly defer each with rationale, compensating controls, and risk acceptance: GUI confirmation, OS-level authentication, authentication/authorization for future plugin/service entry points, and a secret vault.
2. Complete the real LLM provider authentication and host trust-boundary review.
3. Define independence criteria, the DAG, partial-failure and contradiction behaviour, retry/idempotency, and approval granularity.
4. Define plan-wide cancellation, timeout, and resource budgets, including CLI Ctrl+C and AbortSignal support from every involved adapter/action.
5. Define transient/persistent state and audit/privacy policy.
6. Agree on a test plan, threat review, and separate implementation task.



## Stage 5 initial implementation — substep 1 boundary

By separate explicit agreement, the initial Stage 5 implementation has started; substep 1 passed GitHub Actions Tests #842 on Windows and Ubuntu (731/731 tests on each platform). The first substep is limited to **Plan representation**: a CI-verified immutable, data-only plan model containing a goal, steps, dependencies, initial statuses, and a deterministic dependency order.

The plan and its steps remain untrusted proposals. Statuses are assigned only by host code at creation (draft for the plan and pending for every step); caller-supplied statuses and approval metadata are rejected. Dependencies are checked for missing references, duplicates, self-references, and cycles. An optional action proposal is stored only as JSON-compatible data; it does not invoke ActionRegistry or approve an action.

This substep adds no dry-run UI or preview, approval, execution, retries, cancellation, timeouts, plan budgets, persistence, commands, configuration, or environment variables. The model receives no access to ActionRegistry, the approval gate, PermissionManager, audit internals, or memory stores. Independent steps are not run in parallel; dependency order is only a validated topological ordering, not authorization to execute.

## Stage 5 initial implementation — substep 2 boundary

Substep 2 adds `src/planner/plan-preview.js`:

- `createPlanPreview(plan)` validates the plan structure and dependency order, then creates an immutable `dry-run` representation.
- The preview shows the goal, plan version/status, ordered steps, descriptions, dependencies, initial statuses, and exact action/arguments for attached proposals.
- A proposal is marked as requiring the existing approval gate before execution. The preview itself creates no approval and grants no permission.
- Side effects, affected data, limits, and expected costs are shown as `not_declared`, not guessed: the current Plan schema does not carry this metadata.
- `formatPlanPreview(preview)` creates a deterministic text report for explicit display by a host/UI. It is a library formatter, not a CLI command or GUI.
- Preview and formatting do not call ActionRegistry, the approval gate, PermissionManager, audit, or memory stores; they do not mutate the source plan, persist data, or execute actions.

Tests cover dependency ordering, exact proposal visibility, source-plan immutability, explicit non-execution/non-approval, formatting, and malformed input rejection. GitHub Actions Tests #857 (Run ID `51575321386`) verified exact HEAD `23df649fbcb57e08968f4938ec69f11d392303a7`: Windows and Ubuntu both succeeded, each with **741/741 tests, 0 failures, 0 skipped**; Lab token-ID parity was **343/343**, 0 mismatches; Windows storage replacement passed on Windows and was skipped on Ubuntu as platform-specific. The informational C++ `std::regex` diagnostic remained 308 exact / 35 mismatches with `continue-on-error: true`; it does not affect success and is not production token-ID parity. Stage 5 remains incomplete.

### Accepted residual-risk boundary

For data-only substeps 1 and 2, the residual-risk boundary is explicitly narrow: the absent GUI confirmation, OS-level authentication, secret vault, and plugin/service authentication are not exercised because no new entry point, remote credentials, plugin, or action execution is introduced. The local structural-actor-label plus explicit CLI confirmation model remains unchanged. This decision does not accept risk for future execution, GUI, remote/multi-user, vault, or plugin/service scenarios; each such transition requires a separate review and the necessary compensating controls.

Stage 5 remains incomplete. The remaining substeps (sequential execution, cancellation/timeouts/resource limits) are not implemented and require separate testing and trust-boundary review. Dry-run preview currently exists only as a data-only API and text formatter; interactive CLI/GUI integration is absent.


## Stage 5 substep 3 design started: bounded sequential execution

At the user's explicit request, the next substep has entered design. The following invariants must be fixed before implementation:

- Execution may use only the existing host-owned ActionRegistry and LLMToolApprovalGate; the planner must not invoke actions directly or replace the approval authorizer.
- Each action attached to a plan step becomes a separate proposal and passes the normal schema validation, permission check, explicit trusted-CLI confirmation, and pre-execution audit. Approval of one step does not approve later steps.
- Execution is strictly sequential in validated dependency order. Parallelism, automatic retries, and replay of consequential actions are outside this substep.
- On user rejection, approval expiry, audit failure, permission denial, or action failure, execution fails closed: dependent later steps do not run. Partial results must remain explicit and must not be reported as full success.
- Plan and intermediate statuses remain transient/in-memory; no automatic writes to MemoryStore or WorkingMemoryStore. A changed plan requires a new preview and new approvals.
- Plan-wide cancellation, timeouts, and aggregate resource budgets must not be claimed until separately implemented and verified. A potentially hanging action is a risk that must be addressed before the executor is wired into runtime.
- CLI remains the only confirmation surface in the current scope. No GUI, remote/multi-user, plugin/service entry points, or remote credentials are introduced; existing Stage 4 deferrals remain in force.

The next technical step is a separate threat/test review and refinement of the executor API/state model. No execution code, CLI command, runtime wiring, or new permissions were added in the Tests #857 checkpoint. Substep 3 implementation is not declared started until this review is complete.

## Decision

**The Stage 5 design ADR remains the governing decision; substeps 1 and 2 are implemented and CI-verified, and substep 3 design has started at the user's explicit request.** Execution implementation has not started. Any expansion to execution, GUI, remote/multi-user, vault, or plugin/service scenarios requires separate review, a test plan, and review of compensating controls. Stage 5 remains incomplete.


## Threat-review refinement — substeps 3 and 4 (2026-12-24)

Inspection of the actual ActionRegistry, LLMToolApprovalGate, createCliApprovalBridge, and CLI command contracts established these implementation constraints:

- The CLI confirm command authorizes exactly one proposal ID through trusted approveFromCli. The planner/executor must never invoke that path itself, synthesize confirmation, or use the read-only policy as a substitute for explicit confirmation.
- The next plan step may be prepared only after the previous step has returned a successful execution result. One step means one proposal and one separate confirmation. Rejection, expiry, audit failure, permission denial, or action failure stops the plan; completed earlier steps remain an explicit partial result.
- The executor must not call action handlers directly. Execution remains owned by the approval gate and ActionRegistry, preserving existing schema, permission, and audit checks. No parallel steps, automatic retries, or replay of consequential actions.
- Any plan change after preview invalidates the prior execution basis: a new preview and new confirmations are required. The plan and execution state remain in memory; automatic MemoryStore/WorkingMemoryStore writes are prohibited.
- The current ActionRegistry contract passes handlers only input, services, and a context containing actor; it does not support AbortSignal. Therefore, a Promise.race timeout is not action cancellation: a handler may continue producing side effects after control returns.
- Until handlers cooperatively support cancellation, substep 4 must not claim hard cancellation or guaranteed interruption of an in-flight action. Safe cancellation is limited to pending approval and step boundaries. In-flight cancellation is admissible only after explicit signal propagation and tests proving that handlers honor it.
- Plan limits must be checked before execution begins: maximum steps/proposals, serialized argument/result sizes, and an overall deadline. Once a limit is reached, no further steps may be created. A hard resource budget cannot be claimed for arbitrary JavaScript handlers without cooperative support.
- CLI remains the only confirmation surface. No GUI, remote/multi-user, plugin/service entry points, remote credentials, or new permissions are introduced.

**Status:** this is a refined design decision and threat boundary, not an implementation report. The executor, runtime wiring, plan-control commands, and AbortSignal propagation are not implemented or tested yet. The next implementation step is a host-owned executor with an explicit state machine, integrated only through the existing CLI approval lifecycle, followed by dedicated limit and safe-boundary cancellation tests. Stage 5 remains incomplete.


## Implementation checkpoint — Stage 5 substeps 3 and 4 (2026-12-24)

### Stage 5 — Multi-task planning and sequential execution (agreed initial scope complete; hard in-flight cancellation deferred)

Substeps 1–2 provide CI-verified immutable plan representation and dry-run preview. Substeps 3–4 are implemented: the host-owned `src/planner/plan-executor.js` runs steps strictly sequentially, creates only one proposal for the current step, and waits for a separate explicit CLI confirmation. The CLI approval bridge notifies the executor only after an actual `approveFromCli` or `rejectFromCli` decision; the executor never calls handlers directly, never invokes approve/approvePolicy itself, and does not bypass ActionRegistry, schema validation, permissions, or audit. The next step is prepared only after the previous action succeeds.

Rejection, expiry, audit failure, permission denial, or action failure stops the plan. Earlier successful steps remain in bounded in-memory results, and the final status becomes `partially_completed` when part of the plan has succeeded. There is no parallelism, automatic retry, consequential-action replay, persistence, or automatic MemoryStore/WorkingMemoryStore write. CLI commands are `план просмотр <JSON>`, `план выполнить <JSON>`, `план статус`, and `план отменить`; each action still requires its own `предложения` / `подтвердить <ID>` interaction.

Substep 4 limits: maximum 32 steps and 50,000 serialized plan characters; arguments for one action and the retained result for one step are each limited to 16,000 characters. The default overall deadline is 5 minutes and is checked at safe step boundaries; the existing approval-gate TTL continues to govern a pending approval. Cancellation is supported for a pending proposal and at step boundaries. ActionRegistry does not pass AbortSignal to handlers, so cancellation of an already-running handler and guaranteed termination of its side effects are not claimed. No hard CPU/memory budget is claimed for arbitrary JavaScript handlers.

GitHub Actions [Tests #894](https://github.com/Tavern-traveler/Kapuna_Core/actions/runs/51581515301), Run ID `51581515301`, verified exact code/test HEAD `23f0efd6ad98a23fe22d4696c088014224a34fdc`: Windows and Ubuntu each passed **757/757 tests**, with 0 failures and 0 skipped; Lab token-ID parity was **343/343** on both platforms. Windows storage replacement passed; Ubuntu skipped only the Windows-specific check. The informational C++ `std::regex` diagnostic remains 308 exact / 35 mismatches with `continue-on-error` and is not production token-ID parity.

**Status:** Stage 5 is complete within the agreed initial scope. Cooperative AbortSignal cancellation for in-flight handlers remains a separate future enhancement and is outside this scope. Stage 4, Stage 6, and Stage 7 are unchanged.
