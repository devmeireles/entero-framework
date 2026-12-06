export class KnowledgeValidationError extends Error {
  public constructor(message: string) {
    super(message);

    this.name = "KnowledgeValidationError";
  }
}
