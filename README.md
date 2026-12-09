# Entero Framework

**Architecture guidance for humans and AI coding agents, built around Domain-Driven Design and Clean Architecture.**

Entero is a local CLI and structured architecture knowledge base. It helps
teams choose an architecture, make decisions explicit, validate project
configuration, and generate focused instructions for their coding agents.
Entero is not an application framework and does not add dependencies to your
application.

## Get started

Requirements: Git, Node.js `>=22`, and pnpm.

From the root of your application:

```bash
git clone https://github.com/devmeireles/entero-framework.git .entero-framework
pnpm --dir .entero-framework install
.entero-framework/bin/entero
```

The interactive wizard recommends registered profiles from local package
metadata, lets you choose an architecture and one or more technology profiles,
and asks before writing. It does not send project files to an AI service.

Then validate the configuration and generate agent guidance:

```bash
.entero-framework/bin/entero validate
.entero-framework/bin/entero generate
```

Prefer explicit setup? From the application root:

```bash
.entero-framework/bin/entero init \
  --architecture modular-monolith \
  --profile typescript/node \
  --profile typescript/next
.entero-framework/bin/entero validate
.entero-framework/bin/entero generate --adapter agents-md
```

See the [Getting Started guide](./docs/usage/getting-started.md) for the full
workflow, including brownfield projects and safe regeneration.

## What Entero supports

### Architectures

- [`modular-monolith`](./docs/architecture/supported-architectures.md)
- `microservices`

### Technology profiles

Profiles are selected independently from architecture and can be combined.

| Profile ID            | Guidance for                        |
| --------------------- | ----------------------------------- |
| `typescript/node`     | TypeScript and Node.js baseline     |
| `typescript/next`     | Next.js                             |
| `typescript/express`  | Express                             |
| `typescript/trpc`     | tRPC                                |
| `database/postgresql` | PostgreSQL data ownership and usage |
| `typescript/prisma`   | Prisma persistence                  |
| `typescript/drizzle`  | Drizzle persistence                 |

See the [profile catalog](./docs/architecture/supported-technology-profiles.md)
for selection examples and the complete list.

## Validate architecture

`entero validate` checks the manifest and resolved Entero knowledge. The
optional `entero check` currently enforces configured TypeScript
modular-monolith public-API boundaries and acyclic module dependencies:

```bash
.entero-framework/bin/entero check
```

It also requires data-ownership, service-contract, and runtime checks to be
registered. Those are reported as **MANUAL NOT RUN**; a successful command
does not mean they were performed. See the [fitness-functions guide](./docs/architecture/fitness-functions.md)
for configuration, practical evidence guidance, and limitations.

## Generate agent instructions

Choose a supported adapter:

| Adapter     | Default output                    |
| ----------- | --------------------------------- |
| `agents-md` | `AGENTS.md`                       |
| `codex`     | `AGENTS.md`                       |
| `copilot`   | `.github/copilot-instructions.md` |
| `claude`    | `CLAUDE.md`                       |
| `generic`   | `.entero/generated/knowledge.md`  |

```bash
.entero-framework/bin/entero generate --adapter copilot
```

Generated indexes link to responsibility-based knowledge files. Entero stops
instead of overwriting files in the output set.

## Documentation

- [Getting Started](./docs/usage/getting-started.md) — setup and CLI workflow.
- [Documentation index](./docs/README.md) — architecture, workflows, ADRs, and
  knowledge-base references.
- [Supported architectures](./docs/architecture/supported-architectures.md).
- [Supported technology profiles](./docs/architecture/supported-technology-profiles.md).
- [Architecture fitness functions](./docs/architecture/fitness-functions.md).

## Develop Entero

From the repository root:

```bash
pnpm install
pnpm build
pnpm test
pnpm lint
```

Use Node.js `>=22` as declared in `package.json`. Entero's CLI and wizard run
locally; it does not connect to an AI agent or upload consumer project files.
