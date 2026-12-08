import { readFile } from "node:fs/promises";
import { parse } from "yaml";

import type { Workflow } from "./workflow.js";
import { validateWorkflow, WorkflowValidationError } from "./workflow-validator.js";

export interface WorkflowLoaderOptions {
  readonly schemaPath: string;
  readonly commonSchemaPath: string;
}

export type WorkflowLoadStage = "read" | "parse" | "schema";

export class WorkflowLoadError extends Error {
  public readonly sourcePath: string;
  public readonly stage: WorkflowLoadStage;

  public constructor(sourcePath: string, stage: WorkflowLoadStage, message: string) {
    super(`Failed to load workflow from "${sourcePath}" at ${stage}: ${message}`);

    this.name = "WorkflowLoadError";
    this.sourcePath = sourcePath;
    this.stage = stage;
  }
}

export async function loadWorkflow(
  filePath: string,
  options: WorkflowLoaderOptions,
): Promise<Workflow> {
  let content: string;

  try {
    content = await readFile(filePath, "utf8");
  } catch (error: unknown) {
    throw new WorkflowLoadError(
      filePath,
      "read",
      error instanceof Error ? error.message : String(error),
    );
  }

  let data: unknown;

  try {
    data = parse(content);
  } catch (error: unknown) {
    throw new WorkflowLoadError(
      filePath,
      "parse",
      error instanceof Error ? error.message : String(error),
    );
  }

  try {
    return await validateWorkflow(data, options.schemaPath, options.commonSchemaPath);
  } catch (error: unknown) {
    const stage = error instanceof WorkflowValidationError ? "schema" : "read";

    throw new WorkflowLoadError(
      filePath,
      stage,
      error instanceof Error ? error.message : String(error),
    );
  }
}
