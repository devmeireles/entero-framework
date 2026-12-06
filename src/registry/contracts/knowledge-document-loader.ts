 import type { KnowledgeDocument, KnowledgeDocumentKind } from "../../core/knowledge-document.js";

export interface KnowledgeDocumentLoader {
  readonly kind: KnowledgeDocumentKind;

  load(filePath: string): Promise<KnowledgeDocument>;
}

