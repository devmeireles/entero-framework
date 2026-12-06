import AjvModule from "ajv";
import type { AnySchema } from "ajv";
import { readFile } from "node:fs/promises";
import { parse } from "yaml";
import type { Principle } from "./principle.js";

export class PrincipleValidationError extends Error {
  public readonly issues: readonly string[];

  public constructor(issues: readonly string[]) {
    super(`Principle validation failed: ${issues.join("; ")}`);
    this.name = "PrincipleValidationError";
    this.issues = issues;
  }
}

export async function validatePrinciple(
  data: unknown,
  schemaPath: string,
  commonSchemaPath: string,
): Promise<Principle> {
  const ajv = new AjvModule.default({
    allErrors: true,
    strict: true,
  });

  const [schemaContent, commonSchemaContent] = await Promise.all([
    readFile(schemaPath, "utf8"),
    readFile(commonSchemaPath, "utf8"),
  ]);

  const schema = parse(schemaContent) as AnySchema;
  const commonSchema = parse(commonSchemaContent) as AnySchema;

  ajv.addSchema(commonSchema);

  const validate = ajv.compile<Principle>(schema);
  const valid = validate(data);

  if (!valid) {
    const issues = (validate.errors ?? []).map((error) => {
      const path = error.instancePath || "/";
      return `${path}: ${error.message ?? "Invalid value"}`;
    });

    throw new PrincipleValidationError(issues);
  }

  return data as Principle;
}
