# Entero Framework — Development Handoff

**Document type:** Technical handoff  
**Project:** Entero Framework  
**CLI:** `entero`  
**Current version:** `0.1.0`  
**Repository:** `/home/gabriel/dev/entero-framework`  
**Handoff date:** December 8, 2026  
**Primary language:** TypeScript  
**Documentation language:** English  
**Conversation language:** Brazilian Portuguese  
**Development status:** Core CLI, validation, generation, and the architecture foundation for supported architectures are implemented; source-level fitness checks and additional technology profiles remain follow-up work.

---

# 1. Instructions for the Incoming AI

You are taking over the development of the Entero Framework.

Your responsibility is to continue the existing implementation, preserving its architectural decisions, coding conventions, and development history.

This is an ongoing engineering project, not a greenfield exercise.

Before making changes:

1. Understand the product vision and architecture described in this document.
2. Inspect the current repository instead of assuming that every previously proposed file has already been created.
3. Identify the actual implementation state.
4. Do not rewrite working components without a concrete reason.
5. Do not introduce architectural abstractions prematurely.
6. Work incrementally, validating each implementation stage.
7. Provide complete file contents when asking the developer to create or replace files.
8. Never claim tests pass without receiving or obtaining their actual execution results.

The developer prefers precise, technically grounded explanations and small, controlled implementation steps.

The Generator, initial adapters, profile selection, and workflows are implemented. Use the current status and verification results below rather than treating the historical implementation phases as pending.

---

# 2. Product Overview

## 2.1 What is Entero?

Entero Framework is an agent-first architecture knowledge base and development framework designed to guide, govern, and validate software applications built using Domain-Driven Design (DDD) and Clean Architecture.

It provides structured architectural knowledge, development rules, specifications, patterns, workflows, and validation mechanisms.

Its primary purpose is to make architectural decisions and implementation guidelines explicit, reusable, discoverable, and enforceable.

Entero is intended to work with both human developers and AI coding agents.

It is not a general-purpose application framework and should not impose a specific application structure, runtime, or technology stack.

## 2.2 Core objectives

- Provide a structured architecture knowledge base.
- Guide software development using DDD and Clean Architecture.
- Support different architectures and technology stacks.
- Supply consistent instructions to AI coding agents.
- Validate project architecture against applicable rules.
- Support both greenfield and brownfield projects.
- Provide reusable architectural specifications and implementation patterns.
- Allow architectural evolution through explicit decisions.
- Keep canonical architectural knowledge independent of AI tools.

## 2.3 Fundamental architectural distinction

DDD and Clean Architecture have different responsibilities.

**Domain-Driven Design** provides the foundation for understanding and modeling the business domain.

**Clean Architecture** provides an approach for organizing application responsibilities and controlling dependencies.

Entero uses DDD as its domain modeling foundation and Clean Architecture as its technical organization approach.

They are complementary, not competing architectural alternatives.

## 2.4 Target users

- Software developers.
- Software architects.
- Technical leads.
- AI coding agents.
- Teams adopting DDD and Clean Architecture.

## 2.5 Product characteristics

- Agent-first.
- Human-readable.
- Technology-independent core.
- Extensible architecture.
- Modular knowledge organization.
- Explicit architectural rules.
- Automated validation.
- Git-based distribution.
- Versioned knowledge.
- Human approval for significant architectural decisions.

---

# 3. Architectural Decisions and Product Constraints

The following decisions have already been established and should be treated as project constraints.

| Area                       | Decision                                                     |
| -------------------------- | ------------------------------------------------------------ |
| Architecture foundation    | DDD + Clean Architecture                                     |
| Reference architecture     | Modular Monolith                                             |
| Complexity                 | Contextual; avoid unnecessary complexity                     |
| Knowledge organization     | Structured and categorized                                   |
| Rule classification        | MUST / SHOULD / MAY                                          |
| Exceptions                 | Explicit ADRs                                                |
| Development lifecycle      | Greenfield and Brownfield                                    |
| Workflow                   | Phased                                                       |
| Human approval             | Required for architectural decisions and significant changes |
| Validation                 | Layered                                                      |
| Distribution               | Git clone                                                    |
| Documentation              | English                                                      |
| Initial technology profile | TypeScript / Node.js                                         |
| Primary audience           | Humans and AI agents                                         |
| Canonical knowledge        | Independent of agent providers                               |
| Agent integration          | Adapters                                                     |
| Initial CLI                | `init`, `validate`, `generate`                               |

## 3.1 Rule classification

Entero uses three levels:

- `MUST`: mandatory architectural requirement.
- `SHOULD`: recommended practice, with justified exceptions.
- `MAY`: optional guidance.

Exceptions to architectural rules should be documented through Architecture Decision Records (ADRs).

## 3.2 Reference architecture

The initial reference architecture is Modular Monolith.

This does not mean every consumer application must use it.

The framework must support alternative architectures, such as Microservices, without requiring changes to its core knowledge model.

## 3.3 Technology profiles

The initial technology profile is implemented:

`typescript/node`

It describes the base TypeScript/Node runtime, language and module settings, default development guidance, and the package scripts used by this repository. It is selected only when the project Manifest declares `typescript/node`.

Additional technology-specific concerns in the planned ecosystem include:

- Node.js.
- Next.js.
- PostgreSQL.
- Prisma.
- tRPC.
- Express.
- Drizzle.

Frameworks, databases, and ORMs should be represented through technology profiles rather than hardcoded into the framework core. Additional profiles may compose with the base TypeScript/Node profile.

Other technology families, including .NET, should be supported in the future.

---

# 4. Distribution Strategy

Entero is distributed through Git cloning.

It is not intended to be installed as a dependency of the consumer application's `package.json`.

