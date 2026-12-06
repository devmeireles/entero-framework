import type {
  ValidationContext,
} from "./validation-context.js";

import type {
  ValidationIssue,
} from "./validation-result.js";

export interface Validator {
  readonly id: string;
  readonly description: string;

  validate(
    context: ValidationContext,
  ): Promise<readonly ValidationIssue[]> | readonly ValidationIssue[];
}
