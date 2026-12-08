# Architecture Conformance Review

Use the canonical
[`workflow.architecture.conformance-review`](../../knowledge/workflows/architecture-conformance-review.yaml)
after an architecture blueprint is established or when boundaries and risks
change.

The goal is not to automate every architectural judgment. Select checks that
protect meaningful constraints, define pass and fail evidence before choosing a
tool, and distinguish automated enforcement from human review.

1. Select high-risk rules and constraints from the blueprint and resolved
   Entero guidance.
2. For each one, define scope, threshold or invariant, verification method,
   owner, cadence, and evidence location.
3. Add automated checks where reliable; include a compliant example and a
   violating example.
4. Record non-automated gaps and time-bounded exceptions. Use an approved ADR
   for each deliberate rule exception.
5. Review results and stale checks at the agreed cadence.

Entero's `validate` command checks configuration and resolved Knowledge Base
content. It does not execute these consumer-project checks.