## 4.1 Consumer project structure

The intended structure is:

```text
my-application/
├── .entero-framework/
│   ├── knowledge/
│   ├── schemas/
│   ├── technology-profiles/
│   ├── adapters/
│   ├── src/
│   └── ...
│
├── .entero/
│   ├── manifest.yaml
│   └── decisions/
│
├── src/
├── tests/
├── AGENTS.md
├── package.json
└── ...
```

`.entero-framework/` is an independent Git clone.

The consumer repository should not track the framework's internal repository contents.

The consumer may add `.entero-framework/` to its `.gitignore`.

The consumer should version:

- `.entero/manifest.yaml`
- `.entero/decisions/`
- Generated agent instructions.
- Other project-specific architectural artifacts.

## 4.2 Updating Entero

The consumer can update its framework clone using:

```bash
git -C .entero-framework pull
```

## 4.3 Isolation requirements

Entero must not:

- Install its dependencies into the consumer application.
- Impose application dependencies.
- Require a particular application folder structure.
- Modify application configuration automatically.
- Silently overwrite manually maintained files.
- Couple its internal modules to the consumer's runtime.

The CLI is the public interface between the framework and consumer projects.

---

# 5. Repository Structure

The current knowledge and user-documentation structure is:

```text
entero-framework/
├── knowledge/
│   ├── core/
│   │   ├── glossary/architecture-terms.yaml
│   │   ├── rules/
│   │   ├── specifications/architecture-fitness-functions.yaml
│   │   └── testing/{principles,rules,patterns,specifications}/
│   ├── architectures/
│   │   ├── clean-architecture/
│   │   ├── ddd/
│   │   ├── microservices/
│   │   └── modular-monolith/
│   ├── technology-profiles/typescript/node.yaml
│   └── workflows/
│       ├── architecture-discovery.yaml
│       ├── architecture-conformance-review.yaml
│       ├── brownfield/testing-characterization.yaml
│       └── greenfield/testing-strategy.yaml
├── schemas/
├── templates/
│   ├── adr/{README.md,adr-template.md}
│   └── architecture-blueprint/{README.md,architecture-blueprint-template.md}
├── src/
│   ├── cli/, core/, knowledge/, manifest/
│   ├── registry/, resolver/, validator/, generator/, adapters/
├── tests/
│   ├── fixtures/
│   ├── integration/
│   └── unit/
├── docs/
│   ├── README.md
│   ├── architecture/
│   ├── concepts/
│   ├── usage/
│   └── workflows/
└── bin/entero
```

This tree intentionally omits planned categories that have no content or
consumer yet. DDD and Clean Architecture concepts remain architecture-scoped;
consumer ADRs live in `.entero/decisions/`, not in the framework Knowledge Base.
Do not add empty placeholder directories as a substitute for an accepted
deliverable.

The project Manifest is created by `entero init`; a separate project-template directory is not currently needed. ADR and architecture-blueprint templates are maintained as reusable source files and are not canonical Knowledge Base documents.

---

# 6. Technology Stack and Development Environment

## 6.1 Runtime

- Node.js `>=22.0.0`
- TypeScript `5.8`
- ESM.
- NodeNext module resolution.

## 6.2 Package manager

pnpm.

## 6.3 Dependencies

Runtime:

- AJV.
- YAML.

Development:

- TypeScript.
- tsx.
- Vitest.
- ESLint 9.
- typescript-eslint.
- Prettier.

## 6.4 Available commands

```bash
pnpm build
pnpm clean
pnpm dev
pnpm start
pnpm entero
pnpm test
pnpm test:watch
pnpm lint
pnpm format
pnpm format:check
pnpm typecheck
pnpm check
```

`pnpm check` executes:

1. ESLint.
2. Prettier check.
3. TypeScript typecheck.
4. Vitest.

Always run `pnpm check` after implementation steps.

## 6.5 Node.js version warning

The developer previously used Node.js `v20.20.0`.

The project requires Node.js `>=22.0.0`.

Use Node 22 or later.

With nvm:

```bash
nvm install 22
nvm use 22
node --version
pnpm install
pnpm check
```

Do not ignore engine warnings.

---

# 7. CLI

The CLI entry point is:

`src/cli/index.ts`

The executable is:

`bin/entero`

The executable resolves the framework repository root and runs the TypeScript CLI through its own `node_modules/.bin/tsx`.

It preserves the consumer's current working directory.

## 7.1 Current commands

### `entero init`

Initializes Entero in the current consumer project.

Current behavior:

- Creates `.entero/`.
- Creates `.entero/decisions/`.
- Creates `.entero/manifest.yaml`.
- Does not overwrite an existing Manifest.
- Accepts initialization options.

Example:

```bash
entero init \
  --architecture modular-monolith \
  --profile typescript/node
```

Other options:

```text
--name
--architecture
--profile
--lifecycle
```

### `entero validate`

Loads the consumer Manifest, builds the Knowledge Registry, resolves applicable documents, and runs the Validation Engine.

The framework schemas and Knowledge Base are loaded from the framework clone.

The consumer Manifest is loaded from the consumer's `.entero/` directory.

### `entero generate`

Currently returns:

```text
The "generate" command is not implemented yet.
```

The next major implementation task is to connect this command to the Generator.

## 7.2 Manifest format

Example:

```yaml
manifestVersion: 1

project:
  name: my-application

architecture: modular-monolith

profiles:
  - typescript/node

projectLifecycle: greenfield
```

Manifest interface:

`src/manifest/project-manifest.ts`

Manifest loader:

`src/manifest/project-manifest-loader.ts`

Schema:

`schemas/project-manifest.schema.json`

The Manifest currently supports:

- `manifestVersion`
- `project.name`
- `architecture`
- `profiles`
- `projectLifecycle`

