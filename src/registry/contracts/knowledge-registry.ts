import type {
  KnowledgeDocumentKind,
} from "../../core/knowledge-document.js";

import type {
  RegisteredKnowledgeDocument,
} from "./registered-document.js";

export interface KnowledgeRegistry {
  get(id: string): RegisteredKnowledgeDocument | undefined;

  getByKind(
    kind: KnowledgeDocumentKind,
  ): readonly RegisteredKnowledgeDocument[];

  list(): readonly RegisteredKnowledgeDocument[];

  has(id: string): boolean;
}

