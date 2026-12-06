import type { KnowledgeDocumentLoader } from "./contracts/knowledge-document-loader.js";
import { loadPrinciple } from "../knowledge/principle-loader.js";

export interface PrincipleDocumentLoaderOptions {
  readonly schemaPath: string;
  readonly commonSchemaPath: string;
}

export function createPrincipleDocumentLoader(
  options: PrincipleDocumentLoaderOptions,
): KnowledgeDocumentLoader {
  return {
    kind: "principle",
    load(filePath) {
      return loadPrinciple(filePath, options);
    },
  } satisfies KnowledgeDocumentLoader;
}
