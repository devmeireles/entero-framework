import type { KnowledgeDocumentLoader } from "./contracts/knowledge-document-loader.js";

import { loadPattern } from "../knowledge/pattern-loader.js";
import type { PatternLoaderOptions } from "../knowledge/pattern-loader.js";

export function createPatternDocumentLoader(
  options: PatternLoaderOptions,
): KnowledgeDocumentLoader {
  return {
    kind: "pattern",

    async load(filePath) {
      return loadPattern(filePath, options);
    },
  } satisfies KnowledgeDocumentLoader;
}
