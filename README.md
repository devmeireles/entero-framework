# Entero Framework

An agent-first architecture framework based on Domain-Driven Design
and Clean Architecture.

## Development

Install dependencies:

```bash
pnpm install
```

Run the interactive setup wizard from a consumer project root:

```bash
/path/to/entero-framework/bin/entero
```

The wizard recommends supported options from local project metadata and asks
before writing. It does not upload project files or call an AI service. For
non-interactive use and CLI options:

```bash
pnpm entero --help
```

For consumer-project setup and the complete `init` → `validate` → `generate`
workflow, start with the [Getting Started guide](./docs/usage/getting-started.md).
The currently supported architectures are
[`modular-monolith`](./docs/architecture/supported-architectures.md) and
`microservices`; the only technology profile is `typescript/node`.

Build:

```bash
pnpm build
```

Run tests:

```bash
pnpm test
```

## Documentation

See the [documentation index](./docs/README.md) for setup, usage, supported
architectures, architecture workflows, the glossary, and ADR guidance.

## Validate and check architecture

Run from the consumer project root using the CLI from your Entero checkout:

```bash
/path/to/entero-framework/bin/entero validate
/path/to/entero-framework/bin/entero check
```

`entero check` runs the configured TypeScript modular-monolith public API and
dependency-cycle checks. See the
[fitness-functions guide](./docs/architecture/fitness-functions.md) for
configuration and limits.

## Generate provider instructions

```bash
/path/to/entero-framework/bin/entero generate
/path/to/entero-framework/bin/entero generate --adapter agents-md
/path/to/entero-framework/bin/entero generate --adapter codex
/path/to/entero-framework/bin/entero generate --adapter copilot
/path/to/entero-framework/bin/entero generate --adapter claude
/path/to/entero-framework/bin/entero generate --adapter generic --output .entero/generated
```

See the [Getting Started guide](./docs/usage/getting-started.md) for setup,
initialization, validation, and safe regeneration details.

Adapters write a short index that links to responsibility-based knowledge
files. Generic output uses `.entero/generated/knowledge.md` and
`.entero/generated/knowledge/*.md`; provider adapters write their standard
instruction file plus supporting files under `.entero/generated/knowledge/`.
Generation stops rather than overwriting any file in the output set.

Primary adapter output paths:

| Adapter     | Default output                    |
| ----------- | --------------------------------- |
| `generic`   | `.entero/generated/knowledge.md`  |
| `agents-md` | `AGENTS.md`                       |
| `codex`     | `AGENTS.md`                       |
| `copilot`   | `.github/copilot-instructions.md` |
| `claude`    | `CLAUDE.md`                       |
