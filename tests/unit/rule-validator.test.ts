import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";
import { parse } from "yaml";

import { validateRule } from "../../src/knowledge/rule-validator.js";

const schemaPath = resolve(process.cwd(), "schemas/rule.schema.json");
const commonSchemaPath = resolve(
  process.cwd(),
  "schemas/knowledge-document.schema.json",
);

const validRulePath = resolve(
  process.cwd(),
  "knowledge/core/rules/domain-layer-independence.yaml",
);

const invalidRulePath = resolve(
  process.cwd(),
  "tests/fixtures/invalid-rule.yaml",
);

async function readSchemas(): Promise<{
  schema: object;
  commonSchema: object;
}> {
  const [schemaContent, commonSchemaContent] = await Promise.all([
    readFile(schemaPath, "utf8"),
    readFile(commonSchemaPath, "utf8"),
  ]);

  return {
    schema: JSON.parse(schemaContent) as object,
    commonSchema: JSON.parse(commonSchemaContent) as object,
  };
}

describe("Rule validator", () => {
  it("should validate a valid rule", async () => {
    const schemas = await readSchemas();
    const content = await readFile(validRulePath, "utf8");
    const document: unknown = parse(content);

    const result = validateRule(
      document,
      schemas.schema,
      schemas.commonSchema,
    );

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.rule?.id).toBe(
      "rule.domain.no-framework-dependencies",
    );
    expect(result.rule?.applicability.architectures).toContain(
      "modular-monolith",
    );
  });

  it("should reject a rule missing required properties", async () => {
    const schemas = await readSchemas();
    const content = await readFile(invalidRulePath, "utf8");
    const document: unknown = parse(content);

    const result = validateRule(
      document,
      schemas.schema,
      schemas.commonSchema,
    );

    expect(result.valid).toBe(false);
    expect(result.rule).toBeUndefined();
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("should reject an invalid classification", async () => {
    const schemas = await readSchemas();

    const document = {
      id: "rule.domain.invalid-classification",
      kind: "rule",
      title: "Invalid Classification",
      version: "1.0.0",
      status: "active",
      classification: "REQUIRED",
      scope: ["domain"],
      description: "An invalid rule.",
      rationale: "Testing classification validation.",
      references: [],
      applicability: {},
      tags: [],
    };

    const result = validateRule(
      document,
      schemas.schema,
      schemas.commonSchema,
    );

    expect(result.valid).toBe(false);
    expect(result.errors).toHaveLength(1);
  });

  it("should reject additional properties", async () => {
    const schemas = await readSchemas();

    const document = {
      id: "rule.domain.extra-property",
      kind: "rule",
      title: "Unexpected Property",
      version: "1.0.0",
      status: "active",
      classification: "MUST",
      scope: ["domain"],
      description: "A rule with an unexpected property.",
      rationale: "Testing strict document structure.",
      references: [],
      applicability: {},
      tags: [],
      unexpected: true,
    };

    const result = validateRule(
      document,
      schemas.schema,
      schemas.commonSchema,
    );

    expect(result.valid).toBe(false);
  });

  it("should reject a reference with an invalid relationship", async () => {
    const schemas = await readSchemas();

    const document = {
      id: "rule.domain.invalid-reference",
      kind: "rule",
      title: "Invalid Reference",
      version: "1.0.0",
      status: "active",
      classification: "MUST",
      scope: ["domain"],
      description: "A rule with an invalid reference.",
      rationale: "Testing reference validation.",
      references: [
        {
          id: "rule.domain.another-rule",
          relationship: "unknown",
        },
      ],
      applicability: {},
      tags: [],
    };

    const result = validateRule(
      document,
      schemas.schema,
      schemas.commonSchema,
    );

    expect(result.valid).toBe(false);
  });

  it("should reject an invalid project lifecycle", async () => {
    const schemas = await readSchemas();

    const document = {
      id: "rule.domain.invalid-applicability",
      kind: "rule",
      title: "Invalid Applicability",
      version: "1.0.0",
      status: "active",
      classification: "MUST",
      scope: ["domain"],
      description: "A rule with invalid applicability.",
      rationale: "Testing applicability validation.",
      references: [],
      applicability: {
        projectLifecycle: ["migration"],
      },
      tags: [],
    };

    const result = validateRule(
      document,
      schemas.schema,
      schemas.commonSchema,
    );

    expect(result.valid).toBe(false);
  });
});
