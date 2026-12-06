import type { KnowledgeDocumentLoader } from "./contracts/knowledge-document-loader.js";
import type { KnowledgeDocument } from "../core/knowledge-document.js";
import {
  loadSpecification,
  type SpecificationLoaderOptions,
} from "../knowledge/specification-loader.js";

export function createSpecificationDocumentLoader(
  options: SpecificationLoaderOptions,
): KnowledgeDocumentLoader {
  return {
    kind: "specification",

    async load(filePath: string): Promise<KnowledgeDocument> {
      return loadSpecification(filePath, options);
    },
  };
}
