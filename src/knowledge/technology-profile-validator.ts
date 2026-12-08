import AjvModule, { type AnySchema } from "ajv";
import { readFile } from "node:fs/promises";
import { parse } from "yaml";

import type { TechnologyProfile } from "./technology-profile.js";

const Ajv = AjvModule.default;

export interface TechnologyProfileValidationIssue {
  readonly path: string;
  readonly message: string;
}

export class TechnologyProfileValidationError extends Error {
  public readonly issues: readonly TechnologyProfileValidationIssue[];

  public constructor(issues: readonly TechnologyProfileValidationIssue[]) {
    super(
      `Technology profile validation failed:\n${issues
        .map((issue) => `${issue.path}: ${issue.message}`)
        .join("\n")}`,
    );

    this.name = "TechnologyProfileValidationError";
    this.issues = issues;
  }
}

export async function validateTechnologyProfile(
  data: unknown,
  schemaPath: string,
  commonSchemaPath: string,
): Promise<TechnologyProfile> {
  const [schemaContent, commonSchemaContent] = await Promise.all([
    readFile(schemaPath, "utf8"),
    readFile(commonSchemaPath, "utf8"),
  ]);
  const schema = parse(schemaContent) as AnySchema;
  const commonSchema = parse(commonSchemaContent) as AnySchema;

  const ajv = new Ajv({
    allErrors: true,
    strict: true,
  });

  if (typeof commonSchema === "boolean" || typeof commonSchema.$id !== "string") {
    throw new Error("Common knowledge document schema must define a string $id.");
  }

  ajv.addSchema(commonSchema, commonSchema.$id);

  const validate = ajv.compile(schema);
  if (!validate(data)) {
    const issues = (validate.errors ?? []).map((error) => ({
      path: error.instancePath || "/",
      message: error.message ?? "Invalid value",
    }));

    throw new TechnologyProfileValidationError(issues);
  }

  return data as TechnologyProfile;
}
