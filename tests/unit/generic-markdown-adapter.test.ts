import { describe, expect, it } from "vitest";

import { GenericMarkdownAdapter } from "../../src/adapters/generic/generic-markdown-adapter.js";

import type { AntiPattern } from "../../src/knowledge/anti-pattern.js";
import type { Pattern } from "../../src/knowledge/pattern.js";
import type { Principle } from "../../src/knowledge/principle.js";
import type { Rule } from "../../src/knowledge/rule.js";
import type { Specification } from "../../src/knowledge/specification.js";
import type { ResolutionResult } from "../../src/resolver/contracts/resolution-result.js";

const context = {
  architecture: "modular-monolith",
  profiles: ["typescript/node"],
  projectLifecycle: "greenfield" as const,
};

function createResolution(
  documents: readonly (Principle | Rule | Specification | Pattern | AntiPattern)[],
): ResolutionResult {
  return {
    context,
    documents: documents.map((document) => ({
      document,
      sourcePath: `knowledge/${document.id}.yaml`,
      reasons: [
        {
          type: "applicability" as const,
          matchedDimensions: ["architecture" as const],
        },
      ],
    })),
  };
}

const principle: Principle = {
  id: "principle.ddd.ubiquitous-language",
  kind: "principle",
  title: "Ubiquitous Language",
  version: "1.0.0",
  status: "active",
  statement: "Use a shared language throughout the domain model.",
  description: "Domain terminology should remain consistent.",
  rationale: "Consistency reduces ambiguity.",
  implications: ["Use domain terminology in code."],
  references: [],
  applicability: {},
  tags: ["ddd"],
};

const rule: Rule = {
  id: "rule.ddd.domain-invariants",
  kind: "rule",
  title: "Domain Invariants",
  version: "1.0.0",
  status: "active",
  classification: "MUST",
  scope: ["domain"],
  description: "Domain invariants must be enforced by the domain model.",
  rationale: "The domain model protects business consistency.",
  references: [],
  applicability: {},
  tags: ["ddd"],
};

describe("GenericMarkdownAdapter", () => {
  const adapter = new GenericMarkdownAdapter();

  it("generates a Markdown artifact", () => {
    const artifacts = adapter.generate(createResolution([principle, rule]));

    expect(artifacts).toHaveLength(2);
    expect(artifacts[0]?.relativePath).toBe("knowledge.md");
    expect(artifacts[0]?.content).toContain("[Domain Modeling](knowledge/domain-modeling.md)");
    expect(artifacts[1]?.relativePath).toBe("knowledge/domain-modeling.md");
  });

  it("includes the project context", () => {
    const artifacts = adapter.generate(createResolution([principle]));
    const content = artifacts[0]?.content ?? "";

    expect(content).toContain("modular-monolith");
    expect(content).toContain("typescript/node");
    expect(content).toContain("greenfield");
  });

  it("preserves document-specific fields", () => {
    const artifacts = adapter.generate(createResolution([principle, rule]));
    const content = artifacts[1]?.content ?? "";

    expect(content).toContain("Use a shared language throughout the domain model.");
    expect(content).toContain("Classification:** `MUST`");
    expect(content).toContain("Domain invariants must be enforced by the domain model.");
  });

  it("groups documents by kind", () => {
    const artifacts = adapter.generate(createResolution([rule, principle]));
    const content = artifacts[1]?.content ?? "";

    expect(content.indexOf("## Principles")).toBeLessThan(content.indexOf("## Rules"));
  });

  it("preserves document order within each kind", () => {
    const secondPrinciple: Principle = {
      ...principle,
      id: "principle.ddd.second",
      title: "Second Principle",
    };

    const artifacts = adapter.generate(createResolution([principle, rule, secondPrinciple]));
    const content = artifacts[1]?.content ?? "";

    expect(content.indexOf("Ubiquitous Language")).toBeLessThan(
      content.indexOf("Second Principle"),
    );
  });

  it("generates deterministic output for the same resolution", () => {
    const resolution = createResolution([principle, rule]);

    expect(adapter.generate(resolution)).toEqual(adapter.generate(resolution));
  });

  it("fails when a document is missing a required field", () => {
    const invalidPrinciple = {
      ...principle,
      statement: undefined,
    };

    expect(() => adapter.generate(createResolution([invalidPrinciple as Principle]))).toThrow(
      /statement/,
    );
  });

  it("formats specification, pattern, and anti-pattern documents", () => {
    const specification: Specification = {
      id: "specification.api.error-format",
      kind: "specification",
      title: "API Error Format",
      version: "1.0.0",
      status: "active",
      objective: "Use a consistent error format.",
      requirements: ["Include an error code."],
      acceptanceCriteria: ["The response includes code and message."],
      references: [],
      applicability: {},
      tags: [],
    };
    const pattern: Pattern = {
      id: "pattern.boundaries.port-and-adapter",
      kind: "pattern",
      title: "Port and Adapter",
      version: "1.0.0",
      status: "active",
      intent: "Decouple infrastructure.",
      context: "The application depends on external systems.",
      problem: "Infrastructure details leak inward.",
      solution: "Expose ports and implement adapters.",
      consequences: ["Improved testability."],
      implementationGuidance: ["Keep adapters outside the domain."],
      references: [],
      applicability: {},
      tags: [],
    };
    const antiPattern: AntiPattern = {
      id: "anti-pattern.core.god-service",
      kind: "anti-pattern",
      title: "God Service",
      version: "1.0.0",
      status: "active",
      description: "A service owns unrelated responsibilities.",
      symptoms: ["Large methods."],
      causes: ["Missing module boundaries."],
      consequences: ["High change risk."],
      recommendedAlternatives: ["Split responsibilities."],
      references: [],
      applicability: {},
      tags: [],
    };

    const content =
      adapter.generate(createResolution([specification, pattern, antiPattern]))[1]?.content ?? "";

    expect(content).toContain("## Specifications");
    expect(content).toContain("## Patterns");
    expect(content).toContain("## Anti-patterns");
    expect(content).toContain("Include an error code.");
    expect(content).toContain("Decouple infrastructure.");
    expect(content).toContain("Split responsibilities.");
  });

  it("generates project context for an empty resolution", () => {
    const content = adapter.generate(createResolution([]))[0]?.content ?? "";

    expect(content).toContain("# Entero Architecture Guidance");
    expect(content).toContain("## Project Context");
  });
});
