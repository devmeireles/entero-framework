import type { KnowledgeDocument } from "../core/knowledge-document.js";

export interface WorkflowPhase {
  readonly id: string;
  readonly title: string;
  readonly objective: string;
  readonly activities: readonly string[];
  readonly completionCriteria: readonly string[];
}

export interface Workflow extends KnowledgeDocument {
  readonly kind: "workflow";
  readonly objective: string;
  readonly trigger: string;
  readonly phases: readonly WorkflowPhase[];
  readonly completionCriteria: readonly string[];
}