Architecture is a kebab-case string.

Profiles use slash-separated identifiers.

Lifecycle accepts:

- `greenfield`
- `brownfield`

---

# 8. Knowledge Document Model

The canonical knowledge model is defined in:

`src/core/knowledge-document.ts`

It defines the common properties shared by knowledge documents.

```typescript
export type KnowledgeDocumentKind =
  | "principle"
  | "rule"
  | "specification"
  | "pattern"
  | "anti-pattern"
  | "adr"
  | "workflow"
  | "technology-profile";

export type KnowledgeDocumentStatus = "draft" | "active" | "deprecated";

export type KnowledgeReferenceRelationship =
  "depends-on" | "related-to" | "supersedes" | "implements";

export interface KnowledgeReference {
  readonly id: string;
  readonly relationship: KnowledgeReferenceRelationship;
}

export interface KnowledgeDocumentApplicability {
  readonly architectures?: readonly string[];
  readonly profiles?: readonly string[];
  readonly projectLifecycle?: readonly ("greenfield" | "brownfield")[];
}

export interface KnowledgeDocument {
  readonly id: string;
  readonly kind: KnowledgeDocumentKind;
  readonly title: string;
  readonly version: string;
  readonly status: KnowledgeDocumentStatus;
  readonly references: readonly KnowledgeReference[];
  readonly applicability: KnowledgeDocumentApplicability;
  readonly tags: readonly string[];
}
```

Every knowledge document has:

- Stable identifier.
- Kind.
- Title.
- Version.
- Status.
- References.
- Applicability.
- Tags.

## 8.1 Applicability

Knowledge documents can declare applicability by:

- Architecture.
- Technology profile.
- Project lifecycle.

An absent applicability field or an empty applicability array does not restrict the document.

The resolver applies the following logic:

- Architecture: declared architectures must match the context.
- Profiles: at least one declared profile must match.
- Lifecycle: declared lifecycle must match.

---

# 9. Knowledge Document Types

The following document types have been implemented.

Their model definitions are located in `src/knowledge/`.

## 9.1 Principle

File:

`src/knowledge/principle.ts`

```typescript
export interface Principle extends KnowledgeDocument {
  readonly kind: "principle";
  readonly statement: string;
  readonly description: string;
  readonly rationale: string;
  readonly implications: readonly string[];
}
```

Principles establish fundamental architectural beliefs and guidelines.

## 9.2 Rule

File:

`src/knowledge/rule.ts`

```typescript
export type RuleClassification = "MUST" | "SHOULD" | "MAY";

export interface Rule extends KnowledgeDocument {
  readonly kind: "rule";
  readonly classification: RuleClassification;
  readonly scope: readonly string[];
  readonly description: string;
  readonly rationale: string;
}
```

Rules establish enforceable architectural constraints.

## 9.3 Specification

File:

`src/knowledge/specification.ts`

```typescript
export interface Specification extends KnowledgeDocument {
  readonly kind: "specification";
  readonly objective: string;
  readonly requirements: readonly string[];
  readonly acceptanceCriteria: readonly string[];
}
```

Specifications define expected structural and behavioral requirements.

## 9.4 Pattern

File:

`src/knowledge/pattern.ts`

```typescript
export interface Pattern extends KnowledgeDocument {
  readonly kind: "pattern";
  readonly intent: string;
  readonly context: string;
  readonly problem: string;
  readonly solution: string;
  readonly consequences: readonly string[];
  readonly implementationGuidance: readonly string[];
}
```

Patterns provide reusable solutions to recurring architectural problems.

## 9.5 Anti-pattern

File:

`src/knowledge/anti-pattern.ts`

```typescript
export interface AntiPattern extends KnowledgeDocument {
  readonly kind: "anti-pattern";
  readonly description: string;
  readonly symptoms: readonly string[];
  readonly causes: readonly string[];
  readonly consequences: readonly string[];
  readonly recommendedAlternatives: readonly string[];
}
```

Anti-patterns describe undesirable approaches and their consequences, including recommended alternatives.

---

# 10. Knowledge Base

The Knowledge Base is the canonical source of architectural knowledge.

Documents are stored as YAML and validated against JSON Schemas.

The knowledge model should remain independent of any particular AI coding agent.

## 10.1 Current inventory

The current inventory contains 40 documents.

| Kind                | Quantity |
| ------------------- | -------: |
| Principles          |        5 |
| Rules               |        6 |
| Specifications      |       14 |
| Patterns            |       10 |
| Anti-patterns       |        2 |
| Workflows           |        2 |
| Technology profiles |        1 |
| **Total**           |   **40** |

### Principles

1. `principle.ddd.domain-model-centrality`
2. `principle.ddd.ubiquitous-language`
3. `principle.ddd.bounded-contexts`
4. `principle.clean-architecture.dependency-rule`
5. `principle.testing.behavior-focused-tests`

### Rules

1. `rule.ddd.domain-invariants`
2. `rule.ddd.bounded-context-isolation`
3. `rule.domain.no-framework-dependencies`
4. `rule.clean.dependency-inversion`
5. `rule.modular-monolith.module-api-boundary`
6. `rule.testing.deterministic-tests`

### Specifications

1. `specification.ddd.domain-entity`
2. `specification.ddd.value-object`
3. `specification.ddd.aggregate`
4. `specification.ddd.repository-contract`
5. `specification.clean.application-use-case`
6. `specification.ddd.domain-service`
7. `specification.ddd.anti-corruption-layer`
8. `specification.ddd.context-mapping`
9. `specification.ddd.domain-event`
10. `specification.ddd.integration-event`
11. `specification.clean.layer-boundaries`
12. `specification.modular-monolith.module-boundaries`
13. `specification.modular-monolith.deployment-unit`
14. `specification.testing.strategy`

