import type {
  ValidationContext,
} from "../contracts/validation-context.js";

import type {
  Validator,
} from "../contracts/validator.js";

import type {
  ValidationIssue,
  ValidationReport,
  ValidatorResult,
} from "../contracts/validation-result.js";

import {
  KnowledgeValidationError,
} from "../validation-error.js";

export class ValidationRunner {
  private readonly validators: readonly Validator[];

  public constructor(validators: readonly Validator[]) {
    const validatorIds = new Set<string>();

    for (const validator of validators) {
      if (validatorIds.has(validator.id)) {
        throw new KnowledgeValidationError(
          `Duplicate validator ID "${validator.id}".`,
        );
      }

      validatorIds.add(validator.id);
    }

    this.validators = [...validators];
  }

  public async run(
    context: ValidationContext,
  ): Promise<ValidationReport> {
    const results: ValidatorResult[] = [];

    for (const validator of this.validators) {
      let issues: readonly ValidationIssue[];

      try {
        issues = await validator.validate(context);
      } catch (error: unknown) {
        const message =
          error instanceof Error
            ? error.message
            : "Unknown validator execution error.";

        issues = [
          {
            code: "validator.execution-failed",
            message: `Validator "${validator.id}" failed: ${message}`,
            severity: "error",
          },
        ];
      }

      results.push({
        validatorId: validator.id,
        issues: [...issues],
      });
    }

    const allIssues = results.flatMap(
      (result) => result.issues,
    );

    const errors = allIssues.filter(
      (issue) => issue.severity === "error",
    ).length;

    const warnings = allIssues.filter(
      (issue) => issue.severity === "warning",
    ).length;

    const infos = allIssues.filter(
      (issue) => issue.severity === "info",
    ).length;

    return {
      passed: errors === 0,
      results,
      issues: allIssues,
      summary: {
        total: allIssues.length,
        errors,
        warnings,
        infos,
      },
    };
  }
}
