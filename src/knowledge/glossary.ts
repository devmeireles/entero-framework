import type { KnowledgeDocument } from "../core/knowledge-document.js";

export interface GlossaryTerm {
  readonly term: string;
  readonly definition: string;
  readonly relatedTerms?: readonly string[];
}

export interface Glossary extends KnowledgeDocument {
  readonly kind: "glossary";
  readonly summary: string;
  readonly terms: readonly GlossaryTerm[];
}
