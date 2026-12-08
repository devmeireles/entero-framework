import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { createPatternDocumentLoader } from "../../src/registry/pattern-document-loader.js";
import { createAntiPatternDocumentLoader } from "../../src/registry/anti-pattern-document-loader.js";
import { buildKnowledgeRegistry } from "../../src/registry/knowledge-registry-builder.js";

const projectRoot = process.cwd();

const commonSchemaPath = resolve(projectRoot, "schemas/knowledge-document.schema.json");

const patternSchemaPath = resolve(projectRoot, "schemas/pattern.schema.json");

const antiPatternSchemaPath = resolve(projectRoot, "schemas/anti-pattern.schema.json");

const patternFixturePath = resolve(projectRoot, "tests/fixtures/valid-pattern.yaml");

const antiPatternFixturePath = resolve(projectRoot, "tests/fixtures/valid-anti-pattern.yaml");

describe("Pattern Registry integration", () => {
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

  it("should register and retrieve pattern and anti-pattern documents", async () => {
    const temporaryDirectory = await mkdtemp(join(tmpdir(), "entero-pattern-registry-"));

    temporaryDirectories.push(temporaryDirectory);

    const knowledgeDirectory = join(temporaryDirectory, "knowledge");

    const patternsDirectory = join(knowledgeDirectory, "patterns");

    const antiPatternsDirectory = join(knowledgeDirectory, "anti-patterns");

    await Promise.all([
      mkdir(patternsDirectory, { recursive: true }),
      mkdir(antiPatternsDirectory, { recursive: true }),
    ]);

    const [patternContent, antiPatternContent] = await Promise.all([
      readFile(patternFixturePath, "utf8"),
      readFile(antiPatternFixturePath, "utf8"),
    ]);

    await Promise.all([
      writeFile(join(patternsDirectory, "aggregate-root.yaml"), patternContent),
      writeFile(join(antiPatternsDirectory, "anemic-domain-model.yaml"), antiPatternContent),
    ]);

    const registry = await buildKnowledgeRegistry({
      knowledgeDirectory,
      loaders: [
        createPatternDocumentLoader({
          schemaPath: patternSchemaPath,
          commonSchemaPath,
        }),
        createAntiPatternDocumentLoader({
          schemaPath: antiPatternSchemaPath,
          commonSchemaPath,
        }),
      ],
    });

    expect(registry.list()).toHaveLength(2);

    expect(registry.has("pattern.ddd.aggregate-root")).toBe(true);
    expect(registry.has("anti-pattern.ddd.anemic-domain-model")).toBe(true);

    expect(registry.getByKind("pattern")).toHaveLength(1);
    expect(registry.getByKind("anti-pattern")).toHaveLength(1);

    expect(registry.get("pattern.ddd.aggregate-root")?.document.title).toBe(
      "Aggregate Root Pattern",
    );

    expect(registry.get("anti-pattern.ddd.anemic-domain-model")?.document.title).toBe(
      "Anemic Domain Model",
    );
  });
});
