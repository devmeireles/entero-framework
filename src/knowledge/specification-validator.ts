import AjvModule, { type AnySchema } from "ajv";
import { readFile } from "node:fs/promises";
import { parse } from "yaml";

import type { Specification } from "./specification.js";

const Ajv = AjvModule.default;

export interface SpecificationValidationIssue {
  readonly path: string;
  readonly message: string;
}

export class SpecificationValidationError extends Error {
  public readonly issues: readonly SpecificationValidationIssue[];

  public constructor(issues: readonly SpecificationValidationIssue[]) {
    super(
      `Specification validation failed:\n${issues
        .map((issue) => `${issue.path}: ${issue.message}`)
        .join("\n")}`,
    );

    this.name = "SpecificationValidationError";
    this.issues = issues;
  }
}

export async function validateSpecification(
  data: unknown,
  schemaPath: string,
  commonSchemaPath: string,
): Promise<Specification> {
  const schemaContent = await readFile(schemaPath, "utf8");
  const commonSchemaContent = await readFile(commonSchemaPath, "utf8");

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

    throw new SpecificationValidationError(issues);
  }

  return data as Specification;
}
