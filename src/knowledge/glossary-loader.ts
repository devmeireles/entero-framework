import { readFile } from "node:fs/promises";
import { parse } from "yaml";

import type { Glossary } from "./glossary.js";
import { GlossaryValidationError, validateGlossary } from "./glossary-validator.js";

export interface GlossaryLoaderOptions {
  readonly schemaPath: string;
  readonly commonSchemaPath: string;
}

export type GlossaryLoadStage = "read" | "parse" | "schema";

export class GlossaryLoadError extends Error {
  public readonly sourcePath: string;
  public readonly stage: GlossaryLoadStage;

  public constructor(sourcePath: string, stage: GlossaryLoadStage, message: string) {
    super(`Failed to load glossary from "${sourcePath}" at ${stage}: ${message}`);

    this.name = "GlossaryLoadError";
    this.sourcePath = sourcePath;
    this.stage = stage;
  }
}

export async function loadGlossary(
  filePath: string,
  options: GlossaryLoaderOptions,
): Promise<Glossary> {
  let content: string;

  try {
    content = await readFile(filePath, "utf8");
  } catch (error: unknown) {
    throw new GlossaryLoadError(
      filePath,
      "read",
      error instanceof Error ? error.message : String(error),
    );
  }

  let data: unknown;

  try {
    data = parse(content);
  } catch (error: unknown) {
    throw new GlossaryLoadError(
      filePath,
      "parse",
      error instanceof Error ? error.message : String(error),
    );
  }

  try {
    return await validateGlossary(data, options.schemaPath, options.commonSchemaPath);
  } catch (error: unknown) {
    const stage = error instanceof GlossaryValidationError ? "schema" : "read";

    throw new GlossaryLoadError(
      filePath,
      stage,
      error instanceof Error ? error.message : String(error),
    );
  }
}