### Patterns

1. `pattern.ddd.aggregate-root`
2. `pattern.ddd.repository`
3. `pattern.clean.ports-and-adapters`
4. `pattern.ddd.value-object`
5. `pattern.ddd.domain-event`
6. `pattern.modular-monolith.in-process-module-api`
7. `pattern.modular-monolith.application-composition-root`
8. `pattern.testing.testing-by-boundary`
9. `pattern.ddd.domain-service`
10. `pattern.clean.application-use-case`

### Anti-patterns

1. `anti-pattern.ddd.anemic-domain-model`
2. `anti-pattern.ddd.generic-repository`

### Workflows

1. `workflow.testing.greenfield`
2. `workflow.testing.brownfield`

### Technology profiles

1. `technology-profile.typescript.node` (`typescript/node`)

The latest successful real Knowledge Base resolution test confirmed 40 registered documents.

## 10.2 YAML conventions

Example:

```yaml
id: principle.ddd.ubiquitous-language
kind: principle
title: Ubiquitous Language
version: 1.0.0
status: active

statement: >
  The domain model and the codebase must use a shared language
  derived from the domain and understood by domain experts
  and developers.

description: >
  The same terminology should be used consistently in domain
  conversations, documentation, models, and source code.

rationale: >
  A shared language reduces ambiguity.

implications:
  - Domain concepts should use names recognized by domain experts.

references: []

applicability:
  architectures:
    - modular-monolith
  profiles: []
  projectLifecycle:
    - greenfield

tags:
  - ddd
  - ubiquitous-language
```

## 10.3 Reference relationships

Supported relationships:

- `depends-on`
- `related-to`
- `supersedes`
- `implements`

Important behavior:

`depends-on` triggers recursive dependency expansion in the Resolver.

The other relationships do not automatically include referenced documents.

Use `depends-on` only when the referenced document is genuinely required to understand or apply the current document.

The knowledge graph was audited and its references adjusted.

---

# 11. Schemas and Loaders

Schemas are located in `schemas/`.

Current files:

```text
schemas/
├── knowledge-document.schema.json
├── principle.schema.json
├── rule.schema.json
├── specification.schema.json
├── pattern.schema.json
├── anti-pattern.schema.json
└── project-manifest.schema.json
```

The common knowledge schema contains reusable definitions for:

- References.
- Applicability.

Specific schemas declare their own complete properties and use `$ref` for common definitions.

Avoid using `allOf` to compose the common document schema with specific schemas. Previous implementations encountered problems involving `additionalProperties: false`.

AJV is used for schema validation.

The knowledge loaders parse YAML and validate documents.

Current loader files:

```text
src/knowledge/
├── principle-loader.ts
├── principle-validator.ts
├── principle.ts
├── rule-loader.ts
├── rule-validator.ts
├── rule.ts
├── specification-loader.ts
├── specification-validator.ts
├── specification.ts
├── pattern-loader.ts
├── pattern-validator.ts
├── pattern.ts
├── anti-pattern-loader.ts
├── anti-pattern-validator.ts
└── anti-pattern.ts
```

The registry-level loader adapters are located in `src/registry/`.

---

# 12. Knowledge Registry

The Registry loads, validates, and indexes knowledge documents.

Its purpose is to provide a validated, in-memory representation of the Knowledge Base.

## 12.1 Current files

```text
src/registry/
├── contracts/
│   ├── knowledge-document-loader.ts
│   ├── registered-document.ts
│   └── knowledge-registry.ts
│
├── services/
│   ├── document-discovery.ts
│   ├── reference-validator.ts
│   └── dependency-validator.ts
│
├── knowledge-registry-error.ts
├── knowledge-registry.ts
├── knowledge-registry-builder.ts
├── principle-document-loader.ts
├── rule-document-loader.ts
├── specification-document-loader.ts
├── pattern-document-loader.ts
└── anti-pattern-document-loader.ts
```

## 12.2 Core contracts

```typescript
export interface KnowledgeDocumentLoader {
  readonly kind: KnowledgeDocumentKind;
  load(filePath: string): Promise<KnowledgeDocument>;
}
```

```typescript
export interface RegisteredKnowledgeDocument {
  readonly document: KnowledgeDocument;
  readonly sourcePath: string;
}
```

```typescript
export interface KnowledgeRegistry {
  get(id: string): RegisteredKnowledgeDocument | undefined;

  getByKind(kind: KnowledgeDocumentKind): readonly RegisteredKnowledgeDocument[];

  list(): readonly RegisteredKnowledgeDocument[];

  has(id: string): boolean;
}
```

## 12.3 Registry builder

`buildKnowledgeRegistry(options)` accepts:

```typescript
interface KnowledgeRegistryBuilderOptions {
  readonly knowledgeDirectory: string;
  readonly loaders: readonly KnowledgeDocumentLoader[];
}
```

It:

1. Discovers YAML documents recursively.
2. Reads each document's `kind`.
3. Selects the corresponding loader.
4. Validates each document.
5. Detects duplicate loader registrations.
6. Detects duplicate document IDs.
7. Validates references.
8. Detects missing dependencies.
9. Detects dependency cycles.
10. Builds the in-memory Registry atomically.

The builder is implemented in:

`src/registry/knowledge-registry-builder.ts`

---

# 13. Knowledge Resolver

The Resolver selects knowledge applicable to a particular project.

Files:

```text
src/resolver/
├── contracts/
│   ├── resolution-context.ts
│   └── resolution-result.ts
├── services/
│   └── applicability-matcher.ts
├── knowledge-resolution-error.ts
└── knowledge-resolver.ts
```

