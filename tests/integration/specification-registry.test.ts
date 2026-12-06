import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { createPrincipleDocumentLoader } from "../../src/registry/principle-document-loader.js";
import { buildKnowledgeRegistry } from "../../src/registry/knowledge-registry-builder.js";
import { createSpecificationDocumentLoader } from "../../src/registry/specification-document-loader.js";

const projectRoot = process.cwd();

const principleSchemaPath = resolve(projectRoot, "schemas/principle.schema.json");

const specificationSchemaPath = resolve(projectRoot, "schemas/specification.schema.json");

const commonSchemaPath = resolve(projectRoot, "schemas/knowledge-document.schema.json");

const principleFixturePath = resolve(
  projectRoot,
  "knowledge/architectures/ddd/principles/domain-model-centrality.yaml",
);

const specificationFixturePath = resolve(projectRoot, "tests/fixtures/valid-specification.yaml");

describe("Specification Registry integration", () => {
  const temporaryDirectories: string[] = [];

  afterEach(async () => {
    await Promise.all(
      temporaryDirectories.map((directory) =>
        rm(directory, {
          recursive: true,
          force: true,
        }),
      ),
    );

    temporaryDirectories.length = 0;
  });

  it("should register and retrieve specification documents", async () => {
    const temporaryDirectory = await mkdtemp(join(tmpdir(), "entero-specification-registry-"));

    temporaryDirectories.push(temporaryDirectory);

    const knowledgeDirectory = join(temporaryDirectory, "knowledge");

    const principleDirectory = join(knowledgeDirectory, "architectures/ddd/principles");

    const specificationDirectory = join(knowledgeDirectory, "core/specifications");

    await Promise.all([
      mkdir(principleDirectory, { recursive: true }),
      mkdir(specificationDirectory, { recursive: true }),
    ]);

    const [principleContent, specificationContent] = await Promise.all([
      readFile(principleFixturePath, "utf8"),
      readFile(specificationFixturePath, "utf8"),
    ]);

    await Promise.all([
      writeFile(join(principleDirectory, "domain-model-centrality.yaml"), principleContent),
      writeFile(join(specificationDirectory, "value-object.yaml"), specificationContent),
    ]);

    const registry = await buildKnowledgeRegistry({
      knowledgeDirectory,
      loaders: [
        createPrincipleDocumentLoader({
          schemaPath: principleSchemaPath,
          commonSchemaPath,
        }),
        createSpecificationDocumentLoader({
          schemaPath: specificationSchemaPath,
          commonSchemaPath,
        }),
      ],
    });

    const specification = registry.get("specification.ddd.value-object");
    const principle = registry.get("principle.ddd.domain-model-centrality");

    expect(registry.list()).toHaveLength(2);
    expect(registry.has("specification.ddd.value-object")).toBe(true);
    expect(registry.has("principle.ddd.domain-model-centrality")).toBe(true);

    expect(registry.getByKind("specification")).toHaveLength(1);
    expect(registry.getByKind("principle")).toHaveLength(1);

    expect(specification?.document.kind).toBe("specification");
    expect(specification?.document.title).toBe("Value Object Specification");

    expect(principle?.document.kind).toBe("principle");
    expect(principle?.document.title).toBe("Domain Model Centrality");
  });
});
