# Supported Technology Profiles

Technology profiles add stack-specific guidance to a project. They are selected
independently from the architecture and can be combined in a project manifest.
Each selected profile contributes its own guidance; selecting an add-on does
not implicitly select `typescript/node`.

## TypeScript application and API profiles

| Profile ID           | Use it for                                      |
| -------------------- | ----------------------------------------------- |
| `typescript/node`    | The TypeScript and Node.js application baseline |
| `typescript/next`    | Next.js applications                            |
| `typescript/express` | Express HTTP services                           |
| `typescript/trpc`    | tRPC APIs                                       |

## Database and persistence profiles

| Profile ID            | Use it for                                        |
| --------------------- | ------------------------------------------------- |
| `database/postgresql` | PostgreSQL data ownership and operations guidance |
| `typescript/prisma`   | Prisma persistence adapters                       |
| `typescript/drizzle`  | Drizzle persistence adapters                      |

Choose the profiles that match the technologies actually used by the project.
For example, a TypeScript service using Express, tRPC, PostgreSQL, and Prisma
can select all five relevant profiles; choose Prisma or Drizzle according to
the persistence layer in use.

The CLI accepts repeated `--profile` options:

```bash
/path/to/entero-framework/bin/entero init \
  --architecture modular-monolith \
  --profile typescript/node \
  --profile typescript/express \
  --profile database/postgresql \
  --profile typescript/prisma
```

The interactive wizard allows multiple selections and recommends profiles
based on local package metadata. Recommendations are not architecture
decisions, and unsupported profile identifiers are rejected.

These profiles provide guidance, not application dependencies or generated
framework configuration. Pin actual tool versions in the consumer project and
adapt commands to its scripts and deployment environment.
