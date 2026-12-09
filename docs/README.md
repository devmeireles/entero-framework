# Entero documentation

## Start here

1. Follow [Getting Started](./usage/getting-started.md) from the root of your
   consumer project.
2. Choose a [supported architecture](./architecture/supported-architectures.md)
   and read its resolved guidance.
3. Use the [architecture discovery workflow](./workflows/architecture-discovery.md)
   to establish the project context and complete an
   [architecture blueprint](../templates/architecture-blueprint/architecture-blueprint-template.md).
4. Record consequential choices and exceptions using the
   [ADR guide](../templates/adr/README.md).
5. Read the [glossary](./concepts/glossary.md) when Entero terms are unfamiliar.

## Architecture governance

- [Supported architectures](./architecture/supported-architectures.md) explains
  the architecture IDs accepted by the CLI and when to choose each.
- [Supported technology profiles](./architecture/supported-technology-profiles.md)
  lists the registered stack profiles and how to combine them.
- [Fitness functions](./architecture/fitness-functions.md) explains how to
  turn architecture constraints into measurable checks, configure the initial
  TypeScript module-boundary check, and understand the limits of `entero validate`
  and `entero check`.
- The canonical, agent-resolved knowledge lives under [`knowledge/`](../knowledge/).
