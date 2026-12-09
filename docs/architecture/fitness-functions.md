# Architecture Fitness Functions

An architecture fitness function is a repeatable check for a named
architecture constraint. It may be automated or review-based, but it must have
a clear scope, pass criterion, owner, cadence, and evidence.

The canonical requirements are in
[`specification.architecture.fitness-functions`](../../knowledge/core/specifications/architecture-fitness-functions.yaml).
The
[conformance review workflow](../workflows/architecture-conformance-review.md)
describes how to turn those requirements into project checks.

## Start from a risk

For each high-risk `MUST` or `SHOULD` rule in the architecture blueprint, record:

| Field             | Question                                                                               |
| ----------------- | -------------------------------------------------------------------------------------- |
| Constraint        | What must or must not happen?                                                          |
| Scope             | Which modules, services, dependencies, data, or runtime paths are checked?             |
| Pass criterion    | What exact threshold or invariant is a pass?                                           |
| Verification      | Which test, CI job, runtime indicator, or review provides evidence?                    |
| Owner and cadence | Who maintains and reviews the check, and how often?                                    |
| Exception         | If it is temporarily violated, which approved ADR records scope and review conditions? |

Prefer automated checks for structural properties when the project can inspect
them reliably. A manual review is useful, but must be labeled as manual and
have a reviewer and cadence.

## Example measurable checks

These are starting points, not universal tools or mandatory thresholds. Adapt
the scope to the actual project and record the chosen check in its blueprint.

| Constraint                     | Example pass criterion                                                                                       | Possible evidence                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| Module dependencies            | Zero imports from another module's private paths; all cross-module imports target declared public contracts. | Architecture test or dependency-graph rule run in CI, with one violating fixture.          |
| Data ownership                 | Zero direct reads or writes to another module's or service's private tables or storage.                      | Database grants, static checks, repository tests, and an ownership map.                    |
| Dependency direction           | Zero imports from domain/application policies into outer infrastructure frameworks.                          | Architecture test that fails for a forbidden dependency and passes for an allowed adapter. |
| Service contract compatibility | All registered consumer contract tests pass for the proposed provider change.                                | Contract test results attached to the build.                                               |
| Critical distributed workflow  | The workflow meets an agreed latency/error target and has tested retry, duplicate, and recovery behavior.    | Traces/metrics against a stated SLO plus failure-injection tests.                          |

For each automated check, include a compliant case and a violating case. A
check that cannot demonstrate detection is not evidence that the architecture
is enforced.

## First automated check: module public APIs

For TypeScript modular-monolith projects, `entero check` currently enforces
two structural rules: code inside a configured module may import another
configured module only through that module's declared `publicApi` source file,
and the resulting module dependency graph must be acyclic.

Create `.entero/fitness-functions.yaml` in the consumer project:

```yaml
version: 1
modules:
  - name: catalog
    root: src/modules/catalog
    publicApi: src/modules/catalog/index.ts
  - name: orders
    root: src/modules/orders
    publicApi: src/modules/orders/index.ts
```

Each root must be a non-overlapping source directory, and each public API must
be a source file inside its module root. The check resolves TypeScript imports
using the project's `tsconfig.json`, including configured path aliases, and
reports the importer, line, and private target for violations. It analyzes
`.ts`, `.tsx`, `.mts`, and `.cts` files within the configured module roots,
including static imports and re-exports, dynamic imports, type imports,
CommonJS `require` calls, and triple-slash path references.

Run the check locally and in CI:

```bash
/path/to/entero-framework/bin/entero check
```

The command requires the `modular-monolith` architecture and
`typescript/node` profile. A missing or invalid configuration, missing
`tsconfig.json`, or unresolved relative/path-alias import fails the command;
it does not report a pass when it cannot check a configured module.

The cycle check uses imports resolved between configured modules, including
imports through their public APIs. A cycle report names the module path that
must be broken; intentional architectural relationships should be redesigned
to remove the cycle rather than ignored by the check.

This is an initial source-level check, not a complete architecture verifier.
It does not check dependencies outside the configured module roots, database
access, contracts, runtime behavior, CI configuration, or human-owned blueprint
fields such as owner, cadence, and evidence location. Record those remaining
controls and their owners in the architecture blueprint.

## What Entero validates today

`entero validate` checks the consumer manifest, supported architecture and
technology-profile IDs, Knowledge Base schemas/references/dependencies, and the
contextual knowledge resolution. It does **not** inspect consumer source code,
database permissions, service contracts, deployment pipelines, or runtime
telemetry. `entero check` runs only the configured TypeScript module public API
and dependency-cycle checks above; other source, contract, CI, and runtime
checks remain the consumer project's responsibility.
