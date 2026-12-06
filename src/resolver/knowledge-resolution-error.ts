export class KnowledgeResolutionError extends Error {
  public constructor(message: string) {
    super(message);

    this.name = "KnowledgeResolutionError";
  }
}
