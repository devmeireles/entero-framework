import { resolve } from "node:path";

import { beforeAll, describe, expect, it } from "vitest";

import { KnowledgeResolver } from "../../src/resolver/knowledge-resolver.js";
import { buildKnowledgeRegistry } from "../../src/registry/knowledge-registry-builder.js";
import { createAntiPatternDocumentLoader } from "../../src/registry/anti-pattern-document-loader.js";
import { createPatternDocumentLoader } from "../../src/registry/pattern-document-loader.js";
import { createPrincipleDocumentLoader } from "../../src/registry/principle-document-loader.js";
import { createRuleDocumentLoader } from "../../src/registry/rule-document-loader.js";
import { createSpecificationDocumentLoader } from "../../src/registry/specification-document-loader.js";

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
    expect(registry.list()).toHaveLength(22);

    expect(registry.getByKind("principle")).toHaveLength(4);
    expect(registry.getByKind("rule")).toHaveLength(4);
    expect(registry.getByKind("specification")).toHaveLength(10);
    expect(registry.getByKind("pattern")).toHaveLength(2);
    expect(registry.getByKind("anti-pattern")).toHaveLength(2);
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
      expectedCount: 22,
    },
    {
      name: "modular monolith with TypeScript and brownfield",
      context: {
        architecture: "modular-monolith",
        profiles: ["typescript/node"],
        projectLifecycle: "brownfield",
      },
      expectedCount: 22,
    },
    {
      name: "microservices with TypeScript and greenfield",
      context: {
        architecture: "microservices",
        profiles: ["typescript/node"],
        projectLifecycle: "greenfield",
      },
      expectedCount: 0,
    },
    {
      name: "modular monolith with .NET and greenfield",
      context: {
        architecture: "modular-monolith",
        profiles: ["dotnet/aspnet"],
        projectLifecycle: "greenfield",
      },
      expectedCount: 22,
    },
    {
      name: "modular monolith without technology profiles",
      context: {
        architecture: "modular-monolith",
        profiles: [],
        projectLifecycle: "greenfield",
      },
      expectedCount: 22,
    },
  ];

  it.each(scenarios)("resolves the expected documents for $name", ({ context, expectedCount }) => {
    const result = resolver.resolve(context);

    expect(result.documents).toHaveLength(expectedCount);

    const resolvedIds = result.documents.map(({ document }) => document.id);

    expect(new Set(resolvedIds).size).toBe(expectedCount);

    if (expectedCount === 0) {
      expect(resolvedIds).toEqual([]);
      return;
    }

    const registeredIds = registry.list().map(({ document }) => document.id);

    expect(resolvedIds).toEqual(registeredIds);
  });

  it("includes all documents through direct applicability when the context matches", () => {
    const result = resolver.resolve({
      architecture: "modular-monolith",
      profiles: ["typescript/node"],
      projectLifecycle: "greenfield",
    });

    expect(result.documents).toHaveLength(22);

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
