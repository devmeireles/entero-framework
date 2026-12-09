# Getting Started

This guide covers the initial setup and normal use of Entero in a separate
consumer project. Run Entero commands from the **consumer project's root**;
the framework checkout supplies the CLI and Knowledge Base.

## Requirements

- Node.js `>=22`.
- pnpm.
- A consumer project directory.

## 1. Prepare the Entero CLI

Clone Entero and install its dependencies once:

```bash
git clone <entero-repository-url> /path/to/entero-framework
cd /path/to/entero-framework
pnpm install
```

The CLI is available at `/path/to/entero-framework/bin/entero`. Keep the clone
available while using the CLI; the current project does not require a published
or globally installed Entero package.

## 2. Initialize the consumer project

For a guided setup, run the CLI with no command from the consumer project root:

```bash
/path/to/entero-framework/bin/entero
```

The wizard inspects top-level filenames and `package.json` metadata locally. It
can recommend a technology profile only when it detects matching evidence and
that profile exists in Entero's catalog. It recommends registered profiles
based on package dependencies but does not infer a database deployment from
infrastructure files. Architecture is a deliberate user choice; Entero does
not guess it from files. The wizard asks for the project name and an optional
one-sentence description, then lets you choose the architecture, one or more
profiles, lifecycle, and agent output.
The description is stored in the manifest and included in generated agent
instructions. The wizard confirms before writing and does not send source files
or project metadata to an AI service.

If the wizard detects an existing `.entero/manifest.yaml`, it offers to validate
the current configuration or generate agent guidance without replacing the
manifest. Existing instruction files are not overwritten. In a non-interactive
terminal, running `entero` with no arguments displays help instead.

For scripts and users who prefer explicit options, initialize non-interactively
from the consumer project root:

```bash
cd /path/to/my-application
/path/to/entero-framework/bin/entero init \
  --name my-application \
  --description "Manages customer subscriptions and invoices" \
  --architecture modular-monolith \
  --profile typescript/node \
  --profile typescript/express \
  --profile database/postgresql \
  --profile typescript/prisma \
  --lifecycle greenfield
```

For an existing system, use `--lifecycle brownfield` so Entero resolves the
brownfield workflow. The current supported architectures are
`modular-monolith` and `microservices`. Supported technology profiles include
the TypeScript/Node baseline, Next.js, Express, tRPC, PostgreSQL, Prisma, and
Drizzle. Profiles can be combined; add each applicable profile with a separate
`--profile` option. See [Supported Technology Profiles](../architecture/supported-technology-profiles.md)
for identifiers and combinations. Architecture and profile support are checked
against the framework's registered catalog. Unknown identifiers fail before
initialization or project resolution.

Initialization creates:

```text
.entero/
├── manifest.yaml
└── decisions/
```

Review `.entero/manifest.yaml`. It is the project's explicit selection of its
architecture, technology profiles, and lifecycle. `init` does not overwrite an
existing manifest.

## 3. Discover and record the architecture

Before implementation or a substantial architectural change:

1. Read the [supported architecture guide](../architecture/supported-architectures.md).
2. Follow the [architecture discovery workflow](../workflows/architecture-discovery.md).
3. Fill in the [architecture blueprint template](../../templates/architecture-blueprint/architecture-blueprint-template.md).
4. Record consequential decisions and deliberate rule exceptions as
   [ADRs](../../templates/adr/README.md) under `.entero/decisions/`.

The blueprint is a human-reviewed summary. It does not replace domain models,
service contracts, tests, or ADRs.

## 4. Validate the Entero project configuration

Run:

```bash
/path/to/entero-framework/bin/entero validate
```

Validation checks the manifest schema, supported architecture/profile
selections, Knowledge Base document schemas and references, and the knowledge
resolved for the selected context.

`entero validate` checks the manifest and resolved Knowledge Base; it does not
scan application source code. For a TypeScript modular-monolith project, you
can also configure and run Entero's initial architecture fitness check as described
in [Architecture Fitness Functions](../architecture/fitness-functions.md):

```bash
/path/to/entero-framework/bin/entero check
```

This opt-in check requires `.entero/fitness-functions.yaml`, a `tsconfig.json`,
the `modular-monolith` architecture, and the `typescript/node` profile. Its
fitness register must declare module boundaries, data ownership,
service-contract compatibility, and runtime indicators. Only module boundaries
are automated; the other checks are reported as **MANUAL NOT RUN** and remain
the project's responsibility. The command also fails when the configured
module dependency graph contains a cycle.

## 5. Generate agent guidance

Generate the default Markdown artifact:

```bash
/path/to/entero-framework/bin/entero generate
```

The default output is a concise index at `.entero/generated/knowledge.md` plus
linked responsibility files under `.entero/generated/knowledge/`. Provider
adapters create their standard instruction file and the same supporting
knowledge bundles:

```bash
/path/to/entero-framework/bin/entero generate --adapter agents-md
/path/to/entero-framework/bin/entero generate --adapter codex
/path/to/entero-framework/bin/entero generate --adapter copilot
/path/to/entero-framework/bin/entero generate --adapter claude
```

The index links to whichever bundles apply to the selected architecture,
lifecycle, and technology profile. Bundles group domain modeling, architecture
boundaries, testing, workflows, technology guidance, and glossary terms rather
than duplicating the full Knowledge Base in one large file.

Generation does not overwrite any existing file in the output set. Review
generated content before replacing it; use `--output <path>` to select a
different output directory when needed. Provider adapters may write to
provider-specific root files such as `AGENTS.md` or
`.github/copilot-instructions.md`; their supporting bundles are written below
`.entero/generated/knowledge/`.

## 6. Keep guidance current

- Update the manifest when the selected architecture, profile, or lifecycle
  changes.
- Re-run `validate` after changing the manifest or Entero knowledge selection.
- Re-run `generate` after reviewing the new resolution and choosing a safe
  output path.
- Update the blueprint and ADRs when an approved decision or boundary changes.
- Keep checks outside the module-boundary rule in the consumer project's tests,
  CI, and operations setup. Entero does not run checks automatically; invoke
  `entero check` explicitly in local or CI workflows when configured.

## Common errors

| Message or situation                            | What to do                                                                                                                                             |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Unsupported architecture or profile             | Use an ID listed in [Supported Architectures](../architecture/supported-architectures.md) or add a profile only after it exists in the Knowledge Base. |
| Manifest already exists                         | Review and edit `.entero/manifest.yaml`; initialization intentionally does not replace it.                                                             |
| Generated file already exists                   | Choose another output path or intentionally review and replace the old artifact yourself.                                                              |
| Validation passes but code boundaries are wrong | Add project-specific architecture tests and CI checks; `validate` checks Entero configuration and resolved knowledge, not application source.          |
