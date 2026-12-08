import type { KnowledgeDocument } from "../core/knowledge-document.js";

export interface AntiPattern extends KnowledgeDocument {
  readonly kind: "anti-pattern";
  readonly description: string;
  readonly symptoms: readonly string[];
  readonly causes: readonly string[];
  readonly consequences: readonly string[];
  readonly recommendedAlternatives: readonly string[];
}
