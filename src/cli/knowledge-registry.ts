import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { createAntiPatternDocumentLoader } from "../registry/anti-pattern-document-loader.js";
import { createGlossaryDocumentLoader } from "../registry/glossary-document-loader.js";
import { createPatternDocumentLoader } from "../registry/pattern-document-loader.js";
import { createPrincipleDocumentLoader } from "../registry/principle-document-loader.js";
import { createRuleDocumentLoader } from "../registry/rule-document-loader.js";
import { createSpecificationDocumentLoader } from "../registry/specification-document-loader.js";
import { createTechnologyProfileDocumentLoader } from "../registry/technology-profile-document-loader.js";
import { createWorkflowDocumentLoader } from "../registry/workflow-document-loader.js";
import { buildKnowledgeRegistry } from "../registry/knowledge-registry-builder.js";

export const FRAMEWORK_ROOT = fileURLToPath(new URL("../../", import.meta.url));

export async function loadKnowledgeRegistry() {
  const commonSchemaPath = resolve(FRAMEWORK_ROOT, "schemas", "knowledge-document.schema.json");

  return buildKnowledgeRegistry({
    knowledgeDirectory: resolve(FRAMEWORK_ROOT, "knowledge"),
    loaders: [
      createRuleDocumentLoader({
        schemaPath: resolve(FRAMEWORK_ROOT, "schemas", "rule.schema.json"),
        commonSchemaPath,
      }),
      createPrincipleDocumentLoader({
        schemaPath: resolve(FRAMEWORK_ROOT, "schemas", "principle.schema.json"),
        commonSchemaPath,
      }),
      createSpecificationDocumentLoader({
        schemaPath: resolve(FRAMEWORK_ROOT, "schemas", "specification.schema.json"),
        commonSchemaPath,
      }),
      createPatternDocumentLoader({
        schemaPath: resolve(FRAMEWORK_ROOT, "schemas", "pattern.schema.json"),
        commonSchemaPath,
      }),
      createAntiPatternDocumentLoader({
        schemaPath: resolve(FRAMEWORK_ROOT, "schemas", "anti-pattern.schema.json"),
        commonSchemaPath,
      }),
      createWorkflowDocumentLoader({
        schemaPath: resolve(FRAMEWORK_ROOT, "schemas", "workflow.schema.json"),
        commonSchemaPath,
      }),
      createGlossaryDocumentLoader({
        schemaPath: resolve(FRAMEWORK_ROOT, "schemas", "glossary.schema.json"),
        commonSchemaPath,
      }),
      createTechnologyProfileDocumentLoader({
        schemaPath: resolve(FRAMEWORK_ROOT, "schemas", "technology-profile.schema.json"),
        commonSchemaPath,
      }),
    ],
  });
}
