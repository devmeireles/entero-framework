import type { KnowledgeDocumentLoader } from "./contracts/knowledge-document-loader.js";

import { loadAntiPattern } from "../knowledge/anti-pattern-loader.js";
import type { AntiPatternLoaderOptions } from "../knowledge/anti-pattern-loader.js";

export function createAntiPatternDocumentLoader(
  options: AntiPatternLoaderOptions,
): KnowledgeDocumentLoader {
  return {
    kind: "anti-pattern",

    async load(filePath) {
      return loadAntiPattern(filePath, options);
    },
  } satisfies KnowledgeDocumentLoader;
}
