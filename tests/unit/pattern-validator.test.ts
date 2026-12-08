import { resolve } from "node:path";

import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { readFile } from "node:fs/promises";

import { PatternValidationError, validatePattern } from "../../src/knowledge/pattern-validator.js";

const projectRoot = process.cwd();

const schemaPath = resolve(projectRoot, "schemas/pattern.schema.json");

const commonSchemaPath = resolve(projectRoot, "schemas/knowledge-document.schema.json");

const validFixturePath = resolve(projectRoot, "tests/fixtures/valid-pattern.yaml");

const invalidFixturePath = resolve(projectRoot, "tests/fixtures/invalid-pattern.yaml");

describe("Pattern Validator", () => {
  it("should validate a valid pattern", async () => {
    const content = await readFile(validFixturePath, "utf8");
    const data = parse(content);

    const pattern = await validatePattern(data, schemaPath, commonSchemaPath);

    expect(pattern.kind).toBe("pattern");
    expect(pattern.id).toBe("pattern.ddd.aggregate-root");
  });

  it("should reject a pattern with invalid properties", async () => {
    const content = await readFile(invalidFixturePath, "utf8");
    const data = parse(content);

    await expect(validatePattern(data, schemaPath, commonSchemaPath)).rejects.toThrow(
      PatternValidationError,
    );
  });

  it("should reject a document with an unsupported kind", async () => {
    const data = {
      id: "pattern.ddd.invalid-kind",
      kind: "anti-pattern",
      title: "Invalid Kind",
      version: "1.0.0",
      status: "active",
      intent: "Intent.",
      context: "Context.",
      problem: "Problem.",
      solution: "Solution.",
      consequences: ["Consequence."],
      implementationGuidance: ["Guidance."],
      references: [],
      applicability: {},
      tags: [],
    };

    await expect(validatePattern(data, schemaPath, commonSchemaPath)).rejects.toThrow(
      PatternValidationError,
    );
  });
});
