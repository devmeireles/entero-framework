import { readFile } from "node:fs/promises";

import { parse } from "yaml";

import type {
  ProjectManifest,
} from "./project-manifest.js";

import {
  ProjectManifestLoadError,
  ProjectManifestValidationError,
} from "./project-manifest-error.js";

import {
  validateProjectManifest,
} from "./project-manifest-validator.js";

export async function loadProjectManifest(
  manifestPath: string,
  schemaPath: string,
): Promise<ProjectManifest> {
  let manifestContent: string;

  try {
    manifestContent = await readFile(manifestPath, "utf8");
  } catch (error) {
    throw new ProjectManifestLoadError(
      manifestPath,
      "read",
      error instanceof Error ? error.message : String(error),
    );
  }

  let manifestData: unknown;

  try {
    manifestData = parse(manifestContent);
  } catch (error) {
    throw new ProjectManifestLoadError(
      manifestPath,
      "parse",
      error instanceof Error ? error.message : String(error),
    );
  }

  let schemaContent: string;

  try {
    schemaContent = await readFile(schemaPath, "utf8");
  } catch (error) {
    throw new ProjectManifestLoadError(
      schemaPath,
      "read",
      error instanceof Error ? error.message : String(error),
    );
  }

  let schema: object;

  try {
    const parsedSchema: unknown = JSON.parse(schemaContent);

    if (
      parsedSchema === null ||
      typeof parsedSchema !== "object" ||
      Array.isArray(parsedSchema)
    ) {
      throw new Error("Schema must be a JSON object.");
    }

    schema = parsedSchema;
  } catch (error) {
    throw new ProjectManifestLoadError(
      schemaPath,
      "schema",
      error instanceof Error ? error.message : String(error),
    );
  }

  try {
    return validateProjectManifest(manifestData, schema);
  } catch (error) {
    if (error instanceof ProjectManifestValidationError) {
      throw error;
    }

    throw new ProjectManifestLoadError(
      schemaPath,
      "schema",
      error instanceof Error ? error.message : String(error),
    );
  }
}
