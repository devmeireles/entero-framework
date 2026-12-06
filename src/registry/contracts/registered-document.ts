import type { KnowledgeDocument } from "../../core/knowledge-document.js";

export interface RegisteredKnowledgeDocument {
  readonly document: KnowledgeDocument;
  readonly sourcePath: string;
}

