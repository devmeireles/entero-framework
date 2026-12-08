import AjvModule, { type AnySchema } from "ajv";
import { readFile } from "node:fs/promises";
import { parse } from "yaml";

import type { Pattern } from "./pattern.js";

const Ajv = AjvModule.default;

export interface PatternValidationIssue {
  readonly path: string;
  readonly message: string;
}

export class PatternValidationError extends Error {
  public readonly issues: readonly PatternValidationIssue[];

  public constructor(issues: readonly PatternValidationIssue[]) {
    super(
      `Pattern validation failed:\n${issues
        .map((issue) => `${issue.path}: ${issue.message}`)
        .join("\n")}`,
    );

    this.name = "PatternValidationError";
    this.issues = issues;
  }
}

export async function validatePattern(
  data: unknown,
  schemaPath: string,
  commonSchemaPath: string,
): Promise<Pattern> {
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
  const valid = validate(data);

  if (!valid) {
    const issues = (validate.errors ?? []).map((error) => ({
      path: error.instancePath || "/",
      message: error.message ?? "Invalid value",
    }));

    throw new PatternValidationError(issues);
  }

  return data as Pattern;
}
