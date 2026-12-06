import { readdir, readFile } from "node:fs/promises";
import { extname, join } from "node:path";

import { parse } from "yaml";

import type {
  KnowledgeDocument,
  KnowledgeDocumentKind,
} from "../core/knowledge-document.js";

import { loadRule } from "./rule-loader.js";

export class KnowledgeRegistryError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = "KnowledgeRegistryError";
  }
}

export class KnowledgeDocumentRegistry {
  private readonly documentsById: Map<string, KnowledgeDocument>;

  public constructor(documents: readonly KnowledgeDocument[]) {
    this.documentsById = new Map<string, KnowledgeDocument>();

    for (const document of documents) {
      if (this.documentsById.has(document.id)) {
        throw new KnowledgeRegistryError(
          `Duplicate knowledge document ID: "${document.id}".`,
        );
      }

      this.documentsById.set(document.id, document);
    }

    this.validateReferences();
    this.validateDependencyCycles();
  }

  public get(id: string): KnowledgeDocument | undefined {
    return this.documentsById.get(id);
  }

  public getAll(): readonly KnowledgeDocument[] {
    return Array.from(this.documentsById.values());
  }

  public getByKind(
    kind: KnowledgeDocumentKind,
  ): readonly KnowledgeDocument[] {
    return this.getAll().filter(
      (document) => document.kind === kind,
    );
  }

  public get size(): number {
    return this.documentsById.size;
  }

  private validateReferences(): void {
    for (const document of this.documentsById.values()) {
      for (const reference of document.references) {
        if (!this.documentsById.has(reference.id)) {
          throw new KnowledgeRegistryError(
            `Document "${document.id}" references ` +
            `non-existent document "${reference.id}".`,
          );
        }
      }
    }
  }

  private validateDependencyCycles(): void {
    const visited = new Set<string>();
    const visiting = new Set<string>();
    const path: string[] = [];

    const visit = (documentId: string): void => {
      if (visited.has(documentId)) {
        return;
      }

      if (visiting.has(documentId)) {
        const cycleStart = path.indexOf(documentId);
        const cycle = [
          ...path.slice(cycleStart),
          documentId,
        ];

        throw new KnowledgeRegistryError(
          `Circular dependency detected: ${cycle.join(" -> ")}.`,
        );
      }

      const document = this.documentsById.get(documentId);

      if (document === undefined) {
        return;
      }

      visiting.add(documentId);
      path.push(documentId);

      for (const reference of document.references) {
        if (reference.relationship === "depends-on") {
          visit(reference.id);
        }
      }

      path.pop();
      visiting.delete(documentId);
      visited.add(documentId);
    };

    for (const documentId of this.documentsById.keys()) {
      visit(documentId);
    }
  }
}

async function discoverYamlFiles(
  directory: string,
): Promise<string[]> {
  const entries = await readdir(directory, {
    withFileTypes: true,
  });

  const files: string[] = [];

  for (const entry of entries) {
    const entryPath = join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...await discoverYamlFiles(entryPath));
      continue;
    }

    if (
      entry.isFile() &&
      [".yaml", ".yml"].includes(extname(entry.name).toLowerCase())
    ) {
      files.push(entryPath);
    }
  }

  return files.sort((first, second) =>
    first.localeCompare(second),
  );
}

async function readDocumentKind(
  filePath: string,
): Promise<string> {
  const content = await readFile(filePath, "utf8");
  const document: unknown = parse(content);

  if (
    typeof document !== "object" ||
    document === null ||
    !("kind" in document) ||
    typeof document.kind !== "string"
  ) {
    throw new KnowledgeRegistryError(
      `Document "${filePath}" does not declare a valid kind.`,
    );
  }

  return document.kind;
}

export async function loadKnowledgeRegistry(
  knowledgeRoot: string,
  schemaRoot: string,
): Promise<KnowledgeDocumentRegistry> {
  let files: string[];

  try {
    files = await discoverYamlFiles(knowledgeRoot);
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unknown filesystem error";

    throw new KnowledgeRegistryError(
      `Unable to discover knowledge documents: ${message}`,
    );
  }

  const documents: KnowledgeDocument[] = [];

  for (const filePath of files) {
    let kind: string;

    try {
      kind = await readDocumentKind(filePath);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Unknown parsing error";

      throw new KnowledgeRegistryError(
        `Unable to inspect "${filePath}": ${message}`,
      );
    }

    if (kind !== "rule") {
      throw new KnowledgeRegistryError(
        `Unsupported knowledge document kind "${kind}" ` +
        `in "${filePath}".`,
      );
    }

    try {
      const rule = await loadRule(
        filePath,
        join(schemaRoot, "rule.schema.json"),
        join(schemaRoot, "knowledge-document.schema.json"),
      );

      documents.push(rule);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Unknown loading error";

      throw new KnowledgeRegistryError(
        `Unable to load "${filePath}": ${message}`,
      );
    }
  }

  return new KnowledgeDocumentRegistry(documents);
}
