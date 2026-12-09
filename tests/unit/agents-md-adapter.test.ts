import { describe, expect, it } from "vitest";

import { AgentsMdAdapter } from "../../src/adapters/agents-md/agents-md-adapter.js";

import type { Principle } from "../../src/knowledge/principle.js";
import type { Rule } from "../../src/knowledge/rule.js";
import type { ResolutionResult } from "../../src/resolver/contracts/resolution-result.js";

const principle: Principle = {
  id: "principle.ddd.ubiquitous-language",
  kind: "principle",
  title: "Ubiquitous Language",
  version: "1.0.0",
  status: "active",
  statement: "Use a shared domain language.",
  description: "Keep terminology consistent.",
  rationale: "Consistency reduces ambiguity.",
  implications: ["Use domain terms in code."],
  references: [],
  applicability: {},
  tags: ["ddd"],
};

const rule: Rule = {
  id: "rule.domain.independence",
  kind: "rule",
  title: "Domain Independence",
  version: "1.0.0",
  status: "active",
  classification: "MUST",
  scope: ["domain"],
  description: "Keep the domain independent.",
  rationale: "It protects core business logic.",
  references: [],
  applicability: {},
  tags: ["clean-architecture"],
};

function createResolution(): ResolutionResult {
  return {
    context: {
      architecture: "modular-monolith",
      profiles: ["typescript/node"],
      projectLifecycle: "greenfield",
    },
    documents: [principle, rule].map((document) => ({
      document,
      sourcePath: `knowledge/${document.id}.yaml`,
      reasons: [
        {
          type: "applicability",
          matchedDimensions: ["architecture"],
        },
      ],
    })),
  };
}

describe("AgentsMdAdapter", () => {
  it("generates AGENTS.md with project context and canonical instructions", () => {
    const artifacts = new AgentsMdAdapter().generate(createResolution());

    expect(artifacts).toHaveLength(3);
    expect(artifacts[0]?.relativePath).toBe("AGENTS.md");

    const content = artifacts[0]?.content ?? "";
    expect(content).toContain("# AGENTS.md");
    expect(content).toContain("modular-monolith");
    expect(content).toContain("typescript/node");
    expect(content).toContain("[Domain Modeling](.entero/generated/knowledge/domain-modeling.md)");
    expect(content).not.toContain("Use a shared domain language.");
    expect(artifacts[1]?.content).toContain("Use a shared domain language.");
    expect(artifacts[2]?.content).toContain("MUST - Domain Independence");
  });

  it("returns deterministic output", () => {
    const adapter = new AgentsMdAdapter();
    const resolution = createResolution();

    expect(adapter.generate(resolution)).toEqual(adapter.generate(resolution));
  });

  it("rejects missing required fields", () => {
    const resolution = createResolution();
    const invalidPrinciple = { ...principle, statement: undefined };
    const invalidResolution: ResolutionResult = {
      ...resolution,
      documents: [
        {
          ...resolution.documents[0]!,
          document: invalidPrinciple as Principle,
        },
      ],
    };

    expect(() => new AgentsMdAdapter().generate(invalidResolution)).toThrow(/statement/);
  });
});
