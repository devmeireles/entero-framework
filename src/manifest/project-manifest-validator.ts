import AjvModule from "ajv";

import type {
  ProjectManifest,
} from "./project-manifest.js";

import {
  ProjectManifestValidationError,
} from "./project-manifest-error.js";

export function validateProjectManifest(
  value: unknown,
  schema: object,
): ProjectManifest {
  const ajv = new AjvModule.default({
    allErrors: true,
    strict: true,
  });

  const validate = ajv.compile<ProjectManifest>(schema);
  const isValid = validate(value);

  if (!isValid) {
    const issues = (validate.errors ?? []).map((error) => {
      const path = error.instancePath || "/";
      return `${path}: ${error.message ?? "Invalid value"}`;
    });

    throw new ProjectManifestValidationError(issues);
  }

  return value as ProjectManifest;
}
