
import { describe, expect, it } from "vitest";

import type {
  KnowledgeDocument,
} from "../../src/core/knowledge-document.js";

import {
  InMemoryKnowledgeRegistry,
} from "../../src/registry/knowledge-registry.js";

import type {
  RegisteredKnowledgeDocument,
} from "../../src/registry/contracts/registered-document.js";

import {
  KnowledgeResolver,
} from "../../src/resolver/knowledge-resolver.js";

import type {
  ResolutionContext,
} from "../../src/resolver/contracts/resolution-context.js";

function createRegisteredDocument(
  document: KnowledgeDocument,
): RegisteredKnowledgeDocument {
  return {
    document,
    sourcePath: `${document.id}.yaml`,
  };
}

function createDocument(
  id: string,
  applicability: KnowledgeDocument["applicability"],
  references: KnowledgeDocument["references"] = [],
): KnowledgeDocument {
  return {
    id,
    kind: "rule",
    title: id,
    version: "1.0.0",
    status: "active",
    references,
    applicability,
    tags: [],
  };
}

const context: ResolutionContext = {
  architecture: "modular-monolith",
  profiles: ["typescript/node"],
  projectLifecycle: "greenfield",
};

describe("Knowledge Resolver integration", () => {
  it("should resolve documents matching the project context", () => {
    const documents = [
      createRegisteredDocument(
        createDocument("rule.domain.applicable", {
          architectures: ["modular-monolith"],
        }),
      ),
      createRegisteredDocument(
        createDocument("rule.domain.not-applicable", {
          architectures: ["microservices"],
        }),
      ),
    ];

    const registry = new InMemoryKnowledgeRegistry(documents);
    const resolver = new KnowledgeResolver(registry);

    const result = resolver.resolve(context);

    expect(result.documents).toHaveLength(1);
    expect(result.documents[0]?.document.id).toBe(
      "rule.domain.applicable",
    );

    expect(result.documents[0]?.reasons).toEqual([
      {
        type: "applicability",
        matchedDimensions: ["architecture"],
      },
    ]);
  });

  it("should include dependencies even when they do not match applicability", () => {
    const dependency = createDocument(
      "rule.domain.dependency",
      {
        architectures: ["microservices"],
      },
    );

    const dependent = createDocument(
      "rule.domain.dependent",
      {
        architectures: ["modular-monolith"],
      },
      [
        {
          id: dependency.id,
          relationship: "depends-on",
        },
      ],
    );

    const registry = new InMemoryKnowledgeRegistry([
      createRegisteredDocument(dependent),
      createRegisteredDocument(dependency),
    ]);

    const resolver = new KnowledgeResolver(registry);
    const result = resolver.resolve(context);

    expect(result.documents).toHaveLength(2);

    const resolvedDependency = result.documents.find(
      (document) => document.document.id === dependency.id,
    );

    expect(resolvedDependency?.reasons).toContainEqual({
      type: "dependency",
      requiredBy: dependent.id,
    });

    expect(
      resolvedDependency?.reasons.some(
        (reason) => reason.type === "applicability",
      ),
    ).toBe(false);
  });

  it("should include transitive dependencies", () => {
    const third = createDocument(
      "rule.domain.third",
      {},
    );

    const second = createDocument(
      "rule.domain.second",
      {},
      [
        {
          id: third.id,
          relationship: "depends-on",
        },
      ],
    );

    const first = createDocument(
      "rule.domain.first",
      {},
      [
        {
          id: second.id,
          relationship: "depends-on",
        },
      ],
    );

    const registry = new InMemoryKnowledgeRegistry([
      createRegisteredDocument(first),
      createRegisteredDocument(second),
      createRegisteredDocument(third),
    ]);

    const resolver = new KnowledgeResolver(registry);
    const result = resolver.resolve(context);

    expect(result.documents).toHaveLength(3);
  });

  it("should not duplicate documents required by multiple dependencies", () => {
    const shared = createDocument(
      "rule.domain.shared",
      {
        architectures: ["microservices"],
      },
    );

    const first = createDocument(
      "rule.domain.first",
      {},
      [
        {
          id: shared.id,
          relationship: "depends-on",
        },
      ],
    );

    const second = createDocument(
      "rule.domain.second",
      {},
      [
        {
          id: shared.id,
          relationship: "depends-on",
        },
      ],
    );

    const registry = new InMemoryKnowledgeRegistry([
      createRegisteredDocument(first),
      createRegisteredDocument(second),
      createRegisteredDocument(shared),
    ]);

    const resolver = new KnowledgeResolver(registry);
    const result = resolver.resolve(context);

    expect(result.documents).toHaveLength(3);

    const resolvedShared = result.documents.find(
      (document) => document.document.id === shared.id,
    );

    expect(resolvedShared?.reasons).toHaveLength(2);

    expect(resolvedShared?.reasons).toEqual([
      {
        type: "dependency",
        requiredBy: first.id,
      },
      {
        type: "dependency",
        requiredBy: second.id,
      },
    ]);
  });
});