## 13.1 Resolution context

```typescript
export type ProjectLifecycle = "greenfield" | "brownfield";

export interface ResolutionContext {
  readonly architecture: string;
  readonly profiles: readonly string[];
  readonly projectLifecycle: ProjectLifecycle;
}
```

## 13.2 Resolution result

```typescript
export type ApplicabilityDimension = "architecture" | "profile" | "projectLifecycle";

export type ResolutionReason =
  | {
      readonly type: "applicability";
      readonly matchedDimensions: readonly ApplicabilityDimension[];
    }
  | {
      readonly type: "dependency";
      readonly requiredBy: string;
    };

export interface ResolvedKnowledgeDocument extends RegisteredKnowledgeDocument {
  readonly reasons: readonly ResolutionReason[];
}

export interface ResolutionResult {
  readonly context: ResolutionContext;
  readonly documents: readonly ResolvedKnowledgeDocument[];
}
```

## 13.3 Resolver behavior

The Resolver:

- Selects documents by applicability.
- Expands `depends-on` recursively.
- Includes required dependencies even if they are not independently applicable.
- Deduplicates documents.
- Preserves Registry order.
- Tracks reasons for inclusion.
- Detects dependency cycles and missing dependencies.

`related-to` and `implements` do not trigger dependency expansion.

## 13.4 Resolution tests

The following test files have been implemented:

```text
tests/unit/applicability-matcher.test.ts

tests/integration/knowledge-resolver.test.ts

tests/integration/knowledge-resolver-context.test.ts

tests/integration/knowledge-base-resolution.test.ts
```

The contextual tests cover architecture, profiles, and lifecycle.

The real Knowledge Base integration test builds a Registry using all seven loaders and validates five contexts.

Expected behavior based on the last confirmed Knowledge Base configuration:

| Architecture     | Profiles        | Lifecycle  | Expected |
| ---------------- | --------------- | ---------- | -------: |
| modular-monolith | typescript/node | greenfield |       39 |
| modular-monolith | typescript/node | brownfield |       39 |
| microservices    | typescript/node | greenfield |        6 |
| modular-monolith | dotnet/aspnet   | greenfield |       38 |
| modular-monolith | none            | greenfield |       38 |

The latest confirmed user feedback was that all these tests were working.

---

# 14. Validation Engine

The Validation Engine evaluates the project Manifest and resolved knowledge.

Its purpose is to turn architectural guidance into structured validation results.

Current implementation includes:

- Validation context.
- Validator contracts.
- Validation issues.
- Validation results.
- Validation report.
- Validation engine.
- Manifest validator.
- Knowledge validator.

The engine executes validators sequentially.

It:

- Detects duplicate validator IDs.
- Captures validator execution exceptions.
- Records execution failures as issues.
- Continues executing other validators.
- Produces a final report.

The report contains:

- `passed`
- `results`
- `issues`
- `summary`

The project passes when the error count is zero.

The CLI currently reports:

```text
Entero validation: PASSED
Documents resolved: 38

No validation issues found.

Summary: 0 error(s), 0 warning(s), 0 info(s).
```

The last confirmed consumer integration test used a temporary project and successfully completed `init` followed by `validate`.

---

# 15. Current CLI Implementation

The CLI uses Commander for command definitions, option parsing, help output, and standard option errors. `src/cli/cli.ts` is the command setup and dispatch layer; initialization, project resolution, validation, and generation are implemented in focused modules under `src/cli/`.

The CLI remains non-interactive so it can be used reliably by developers, agents, and automation. Interactive prompts are deferred until a specific setup flow requires them.

Framework schemas and knowledge are resolved from the Entero installation. The consumer Manifest and generated files are read from or written to the consumer working directory.

---

# 16. Generator — Current Development Stage

The generation pipeline and initial adapter set are implemented. The following sections preserve the design rationale and describe the current architecture.

The following design has been established:

```text
ResolutionResult
      |
      v
   Generator
      |
      v
   Adapter
      |
      v
GeneratedArtifact[]
      |
      v
 ArtifactWriter
      |
      v
.entero/generated/
```

## 16.1 Responsibilities

**Resolver**

Selects applicable knowledge.

**Generator**

Coordinates the generation process.

It should not know how each document type is represented in Markdown or how individual AI agents consume instructions.

**Adapter**

Transforms canonical knowledge into a specific output format.

**GeneratedArtifact**

Represents a generated file.

**ArtifactWriter**

Writes generated artifacts to disk safely.

The Knowledge Base remains the canonical source.

## 16.2 Proposed file structure

```text
src/
├── generator/
│   ├── contracts/
│   │   ├── generated-artifact.ts
│   │   └── generator-adapter.ts
│   ├── artifact-writer.ts
│   └── knowledge-generator.ts
│
└── adapters/
    └── generic/
        └── generic-markdown-adapter.ts
```

Tests:

```text
tests/unit/
├── generic-markdown-adapter.test.ts
└── artifact-writer.test.ts
```

## 16.3 GeneratedArtifact

Proposed contract:

```typescript
export interface GeneratedArtifact {
  readonly relativePath: string;
  readonly content: string;
}
```

## 16.4 GeneratorAdapter

Proposed contract:

```typescript
import type { ResolutionResult } from "../../resolver/contracts/resolution-result.js";
import type { GeneratedArtifact } from "./generated-artifact.js";

export interface GeneratorAdapter {
  readonly id: string;

  generate(resolution: ResolutionResult): readonly GeneratedArtifact[];
}
```

## 16.5 KnowledgeGenerator

Proposed implementation:

