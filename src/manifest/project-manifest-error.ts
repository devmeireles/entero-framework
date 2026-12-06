export class ProjectManifestValidationError extends Error {
  public readonly issues: readonly string[];

  public constructor(issues: readonly string[]) {
    super(
      `Project Manifest validation failed:\n${issues.join("\n")}`,
    );

    this.name = "ProjectManifestValidationError";
    this.issues = issues;
  }
}

export type ProjectManifestLoadStage =
  | "read"
  | "parse"
  | "schema";

export class ProjectManifestLoadError extends Error {
  public readonly sourcePath: string;

  public readonly stage: ProjectManifestLoadStage;

  public constructor(
    sourcePath: string,
    stage: ProjectManifestLoadStage,
    message: string,
  ) {
    super(
      `Failed to load Project Manifest (${stage}) at "${sourcePath}": ${message}`,
    );

    this.name = "ProjectManifestLoadError";
    this.sourcePath = sourcePath;
    this.stage = stage;
  }
}
