import AjvModule from "ajv";

import type { ErrorObject } from "ajv";
import type { Rule } from "./rule.js";

export interface RuleValidationResult {
  readonly valid: boolean;
  readonly rule?: Rule;
  readonly errors: readonly string[];
}

export function validateRule(
  document: unknown,
  schema: object,
  commonSchema: object,
): RuleValidationResult {
  const ajv = new AjvModule.default({
    allErrors: true,
    strict: true,
  });

  ajv.addSchema(commonSchema);

  const validate = ajv.compile(schema);
  const valid = validate(document);

  if (!valid) {
    const errors = (validate.errors ?? []).map(
      (error: ErrorObject): string => {
        const location = error.instancePath || "/";
        return `${location} ${error.message ?? "is invalid"}`;
      },
    );

    return {
      valid: false,
      errors,
    };
  }

  return {
    valid: true,
    rule: document as Rule,
    errors: [],
  };
}
