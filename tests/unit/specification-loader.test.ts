import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import {
  loadSpecification,
  type SpecificationLoadError,
} from "../../src/knowledge/specification-loader.js";

const projectRoot = process.cwd();

const schemaPath = resolve(projectRoot, "schemas/specification.schema.json");

const commonSchemaPath = resolve(projectRoot, "schemas/knowledge-document.schema.json");

const validFixturePath = resolve(projectRoot, "tests/fixtures/valid-specification.yaml");

const invalidFixturePath = resolve(projectRoot, "tests/fixtures/invalid-specification.yaml");

const invalidYamlFixturePath = resolve(
  projectRoot,
  "tests/fixtures/invalid-yaml-specification.yaml",
);

const options = {
  schemaPath,
  commonSchemaPath,
};

describe("Specification Loader", () => {
  it("should load a valid specification", async () => {
    const specification = await loadSpecification(validFixturePath, options);

    expect(specification.id).toBe("specification.ddd.value-object");
    expect(specification.kind).toBe("specification");
  });

  it("should throw when the file does not exist", async () => {
    await expect(
      loadSpecification("/non-existent/specification.yaml", options),
    ).rejects.toMatchObject({
      name: "SpecificationLoadError",
      stage: "read",
    } satisfies Partial<SpecificationLoadError>);
  });

  it("should throw when the YAML is invalid", async () => {
    await expect(loadSpecification(invalidYamlFixturePath, options)).rejects.toMatchObject({
      name: "SpecificationLoadError",
      stage: "parse",
    } satisfies Partial<SpecificationLoadError>);
  });

  it("should throw when the specification violates the schema", async () => {
    await expect(loadSpecification(invalidFixturePath, options)).rejects.toMatchObject({
      name: "SpecificationLoadError",
      stage: "schema",
    } satisfies Partial<SpecificationLoadError>);
  });
});
