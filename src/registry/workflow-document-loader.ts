import type { KnowledgeDocument } from "../core/knowledge-document.js";
import { loadWorkflow, type WorkflowLoaderOptions } from "../knowledge/workflow-loader.js";
import type { KnowledgeDocumentLoader } from "./contracts/knowledge-document-loader.js";

export function createWorkflowDocumentLoader(
  options: WorkflowLoaderOptions,
): KnowledgeDocumentLoader {
  return {
    kind: "workflow",

    async load(filePath): Promise<KnowledgeDocument> {
      return loadWorkflow(filePath, options);
    },
  } satisfies KnowledgeDocumentLoader;
}
