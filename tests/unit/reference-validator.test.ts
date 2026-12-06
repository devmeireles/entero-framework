
import { describe, expect, it } from "vitest";

import {
  validateReferences,
} from "../../src/registry/services/reference-validator.js";

import type {
  RegisteredKnowledgeDocument,
} from "../../src/registry/contracts/registered-document.js";

import type {
  KnowledgeDocument,
} from "../../src/core/knowledge-document.js";

function createDocument(
  id: string,
  references: KnowledgeDocument["references"],
): RegisteredKnowledgeDocument {
  const document: KnowledgeDocument = {
    id,
    kind: "rule",
    title: id,
    version: "1.0.0",
    status: "active",
    references,
    applicability: {},
    tags: [],
  };

  return {
    document,
    sourcePath: `${id}.yaml`,
  };
}

describe("Reference validator", () => {
  it("should accept references to existing documents", () => {
    const documents = [
      createDocument("rule.domain.first", [
        {
          id: "rule.domain.second",
          relationship: "related-to",
        },
      ]),
      createDocument("rule.domain.second", []),
    ];

    expect(validateReferences(documents)).toHaveLength(0);
  });

  it("should reject references to missing documents", () => {
    const documents = [
      createDocument("rule.domain.first", [
        {
          id: "rule.domain.missing",
          relationship: "depends-on",
        },
      ]),
    ];

    const issues = validateReferences(documents);

    expect(issues).toHaveLength(1);
    expect(issues[0]?.message).toContain(
      'Reference "rule.domain.missing" does not exist.',
    );
  });

  it("should reject repeated references to the same document", () => {
    const documents = [
      createDocument("rule.domain.first", [
        {
          id: "rule.domain.second",
          relationship: "related-to",
        },
        {
          id: "rule.domain.second",
          relationship: "implements",
        },
      ]),
      createDocument("rule.domain.second", []),
    ];

    const issues = validateReferences(documents);

    expect(issues).toHaveLength(1);
    expect(issues[0]?.message).toContain("Duplicate reference");
  });
});
