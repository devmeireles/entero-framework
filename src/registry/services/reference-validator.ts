import type {
  KnowledgeDocument,
} from "../../core/knowledge-document.js";

import type {
  RegisteredKnowledgeDocument,
} from "../contracts/registered-document.js";

import type {
  KnowledgeRegistryIssue,
} from "../knowledge-registry-error.js";

export function validateReferences(
  documents: readonly RegisteredKnowledgeDocument[],
): readonly KnowledgeRegistryIssue[] {
  const issues: KnowledgeRegistryIssue[] = [];

  const documentsById = new Map<string, RegisteredKnowledgeDocument>();

  for (const registeredDocument of documents) {
    const id = registeredDocument.document.id;

    if (!documentsById.has(id)) {
      documentsById.set(id, registeredDocument);
    }
  }

  for (const registeredDocument of documents) {
    const document: KnowledgeDocument = registeredDocument.document;
    const seenReferences = new Set<string>();

    for (const reference of document.references) {
      if (seenReferences.has(reference.id)) {
        issues.push({
          sourcePath: registeredDocument.sourcePath,
          message: `Duplicate reference "${reference.id}".`,
        });

        continue;
      }

      seenReferences.add(reference.id);

      if (!documentsById.has(reference.id)) {
        issues.push({
          sourcePath: registeredDocument.sourcePath,
          message: `Reference "${reference.id}" does not exist.`,
        });
      }
    }
  }

  return issues;
}

