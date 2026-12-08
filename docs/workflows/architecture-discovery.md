# Architecture Discovery Workflow

Use the canonical
[`workflow.architecture.discovery`](../../knowledge/workflows/architecture-discovery.yaml)
when starting a project, making a substantial architecture change, or
reviewing a system whose boundaries are unclear.

The workflow is not a formality to complete before every small code change.
Scale the work to the decision's risk, but do not skip stakeholder approval for
consequential choices or rule exceptions.

## Follow the phases

1. **Frame the system and its drivers.** Record goals, non-goals, users,
   external dependencies, measurable quality attributes, constraints, and
   risks. For brownfield work, separate observed behavior from the target state.
2. **Discover domain boundaries.** Identify business capabilities, context
   vocabularies, candidate Bounded Contexts, ownership, and relationships.
3. **Shape technical and data boundaries.** Select an architecture, map
   capabilities and data to owners, specify allowed dependencies and contracts,
   and identify how important constraints can be enforced.
4. **Record and review decisions.** Compare options, capture consequential
   decisions and exceptions as ADRs, and obtain human approval.

## Expected outputs

- A completed [architecture blueprint](../../templates/architecture-blueprint/architecture-blueprint-template.md).
- Context and module/service ownership that can be reviewed by stakeholders.
- A selected supported architecture and any applicable technology profile in
  `.entero/manifest.yaml`.
- ADRs for consequential decisions, trade-offs, and deliberate exceptions.
- A list of open questions, risks, and architecture constraints that need
  fitness functions.

After discovery, run the
[architecture conformance review](./architecture-conformance-review.md) to
turn high-risk constraints into project tests, CI checks, runtime indicators,
or explicitly owned manual reviews.
