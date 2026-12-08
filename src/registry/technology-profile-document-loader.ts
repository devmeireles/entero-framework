import type { KnowledgeDocument } from "../core/knowledge-document.js";
import {
  loadTechnologyProfile,
  type TechnologyProfileLoaderOptions,
} from "../knowledge/technology-profile-loader.js";
import type { KnowledgeDocumentLoader } from "./contracts/knowledge-document-loader.js";

export function createTechnologyProfileDocumentLoader(
  options: TechnologyProfileLoaderOptions,
): KnowledgeDocumentLoader {
  return {
    kind: "technology-profile",

    async load(filePath): Promise<KnowledgeDocument> {
      return loadTechnologyProfile(filePath, options);
    },
  } satisfies KnowledgeDocumentLoader;
}
