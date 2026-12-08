import { resolve } from "node:path";

import { beforeAll, describe, expect, it } from "vitest";

import { ARCHITECTURE_CATALOG } from "../../src/core/architecture-catalog.js";
import { KnowledgeResolver } from "../../src/resolver/knowledge-resolver.js";
import { buildKnowledgeRegistry } from "../../src/registry/knowledge-registry-builder.js";
import { createAntiPatternDocumentLoader } from "../../src/registry/anti-pattern-document-loader.js";
import { createGlossaryDocumentLoader } from "../../src/registry/glossary-document-loader.js";
import { createPatternDocumentLoader } from "../../src/registry/pattern-document-loader.js";
import { createPrincipleDocumentLoader } from "../../src/registry/principle-document-loader.js";
import { createRuleDocumentLoader } from "../../src/registry/rule-document-loader.js";
import { createSpecificationDocumentLoader } from "../../src/registry/specification-document-loader.js";
import { createWorkflowDocumentLoader } from "../../src/registry/workflow-document-loader.js";
import { createTechnologyProfileDocumentLoader } from "../../src/registry/technology-profile-document-loader.js";

import type { ResolutionContext } from "../../src/resolver/contracts/resolution-context.js";
import type { KnowledgeRegistry } from "../../src/registry/contracts/knowledge-registry.js";

const projectRoot = process.cwd();

const knowledgeDirectory = resolve(projectRoot, "knowledge");
const commonSchemaPath = resolve(projectRoot, "schemas/knowledge-document.schema.json");

const loaders = [
  createPrincipleDocumentLoader({
    schemaPath: resolve(projectRoot, "schemas/principle.schema.json"),
    commonSchemaPath,
  }),
  createRuleDocumentLoader({
    schemaPath: resolve(projectRoot, "schemas/rule.schema.json"),
    commonSchemaPath,
  }),
  createSpecificationDocumentLoader({
    schemaPath: resolve(projectRoot, "schemas/specification.schema.json"),
    commonSchemaPath,
  }),
  createPatternDocumentLoader({
    schemaPath: resolve(projectRoot, "schemas/pattern.schema.json"),
    commonSchemaPath,
  }),
  createAntiPatternDocumentLoader({
    schemaPath: resolve(projectRoot, "schemas/anti-pattern.schema.json"),
    commonSchemaPath,
  }),
  createWorkflowDocumentLoader({
    schemaPath: resolve(projectRoot, "schemas/workflow.schema.json"),
    commonSchemaPath,
  }),
  createGlossaryDocumentLoader({
    schemaPath: resolve(projectRoot, "schemas/glossary.schema.json"),
    commonSchemaPath,
  }),
  createTechnologyProfileDocumentLoader({
    schemaPath: resolve(projectRoot, "schemas/technology-profile.schema.json"),
    commonSchemaPath,
  }),
];

