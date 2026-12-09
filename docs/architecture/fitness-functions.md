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

## Fitness check configuration

For TypeScript modular-monolith projects, `entero check` requires a
fitness-function register in `.entero/fitness-functions.yaml`. It currently
automates the module public-API and dependency-cycle checks. Data ownership,
service-contract compatibility, and runtime indicators must also be declared
as manual checks until the consumer project selects tools that can verify them
reliably.

Example:

```yaml
version: 1
modules:
  - name: catalog
    root: src/modules/catalog
    publicApi: src/modules/catalog/index.ts
  - name: orders
    root: src/modules/orders
    publicApi: src/modules/orders/index.ts
fitnessFunctions:
  - id: module-boundaries
    mode: automated
    implementation: module-boundaries
    constraint: Cross-module imports use public APIs and the dependency graph is acyclic.
    scope: All configured TypeScript module roots.
    passCriteria: No private cross-module imports or dependency cycles.
    owner: Architecture owner
    cadence: Every CI run
    evidence: CI architecture-check output
  - id: data-ownership
    mode: manual
    constraint: Modules access only data they own.
    scope: Application persistence and storage access.
    passCriteria: No direct access to another module's private data.
    owner: Data owner
    cadence: For each persistence change
    evidence: Architecture review record
    manualReason: Persistence libraries and storage conventions are project-specific.
  - id: service-contract-compatibility
    mode: manual
    constraint: Provider changes preserve consumer contracts.
    scope: Published service and module contracts.
    passCriteria: All expected consumer contracts are registered and their tests pass.
    owner: Contract owner
    cadence: For each provider release
    evidence: Consumer contract test report
    manualReason: Contract tooling and provider ownership are project-specific.
  - id: runtime-indicators
    mode: manual
    constraint: Critical workflows meet their reliability targets.
    scope: Critical workflow SLOs and recovery behavior.
    passCriteria: Agreed SLOs and failure-recovery tests meet blueprint targets.
    owner: Operations owner
    cadence: Every release and monthly review
    evidence: Production dashboard and failure-test report
    manualReason: Telemetry sources and runtime targets are project-specific.
```

Each root must be a non-overlapping source directory, and each public API must
be a source file inside its module root. The check resolves TypeScript imports
using the project's `tsconfig.json`, including configured path aliases, and
reports the importer, line, and private target for violations. It analyzes
`.ts`, `.tsx`, `.mts`, and `.cts` files within the configured module roots,
including static imports and re-exports, dynamic imports, type imports,
CommonJS `require` calls, and triple-slash path references.

All four check IDs shown above are required. Every entry must define a
constraint, scope, measurable pass criteria, owner, cadence, and evidence
location. Manual entries additionally require a reason they are not automated.
Entero validates these declarations; it does not verify that owners, reviews,
or evidence actually exist. Replace the illustrative owners and evidence
locations above with the consumer project's actual roles and systems.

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

The output lists manual checks as `MANUAL NOT RUN`, including their owner,
cadence, evidence location, pass criteria, and reason. A zero exit code means
only that the automated checks passed; it does not mean the manual checks
passed or were performed.

## Running the project-specific manual checks

The register makes the expected work and evidence visible, but each consumer
project must connect these controls to its own schema, contract sources, and
operational telemetry. Agree on the concrete source of evidence with the
named owner before relying on a check:

| Manual control                 | Practical verification and evidence                                                                                                                                                                                                                                                                                    |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Data ownership                 | Maintain a table/schema-to-module ownership map. For each persistence change, review migrations and repository access against it; where supported, verify database grants and run tests that reject unauthorized cross-owner writes. Keep the reviewed ownership map and migration/permission test output as evidence. |
| Service-contract compatibility | Identify expected consumers and the canonical contract source (for example, OpenAPI, protobuf, or consumer-driven contracts). Run compatibility checks and consumer tests for provider changes; retain the contract diff and CI test report.                                                                           |
| Runtime indicators             | Name critical workflows, measurable SLO thresholds, and review windows in the blueprint. Review dashboards, alerts, and failure/recovery test results at release and the declared periodic cadence; link the dashboard snapshot and test report as evidence.                                                           |

These are implementation options rather than framework-wide guarantees. A
manual review remains manual unless the project has a reliable automated
check wired into its own CI or operations workflow.

This is an initial source-level check, not a complete architecture verifier.
It does not check dependencies outside the configured module roots, database
access, contracts, runtime behavior, CI configuration, or whether manual
controls were executed. The register captures owners, cadence, and evidence
locations for manual controls, but those declarations are not proof that checks
took place; record actual review results in the project's workflow.

## What Entero validates today

`entero validate` checks the consumer manifest, supported architecture and
technology-profile IDs, Knowledge Base schemas/references/dependencies, and the
contextual knowledge resolution. It does **not** inspect consumer source code,
database permissions, service contracts, deployment pipelines, or runtime
telemetry. `entero check` runs only the configured TypeScript module public API
and dependency-cycle checks above; other source, contract, CI, and runtime
checks remain the consumer project's responsibility.
