import { describe, expect, it } from "vitest";

import {
  ValidationRunner,
} from "../../src/validator/services/validation-runner.js";

import {
  KnowledgeValidationError,
} from "../../src/validator/validation-error.js";

import type {
  Validator,
} from "../../src/validator/contracts/validator.js";

import type {
  ValidationContext,
} from "../../src/validator/contracts/validation-context.js";

const context = {} as ValidationContext;

function createValidator(
  id: string,
  validate: Validator["validate"],
): Validator {
  return {
    id,
    description: `Validator ${id}`,
    validate,
  };
}

describe("Validation runner", () => {
  it("should execute all validators and aggregate their results", async () => {
    const validators = [
      createValidator("first", () => [
        {
          code: "test.warning",
          message: "A warning.",
          severity: "warning",
        },
      ]),
      createValidator("second", () => [
        {
          code: "test.info",
          message: "An information.",
          severity: "info",
        },
      ]),
    ];

    const runner = new ValidationRunner(validators);
    const report = await runner.run(context);

    expect(report.passed).toBe(true);
    expect(report.results).toHaveLength(2);
    expect(report.summary).toEqual({
      total: 2,
      errors: 0,
      warnings: 1,
      infos: 1,
    });
  });

  it("should fail when at least one error is reported", async () => {
    const runner = new ValidationRunner([
      createValidator("failing", () => [
        {
          code: "test.error",
          message: "Validation failed.",
          severity: "error",
        },
      ]),
    ]);

    const report = await runner.run(context);

    expect(report.passed).toBe(false);
    expect(report.summary.errors).toBe(1);
  });

  it("should convert validator exceptions into error issues", async () => {
    const runner = new ValidationRunner([
      createValidator("broken", () => {
        throw new Error("Unexpected failure.");
      }),
    ]);

    const report = await runner.run(context);

    expect(report.passed).toBe(false);
    expect(report.issues[0]?.code).toBe(
      "validator.execution-failed",
    );
    expect(report.issues[0]?.message).toContain(
      "Unexpected failure.",
    );
  });

  it("should reject duplicate validator IDs", () => {
    const validator = createValidator("duplicate", () => []);

    expect(
      () => new ValidationRunner([validator, validator]),
    ).toThrow(KnowledgeValidationError);
  });

  it("should pass when no issues are reported", async () => {
    const runner = new ValidationRunner([
      createValidator("clean", () => []),
    ]);

    const report = await runner.run(context);

    expect(report.passed).toBe(true);
    expect(report.summary).toEqual({
      total: 0,
      errors: 0,
      warnings: 0,
      infos: 0,
    });
  });
});