```typescript
import type { ResolutionResult } from "../resolver/contracts/resolution-result.js";
import type { GeneratedArtifact } from "./contracts/generated-artifact.js";
import type { GeneratorAdapter } from "./contracts/generator-adapter.js";

export class KnowledgeGenerator {
  public constructor(private readonly adapter: GeneratorAdapter) {}

  public generate(resolution: ResolutionResult): readonly GeneratedArtifact[] {
    const artifacts = this.adapter.generate(resolution);

    const paths = artifacts.map((artifact) => artifact.relativePath);

    if (new Set(paths).size !== paths.length) {
      throw new Error(`Adapter "${this.adapter.id}" generated duplicate artifact paths.`);
    }

    return artifacts;
  }
}
```

## 16.6 Adapters

The generic adapter produces:

`knowledge.md`

AGENTS.md, Codex, GitHub Copilot, and Claude adapters produce their supported instruction files. All adapters preserve these document kinds:

| Kind          | Preserved fields                                                           |
| ------------- | -------------------------------------------------------------------------- |
| principle     | statement, description, rationale, implications                            |
| rule          | classification, scope, description, rationale                              |
| specification | objective, requirements, acceptanceCriteria                                |
| pattern       | intent, context, problem, solution, consequences, implementationGuidance   |
| anti-pattern  | description, symptoms, causes, consequences, recommendedAlternatives       |
| workflow      | objective, trigger, ordered phases, activities, phase and overall criteria |

## 16.7 ArtifactWriter

The writer:

- Creates output directories.
- Supports nested paths.
- Rejects absolute paths.
- Rejects path traversal.
- Rejects duplicate paths.
- Uses `writeFile` with `flag: "wx"` to avoid overwriting existing files.

Potential future review items include:

- Atomicity across multiple files.
- Symlink handling.
- Race conditions.
- Whether partial writes should be cleaned up.
- Whether output directories should be created only after all artifacts pass validation.

The first adapter currently produces a single artifact, so multi-file transaction handling is not an immediate blocker.

## 16.8 Generator and workflow tests

Adapter tests cover:

1. Markdown artifact generation.
2. Project context inclusion.
3. Preservation of specific document fields.
4. Grouping by document kind.
5. Preservation of order within a kind.
6. Deterministic output.
7. Errors for missing required fields.

Artifact writer tests cover:

1. Writing artifacts.
2. Creating nested directories.
3. Preventing overwrites.
4. Rejecting path traversal.
5. Rejecting absolute paths.
6. Rejecting duplicate paths.

Workflow loading tests verify schema rejection and preserve phase ordering. Registry and CLI tests verify greenfield/brownfield selection and rendering across the supported adapters.

---

# 17. Generator Milestones and Next Development Steps

The original Generator milestones below have been completed: generator and writer implementation, adapter coverage, CLI integration, safe no-overwrite behavior, and generation through the consumer Manifest.

The current Knowledge Base completion sequence prioritizes closing the architecture structure before adding technology stacks:

1. **Reject unsupported technology profiles.** Initialization, validation, and generation must compare declared profile IDs with registered technology-profile documents. This is implemented.
2. **Make architecture decisions usable.** Provide an ADR process/template and an architecture blueprint that records ownership, boundaries, constraints, enforcement, and open questions. Implemented in `templates/adr/` and `templates/architecture-blueprint/`.
3. **Guide architecture discovery.** Provide a lifecycle-aware workflow connecting system drivers, DDD boundaries, technical/module boundaries, and human-approved decisions. Implemented as `workflow.architecture.discovery`.
4. **Define architecture support explicitly.** The catalog now supports `modular-monolith` and `microservices`; other identifiers fail early. DDD and Clean Architecture knowledge is applicable to both, with architecture-specific guidance kept separate.
5. **Make architecture conformance measurable.** A loadable glossary, fitness-function specification, conformance workflow, and human-facing examples are implemented. The CLI still does not inspect consumer source code; projects must implement their own source/CI/runtime checks.
6. **Document setup and use.** A documentation index and consumer-project Getting Started guide now explain the clone setup, `init`, `validate`, `generate`, architecture discovery, ADRs, and validation limits.
7. **Keep technology-profile expansion separate.** .NET/ASP.NET and additional TypeScript ecosystem profiles are not part of this architecture-closure milestone; scope them as a separate follow-up.

Core DDD and Clean Architecture coverage includes bounded contexts, context mapping, aggregates, domain events, services, repositories, value objects, layer boundaries, ports and adapters, and application use cases. Modular-monolith and Microservices guidance are separate architecture selections sharing those foundations. Architecture conformance is specified and documented; source-level execution remains project-specific and is not claimed by `entero validate`.

The earlier phase descriptions below document the original implementation sequence and should not be treated as pending work.

## Phase 1 — Verify Generator implementation

Inspect the repository.

Determine whether the proposed files exist.

Do not blindly recreate files.

Verify:

- GeneratedArtifact contract.
- GeneratorAdapter contract.
- KnowledgeGenerator.
- GenericMarkdownAdapter.
- ArtifactWriter.
- Unit tests.

Run:

```bash
pnpm check
```

Resolve any issues before continuing.

Review the type safety of the GenericMarkdownAdapter.

In particular, avoid unnecessary `unknown as` conversions where discriminated unions can provide compile-time guarantees.

## Phase 2 — Improve Generator tests

The current proposed tests only exercise Principle and Rule in detail.

The implementation must support all five currently implemented kinds.

Add coverage for:

- Specification.
- Pattern.
- Anti-pattern.
- Empty resolution.
- Unsupported kinds.
- Missing required fields.
- Duplicate generated paths.

Test that metadata and reference relationships are retained.

## Phase 3 — Integrate Generator with CLI

Update:

`src/cli/cli.ts`

The intended command is:

```bash
entero generate
```

Expected responsibilities:

