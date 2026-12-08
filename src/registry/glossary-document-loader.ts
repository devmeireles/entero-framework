import type { KnowledgeDocument } from "../core/knowledge-document.js";
import { loadGlossary, type GlossaryLoaderOptions } from "../knowledge/glossary-loader.js";
import type { KnowledgeDocumentLoader } from "./contracts/knowledge-document-loader.js";

export function createGlossaryDocumentLoader(
  options: GlossaryLoaderOptions,
): KnowledgeDocumentLoader {
  return {
    kind: "glossary",

    async load(filePath): Promise<KnowledgeDocument> {
      return loadGlossary(filePath, options);
    },
  } satisfies KnowledgeDocumentLoader;
}
