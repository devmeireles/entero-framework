import type { KnowledgeDocument } from "../core/knowledge-document.js";

export interface Specification extends KnowledgeDocument {
  readonly kind: "specification";
  readonly objective: string;
  readonly requirements: readonly string[];
  readonly acceptanceCriteria: readonly string[];
}
