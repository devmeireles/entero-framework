import type {
  RegisteredKnowledgeDocument,
} from "../contracts/registered-document.js";

import type {
  KnowledgeRegistryIssue,
} from "../knowledge-registry-error.js";

export function validateDependencyCycles(
  documents: readonly RegisteredKnowledgeDocument[],
): readonly KnowledgeRegistryIssue[] {
  const issues: KnowledgeRegistryIssue[] = [];

  const documentsById = new Map(
    documents.map((registeredDocument) => [
      registeredDocument.document.id,
      registeredDocument,
    ]),
  );

  const dependencies = new Map<string, readonly string[]>();

  for (const registeredDocument of documents) {
    const document = registeredDocument.document;

    const dependencyIds = document.references
      .filter((reference) => reference.relationship === "depends-on")
      .map((reference) => reference.id)
      .filter((id) => documentsById.has(id));

    dependencies.set(document.id, dependencyIds);
  }

  const visited = new Set<string>();
  const visiting = new Set<string>();
  const path: string[] = [];
  const reportedCycles = new Set<string>();

  function visit(documentId: string): void {
    if (visited.has(documentId)) {
      return;
    }

    if (visiting.has(documentId)) {
      const cycleStart = path.indexOf(documentId);
      const cycle = [...path.slice(cycleStart), documentId];
      const cycleKey = [...cycle].sort().join("|");

      if (!reportedCycles.has(cycleKey)) {
        reportedCycles.add(cycleKey);

        const registeredDocument = documentsById.get(documentId);

        issues.push({
          sourcePath: registeredDocument?.sourcePath ?? documentId,
          message: `Circular dependency detected: ${cycle.join(" -> ")}.`,
        });
      }

      return;
    }

    visiting.add(documentId);
    path.push(documentId);

    for (const dependencyId of dependencies.get(documentId) ?? []) {
      visit(dependencyId);
    }

    path.pop();
    visiting.delete(documentId);
    visited.add(documentId);
  }

  for (const documentId of dependencies.keys()) {
    visit(documentId);
  }

  return issues;
}

