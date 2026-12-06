import { readFile } from "node:fs/promises";

import { parse } from "yaml";

import type {
  KnowledgeDocument,
  KnowledgeDocumentKind,
} from "../core/knowledge-document.js";

import type {
  KnowledgeDocumentLoader,
} from "./contracts/knowledge-document-loader.js";

import type {
  RegisteredKnowledgeDocument,
} from "./contracts/registered-document.js";

import {
  discoverKnowledgeDocuments,
} from "./services/document-discovery.js";

import {
  validateReferences,
} from "./services/reference-validator.js";

import {
  validateDependencyCycles,
} from "./services/dependency-validator.js";

import {
  InMemoryKnowledgeRegistry,
} from "./knowledge-registry.js";

import {
  KnowledgeRegistryError,
  type KnowledgeRegistryIssue,
} from "./knowledge-registry-error.js";

const DOCUMENT_KINDS = new Set<KnowledgeDocumentKind>([
  "rule",
  "specification",
  "pattern",
  "anti-pattern",
  "adr",
  "workflow",
  "technology-profile",
]);

export interface KnowledgeRegistryBuilderOptions {
  readonly knowledgeDirectory: string;
  readonly loaders: readonly KnowledgeDocumentLoader[];
}

function isKnowledgeDocumentKind(
  value: unknown,
): value is KnowledgeDocumentKind {
  return (
    typeof value === "string" &&
    DOCUMENT_KINDS.has(value as KnowledgeDocumentKind)
  );
}

function findDuplicateIds(
  documents: readonly RegisteredKnowledgeDocument[],
): readonly KnowledgeRegistryIssue[] {
  const issues: KnowledgeRegistryIssue[] = [];
  const documentsById = new Map<
    string,
    RegisteredKnowledgeDocument
  >();

  for (const registeredDocument of documents) {
    const id = registeredDocument.document.id;
    const existingDocument = documentsById.get(id);

    if (existingDocument !== undefined) {
      issues.push({
        sourcePath: registeredDocument.sourcePath,
        message: `Duplicate document ID "${id}". First declared in "${existingDocument.sourcePath}".`,
      });

      continue;
    }

    documentsById.set(id, registeredDocument);
  }

  return issues;
}

async function readDocumentKind(
  filePath: string,
): Promise<KnowledgeDocumentKind> {
  const content = await readFile(filePath, "utf8");
  const parsed: unknown = parse(content);

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("kind" in parsed) ||
    !isKnowledgeDocumentKind(parsed.kind)
  ) {
    throw new Error("Document has a missing or unsupported kind.");
  }

  return parsed.kind;
}

export async function buildKnowledgeRegistry(
  options: KnowledgeRegistryBuilderOptions,
): Promise<InMemoryKnowledgeRegistry> {
  const files = await discoverKnowledgeDocuments(
    options.knowledgeDirectory,
  );

  const loadersByKind = new Map<
    KnowledgeDocumentKind,
    KnowledgeDocumentLoader
  >();

  const issues: KnowledgeRegistryIssue[] = [];

  for (const loader of options.loaders) {
    if (loadersByKind.has(loader.kind)) {
      issues.push({
        sourcePath: loader.kind,
        message: `Multiple loaders registered for kind "${loader.kind}".`,
      });

      continue;
    }

    loadersByKind.set(loader.kind, loader);
  }

  if (issues.length > 0) {
    throw new KnowledgeRegistryError(issues);
  }

  const registeredDocuments: RegisteredKnowledgeDocument[] = [];

  for (const filePath of files) {
    try {
      const kind = await readDocumentKind(filePath);
      const loader = loadersByKind.get(kind);

      if (loader === undefined) {
        throw new Error(
          `No loader registered for document kind "${kind}".`,
        );
      }

      const document: KnowledgeDocument = await loader.load(filePath);

      if (document.kind !== kind) {
        throw new Error(
          `Loader returned kind "${document.kind}" for a "${kind}" document.`,
        );
      }

      registeredDocuments.push({
        document,
        sourcePath: filePath,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Unknown loading error";

      issues.push({
        sourcePath: filePath,
        message,
      });
    }
  }

  if (issues.length > 0) {
    throw new KnowledgeRegistryError(issues);
  }

  issues.push(...findDuplicateIds(registeredDocuments));
  issues.push(...validateReferences(registeredDocuments));
  issues.push(...validateDependencyCycles(registeredDocuments));

  if (issues.length > 0) {
    throw new KnowledgeRegistryError(issues);
  }

  return new InMemoryKnowledgeRegistry(registeredDocuments);
}

