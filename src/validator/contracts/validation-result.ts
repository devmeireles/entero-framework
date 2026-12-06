export type ValidationSeverity = "error" | "warning" | "info";

export interface ValidationIssue {
  readonly code: string;
  readonly message: string;
  readonly severity: ValidationSeverity;
  readonly documentId?: string;
}

export interface ValidatorResult {
  readonly validatorId: string;
  readonly issues: readonly ValidationIssue[];
}

export interface ValidationSummary {
  readonly total: number;
  readonly errors: number;
  readonly warnings: number;
  readonly infos: number;
}

export interface ValidationReport {
  readonly passed: boolean;
  readonly results: readonly ValidatorResult[];
  readonly issues: readonly ValidationIssue[];
  readonly summary: ValidationSummary;
}
