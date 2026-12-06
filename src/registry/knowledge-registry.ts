import type {
  KnowledgeDocument,
  KnowledgeDocumentKind,
} from "../core/knowledge-document.js";

import type {
  KnowledgeRegistry,
} from "./contracts/knowledge-registry.js";

import type {
  RegisteredKnowledgeDocument,
} from "./contracts/registered-document.js";

export class InMemoryKnowledgeRegistry implements KnowledgeRegistry {
  private readonly documentsById: ReadonlyMap<
    string,
    RegisteredKnowledgeDocument
  >;

  private readonly documents: readonly RegisteredKnowledgeDocument[];

  public constructor(
    documents: readonly RegisteredKnowledgeDocument[],
  ) {
    const documentsById = new Map<
      string,
      RegisteredKnowledgeDocument
    >();

    for (const registeredDocument of documents) {
      documentsById.set(
        registeredDocument.document.id,
        Object.freeze({
          document: Object.freeze(registeredDocument.document) as KnowledgeDocument,
          sourcePath: registeredDocument.sourcePath,
        }),
      );
    }

    this.documentsById = documentsById;
    this.documents = Object.freeze([...documentsById.values()]);
  }

  public get(
    id: string,
  ): RegisteredKnowledgeDocument | undefined {
    return this.documentsById.get(id);
  }

  public getByKind(
    kind: KnowledgeDocumentKind,
  ): readonly RegisteredKnowledgeDocument[] {
    return this.documents.filter(
      (registeredDocument) =>
        registeredDocument.document.kind === kind,
    );
  }

  public list(): readonly RegisteredKnowledgeDocument[] {
    return this.documents;
  }

  public has(id: string): boolean {
    return this.documentsById.has(id);
  }
}

