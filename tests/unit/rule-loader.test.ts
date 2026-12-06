import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import {
  loadRule,
  RuleLoadError,
} from "../../src/knowledge/rule-loader.js";

const schemaPath = resolve(process.cwd(), "schemas/rule.schema.json");
const commonSchemaPath = resolve(
  process.cwd(),
  "schemas/knowledge-document.schema.json",
);

describe("Rule loader", () => {
  it("should load and validate a YAML rule", async () => {
    const filePath = resolve(
      process.cwd(),
      "knowledge/core/rules/domain-layer-independence.yaml",
    );

    const rule = await loadRule(
      filePath,
      schemaPath,
      commonSchemaPath,
    );

    expect(rule.kind).toBe("rule");
    expect(rule.classification).toBe("MUST");
    expect(rule.scope).toContain("domain");
    expect(rule.applicability.architectures).toContain(
      "modular-monolith",
    );
  });

  it("should reject an invalid YAML rule", async () => {
    const filePath = resolve(
      process.cwd(),
      "tests/fixtures/invalid-rule.yaml",
    );

    await expect(
      loadRule(filePath, schemaPath, commonSchemaPath),
    ).rejects.toThrow(RuleLoadError);
  });

  it("should reject a missing file", async () => {
    const filePath = resolve(
      process.cwd(),
      "knowledge/core/rules/non-existent.yaml",
    );

    await expect(
      loadRule(filePath, schemaPath, commonSchemaPath),
    ).rejects.toThrow(RuleLoadError);
  });
});
