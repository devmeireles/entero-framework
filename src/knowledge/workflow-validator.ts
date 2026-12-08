import AjvModule, { type AnySchema } from "ajv";
import { readFile } from "node:fs/promises";
import { parse } from "yaml";

import type { Workflow } from "./workflow.js";

const Ajv = AjvModule.default;

export interface WorkflowValidationIssue {
  readonly path: string;
  readonly message: string;
}

export class WorkflowValidationError extends Error {
  public readonly issues: readonly WorkflowValidationIssue[];

  public constructor(issues: readonly WorkflowValidationIssue[]) {
    super(
      `Workflow validation failed:\n${issues
        .map((issue) => `${issue.path}: ${issue.message}`)
        .join("\n")}`,
    );

    this.name = "WorkflowValidationError";
    this.issues = issues;
  }
}

export async function validateWorkflow(
  data: unknown,
  schemaPath: string,
  commonSchemaPath: string,
): Promise<Workflow> {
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

    throw new WorkflowValidationError(issues);
  }

  return data as Workflow;
}
