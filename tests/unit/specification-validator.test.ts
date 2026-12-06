import { resolve } from "node:path";

import { describe, expect, it } from "vitest";
import { parse } from "yaml";

import {
  SpecificationValidationError,
  validateSpecification,
} from "../../src/knowledge/specification-validator.js";

const projectRoot = process.cwd();

const schemaPath = resolve(projectRoot, "schemas/specification.schema.json");

const commonSchemaPath = resolve(projectRoot, "schemas/knowledge-document.schema.json");

const validFixturePath = resolve(projectRoot, "tests/fixtures/valid-specification.yaml");

const invalidFixturePath = resolve(projectRoot, "tests/fixtures/invalid-specification.yaml");

describe("Specification Validator", () => {
  it("should validate a valid specification", async () => {
    const { readFile } = await import("node:fs/promises");

    const content = await readFile(validFixturePath, "utf8");
    const data = parse(content);

    const specification = await validateSpecification(data, schemaPath, commonSchemaPath);

    expect(specification.kind).toBe("specification");
    expect(specification.id).toBe("specification.ddd.value-object");
  });

  it("should reject a specification with invalid properties", async () => {
    const { readFile } = await import("node:fs/promises");

    const content = await readFile(invalidFixturePath, "utf8");
    const data = parse(content);

    await expect(validateSpecification(data, schemaPath, commonSchemaPath)).rejects.toThrow(
      SpecificationValidationError,
    );
  });

  it("should reject a specification with an unsupported kind", async () => {
    const data = {
      id: "specification.ddd.invalid-kind",
      kind: "rule",
      title: "Invalid Kind",
      version: "1.0.0",
      status: "active",
      objective: "An invalid specification.",
      requirements: ["A requirement."],
      acceptanceCriteria: ["A criterion."],
      references: [],
      applicability: {},
      tags: [],
    };

    await expect(validateSpecification(data, schemaPath, commonSchemaPath)).rejects.toThrow(
      SpecificationValidationError,
    );
  });
});
