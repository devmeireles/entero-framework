import { readFile } from "node:fs/promises";

import { parse } from "yaml";

import type { Principle } from "./principle.js";
import { validatePrinciple } from "./principle-validator.js";

export type PrincipleLoadStage = "read" | "parse" | "schema";

export class PrincipleLoadError extends Error {
  public readonly sourcePath: string;
  public readonly stage: PrincipleLoadStage;

  public constructor(sourcePath: string, stage: PrincipleLoadStage, message: string) {
    super(message);
    this.name = "PrincipleLoadError";
    this.sourcePath = sourcePath;
    this.stage = stage;
  }
}

export interface PrincipleLoaderOptions {
  readonly schemaPath: string;
  readonly commonSchemaPath: string;
}

export async function loadPrinciple(
  filePath: string,
  options: PrincipleLoaderOptions,
): Promise<Principle> {
  let content: string;

  try {
    content = await readFile(filePath, "utf8");
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown read error";

    throw new PrincipleLoadError(filePath, "read", message);
  }

  let data: unknown;

  try {
    data = parse(content);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown YAML parse error";

    throw new PrincipleLoadError(filePath, "parse", message);
  }

  try {
    return await validatePrinciple(data, options.schemaPath, options.commonSchemaPath);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown validation error";

    throw new PrincipleLoadError(filePath, "schema", message);
  }
}
