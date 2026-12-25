# ADR: approval policy for bounded read-only auto-approval

## 2026-12-25 — v1 boundary clarification for voice and tactile surfaces

The shared [Client Surface Interaction Contract](../Architecture/En_CLIENT_SURFACE_INTERACTION_CONTRACT.md) defines the v1 boundary: current CLI/TUI and future Web/Electron surfaces. Voice and tactile surfaces remain outside v1. References to future voice/tactile surfaces in this ADR do not authorize their implementation or their use to approve actions.

Future STT may provide only ordinary untrusted user-input text; TTS may speak only response text explicitly selected by the user. A spoken phrase is not approval for a consequential action in v1; this ADR does not authorize voice approval. A tactile surface also receives no independent approval mechanism. Any future voice/tactile confirmation design requires a separate ADR and separate threat, security, and accessibility review. A policy-approved read-only action remains a trusted host-policy decision, not human voice or tactile confirmation.


[Русская версия](../../../Ru/Technical/Security/Ru_APPROVAL_POLICY_DESIGN.md)

## Status and scope

**Implemented for a bounded read-only action set; disabled by default.** The policy is set by a human only in trusted LLM configuration and evaluated by host code inside the approval gate. The model is not given access to the policy configuration.

Not implemented: policy UI, per-surface policy, notices for policy-approved actions, and a time-bounded policy. GUI/voice/tactile confirmation is not claimed. The agreed Stage 4 hardening scope is closed; Stage 5 is complete within its agreed initial scope. Cooperative AbortSignal cancellation for an already-running handler remains a separate deferred enhancement.

## Problem

Requiring explicit confirmation for every proposal protects against autonomous model execution, but applying the same prompt to every low-risk read creates avoidable friction. For example, asking the user to confirm every `memory.recall` call can cause confirmation fatigue and encourage blind approval. That weakens the meaning of confirmation rather than improving safety.

The design needs to preserve a strict boundary for write, delete, and external actions while allowing a narrowly scoped exception for read-only actions selected in advance by a human.

## Decision

The trusted LLM configuration now supports `approvalPolicy.readOnlyAutoApprove` with `{ "enabled": false, "actions": [] }`. A human may explicitly enable it and list exact read-only actions that may execute without per-proposal confirmation.

- A human sets the policy in trusted configuration.
- The model cannot select, broaden, enable, disable, or modify the policy.
- A model proposal, its arguments, the user's prompt, or the model's response is never a policy source.
- A policy change requires an explicit human action, is recorded in the changelog, and is reflected in audit.
- The default is disabled: no action is auto-approved merely because this capability exists.

Configuration validation is strict: unknown, duplicate, or non-allowlisted actions are rejected. A missing key normalizes to a disabled policy with an empty list. The model is not given this configuration object and cannot modify it.

## Eligible scope

The implemented policy accepts only the following exact, closed read-only allowlist; every covered action must also declare `memory.read`:

- `memory.recall`
- `memory.search`
- `memory.list`
- `memory.get`
- `knowledge.context`
- `working-memory.list`

This is the exact allowlist accepted by configuration validation and the gate; no other action name can be covered.

**Never covered by this policy:**

- `memory.add`, `working-memory.add`
- `memory.update`, `memory.delete`, `memory.unlink`
- `working-memory.cancel`
- `memory.confirm`, `memory.reject`
- any write, delete, confirmation, state-changing, or external-interaction action;
- any future plugin, service, network, messaging, desktop-control, or other external/side-effecting action.

All write, delete, and external/side-effecting actions always require explicit human confirmation through the existing approval path. A read-only policy cannot expand the model-proposal allowlist or replace schema validation.

## Decision authority and enforcement

The approval gate remains the only place that decides whether confirmation is required before execution. During proposal preparation, the gate assigns a policy rule only when the enabled host policy, closed allowlist, and `memory.read` permission all match. The orchestrator calls the gate's internal policy execution path; neither a UI surface nor the model makes the decision.

Mandatory enforcement constraints:

1. Host code checks trusted policy and the exact registered action name.
2. Auto-approval is possible only for a read-only action in a closed, explicitly approved class.
3. If a rule attempts to allow an action outside that class, or is invalid, unknown, expired, or mismatched to the action/context, the result is fail-closed: do not auto-approve.
4. No model-supplied argument, action name, permission, actor, or context fragment can broaden a rule.
5. Actions not covered by policy retain the normal explicit-confirmation path through the trusted `approvalAuthorizer`.
6. Schema validation and the ActionRegistry execution-time permission recheck still apply.

The orchestrator limits automatic policy execution to no more than 8 consecutive rounds (`MAX_AUTOMATIC_POLICY_ROUNDS = 8`). Once the limit is reached, subsequent proposals return to explicit human confirmation (`awaitingApproval: true`); policy auto-execution does not continue into another round.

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

The implemented `llm.tool.proposal_policy_approved` event is written synchronously before the handler and contains proposal/call ID, policy ID, exact matched rule, action name, arguments, permission, authorization source, and timestamp. An audit failure blocks execution. Ordinary human approval remains a distinct `llm.tool.proposal_approved` event.

## What must not change

For all actions outside the policy, existing approval-gate guarantees remain:

- explicit confirmation through the trusted `approvalAuthorizer`;
- one-time authorization for the exact proposal;
- expiry checks and replay protection;
- mandatory synchronous audit before execution;
- permission recheck on the ActionRegistry.execute() path;
- actor is assigned by trusted code and remains a structural label, not authentication;
- unknown, expired, mismatched, or invalid proposals and rules fail closed.

Policy-approved read-only actions still require `memory.read`. ActionRegistry rechecks permission at execution; the policy does not grant permissions or bypass PermissionManager.

The model cannot approve its own proposal. User wording interpreted by the model as consent is not approval. “The model decides” is explicitly forbidden: the only valid sources of authorization are a human-set policy already present in trusted configuration or explicit human confirmation through the trusted approval path.

## User-surface behaviour

A surface may show that an action ran under policy so the user knows why no per-action prompt appeared; it may also display a notice. A surface does not decide the policy and cannot modify it.

Future GUI, voice, and tactile surfaces follow the same policy, the same approval gate, and the same audit. They receive no broader authority and do not create a separate auto-approval mechanism. For policy-approved actions, audit preserves the actual authorization source regardless of how the action is presented or how the user interacts with the surface.

## Open questions and deferred decisions


- Is a separate policy needed per surface, or should one trusted-host policy apply globally?
- How should policy-approved actions be surfaced to the user, including summaries and notices?
- Is a time-bounded policy, automatic expiry, or periodic human reconfirmation needed?
- How should the policy interact with the Stage 5 planner? Planner actions must pass through the gate; automatic authorization is possible only for an action in the same closed read-only list explicitly enabled by the human in configuration. The planner and model cannot create or broaden coverage.

The exact implemented allowlist is `memory.recall`, `memory.search`, `memory.list`, `memory.get`, `knowledge.context`, and `working-memory.list`.

## Explicitly not implemented



- policy UI for viewing or changing the policy;
- per-surface policy;



The agreed Stage 4 hardening scope is closed; Stage 5 is complete within its agreed initial scope. Cooperative AbortSignal cancellation for an already-running handler remains a separate deferred enhancement. The committed `config/llm.json` must remain `enabled: false`. Production token-ID parity is not proven; universal prompt parity is not claimed.
