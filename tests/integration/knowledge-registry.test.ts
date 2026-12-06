import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";

import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { buildKnowledgeRegistry } from "../../src/registry/knowledge-registry-builder.js";

import { createRuleDocumentLoader } from "../../src/registry/rule-document-loader.js";

import { KnowledgeRegistryError } from "../../src/registry/knowledge-registry-error.js";

const projectRoot = process.cwd();

const sourceRulePath = resolve(projectRoot, "knowledge/core/rules/domain-layer-independence.yaml");

const schemaPath = resolve(projectRoot, "schemas/rule.schema.json");

const commonSchemaPath = resolve(projectRoot, "schemas/knowledge-document.schema.json");

function createLoaders() {
  return [
    createRuleDocumentLoader({
      schemaPath,
      commonSchemaPath,
    }),
  ];
}

async function createTemporaryKnowledgeDirectory(): Promise<string> {
  const temporaryDirectory = await mkdtemp(join(tmpdir(), "entero-registry-"));

  const knowledgeDirectory = join(temporaryDirectory, "knowledge");

  await mkdir(knowledgeDirectory, {
    recursive: true,
  });

  return knowledgeDirectory;
}

async function copyRule(knowledgeDirectory: string, relativePath: string): Promise<string> {
  const destinationPath = join(knowledgeDirectory, relativePath);

  await mkdir(join(destinationPath, ".."), {
    recursive: true,
  });

  await cp(sourceRulePath, destinationPath);

  return destinationPath;
}

describe("Knowledge Registry integration", () => {
  let temporaryDirectories: string[] = [];

  afterEach(async () => {
    await Promise.all(
      temporaryDirectories.map((directory) =>
        rm(directory, {
          recursive: true,
          force: true,
        }),
      ),
    );

    temporaryDirectories = [];
  });

  async function createKnowledgeDirectory(): Promise<string> {
    const knowledgeDirectory = await createTemporaryKnowledgeDirectory();

    temporaryDirectories.push(resolve(knowledgeDirectory, ".."));

    return knowledgeDirectory;
  }

  it("should build a registry and support document queries", async () => {
    const knowledgeDirectory = await createKnowledgeDirectory();

    await copyRule(knowledgeDirectory, "core/rules/domain-layer-independence.yaml");

    const registry = await buildKnowledgeRegistry({
      knowledgeDirectory,
      loaders: createLoaders(),
    });

    const document = registry.get("rule.domain.no-framework-dependencies");

    expect(registry.list()).toHaveLength(1);

    expect(registry.has("rule.domain.no-framework-dependencies")).toBe(true);

    expect(document?.document.kind).toBe("rule");
    expect(registry.getByKind("rule")).toHaveLength(1);

    expect(registry.get("rule.domain.unknown")).toBeUndefined();
  });

  it("should reject duplicate document IDs", async () => {
    const knowledgeDirectory = await createKnowledgeDirectory();

    await copyRule(knowledgeDirectory, "first/domain-layer-independence.yaml");

    await copyRule(knowledgeDirectory, "second/domain-layer-independence.yaml");

    await expect(
      buildKnowledgeRegistry({
        knowledgeDirectory,
        loaders: createLoaders(),
      }),
    ).rejects.toThrow(KnowledgeRegistryError);
  });

  it("should reject documents with missing references", async () => {
    const knowledgeDirectory = await createKnowledgeDirectory();

    const ruleFile = await copyRule(
      knowledgeDirectory,
      "core/rules/domain-layer-independence.yaml",
    );

    const content = await readFile(ruleFile, "utf8");

    const updatedContent = content.replace(
      "references: []",
      ["references:", "  - id: rule.domain.missing", "    relationship: depends-on"].join("\n"),
    );

    await writeFile(ruleFile, updatedContent);

    await expect(
      buildKnowledgeRegistry({
        knowledgeDirectory,
        loaders: createLoaders(),
      }),
    ).rejects.toThrow(KnowledgeRegistryError);
  });
});
