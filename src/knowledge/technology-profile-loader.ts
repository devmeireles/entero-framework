import { readFile } from "node:fs/promises";
import { parse } from "yaml";

import type { TechnologyProfile } from "./technology-profile.js";
import {
  TechnologyProfileValidationError,
  validateTechnologyProfile,
} from "./technology-profile-validator.js";

export interface TechnologyProfileLoaderOptions {
  readonly schemaPath: string;
  readonly commonSchemaPath: string;
}

export type TechnologyProfileLoadStage = "read" | "parse" | "schema";

export class TechnologyProfileLoadError extends Error {
  public readonly sourcePath: string;
  public readonly stage: TechnologyProfileLoadStage;

  public constructor(sourcePath: string, stage: TechnologyProfileLoadStage, message: string) {
    super(`Failed to load technology profile from "${sourcePath}" at ${stage}: ${message}`);

    this.name = "TechnologyProfileLoadError";
    this.sourcePath = sourcePath;
    this.stage = stage;
  }
}

export async function loadTechnologyProfile(
  filePath: string,
  options: TechnologyProfileLoaderOptions,
): Promise<TechnologyProfile> {
  let content: string;

  try {
    content = await readFile(filePath, "utf8");
  } catch (error: unknown) {
    throw new TechnologyProfileLoadError(
      filePath,
      "read",
      error instanceof Error ? error.message : String(error),
    );
  }

  let data: unknown;

  try {
    data = parse(content);
  } catch (error: unknown) {
    throw new TechnologyProfileLoadError(
      filePath,
      "parse",
      error instanceof Error ? error.message : String(error),
    );
  }

  try {
    return await validateTechnologyProfile(data, options.schemaPath, options.commonSchemaPath);
  } catch (error: unknown) {
    const stage = error instanceof TechnologyProfileValidationError ? "schema" : "read";

    throw new TechnologyProfileLoadError(
      filePath,
      stage,
      error instanceof Error ? error.message : String(error),
    );
  }
}
