import { describe, expect, it } from "vitest";

import {
  validateDependencyCycles,
} from "../../src/registry/services/dependency-validator.js";

import type {
  RegisteredKnowledgeDocument,
} from "../../src/registry/contracts/registered-document.js";

import type {
  KnowledgeDocument,
} from "../../src/core/knowledge-document.js";

function createDocument(
  id: string,
  dependencies: readonly string[],
): RegisteredKnowledgeDocument {
  const document: KnowledgeDocument = {
    id,
    kind: "rule",
    title: id,
    version: "1.0.0",
    status: "active",
    references: dependencies.map((dependencyId) => ({
      id: dependencyId,
      relationship: "depends-on",
    })),
    applicability: {},
    tags: [],
  };

  return {
    document,
    sourcePath: `${id}.yaml`,
  };
}

describe("Dependency validator", () => {
  it("should accept an acyclic dependency graph", () => {
    const documents = [
      createDocument("rule.domain.first", [
        "rule.domain.second",
      ]),
      createDocument("rule.domain.second", [
        "rule.domain.third",
      ]),
      createDocument("rule.domain.third", []),
    ];

    expect(validateDependencyCycles(documents)).toHaveLength(0);
  });

  it("should reject circular dependencies", () => {
    const documents = [
      createDocument("rule.domain.first", [
        "rule.domain.second",
      ]),
      createDocument("rule.domain.second", [
        "rule.domain.third",
      ]),
      createDocument("rule.domain.third", [
        "rule.domain.first",
      ]),
    ];

    const issues = validateDependencyCycles(documents);

    expect(issues).toHaveLength(1);
    expect(issues[0]?.message).toContain(
      "Circular dependency detected",
    );
  });

  it("should ignore non-dependency references", () => {
    const first = createDocument("rule.domain.first", []);
    const second: RegisteredKnowledgeDocument = {
      ...createDocument("rule.domain.second", []),
      document: {
        ...createDocument("rule.domain.second", []).document,
        references: [
          {
            id: "rule.domain.first",
            relationship: "related-to",
          },
        ],
      },
    };

    expect(
      validateDependencyCycles([first, second]),
    ).toHaveLength(0);
  });
});

