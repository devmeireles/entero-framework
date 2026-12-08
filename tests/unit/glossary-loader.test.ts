import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { loadGlossary, type GlossaryLoadError } from "../../src/knowledge/glossary-loader.js";

const projectRoot = process.cwd();

const options = {
  schemaPath: resolve(projectRoot, "schemas/glossary.schema.json"),
  commonSchemaPath: resolve(projectRoot, "schemas/knowledge-document.schema.json"),
};

describe("Glossary loader", () => {
  it("loads the architecture glossary", async () => {
    const glossary = await loadGlossary(
      resolve(projectRoot, "knowledge/core/glossary/architecture-terms.yaml"),
      options,
    );

    expect(glossary.kind).toBe("glossary");
    expect(glossary.terms.map(({ term }) => term)).toContain("Bounded Context");
    expect(glossary.terms.find(({ term }) => term === "Integration Event")?.definition).toContain(
      "not the same as an internal Domain Event",
    );
  });

  it("rejects duplicate terms regardless of casing and surrounding whitespace", async () => {
    await expect(
      loadGlossary(resolve(projectRoot, "tests/fixtures/invalid-glossary.yaml"), options),
    ).rejects.toMatchObject({
      name: "GlossaryLoadError",
      stage: "schema",
    } satisfies Partial<GlossaryLoadError>);
  });

  it("reports missing glossary files", async () => {
    await expect(loadGlossary("/non-existent/glossary.yaml", options)).rejects.toMatchObject({
      name: "GlossaryLoadError",
      stage: "read",
    } satisfies Partial<GlossaryLoadError>);
  });
});