describe("Knowledge base resolution", () => {
  let registry: KnowledgeRegistry;
  let resolver: KnowledgeResolver;

  beforeAll(async () => {
    registry = await buildKnowledgeRegistry({
      knowledgeDirectory,
      loaders,
    });

    resolver = new KnowledgeResolver(registry);
  });

  it("loads the complete knowledge base", () => {
    expect(registry.list()).toHaveLength(49);

    expect(registry.getByKind("principle")).toHaveLength(6);
    expect(registry.getByKind("rule")).toHaveLength(7);
    expect(registry.getByKind("specification")).toHaveLength(16);
    expect(registry.getByKind("pattern")).toHaveLength(11);
    expect(registry.getByKind("anti-pattern")).toHaveLength(3);
    expect(registry.getByKind("glossary")).toHaveLength(1);
    expect(registry.getByKind("workflow")).toHaveLength(4);
    expect(registry.getByKind("technology-profile")).toHaveLength(1);
    expect(registry.get("specification.clean.layer-boundaries")).toBeDefined();
    expect(registry.get("pattern.clean.ports-and-adapters")).toBeDefined();
    expect(registry.get("pattern.ddd.value-object")).toBeDefined();
    expect(registry.get("pattern.ddd.domain-event")).toBeDefined();
    expect(registry.get("pattern.ddd.domain-service")).toBeDefined();
    expect(registry.get("pattern.clean.application-use-case")).toBeDefined();
    expect(registry.get("rule.modular-monolith.module-api-boundary")).toBeDefined();
    expect(registry.get("specification.modular-monolith.module-boundaries")).toBeDefined();
    expect(registry.get("pattern.modular-monolith.in-process-module-api")).toBeDefined();
    expect(registry.get("specification.modular-monolith.deployment-unit")).toBeDefined();
    expect(registry.get("pattern.modular-monolith.application-composition-root")).toBeDefined();
    expect(registry.get("workflow.testing.greenfield")).toBeDefined();
    expect(registry.get("workflow.testing.brownfield")).toBeDefined();
    expect(registry.get("workflow.architecture.discovery")).toBeDefined();
    expect(registry.get("workflow.architecture.conformance-review")).toBeDefined();
    expect(registry.get("glossary.architecture-core")).toBeDefined();
    expect(registry.get("principle.microservices.service-autonomy")).toBeDefined();
    expect(registry.get("rule.microservices.service-data-ownership")).toBeDefined();
    expect(registry.get("specification.microservices.service-boundaries")).toBeDefined();
    expect(registry.get("pattern.microservices.transactional-outbox")).toBeDefined();
    expect(registry.get("anti-pattern.microservices.distributed-monolith")).toBeDefined();
    expect(registry.get("technology-profile.typescript.node")).toBeDefined();
  });

  it("keeps the supported architecture catalog aligned with applicable knowledge", () => {
    const documentedArchitectures = new Set(
      registry.list().flatMap(({ document }) => document.applicability.architectures ?? []),
    );
    const catalogArchitectures = ARCHITECTURE_CATALOG.map(({ id }) => id);

    expect([...documentedArchitectures].sort()).toEqual([...catalogArchitectures].sort());

    for (const architecture of ARCHITECTURE_CATALOG) {
      expect(
        registry
          .list()
          .some(({ document }) => document.applicability.architectures?.includes(architecture.id)),
      ).toBe(true);
    }
  });

  const scenarios: {
    readonly name: string;
    readonly context: ResolutionContext;
    readonly expectedCount: number;
  }[] = [
    {
      name: "modular monolith with TypeScript and greenfield",
      context: {
        architecture: "modular-monolith",
        profiles: ["typescript/node"],
        projectLifecycle: "greenfield",
      },
      expectedCount: 43,
    },
    {
      name: "modular monolith with TypeScript and brownfield",
      context: {
        architecture: "modular-monolith",
        profiles: ["typescript/node"],
        projectLifecycle: "brownfield",
      },
      expectedCount: 43,
    },
    {
      name: "microservices with TypeScript and greenfield",
      context: {
        architecture: "microservices",
        profiles: ["typescript/node"],
        projectLifecycle: "greenfield",
      },
      expectedCount: 43,
    },
    {
      name: "modular monolith with .NET and greenfield",
      context: {
        architecture: "modular-monolith",
        profiles: ["dotnet/aspnet"],
        projectLifecycle: "greenfield",
      },
      expectedCount: 42,
    },
    {
      name: "modular monolith without technology profiles",
      context: {
        architecture: "modular-monolith",
        profiles: [],
        projectLifecycle: "greenfield",
      },
      expectedCount: 42,
    },
  ];

  it.each(scenarios)("resolves the expected documents for $name", ({ context, expectedCount }) => {
    const result = resolver.resolve(context);

    expect(result.documents).toHaveLength(expectedCount);

    const resolvedIds = result.documents.map(({ document }) => document.id);

    expect(new Set(resolvedIds).size).toBe(expectedCount);

    if (context.architecture === "microservices") {
      expect(resolvedIds).toEqual(
        expect.arrayContaining([
          "pattern.testing.testing-by-boundary",
          "principle.testing.behavior-focused-tests",
          "rule.testing.deterministic-tests",
          "specification.testing.strategy",
          "workflow.testing.greenfield",
          "workflow.architecture.discovery",
          "workflow.architecture.conformance-review",
          "specification.architecture.fitness-functions",
          "glossary.architecture-core",
          "principle.microservices.service-autonomy",
          "rule.microservices.service-data-ownership",
          "specification.microservices.service-boundaries",
          "pattern.microservices.transactional-outbox",
          "anti-pattern.microservices.distributed-monolith",
          "technology-profile.typescript.node",
        ]),
      );
      return;
    }

    const expectedIds = registry
      .list()
      .filter(({ document }) => {
        const applicability = document.applicability;
        const matchesArchitecture =
          applicability.architectures === undefined ||
          applicability.architectures.length === 0 ||
          applicability.architectures.includes(context.architecture);
        const matchesProfile =
          applicability.profiles === undefined ||
          applicability.profiles.length === 0 ||
          applicability.profiles.some((profile) => context.profiles.includes(profile));
        const matchesLifecycle =
          applicability.projectLifecycle === undefined ||
          applicability.projectLifecycle.length === 0 ||
          applicability.projectLifecycle.includes(context.projectLifecycle);

        return matchesArchitecture && matchesProfile && matchesLifecycle;
      })
      .map(({ document }) => document.id);

    expect(resolvedIds).toEqual(expectedIds);
  });

  it("includes all documents through direct applicability when the context matches", () => {
    const result = resolver.resolve({
      architecture: "modular-monolith",
      profiles: ["typescript/node"],
      projectLifecycle: "greenfield",
    });

    expect(result.documents).toHaveLength(43);

    for (const resolved of result.documents) {
      expect(resolved.reasons).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            type: "applicability",
          }),
        ]),
      );
    }
  });
});
