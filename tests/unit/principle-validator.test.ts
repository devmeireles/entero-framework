import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { parse } from "yaml";
import { describe, expect, it } from "vitest";

import {
  PrincipleValidationError,
  validatePrinciple,
} from "../../src/knowledge/principle-validator.js";

const schemaPath = resolve("schemas/principle.schema.json");
const commonSchemaPath = resolve("schemas/knowledge-document.schema.json");

const validFixturePath = resolve("tests/fixtures/valid-principle.yaml");

const invalidFixturePath = resolve("tests/fixtures/invalid-principle.yaml");

describe("Principle validator", () => {
  it("should accept a valid principle", async () => {
    const content = await readFile(validFixturePath, "utf8");
    const data: unknown = parse(content);

    const principle = await validatePrinciple(data, schemaPath, commonSchemaPath);

    expect(principle.kind).toBe("principle");
    expect(principle.id).toBe("principle.ddd.domain-model-centrality");
  });

  it("should reject a principle with invalid properties", async () => {
    const content = await readFile(invalidFixturePath, "utf8");
    const data: unknown = parse(content);

    await expect(validatePrinciple(data, schemaPath, commonSchemaPath)).rejects.toBeInstanceOf(
      PrincipleValidationError,
    );
  });

  it("should reject a document with an unsupported kind", async () => {
    const content = await readFile(validFixturePath, "utf8");
    const data: unknown = parse(content);

    if (typeof data !== "object" || data === null) {
      throw new Error("Fixture must contain an object.");
    }

    const invalidData = {
      ...data,
      kind: "rule",
    };

    await expect(
      validatePrinciple(invalidData, schemaPath, commonSchemaPath),
    ).rejects.toBeInstanceOf(PrincipleValidationError);
  });
});
