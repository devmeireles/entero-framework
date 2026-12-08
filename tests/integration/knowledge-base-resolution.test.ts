import { resolve } from "node:path";

import { beforeAll, describe, expect, it } from "vitest";

import { KnowledgeResolver } from "../../src/resolver/knowledge-resolver.js";
import { buildKnowledgeRegistry } from "../../src/registry/knowledge-registry-builder.js";
import { createAntiPatternDocumentLoader } from "../../src/registry/anti-pattern-document-loader.js";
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
    expect(registry.list()).toHaveLength(40);

    expect(registry.getByKind("principle")).toHaveLength(5);
    expect(registry.getByKind("rule")).toHaveLength(6);
    expect(registry.getByKind("specification")).toHaveLength(14);
    expect(registry.getByKind("pattern")).toHaveLength(10);
    expect(registry.getByKind("anti-pattern")).toHaveLength(2);
    expect(registry.getByKind("workflow")).toHaveLength(2);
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
    expect(registry.get("technology-profile.typescript.node")).toBeDefined();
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
      expectedCount: 39,
    },
    {
      name: "modular monolith with TypeScript and brownfield",
      context: {
        architecture: "modular-monolith",
        profiles: ["typescript/node"],
        projectLifecycle: "brownfield",
      },
      expectedCount: 39,
    },
    {
      name: "microservices with TypeScript and greenfield",
      context: {
        architecture: "microservices",
        profiles: ["typescript/node"],
        projectLifecycle: "greenfield",
      },
      expectedCount: 6,
    },
    {
      name: "modular monolith with .NET and greenfield",
      context: {
        architecture: "modular-monolith",
        profiles: ["dotnet/aspnet"],
        projectLifecycle: "greenfield",
      },
      expectedCount: 38,
    },
    {
      name: "modular monolith without technology profiles",
      context: {
        architecture: "modular-monolith",
        profiles: [],
        projectLifecycle: "greenfield",
      },
      expectedCount: 38,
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
          "technology-profile.typescript.node",
        ]),
      );
      return;
    }

    const registeredIds = registry.list().map(({ document }) => document.id);
    const excludedWorkflow =
      context.projectLifecycle === "greenfield"
        ? "workflow.testing.brownfield"
        : "workflow.testing.greenfield";

    expect(resolvedIds).toEqual(
      registeredIds.filter(
        (id) =>
          id !== excludedWorkflow &&
          (id !== "technology-profile.typescript.node" ||
            context.profiles.includes("typescript/node")),
      ),
    );
  });

  it("includes all documents through direct applicability when the context matches", () => {
    const result = resolver.resolve({
      architecture: "modular-monolith",
      profiles: ["typescript/node"],
      projectLifecycle: "greenfield",
    });

    expect(result.documents).toHaveLength(39);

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