1. Load the consumer Manifest.
2. Build the Knowledge Registry.
3. Resolve applicable knowledge.
4. Select the configured adapter.
5. Generate artifacts.
6. Write artifacts to the consumer project.
7. Report generated paths.

The CLI should reuse existing Registry and Resolver behavior.

Do not duplicate their implementation.

The default output directory should be:

`.entero/generated/`

The default adapter should initially be:

`generic`

Consider CLI options such as:

```bash
entero generate
entero generate --adapter generic
entero generate --output .entero/generated
```

Do not introduce unnecessary options before the basic workflow works.

## Phase 4 — Protect manually maintained files

Generation must never silently overwrite existing files.

This is a fundamental project requirement.

Consider how the framework will eventually distinguish:

- Generated files.
- User-maintained files.
- Files modified manually after generation.
- Files generated by older versions.

Potential future mechanisms include:

- Generation manifests.
- Content hashes.
- Explicit overwrite flags.
- Conflict reporting.
- Regeneration previews.

Do not implement an elaborate file synchronization system in the first Generator iteration.

## Phase 5 — Adapter architecture

After the generic adapter works, add adapters for:

1. Generic.
2. AGENTS.md.
3. Codex.
4. GitHub Copilot.
5. Claude Code.

The exact provider-specific behavior must be based on the actual instruction formats supported by each tool.

Adapters must transform canonical knowledge, not maintain their own copies of architectural rules.

## Phase 6 — Generated instruction lifecycle

The eventual workflow should support:

```text
Consumer Manifest
       |
       v
Knowledge Registry
       |
       v
Knowledge Resolver
       |
       v
Validation Engine
       |
       v
Knowledge Generator
       |
       v
Selected Adapter
       |
       v
Generated Artifacts
       |
       v
Consumer Project
```

Generation should use the same resolution context as validation.

The two processes should not implement separate applicability rules.

---

# 18. Development Workflow and Communication Requirements

The developer prefers incremental engineering.

Follow this workflow:

1. Explain the objective of the current step.
2. Inspect existing code when necessary.
3. Define the implementation.
4. Provide complete files.
5. Ask the developer to execute the appropriate validation command.
6. Review the actual output.
7. Confirm completion.
8. Proceed to the next step.

Avoid:

- Large batches of unverified changes.
- Scripts that generate or overwrite source files.
- Partial code fragments when a complete file is expected.
- Invented file structures.
- Assumptions about test results.
- Repeatedly changing code to compensate for earlier incomplete instructions.
- Unnecessary abstraction layers.
- Premature implementation of future features.

The developer specifically prefers receiving complete final files rather than iteratively correcting incomplete code.

When a file is long, ensure the delivered code is complete and syntactically valid.

---

# 19. Coding Conventions

Follow the existing repository conventions.

- TypeScript.
- ESM.
- NodeNext.
- Explicit `.js` extensions in relative imports.
- Strict typing.
- `readonly` for immutable contracts.
- Avoid `any`.
- Prefer `unknown` with proper narrowing.
- Explicit interfaces for public contracts.
- Small modules with clear responsibilities.
- Keep framework internals independent from consumer projects.
- Keep canonical knowledge independent from adapters.
- Use Prettier and ESLint conventions.
- Use Vitest for tests.

Inspect existing files before introducing different conventions.

---

# 20. Important Historical Decisions and Lessons

## 20.1 Knowledge schema composition

Using `allOf` with `additionalProperties: false` caused validation problems.

The established solution is to declare complete properties in each specific schema and use `$ref` only for shared definitions.

## 20.2 Knowledge document identifiers

Identifiers follow a namespaced structure.

The regex must support hyphens in the first segment because kinds such as `anti-pattern` contain hyphens.

The relevant pattern is:

```regex
^[a-z][a-z0-9-]*(\.[a-z0-9-]+)+$
```

Ensure schemas remain consistent.

## 20.3 Dependency semantics

`depends-on` expands dependencies recursively.

`related-to` and `implements` do not.

Do not change these semantics casually.

## 20.4 Framework clone versus consumer project

The framework's own repository is not automatically an initialized consumer project.

Running:

```bash
./bin/entero validate
```

inside the framework repository can fail because `.entero/manifest.yaml` does not exist.

This is expected.

The intended workflow is to clone Entero into a separate consumer project and run its CLI there.

## 20.5 Consumer integration test

A temporary consumer project successfully executed:

```bash
/home/gabriel/dev/entero-framework/bin/entero init

/home/gabriel/dev/entero-framework/bin/entero validate
```

The output confirmed:

```text
Entero validation: PASSED
Documents resolved: 38

No validation issues found.

Summary: 0 error(s), 0 warning(s), 0 info(s).
```

This confirmed that initialization, Manifest loading, Registry construction, resolution, and validation were connected successfully.

---

# 21. Long-Term Product Roadmap

The following roadmap represents the intended product direction, not completed functionality.

## Knowledge Base

**Completed for the current milestone:**

- Core DDD and Clean Architecture concepts, specifications, and patterns.
- Modular Monolith boundaries, public contracts, data ownership, deployment, and composition.
- Testing knowledge and greenfield/brownfield workflows.
- TypeScript/Node profile with schema validation, profile selection, and generated guidance.
- Unsupported architectures and technology profiles are rejected during initialization, validation, and generation.
- ADR guidance and reusable ADR and architecture-blueprint templates.
- Architecture discovery workflow for greenfield and brownfield projects.
- Modular Monolith and Microservices support catalog with architecture-specific guidance.
- Loadable architecture glossary and measurable fitness-function requirements/workflow.
- Human-facing documentation for initial setup, use, architecture selection, workflows, and validation limits.

**Remaining:**

