import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { loadPrinciple } from "../../src/knowledge/principle-loader.js";

const options = {
  schemaPath: resolve("schemas/principle.schema.json"),
  commonSchemaPath: resolve("schemas/knowledge-document.schema.json"),
};

describe("Principle loader", () => {
  it("should load a valid principle", async () => {
    const principle = await loadPrinciple(resolve("tests/fixtures/valid-principle.yaml"), options);

    expect(principle.kind).toBe("principle");
    expect(principle.title).toBe("Domain Model Centrality");
  });

  it("should reject an invalid principle", async () => {
    await expect(
      loadPrinciple(resolve("tests/fixtures/invalid-principle.yaml"), options),
    ).rejects.toMatchObject({
      name: "PrincipleLoadError",
      stage: "schema",
    });
  });

  it("should report a read error for a missing file", async () => {
    await expect(
      loadPrinciple(resolve("tests/fixtures/non-existent-principle.yaml"), options),
    ).rejects.toMatchObject({
      name: "PrincipleLoadError",
      stage: "read",
    });
  });

  it("should report a parse error for invalid YAML", async () => {
    await expect(
      loadPrinciple(resolve("tests/fixtures/invalid-yaml-principle.yaml"), options),
    ).rejects.toMatchObject({
      name: "PrincipleLoadError",
      stage: "parse",
    });
  });
});
