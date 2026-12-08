# Entero Framework

An agent-first architecture framework based on Domain-Driven Design
and Clean Architecture.

## Development

Install dependencies:

```bash
pnpm install
```

Run the CLI:

```bash
pnpm entero --help
```

Build:

```bash
pnpm build
```

Run tests:

```bash
pnpm test
```

## Generate provider instructions

Generate the resolved architecture knowledge for a configured consumer project:

```bash
pnpm entero generate
pnpm entero generate --adapter agents-md
pnpm entero generate --adapter codex
pnpm entero generate --adapter copilot
pnpm entero generate --adapter claude
pnpm entero generate --adapter generic --output .entero/generated
```

Adapter output paths:

| Adapter     | Default output                    |
| ----------- | --------------------------------- |
| `generic`   | `.entero/generated/knowledge.md`  |
| `agents-md` | `AGENTS.md`                       |
| `codex`     | `AGENTS.md`                       |
| `copilot`   | `.github/copilot-instructions.md` |
| `claude`    | `CLAUDE.md`                       |
