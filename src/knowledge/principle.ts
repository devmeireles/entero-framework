import type { KnowledgeDocument } from "../core/knowledge-document.js";

export interface Principle extends KnowledgeDocument {
  readonly kind: "principle";
  readonly statement: string;
  readonly description: string;
  readonly rationale: string;
  readonly implications: readonly string[];
}
