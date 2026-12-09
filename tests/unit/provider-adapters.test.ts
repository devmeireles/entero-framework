import { describe, expect, it } from "vitest";

import { ClaudeAdapter } from "../../src/adapters/claude/claude-adapter.js";
import { CodexAdapter } from "../../src/adapters/codex/codex-adapter.js";
import { CopilotAdapter } from "../../src/adapters/copilot/copilot-adapter.js";

import type { Principle } from "../../src/knowledge/principle.js";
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

function createResolution(): ResolutionResult {
  return {
    context: {
      architecture: "modular-monolith",
      profiles: ["typescript/node"],
      projectLifecycle: "greenfield",
    },
    documents: [
      {
        document: principle,
        sourcePath: "knowledge/principles/ubiquitous-language.yaml",
        reasons: [
          {
            type: "applicability",
            matchedDimensions: ["architecture"],
          },
        ],
      },
    ],
  };
}

describe("Provider Markdown Adapters", () => {
  it.each([
    ["codex", new CodexAdapter(), "AGENTS.md", "Codex Instructions"],
    [
      "copilot",
      new CopilotAdapter(),
      ".github/copilot-instructions.md",
      "GitHub Copilot Instructions",
    ],
    ["claude", new ClaudeAdapter(), "CLAUDE.md", "Claude Code Instructions"],
  ])("formats %s instructions", (_name, adapter, relativePath, title) => {
    const artifacts = adapter.generate(createResolution());

    expect(artifacts).toHaveLength(2);
    expect(artifacts[0]?.relativePath).toBe(relativePath);
    expect(artifacts[0]?.content).toContain(`# ${title}`);
    expect(artifacts[1]?.relativePath).toBe(".entero/generated/knowledge/domain-modeling.md");
    expect(artifacts[0]?.content).toContain(
      relativePath.startsWith(".github/")
        ? "../.entero/generated/knowledge/domain-modeling.md"
        : ".entero/generated/knowledge/domain-modeling.md",
    );
    expect(artifacts[0]?.content).not.toContain("Use a shared domain language.");
    expect(artifacts[1]?.content).toContain("Use a shared domain language.");
  });

  it("rejects missing required fields", () => {
    const invalidPrinciple = { ...principle, statement: undefined };
    const resolution: ResolutionResult = {
      ...createResolution(),
      documents: [
        {
          ...createResolution().documents[0]!,
          document: invalidPrinciple as Principle,
        },
      ],
    };

    expect(() => new CopilotAdapter().generate(resolution)).toThrow(/statement/);
  });
});
