# Architecture Decision Records

## Before writing an ADR

Use the [Getting Started guide](../../docs/usage/getting-started.md) if Entero
has not been initialized in the consumer project. From that project's root, run
`entero` and follow the setup wizard; it creates `.entero/decisions/`. In a
non-interactive terminal, use `entero init` with explicit options instead.
ADRs are project-specific: Entero does not copy a template automatically.

## Create and use a decision record

1. Copy [`adr-template.md`](./adr-template.md) into
   `.entero/decisions/0001-record-architecture-decision.md`, incrementing the
   number for each new record.
2. Set the status to `Proposed`, name the decision owner, and describe the
   context, constraints, and drivers before implementation when practical.
3. Compare viable options and record the selected decision, consequences,
   follow-up work, and reconsideration conditions.
4. Link the Entero rule/specification and any related ADR. For a rule exception,
   name the exact rule, scope, rationale, mitigation, approver, and review or
   expiry condition.
5. Obtain human approval. Change the status to `Accepted` only after approval.
   Record rejected, withdrawn, and superseded outcomes without deleting the
   decision's history.

Use an ADR for a consequential architectural choice, deliberate exception to a
`MUST` or `SHOULD` rule, or a change affecting system boundaries, dependencies,
data ownership, deployment, or significant quality attributes. Routine
implementation details do not need an ADR.

## What Entero does with ADRs

ADRs are consumer-project records, not canonical Knowledge Base documents.
They are not currently parsed or checked by `entero validate`; this guide and
template support the team's decision process. Keep the approved record with the
project and update it when its status or consequences change.
