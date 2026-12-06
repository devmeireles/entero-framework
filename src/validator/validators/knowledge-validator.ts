import type {
  Validator,
} from "../contracts/validator.js";

export class KnowledgeValidator implements Validator {
  public readonly id = "resolved-knowledge-integrity";

  public readonly description =
    "Checks the integrity of the resolved knowledge documents.";

  public validate(
    context: Parameters<Validator["validate"]>[0],
  ) {
    const issues = [];
    const documents = context.resolution.documents;
    const documentsById = new Map(
      documents.map((document) => [
        document.document.id,
        document,
      ]),
    );

    for (const document of documents) {
      const documentId = document.document.id;

      for (const reference of document.document.references) {
        if (reference.relationship !== "depends-on") {
          continue;
        }

        if (!documentsById.has(reference.id)) {
          issues.push({
            code: "knowledge.missing-dependency",
            message:
              `Resolved document "${documentId}" is missing required dependency "${reference.id}".`,
            severity: "error" as const,
            documentId,
          });
        }
      }
    }

    if (documentsById.size !== documents.length) {
      issues.push({
        code: "knowledge.duplicate-document",
        message:
          "The resolution result contains duplicate document IDs.",
        severity: "error" as const,
      });
    }

    return issues;
  }
}
