# ADR: approval policy for bounded read-only auto-approval

[Русская версия](../../../Ru/Technical/Security/Ru_APPROVAL_POLICY_DESIGN.md)

## Status and scope

**Decision recorded; documentation only. Implementation deferred.** This ADR describes a future human-set policy that may allow selected low-risk read-only actions to run without per-action confirmation. It does not change the approval gate, CLI bridge, PermissionManager, ActionRegistry, configuration, or runtime behaviour.

The approval policy, auto-approve, policy UI, and per-surface policy are **not implemented**. Stage 4 is not complete; Stage 5 remains deferred.

## Problem

Requiring explicit confirmation for every proposal protects against autonomous model execution, but applying the same prompt to every low-risk read creates avoidable friction. For example, asking the user to confirm every `memory.recall` call can cause confirmation fatigue and encourage blind approval. That weakens the meaning of confirmation rather than improving safety.

The design needs to preserve a strict boundary for write, delete, and external actions while allowing a narrowly scoped exception for read-only actions selected in advance by a human.

## Decision

In the future, trusted configuration may contain a human-set approval policy that permits specified low-risk read-only action classes to execute without a separate confirmation for each proposal.

- A human sets the policy in trusted configuration.
- The model cannot select, broaden, enable, disable, or modify the policy.
- A model proposal, its arguments, the user's prompt, or the model's response is never a policy source.
- A policy change requires an explicit human action, is recorded in the changelog, and is reflected in audit.
- The default is disabled: no action is auto-approved merely because this capability exists.

This is a design decision, not a claim about an existing configuration schema or implementation.

## Eligible scope

The policy may apply only to explicitly permitted classes of actions verified to be read-only. Candidate examples:

- `memory.recall`
- `memory.search`
- `memory.list`
- `memory.get`
- `knowledge.context`
- `working-memory.list`

This list is illustrative, not a final approved allowlist. Each action must be reviewed for its actual semantics and absence of side effects; its name or permission alone is insufficient.

**Never covered by this policy:**

- `memory.add`, `working-memory.add`
- `memory.update`, `memory.delete`, `memory.unlink`
- `working-memory.cancel`
- `memory.confirm`, `memory.reject`
- any write, delete, confirmation, state-changing, or external-interaction action;
- any future plugin, service, network, messaging, desktop-control, or other external/side-effecting action.

All write, delete, and external/side-effecting actions always require explicit human confirmation through the existing approval path. A read-only policy cannot expand the model-proposal allowlist or replace schema validation.

## Decision authority and enforcement

The approval gate remains the only place that decides whether confirmation is required before execution. A future policy check must run in trusted host code before a proposal is staged for confirmation or execution, not in a UI surface and not in the model.

The exact integration point in the current gate lifecycle remains an implementation question requiring separate review. Mandatory constraints:

1. Host code checks trusted policy and the exact registered action name.
2. Auto-approval is possible only for a read-only action in a closed, explicitly approved class.
3. If a rule attempts to allow an action outside that class, or is invalid, unknown, expired, or mismatched to the action/context, the result is fail-closed: do not auto-approve.
4. No model-supplied argument, action name, permission, actor, or context fragment can broaden a rule.
5. Actions not covered by policy retain the normal explicit-confirmation path through the trusted `approvalAuthorizer`.
6. Schema validation and the ActionRegistry execution-time permission recheck still apply.

The policy check does not create a second approval gate or let a surface independently authorize actions.

## Audit

When a read-only action executes under policy, the audit must unambiguously distinguish that event from a human approval made at that moment. The record must include:

- an explicit marker that the action was **policy-approved**, not human-approved;
- the policy identifier/version and exact matched rule;
- action name;
- action arguments or an immutable, verifiable representation of them;
- execution timestamp;
- proposal/correlation identifier, if present in the relevant flow.

The mandatory audit write must complete synchronously before the handler starts. An audit failure or inability to determine the matched rule reliably blocks execution. Audit must record the actual authorization source and must not attribute a human confirmation that did not occur at that moment.

These are future requirements. The current gate already requires a synchronous approval-event write before execution for the ordinary explicit-approval path; this ADR does not claim that the current audit event already contains all fields listed here for policy-approved actions.

## What must not change

For all actions outside a future policy, existing approval-gate guarantees remain:

- explicit confirmation through the trusted `approvalAuthorizer`;
- one-time authorization for the exact proposal;
- expiry checks and replay protection;
- mandatory synchronous audit before execution;
- permission recheck on the ActionRegistry.execute() path;
- actor is assigned by trusted code and remains a structural label, not authentication;
- unknown, expired, mismatched, or invalid proposals and rules fail closed.

Read-only actions, even if they are eventually policy-approved, still require `memory.read`. The policy does not grant permissions or bypass PermissionManager.

The model cannot approve its own proposal. User wording interpreted by the model as consent is not approval. “The model decides” is explicitly forbidden: the only valid sources of authorization are a human-set policy already present in trusted configuration or explicit human confirmation through the trusted approval path.

## User-surface behaviour

A surface may show that an action ran under policy so the user knows why no per-action prompt appeared; it may also display a notice. A surface does not decide the policy and cannot modify it.

Future GUI, voice, and tactile surfaces follow the same policy, the same approval gate, and the same audit. They receive no broader authority and do not create a separate auto-approval mechanism. For policy-approved actions, audit preserves the actual authorization source regardless of how the action is presented or how the user interacts with the surface.

## Open questions and deferred decisions

- What exact closed list of read-only actions is eligible after reviewing each action's semantics?
- Is a separate policy needed per surface, or should one trusted-host policy apply globally?
- How should policy-approved actions be surfaced to the user, including summaries and notices?
- Is a time-bounded policy, automatic expiry, or periodic human reconfirmation needed?
- How should the policy interact with the future Stage 5 planner? Every planner action still passes through the gate unless covered by a human-set read-only policy established in advance. The planner and model cannot create or broaden that coverage.

These questions do not authorize implementation and do not change current behaviour.

## Explicitly not implemented

- approval policy;
- auto-approve;
- policy UI for viewing or changing the policy;
- per-surface policy;
- changes to the approval gate, CLI approval bridge, PermissionManager, or ActionRegistry;
- new actions, commands, configuration keys, or environment variables.

Stage 4 is not complete. Stage 5 remains deferred; this ADR does not implement the planner or change its boundaries. The committed `config/llm.json` must remain `enabled: false`. Production token-ID parity is not proven; universal prompt parity is not claimed.
