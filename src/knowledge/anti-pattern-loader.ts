import { readFile } from "node:fs/promises";
import { parse } from "yaml";

import type { AntiPattern } from "./anti-pattern.js";
import { AntiPatternValidationError, validateAntiPattern } from "./anti-pattern-validator.js";

export interface AntiPatternLoaderOptions {
  readonly schemaPath: string;
  readonly commonSchemaPath: string;
}

export type AntiPatternLoadStage = "read" | "parse" | "schema";

export class AntiPatternLoadError extends Error {
  public readonly sourcePath: string;
  public readonly stage: AntiPatternLoadStage;

  public constructor(sourcePath: string, stage: AntiPatternLoadStage, message: string) {
    super(`Failed to load anti-pattern from "${sourcePath}" at ${stage}: ${message}`);

    this.name = "AntiPatternLoadError";
    this.sourcePath = sourcePath;
    this.stage = stage;
  }
}

export async function loadAntiPattern(
  filePath: string,
  options: AntiPatternLoaderOptions,
): Promise<AntiPattern> {
  let content: string;

  try {
    content = await readFile(filePath, "utf8");
  } catch (error) {
    throw new AntiPatternLoadError(
      filePath,
      "read",
      error instanceof Error ? error.message : String(error),
    );
  }

  let data: unknown;

  try {
    data = parse(content);
  } catch (error) {
    throw new AntiPatternLoadError(
      filePath,
      "parse",
      error instanceof Error ? error.message : String(error),
    );
  }

  try {
    return await validateAntiPattern(data, options.schemaPath, options.commonSchemaPath);
  } catch (error) {
    const stage = error instanceof AntiPatternValidationError ? "schema" : "read";

    throw new AntiPatternLoadError(
      filePath,
      stage,
      error instanceof Error ? error.message : String(error),
    );
  }
}
