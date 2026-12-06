export interface KnowledgeRegistryIssue {
  readonly sourcePath: string;
  readonly message: string;
}

export class KnowledgeRegistryError extends Error {
  public readonly issues: readonly KnowledgeRegistryIssue[];

  public constructor(issues: readonly KnowledgeRegistryIssue[]) {
    const message = issues
      .map((issue) => `${issue.sourcePath}: ${issue.message}`)
      .join("\n");

    super(`Knowledge Registry construction failed:\n${message}`);

    this.name = "KnowledgeRegistryError";
    this.issues = issues;
  }
}

