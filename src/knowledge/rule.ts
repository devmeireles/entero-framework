import type {
  KnowledgeDocument,
} from "../core/knowledge-document.js";

export type RuleClassification = "MUST" | "SHOULD" | "MAY";

export interface Rule extends KnowledgeDocument {
  readonly kind: "rule";
  readonly classification: RuleClassification;
  readonly scope: readonly string[];
  readonly description: string;
  readonly rationale: string;
}
