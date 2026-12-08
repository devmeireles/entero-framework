# Architecture Glossary

The generated project guidance includes the canonical, structured glossary at
[`knowledge/core/glossary/architecture-terms.yaml`](../../knowledge/core/glossary/architecture-terms.yaml).
Use these summaries as a quick reference:

| Term                               | Meaning                                                                                                                  |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Aggregate                          | A domain consistency boundary whose invariants are protected through an Aggregate Root.                                  |
| Architecture Decision Record (ADR) | A versioned project record of a consequential architecture choice, its alternatives, consequences, and approval status.  |
| Architecture fitness function      | A repeatable check with a defined constraint, scope, pass criterion, owner, cadence, and evidence.                       |
| Bounded Context                    | A boundary within which a domain model and its language have consistent meanings and explicit ownership.                 |
| Clean Architecture                 | An approach that keeps source dependencies pointing toward domain and application policies rather than external details. |
| Domain-Driven Design (DDD)         | An approach that centers software design on a shared understanding and explicit model of the business domain.            |
| Domain Event                       | A meaningful fact within the domain model of its owning context.                                                         |
| Integration Event                  | A published contract that communicates a committed fact across a context or service boundary.                            |
| Microservices                      | Independently deployable services aligned to business capabilities, with explicit network contracts and data ownership.  |
| Modular Monolith                   | One deployable application whose internal modules have explicit responsibilities, contracts, and protected data.         |
| Module                             | A logical implementation boundary; it is not necessarily a separate process or deployment.                               |
| Port and Adapter                   | An abstraction for a boundary capability and an implementation connecting that abstraction to an external mechanism.     |
| Technology Profile                 | Registered guidance for a technology stack, selected independently from the architecture.                                |
| Ubiquitous Language                | The context-specific vocabulary shared by domain experts and the team modeling that domain.                              |

Read [Supported Architectures](../architecture/supported-architectures.md)
before choosing between a modular monolith and microservices.
