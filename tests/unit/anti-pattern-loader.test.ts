import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import {
  loadAntiPattern,
  type AntiPatternLoadError,
} from "../../src/knowledge/anti-pattern-loader.js";

const projectRoot = process.cwd();

const options = {
  schemaPath: resolve(projectRoot, "schemas/anti-pattern.schema.json"),
  commonSchemaPath: resolve(projectRoot, "schemas/knowledge-document.schema.json"),
};

const validFixturePath = resolve(projectRoot, "tests/fixtures/valid-anti-pattern.yaml");

const invalidFixturePath = resolve(projectRoot, "tests/fixtures/invalid-anti-pattern.yaml");

describe("Anti-pattern Loader", () => {
  it("should load a valid anti-pattern", async () => {
    const antiPattern = await loadAntiPattern(validFixturePath, options);

    expect(antiPattern.id).toBe("anti-pattern.ddd.anemic-domain-model");
    expect(antiPattern.kind).toBe("anti-pattern");
  });

  it("should throw when the file does not exist", async () => {
    await expect(loadAntiPattern("/non-existent/anti-pattern.yaml", options)).rejects.toMatchObject(
      {
        name: "AntiPatternLoadError",
        stage: "read",
      } satisfies Partial<AntiPatternLoadError>,
    );
  });

  it("should throw when the document violates the schema", async () => {
    await expect(loadAntiPattern(invalidFixturePath, options)).rejects.toMatchObject({
      name: "AntiPatternLoadError",
      stage: "schema",
    } satisfies Partial<AntiPatternLoadError>);
  });
});
