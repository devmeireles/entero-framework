import { readFile } from "node:fs/promises";
import { parse } from "yaml";

import type { Specification } from "./specification.js";
import { SpecificationValidationError, validateSpecification } from "./specification-validator.js";

export interface SpecificationLoaderOptions {
  readonly schemaPath: string;
  readonly commonSchemaPath: string;
}

export type SpecificationLoadStage = "read" | "parse" | "schema";

export class SpecificationLoadError extends Error {
  public readonly sourcePath: string;
  public readonly stage: SpecificationLoadStage;

  public constructor(sourcePath: string, stage: SpecificationLoadStage, message: string) {
    super(`Failed to load specification from "${sourcePath}" at ${stage}: ${message}`);

    this.name = "SpecificationLoadError";
    this.sourcePath = sourcePath;
    this.stage = stage;
  }
}

export async function loadSpecification(
  filePath: string,
  options: SpecificationLoaderOptions,
): Promise<Specification> {
  let content: string;

  try {
    content = await readFile(filePath, "utf8");
  } catch (error) {
    throw new SpecificationLoadError(
      filePath,
      "read",
      error instanceof Error ? error.message : String(error),
    );
  }

  let data: unknown;

  try {
    data = parse(content);
  } catch (error) {
    throw new SpecificationLoadError(
      filePath,
      "parse",
      error instanceof Error ? error.message : String(error),
    );
  }

  try {
    return await validateSpecification(data, options.schemaPath, options.commonSchemaPath);
  } catch (error) {
    const stage = error instanceof SpecificationValidationError ? "schema" : "read";

    throw new SpecificationLoadError(
      filePath,
      stage,
      error instanceof Error ? error.message : String(error),
    );
  }
}
