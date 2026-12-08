export type KnowledgeDocumentKind =
  | "principle"
  | "rule"
  | "specification"
  | "pattern"
  | "anti-pattern"
  | "adr"
  | "workflow"
  | "glossary"
  | "technology-profile";

export type KnowledgeDocumentStatus = "draft" | "active" | "deprecated";

export type KnowledgeReferenceRelationship =
  "depends-on" | "related-to" | "supersedes" | "implements";

export interface KnowledgeReference {
  readonly id: string;
  readonly relationship: KnowledgeReferenceRelationship;
}

export interface KnowledgeDocumentApplicability {
  readonly architectures?: readonly string[];
  readonly profiles?: readonly string[];
  readonly projectLifecycle?: readonly ("greenfield" | "brownfield")[];
}

export interface KnowledgeDocument {
  readonly id: string;
  readonly kind: KnowledgeDocumentKind;
  readonly title: string;
  readonly version: string;
  readonly status: KnowledgeDocumentStatus;
  readonly references: readonly KnowledgeReference[];
  readonly applicability: KnowledgeDocumentApplicability;
  readonly tags: readonly string[];
}
