
import { describe, expect, it } from "vitest";

import type { KnowledgeDocument } from "../../src/core/knowledge-document.js";

import { InMemoryKnowledgeRegistry } from "../../src/registry/knowledge-registry.js";

import type { RegisteredKnowledgeDocument } from "../../src/registry/contracts/registered-document.js";

import { KnowledgeResolver } from "../../src/resolver/knowledge-resolver.js";

import type { ResolutionContext } from "../../src/resolver/contracts/resolution-context.js";

function createDocument(
  id: string,
  applicability: KnowledgeDocument["applicability"],
): RegisteredKnowledgeDocument {
  const document: KnowledgeDocument = {
    id,
    kind: "rule",
    title: id,
    version: "1.0.0",
    status: "active",
    references: [],
    applicability,
    tags: [],
  };

  return {
    document,
    sourcePath: `${id}.yaml`,
  };
}

describe("Knowledge Resolver contextual resolution", () => {
  const documents = [
    createDocument("rule.architecture.modular", {
      architectures: ["modular-monolith"],
    }),
    createDocument("rule.architecture.microservices", {
      architectures: ["microservices"],
    }),
    createDocument("rule.profile.typescript", {
      profiles: ["typescript/node"],
    }),
    createDocument("rule.profile.dotnet", {
      profiles: ["dotnet/aspnet"],
    }),
    createDocument("rule.lifecycle.greenfield", {
      projectLifecycle: ["greenfield"],
    }),
    createDocument("rule.lifecycle.brownfield", {
      projectLifecycle: ["brownfield"],
    }),
  ];

  const resolver = new KnowledgeResolver(
    new InMemoryKnowledgeRegistry(documents),
  );

  it("should resolve documents for a modular monolith greenfield project", () => {
    const context: ResolutionContext = {
      architecture: "modular-monolith",
      profiles: ["typescript/node"],
      projectLifecycle: "greenfield",
    };

    const result = resolver.resolve(context);

    expect(result.documents.map(({ document }) => document.id)).toEqual([
      "rule.architecture.modular",
      "rule.profile.typescript",
      "rule.lifecycle.greenfield",
    ]);
  });

  it("should resolve documents for a modular monolith brownfield project", () => {
    const context: ResolutionContext = {
      architecture: "modular-monolith",
      profiles: ["typescript/node"],
      projectLifecycle: "brownfield",
    };

    const result = resolver.resolve(context);

    expect(result.documents.map(({ document }) => document.id)).toEqual([
      "rule.architecture.modular",
      "rule.profile.typescript",
      "rule.lifecycle.brownfield",
    ]);
  });

  it("should resolve documents for a microservices project", () => {
    const context: ResolutionContext = {
      architecture: "microservices",
      profiles: ["typescript/node"],
      projectLifecycle: "greenfield",
    };

    const result = resolver.resolve(context);

    expect(result.documents.map(({ document }) => document.id)).toEqual([
      "rule.architecture.microservices",
      "rule.profile.typescript",
      "rule.lifecycle.greenfield",
    ]);
  });

  it("should resolve a document when at least one declared profile matches", () => {
    const profileDocument = createDocument("rule.profile.multiple", {
      profiles: ["dotnet/aspnet", "typescript/node"],
    });

    const profileResolver = new KnowledgeResolver(
      new InMemoryKnowledgeRegistry([profileDocument]),
    );

    const context: ResolutionContext = {
      architecture: "modular-monolith",
      profiles: ["typescript/node"],
      projectLifecycle: "greenfield",
    };

    const result = profileResolver.resolve(context);

    expect(result.documents).toHaveLength(1);
    expect(result.documents[0]?.document.id).toBe("rule.profile.multiple");
  });

  it("should exclude documents when no declared profile matches", () => {
    const context: ResolutionContext = {
      architecture: "modular-monolith",
      profiles: ["typescript/node"],
      projectLifecycle: "greenfield",
    };

    const dotnetResolver = new KnowledgeResolver(
      new InMemoryKnowledgeRegistry([
        createDocument("rule.profile.dotnet-only", {
          profiles: ["dotnet/aspnet"],
        }),
      ]),
    );

    const result = dotnetResolver.resolve(context);

    expect(result.documents).toHaveLength(0);
  });
});