- Add project-level source, CI, contract, and runtime checks that implement the selected fitness functions; Entero itself does not scan consumer code.
- Decide whether any additional architecture model has a concrete demand and enough content to be supported.
- Add remaining technology-independent knowledge only when it has a clear category and consumer; avoid restoring empty core category placeholders.
- Keep other technology profiles deferred until a separate follow-up is explicitly scoped.

## Generator and Adapters

- Generic Markdown.
- AGENTS.md.
- Codex.
- GitHub Copilot.
- Claude Code.
- Multiple generated artifacts.
- Safe regeneration.
- Conflict detection.

## CLI

- Interactive first-run setup when `entero` is run without arguments in a
  terminal: inspect local project metadata, recommend registered profiles,
  collect a project name and optional description plus explicit
  architecture/lifecycle/agent-output choices, and confirm before writing.
  It does not call an AI service or infer architecture.
- `init`
- `validate`
- `generate`

Potential future commands:

- `doctor`
- `update`
- `explain`
- `list`
- `show`

These are not immediate implementation requirements.

## Development workflows

- Greenfield workflow.
- Brownfield workflow.
- Architecture discovery.
- Domain modeling.
- Bounded Context identification.
- Aggregate design.
- Application architecture.
- Implementation planning.
- Testing strategy.
- Architectural review.
- Evolution and refactoring.

## Technology profiles

Current supported profile:

- TypeScript / Node.js (`typescript/node`).

Further profiles, including .NET / ASP.NET Core, are deferred until the core architecture structure and support boundaries are complete.

## Validation

Implemented validation layers include:

- Manifest validation.
- Knowledge document validation.
- Knowledge references and dependency-cycle validation.
- Contextual knowledge resolution by architecture, profile, and lifecycle.
- Unsupported architecture and technology-profile recognition.

Future validation layers may include:

- Project source-code checks when a stable, technology-specific convention exists.
- Dependency direction and module boundaries.
- Domain-model constraints that can be automated without encoding business meaning in generic tooling.
- Technology-specific conventions once each profile is introduced.
- Generated instruction completeness and consistency.

---

# 22. Definition of Success

Entero should eventually allow a developer to initialize a project, describe its architectural context, validate its architecture, and generate accurate instructions for AI coding agents.

The intended consumer experience is:

```bash
git clone <entero-repository> .entero-framework

.entero-framework/bin/entero init \
  --architecture modular-monolith \
  --profile typescript/node

.entero-framework/bin/entero validate

.entero-framework/bin/entero generate
```

Depending on the selected adapter and applicable knowledge, generated output
can include:

```text
my-application/
├── .entero-framework/
├── .entero/
│   ├── manifest.yaml
│   ├── decisions/
│   └── generated/
│       ├── knowledge.md
│       └── knowledge/
│           ├── domain-modeling.md
│           ├── architecture-boundaries.md
│           ├── testing.md
│           ├── workflows.md
│           ├── technology.md
│           └── glossary.md
│
├── AGENTS.md
├── src/
└── tests/
```

The generated instructions should accurately reflect the architecture and technologies declared in the Manifest.

The same canonical knowledge should be reusable across different agents and tools.

Entero should make architecture explicit, consistent, and enforceable without becoming an intrusive application framework.

---

# 23. Current Handoff Checklist

- [x] Add testing principles, rules, patterns, and specifications.
- [x] Add lifecycle-specific greenfield and brownfield testing workflows.
- [x] Load and render workflows through the Registry, Resolver, CLI, and supported adapters.
- [x] Split CLI responsibilities and migrate command parsing/help to Commander.
- [x] Add missing core DDD Domain Service and Clean Architecture Application Use Case patterns.
- [x] Add the TypeScript/Node profile with schema validation, profile selection, and generated guidance.
- [x] Reject unsupported technology profiles during init, validate, and generate.
- [x] Add ADR guidance and a reusable ADR template.
- [x] Add an architecture blueprint template and architecture discovery workflow.
- [x] Add a first-class, generated architecture glossary.
- [x] Define a catalog of supported architecture IDs and reject unknown selections.
- [x] Add Microservices architecture guidance and make shared DDD/Clean guidance applicable to both supported architectures.
- [x] Define measurable architecture fitness functions and a conformance review workflow; document that consumer code checks are not run by Entero.
- [x] Document initial setup, project use, architecture discovery, ADRs, and validation limits.
- [x] Add an interactive first-run CLI wizard with local project detection, supported-option recommendations, optional project description, safe confirmation, and agent output selection.
- [x] Split generated guidance into concise indexes and responsibility-based knowledge bundles for generic and provider adapters; document output paths and prevent wizard selection when shared bundle files already exist.
- [x] Remove empty placeholder directories whose content now has an explicit home or is intentionally deferred.
- [ ] Add project-level source/CI/runtime fitness checks when their conventions and ownership are agreed.
- [ ] Add further technology profiles after architecture closure.

---

# Final Project State

Entero has already established its core foundation:

- Product vision and architectural principles.
- Knowledge document model.
- Knowledge documents for principles, rules, specifications, patterns, anti-patterns, workflows, and technology profiles.
- YAML schemas and loaders.
- Knowledge Registry.
- Dependency and reference validation.
- Contextual Knowledge Resolver.
- Project Manifest.
- Validation Engine.
- CLI initialization and validation.
- Real Knowledge Base integration tests.
- Consumer initialization and validation workflow.

The architecture-structure milestone is complete for the two cataloged architectures. The next step is to scope project-level conformance checks around agreed source conventions. Additional technology profiles remain deferred to a separately scoped milestone.

The most important architectural principle to preserve is:

**Canonical architectural knowledge must remain independent of the AI agents and output formats that consume it.**

Adapters translate that knowledge. They do not own it.

End of handoff.
