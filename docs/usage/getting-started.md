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

From the consumer project root, choose a supported architecture and, when
applicable, a registered technology profile:

```bash
cd /path/to/my-application
/path/to/entero-framework/bin/entero init \
  --name my-application \
  --architecture modular-monolith \
  --profile typescript/node \
  --lifecycle greenfield
```

For an existing system, use `--lifecycle brownfield` so Entero resolves the
brownfield workflow. The current supported architectures are
`modular-monolith` and `microservices`; the current technology profile is
`typescript/node`. Architecture and profile support are checked against the
framework's registered catalog. Unknown identifiers fail before initialization
or project resolution.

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

**Important:** `entero validate` does not scan application source code or prove
that module, service, dependency, or runtime constraints are satisfied. Define
and run project-specific architecture fitness functions as described in
[Architecture Fitness Functions](../architecture/fitness-functions.md).

## 5. Generate agent guidance

Generate the default Markdown artifact:

```bash
/path/to/entero-framework/bin/entero generate
```

The default output is `.entero/generated/knowledge.md`. To write instructions
for an agent provider instead:

```bash
/path/to/entero-framework/bin/entero generate --adapter agents-md
/path/to/entero-framework/bin/entero generate --adapter codex
/path/to/entero-framework/bin/entero generate --adapter copilot
/path/to/entero-framework/bin/entero generate --adapter claude
```

Generation does not overwrite existing files. Review generated content before
replacing it; use `--output <path>` to select a different output directory when
needed. Provider adapters may write to provider-specific root files such as
`AGENTS.md` or `.github/copilot-instructions.md`.

## 6. Keep guidance current

- Update the manifest when the selected architecture, profile, or lifecycle
  changes.
- Re-run `validate` after changing the manifest or Entero knowledge selection.
- Re-run `generate` after reviewing the new resolution and choosing a safe
  output path.
- Update the blueprint and ADRs when an approved decision or boundary changes.
- Keep architecture checks in the consumer project's tests or CI; Entero does
  not run those checks automatically.

## Common errors

| Message or situation                            | What to do                                                                                                                                             |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Unsupported architecture or profile             | Use an ID listed in [Supported Architectures](../architecture/supported-architectures.md) or add a profile only after it exists in the Knowledge Base. |
| Manifest already exists                         | Review and edit `.entero/manifest.yaml`; initialization intentionally does not replace it.                                                             |
| Generated file already exists                   | Choose another output path or intentionally review and replace the old artifact yourself.                                                              |
| Validation passes but code boundaries are wrong | Add project-specific architecture tests and CI checks; `validate` checks Entero configuration and resolved knowledge, not application source.          |
