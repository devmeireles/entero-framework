import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { loadPattern, type PatternLoadError } from "../../src/knowledge/pattern-loader.js";

const projectRoot = process.cwd();

const options = {
  schemaPath: resolve(projectRoot, "schemas/pattern.schema.json"),
  commonSchemaPath: resolve(projectRoot, "schemas/knowledge-document.schema.json"),
};

const validFixturePath = resolve(projectRoot, "tests/fixtures/valid-pattern.yaml");

const invalidFixturePath = resolve(projectRoot, "tests/fixtures/invalid-pattern.yaml");

describe("Pattern Loader", () => {
  it("should load a valid pattern", async () => {
    const pattern = await loadPattern(validFixturePath, options);

    expect(pattern.id).toBe("pattern.ddd.aggregate-root");
    expect(pattern.kind).toBe("pattern");
  });

  it("should throw when the file does not exist", async () => {
    await expect(loadPattern("/non-existent/pattern.yaml", options)).rejects.toMatchObject({
      name: "PatternLoadError",
      stage: "read",
    } satisfies Partial<PatternLoadError>);
  });

  it("should throw when the document violates the schema", async () => {
    await expect(loadPattern(invalidFixturePath, options)).rejects.toMatchObject({
      name: "PatternLoadError",
      stage: "schema",
    } satisfies Partial<PatternLoadError>);
  });
});
