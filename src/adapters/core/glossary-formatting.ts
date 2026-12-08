import type { KnowledgeDocument } from "../../core/knowledge-document.js";
import type { Glossary, GlossaryTerm } from "../../knowledge/glossary.js";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isGlossaryTerm(value: unknown): value is GlossaryTerm {
  return (
    isRecord(value) &&
    typeof value.term === "string" &&
    typeof value.definition === "string" &&
    (value.relatedTerms === undefined ||
      (Array.isArray(value.relatedTerms) &&
        value.relatedTerms.every((relatedTerm) => typeof relatedTerm === "string")))
  );
}

export function requireGlossary(document: KnowledgeDocument, adapterId: string): Glossary {
  const candidate: unknown = document;

  if (
    !isRecord(candidate) ||
    typeof candidate.summary !== "string" ||
    !Array.isArray(candidate.terms) ||
    !candidate.terms.every(isGlossaryTerm)
  ) {
    throw new Error(
      `${adapterId} adapter received glossary "${document.id}" with invalid or missing glossary fields.`,
    );
  }

  return document as Glossary;
}

function formatGlossaryTerm(term: GlossaryTerm): string {
  const relatedTerms =
    term.relatedTerms === undefined || term.relatedTerms.length === 0
      ? ""
      : ` Related terms: ${term.relatedTerms.join(", ")}.`;

  return `- **${term.term}:** ${term.definition}${relatedTerms}`;
}

export function formatGlossaryMarkdown(glossary: Glossary): string {
  const lines = [
    `### ${glossary.title}`,
    "",
    `- ID: \`${glossary.id}\``,
    `- Version: ${glossary.version}`,
    `- Status: ${glossary.status}`,
    "",
    glossary.summary,
    "",
    ...glossary.terms.map(formatGlossaryTerm),
  ];

  if (glossary.references.length > 0) {
    lines.push(
      "",
      `**References:** ${glossary.references
        .map((reference) => `\`${reference.id}\` (${reference.relationship})`)
        .join(", ")}`,
    );
  }

  return lines.join("\n");
}

export function formatGlossaryInstructionSummary(glossary: Glossary): string {
  return `- **${glossary.title}:** ${glossary.summary}`;
}

export function formatGlossaryInstructionDetails(glossary: Glossary): readonly string[] {
  return glossary.terms.map((term) => `  - **${term.term}:** ${term.definition}`);
}
