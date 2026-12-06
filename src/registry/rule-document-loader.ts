import type {
  KnowledgeDocumentLoader,
} from "./contracts/knowledge-document-loader.js";

import type {
  Rule,
} from "../knowledge/rule.js";

import {
  loadRule,
} from "../knowledge/rule-loader.js";

export interface RuleDocumentLoaderOptions {
  readonly schemaPath: string;
  readonly commonSchemaPath: string;
}

export function createRuleDocumentLoader(
  options: RuleDocumentLoaderOptions,
): KnowledgeDocumentLoader {
  return {
    kind: "rule",

    async load(filePath) {
      const rule: Rule = await loadRule(
        filePath,
        options.schemaPath,
        options.commonSchemaPath,
      );

      return rule;
    },
  };
}

