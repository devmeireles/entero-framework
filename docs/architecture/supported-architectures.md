# Supported Architectures

The architecture ID in `.entero/manifest.yaml` selects architecture-specific
guidance. It is independent of the technology profile: the same
technology profiles can be combined with either architecture below. See
[Supported Technology Profiles](./supported-technology-profiles.md) for the
registered stack options.

## Catalog

| ID                 | Status    | Choose it when                                                                                                                                               |
| ------------------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `modular-monolith` | Supported | One coordinated deployable is appropriate, while business capabilities still need explicit module, data, and contract boundaries.                            |
| `microservices`    | Supported | Independent deployment, operational ownership, scaling, or security boundaries are concrete requirements that justify network and distributed-systems costs. |

These are the only architecture IDs currently accepted by `entero init`,
`validate`, and `generate`. The CLI catalog is defined in
[`src/core/architecture-catalog.ts`](../../src/core/architecture-catalog.ts);
the knowledge documents and tests verify that each catalog entry has
architecture-specific guidance.

## Modular Monolith

A modular monolith is one deployable application with explicit internal
business-module boundaries. Choose it when independent service deployment is
not yet a requirement. Modules still own their domain behavior and data, and
other modules use declared contracts rather than private implementation or
storage.

Start with the knowledge documents under
[`knowledge/architectures/modular-monolith/`](../../knowledge/architectures/modular-monolith/).

## Microservices

Microservices make selected business boundaries independently deployable and
operable. Use them only when that autonomy has a concrete owner and driver;
each service adds network contracts, partial failure, observability, data
consistency, and deployment responsibilities.

The initial guidance covers service autonomy, data ownership, service
contracts, the transactional outbox, and the distributed-monolith anti-pattern.
It is architecture guidance, not a technology profile or a service generator.
Read [`knowledge/architectures/microservices/`](../../knowledge/architectures/microservices/).

## Shared foundations

DDD and Clean Architecture guidance applies to both supported architectures:
DDD describes the domain model and its boundaries; Clean Architecture describes
dependency direction and the organization of technical responsibilities. A
deployment style does not replace either foundation.
