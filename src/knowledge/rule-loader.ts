import { readFile } from "node:fs/promises";

import { parse } from "yaml";

import { validateRule } from "./rule-validator.js";
import type { Rule } from "./rule.js";

export class RuleLoadError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = "RuleLoadError";
  }
}

async function readJsonSchema(filePath: string): Promise<object> {
  const content = await readFile(filePath, "utf8");
  return JSON.parse(content) as object;
}

export async function loadRule(
  filePath: string,
  schemaPath: string,
  commonSchemaPath: string,
): Promise<Rule> {
  let document: unknown;

  try {
    const content = await readFile(filePath, "utf8");
    document = parse(content);
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unknown YAML parsing error";

    throw new RuleLoadError(
      `Unable to read or parse rule file "${filePath}": ${message}`,
    );
  }

  let schema: object;
  let commonSchema: object;

  try {
    schema = await readJsonSchema(schemaPath);
    commonSchema = await readJsonSchema(commonSchemaPath);
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unknown schema loading error";

    throw new RuleLoadError(
      `Unable to load rule schemas: ${message}`,
    );
  }

  const result = validateRule(document, schema, commonSchema);

  if (!result.valid || result.rule === undefined) {
    throw new RuleLoadError(
      `Invalid rule "${filePath}":\n${result.errors.join("\n")}`,
    );
  }

  return result.rule;
}
