import { resolve } from "node:path";

import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { readFile } from "node:fs/promises";

import {
  AntiPatternValidationError,
  validateAntiPattern,
} from "../../src/knowledge/anti-pattern-validator.js";

const projectRoot = process.cwd();

const schemaPath = resolve(projectRoot, "schemas/anti-pattern.schema.json");

const commonSchemaPath = resolve(projectRoot, "schemas/knowledge-document.schema.json");

const validFixturePath = resolve(projectRoot, "tests/fixtures/valid-anti-pattern.yaml");

const invalidFixturePath = resolve(projectRoot, "tests/fixtures/invalid-anti-pattern.yaml");

describe("Anti-pattern Validator", () => {
  it("should validate a valid anti-pattern", async () => {
    const content = await readFile(validFixturePath, "utf8");
    const data = parse(content);

    const antiPattern = await validateAntiPattern(data, schemaPath, commonSchemaPath);

    expect(antiPattern.kind).toBe("anti-pattern");
    expect(antiPattern.id).toBe("anti-pattern.ddd.anemic-domain-model");
  });

  it("should reject an anti-pattern with invalid properties", async () => {
    const content = await readFile(invalidFixturePath, "utf8");
    const data = parse(content);

    await expect(validateAntiPattern(data, schemaPath, commonSchemaPath)).rejects.toThrow(
      AntiPatternValidationError,
    );
  });

  it("should reject a document with an unsupported kind", async () => {
    const data = {
      id: "anti-pattern.ddd.invalid-kind",
      kind: "pattern",
      title: "Invalid Kind",
      version: "1.0.0",
      status: "active",
      description: "Description.",
      symptoms: ["Symptom."],
      causes: ["Cause."],
      consequences: ["Consequence."],
      recommendedAlternatives: ["Alternative."],
      references: [],
      applicability: {},
      tags: [],
    };

    await expect(validateAntiPattern(data, schemaPath, commonSchemaPath)).rejects.toThrow(
      AntiPatternValidationError,
    );
  });
});
