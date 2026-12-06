import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { createPrincipleDocumentLoader } from "../../src/registry/principle-document-loader.js";
import { buildKnowledgeRegistry } from "../../src/registry/knowledge-registry-builder.js";

describe("Principle Registry integration", () => {
  it("should discover and register principle documents", async () => {
    const temporaryDirectory = await mkdtemp(join(tmpdir(), "entero-principle-registry-"));

    try {
      const fixtureContent = await readFile(resolve("tests/fixtures/valid-principle.yaml"), "utf8");

      await writeFile(
        join(temporaryDirectory, "domain-model-centrality.yaml"),
        fixtureContent,
        "utf8",
      );

      const registry = await buildKnowledgeRegistry({
        knowledgeDirectory: temporaryDirectory,
        loaders: [
          createPrincipleDocumentLoader({
            schemaPath: resolve("schemas/principle.schema.json"),
            commonSchemaPath: resolve("schemas/knowledge-document.schema.json"),
          }),
        ],
      });

      const principles = registry.getByKind("principle");

      expect(principles).toHaveLength(1);
      expect(principles[0]?.document.id).toBe("principle.ddd.domain-model-centrality");
      expect(registry.has("principle.ddd.domain-model-centrality")).toBe(true);
    } finally {
      await rm(temporaryDirectory, {
        recursive: true,
        force: true,
      });
    }
  });
});
