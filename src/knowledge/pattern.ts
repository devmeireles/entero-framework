import type { KnowledgeDocument } from "../core/knowledge-document.js";

export interface Pattern extends KnowledgeDocument {
  readonly kind: "pattern";
  readonly intent: string;
  readonly context: string;
  readonly problem: string;
  readonly solution: string;
  readonly consequences: readonly string[];
  readonly implementationGuidance: readonly string[];
}
