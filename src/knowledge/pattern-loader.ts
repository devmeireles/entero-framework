import { readFile } from "node:fs/promises";
import { parse } from "yaml";

import type { Pattern } from "./pattern.js";
import { PatternValidationError, validatePattern } from "./pattern-validator.js";

export interface PatternLoaderOptions {
  readonly schemaPath: string;
  readonly commonSchemaPath: string;
}

export type PatternLoadStage = "read" | "parse" | "schema";

export class PatternLoadError extends Error {
  public readonly sourcePath: string;
  public readonly stage: PatternLoadStage;

  public constructor(sourcePath: string, stage: PatternLoadStage, message: string) {
    super(`Failed to load pattern from "${sourcePath}" at ${stage}: ${message}`);

    this.name = "PatternLoadError";
    this.sourcePath = sourcePath;
    this.stage = stage;
  }
}

export async function loadPattern(
  filePath: string,
  options: PatternLoaderOptions,
): Promise<Pattern> {
  let content: string;

  try {
    content = await readFile(filePath, "utf8");
  } catch (error) {
    throw new PatternLoadError(
      filePath,
      "read",
      error instanceof Error ? error.message : String(error),
    );
  }

  let data: unknown;

  try {
    data = parse(content);
  } catch (error) {
    throw new PatternLoadError(
      filePath,
      "parse",
      error instanceof Error ? error.message : String(error),
    );
  }

  try {
    return await validatePattern(data, options.schemaPath, options.commonSchemaPath);
  } catch (error) {
    const stage = error instanceof PatternValidationError ? "schema" : "read";

    throw new PatternLoadError(
      filePath,
      stage,
      error instanceof Error ? error.message : String(error),
    );
  }
}
