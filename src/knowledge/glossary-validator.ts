import AjvModule, { type AnySchema } from "ajv";
import { readFile } from "node:fs/promises";
import { parse } from "yaml";

import type { Glossary } from "./glossary.js";

const Ajv = AjvModule.default;

export interface GlossaryValidationIssue {
  readonly path: string;
  readonly message: string;
}

export class GlossaryValidationError extends Error {
  public readonly issues: readonly GlossaryValidationIssue[];

  public constructor(issues: readonly GlossaryValidationIssue[]) {
    super(
      `Glossary validation failed:\n${issues
        .map((issue) => `${issue.path}: ${issue.message}`)
        .join("\n")}`,
    );

    this.name = "GlossaryValidationError";
    this.issues = issues;
  }
}

export async function validateGlossary(
  data: unknown,
  schemaPath: string,
  commonSchemaPath: string,
): Promise<Glossary> {
  const [schemaContent, commonSchemaContent] = await Promise.all([
    readFile(schemaPath, "utf8"),
    readFile(commonSchemaPath, "utf8"),
  ]);
  const schema = parse(schemaContent) as AnySchema;
  const commonSchema = parse(commonSchemaContent) as AnySchema;
  const ajv = new Ajv({ allErrors: true, strict: true });

  if (typeof commonSchema === "boolean" || typeof commonSchema.$id !== "string") {
    throw new Error("Common knowledge document schema must define a string $id.");
  }

  ajv.addSchema(commonSchema, commonSchema.$id);

  const validate = ajv.compile(schema);

  if (!validate(data)) {
    throw new GlossaryValidationError(
      (validate.errors ?? []).map((error) => ({
        path: error.instancePath || "/",
        message: error.message ?? "Invalid value",
      })),
    );
  }

  if (typeof data !== "object" || data === null || !("terms" in data)) {
    throw new GlossaryValidationError([{ path: "/terms", message: "is required" }]);
  }

  const terms = data.terms;

  if (!Array.isArray(terms)) {
    throw new GlossaryValidationError([{ path: "/terms", message: "must be an array" }]);
  }

  const seenTerms = new Set<string>();
  const duplicateIssues: GlossaryValidationIssue[] = [];

  for (const [index, term] of terms.entries()) {
    if (
      typeof term !== "object" ||
      term === null ||
      !("term" in term) ||
      typeof term.term !== "string"
    ) {
      continue;
    }

    const normalizedTerm = term.term.trim().toLowerCase();

    if (seenTerms.has(normalizedTerm)) {
      duplicateIssues.push({
        path: `/terms/${index}/term`,
        message: `duplicates glossary term "${term.term}" without regard to case or surrounding whitespace`,
      });
    } else {
      seenTerms.add(normalizedTerm);
    }
  }

  if (duplicateIssues.length > 0) {
    throw new GlossaryValidationError(duplicateIssues);
  }

  return data as Glossary;
}
