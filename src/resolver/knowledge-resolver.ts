import type {
  KnowledgeRegistry,
} from "../registry/contracts/knowledge-registry.js";

import type {
  RegisteredKnowledgeDocument,
} from "../registry/contracts/registered-document.js";

import type {
  ResolutionContext,
} from "./contracts/resolution-context.js";

import type {
  ApplicabilityDimension,
  ResolutionReason,
  ResolutionResult,
  ResolvedKnowledgeDocument,
} from "./contracts/resolution-result.js";

import {
  KnowledgeResolutionError,
} from "./knowledge-resolution-error.js";

import {
  matchApplicability,
} from "./services/applicability-matcher.js";

interface MutableResolvedDocument {
  readonly registeredDocument: RegisteredKnowledgeDocument;
  readonly reasons: ResolutionReason[];
}

export class KnowledgeResolver {
  private readonly registry: KnowledgeRegistry;

  public constructor(registry: KnowledgeRegistry) {
    this.registry = registry;
  }

  public resolve(
    context: ResolutionContext,
  ): ResolutionResult {
    const resolvedDocuments = new Map<
      string,
      MutableResolvedDocument
    >();

    const expandedDependencies = new Set<string>();
    const visitingDependencies = new Set<string>();

    const addReason = (
      registeredDocument: RegisteredKnowledgeDocument,
      reason: ResolutionReason,
    ): void => {
      const documentId = registeredDocument.document.id;

      let resolvedDocument = resolvedDocuments.get(documentId);

      if (resolvedDocument === undefined) {
        resolvedDocument = {
          registeredDocument,
          reasons: [],
        };

        resolvedDocuments.set(documentId, resolvedDocument);
      }

      const duplicateReason = resolvedDocument.reasons.some(
        (existingReason) => {
          if (existingReason.type !== reason.type) {
            return false;
          }

          if (
            existingReason.type === "applicability" &&
            reason.type === "applicability"
          ) {
            return true;
          }

          if (
            existingReason.type === "dependency" &&
            reason.type === "dependency"
          ) {
            return existingReason.requiredBy === reason.requiredBy;
          }

          return false;
        },
      );

      if (!duplicateReason) {
        resolvedDocument.reasons.push(reason);
      }
    };

    const expandDependencies = (
      documentId: string,
    ): void => {
      if (visitingDependencies.has(documentId)) {
        throw new KnowledgeResolutionError(
          `Circular dependency detected while resolving "${documentId}".`,
        );
      }

      if (expandedDependencies.has(documentId)) {
        return;
      }

      const registeredDocument = this.registry.get(documentId);

      if (registeredDocument === undefined) {
        throw new KnowledgeResolutionError(
          `Document "${documentId}" does not exist in the Knowledge Registry.`,
        );
      }

      visitingDependencies.add(documentId);

      for (const reference of registeredDocument.document.references) {
        if (reference.relationship !== "depends-on") {
          continue;
        }

        const dependency = this.registry.get(reference.id);

        if (dependency === undefined) {
          throw new KnowledgeResolutionError(
            `Document "${documentId}" depends on missing document "${reference.id}".`,
          );
        }

        addReason(dependency, {
          type: "dependency",
          requiredBy: documentId,
        });

        expandDependencies(reference.id);
      }

      visitingDependencies.delete(documentId);
      expandedDependencies.add(documentId);
    };

    for (const registeredDocument of this.registry.list()) {
      const match = matchApplicability(
        registeredDocument.document.applicability,
        context,
      );

      if (match === undefined) {
        continue;
      }

      const matchedDimensions: readonly ApplicabilityDimension[] =
        match.matchedDimensions;

      addReason(registeredDocument, {
        type: "applicability",
        matchedDimensions,
      });

      expandDependencies(registeredDocument.document.id);
    }

    const documents: ResolvedKnowledgeDocument[] = [];

    for (const registeredDocument of this.registry.list()) {
      const resolvedDocument = resolvedDocuments.get(
        registeredDocument.document.id,
      );

      if (resolvedDocument === undefined) {
        continue;
      }

      documents.push({
        ...registeredDocument,
        reasons: [...resolvedDocument.reasons],
      });
    }

    return {
      context: {
        ...context,
        profiles: [...context.profiles],
      },
      documents,
    };
  }
}
