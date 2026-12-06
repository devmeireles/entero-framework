import type {
  ValidationContext,
} from "./contracts/validation-context.js";

import type {
  ValidationReport,
} from "./contracts/validation-result.js";

import type {
  Validator,
} from "./contracts/validator.js";

import {
  ValidationRunner,
} from "./services/validation-runner.js";

import {
  KnowledgeValidator,
} from "./validators/knowledge-validator.js";

import {
  ManifestValidator,
} from "./validators/manifest-validator.js";

export class ValidationEngine {
  private readonly runner: ValidationRunner;

  public constructor(
    validators: readonly Validator[] = [
      new ManifestValidator(),
      new KnowledgeValidator(),
    ],
  ) {
    this.runner = new ValidationRunner(validators);
  }

  public validate(
    context: ValidationContext,
  ): Promise<ValidationReport> {
    return this.runner.run(context);
  }
}
