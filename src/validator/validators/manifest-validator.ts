import type {
  Validator,
} from "../contracts/validator.js";

export class ManifestValidator implements Validator {
  public readonly id = "manifest-consistency";

  public readonly description =
    "Checks consistency between the project manifest and resolution context.";

  public validate(
    context: Parameters<Validator["validate"]>[0],
  ) {
    const issues = [];

    const manifest = context.manifest;
    const resolutionContext = context.resolution.context;

    if (
      manifest.architecture !== resolutionContext.architecture
    ) {
      issues.push({
        code: "manifest.architecture-mismatch",
        message:
          "The resolved architecture does not match the project manifest.",
        severity: "error" as const,
      });
    }

    if (
      manifest.projectLifecycle !==
      resolutionContext.projectLifecycle
    ) {
      issues.push({
        code: "manifest.lifecycle-mismatch",
        message:
          "The resolved project lifecycle does not match the project manifest.",
        severity: "error" as const,
      });
    }

    const manifestProfiles = [...manifest.profiles].sort();
    const resolvedProfiles = [...resolutionContext.profiles].sort();

    if (
      JSON.stringify(manifestProfiles) !==
      JSON.stringify(resolvedProfiles)
    ) {
      issues.push({
        code: "manifest.profiles-mismatch",
        message:
          "The resolved profiles do not match the project manifest.",
        severity: "error" as const,
      });
    }

    return issues;
  }
}
