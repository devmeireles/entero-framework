import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import {
  KnowledgeDocumentRegistry,
  KnowledgeRegistryError,
  loadKnowledgeRegistry,
} from "../../src/knowledge/knowledge-document-registry.js";

const knowledgeRoot = resolve(process.cwd(), "knowledge");
const schemaRoot = resolve(process.cwd(), "schemas");

const temporaryDirectories: string[] = [];

interface ReferenceInput {
  readonly id: string;
  readonly relationship:
    | "depends-on"
    | "related-to"
    | "supersedes"
    | "implements";
}

function createRule(
  id: string,
  references: readonly ReferenceInput[] = [],
): string {
  return JSON.stringify({
    id,
    kind: "rule",
    title: `Test rule ${id}`,
    version: "1.0.0",
    status: "active",
    classification: "MUST",
    scope: ["domain"],
    description: "A rule used for registry testing.",
    rationale: "Testing registry behavior.",
    references,
    applicability: {},
    tags: [],
  });
}

async function createKnowledgeDirectory(
  documents: readonly {
    readonly fileName: string;
    readonly content: string;
  }[],
): Promise<string> {
  const directory = await mkdtemp(
    join(tmpdir(), "entero-registry-"),
  );

  temporaryDirectories.push(directory);

  for (const document of documents) {
    const filePath = join(directory, document.fileName);

    await mkdir(join(filePath, ".."), {
      recursive: true,
    });

    await writeFile(filePath, document.content, "utf8");
  }

  return directory;
}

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

describe("KnowledgeDocumentRegistry", () => {
  it("should load and index the knowledge base", async () => {
    const registry = await loadKnowledgeRegistry(
      knowledgeRoot,
      schemaRoot,
    );

    expect(registry.size).toBe(1);

    expect(
      registry.get("rule.domain.no-framework-dependencies"),
    ).toBeDefined();

    expect(registry.getByKind("rule")).toHaveLength(1);
    expect(registry.getByKind("pattern")).toHaveLength(0);
  });

  it("should reject duplicate document IDs", () => {
    const first = {
      id: "rule.domain.duplicate",
      kind: "rule",
      title: "First",
      version: "1.0.0",
      status: "active",
      references: [],
      applicability: {},
      tags: [],
    } as const;

    const second = {
      ...first,
      title: "Second",
    };

    expect(
      () => new KnowledgeDocumentRegistry([first, second]),
    ).toThrow(/Duplicate knowledge document ID/);
  });

  it("should reject references to non-existent documents", () => {
    const directory = {
      id: "rule.domain.source",
      kind: "rule",
      title: "Source",
      version: "1.0.0",
      status: "active",
      references: [
        {
          id: "rule.domain.missing",
          relationship: "depends-on",
        },
      ],
      applicability: {},
      tags: [],
    } as const;

    expect(
      () => new KnowledgeDocumentRegistry([directory]),
    ).toThrow(/references non-existent document/);
  });

  it("should reject circular dependencies", () => {
    const first = {
      id: "rule.domain.first",
      kind: "rule",
      title: "First",
      version: "1.0.0",
      status: "active",
      references: [
        {
          id: "rule.domain.second",
          relationship: "depends-on",
        },
      ],
      applicability: {},
      tags: [],
    } as const;

    const second = {
      id: "rule.domain.second",
      kind: "rule",
      title: "Second",
      version: "1.0.0",
      status: "active",
      references: [
        {
          id: "rule.domain.first",
          relationship: "depends-on",
        },
      ],
      applicability: {},
      tags: [],
    } as const;

    expect(
      () => new KnowledgeDocumentRegistry([first, second]),
    ).toThrow(/Circular dependency detected/);
  });

  it("should discover YAML files recursively", async () => {
    const directory = await createKnowledgeDirectory([
      {
        fileName: "domain/first.yaml",
        content: createRule("rule.domain.first"),
      },
      {
        fileName: "domain/nested/second.yml",
        content: createRule("rule.domain.second"),
      },
    ]);

    const registry = await loadKnowledgeRegistry(
      directory,
      schemaRoot,
    );

    expect(registry.size).toBe(2);
    expect(registry.get("rule.domain.first")).toBeDefined();
    expect(registry.get("rule.domain.second")).toBeDefined();
  });

  it("should reject unsupported document kinds", async () => {
    const directory = await createKnowledgeDirectory([
      {
        fileName: "unsupported.yaml",
        content: JSON.stringify({
          id: "pattern.domain.example",
          kind: "pattern",
        }),
      },
    ]);

    await expect(
      loadKnowledgeRegistry(directory, schemaRoot),
    ).rejects.toThrow(/Unsupported knowledge document kind/);
  });

  it("should reject malformed knowledge documents", async () => {
    const directory = await createKnowledgeDirectory([
      {
        fileName: "invalid.yaml",
        content: "kind: rule\n",
      },
    ]);

    await expect(
      loadKnowledgeRegistry(directory, schemaRoot),
    ).rejects.toThrow(KnowledgeRegistryError);
  });
});
