import type {
  KnowledgeDocumentApplicability,
} from "../../core/knowledge-document.js";

import type {
  ApplicabilityDimension,
} from "../contracts/resolution-result.js";

import type {
  ResolutionContext,
} from "../contracts/resolution-context.js";

export interface ApplicabilityMatch {
  readonly matchedDimensions: readonly ApplicabilityDimension[];
}

export function matchApplicability(
  applicability: KnowledgeDocumentApplicability,
  context: ResolutionContext,
): ApplicabilityMatch | undefined {
  const matchedDimensions: ApplicabilityDimension[] = [];

  const architectures = applicability.architectures ?? [];

  if (architectures.length > 0) {
    if (!architectures.includes(context.architecture)) {
      return undefined;
    }

    matchedDimensions.push("architecture");
  }

  const profiles = applicability.profiles ?? [];

  if (profiles.length > 0) {
    const hasMatchingProfile = profiles.some((profile) =>
      context.profiles.includes(profile),
    );

    if (!hasMatchingProfile) {
      return undefined;
    }

    matchedDimensions.push("profile");
  }

  const projectLifecycles =
    applicability.projectLifecycle ?? [];

  if (projectLifecycles.length > 0) {
    if (
      !projectLifecycles.includes(context.projectLifecycle)
    ) {
      return undefined;
    }

    matchedDimensions.push("projectLifecycle");
  }

  return {
    matchedDimensions,
  };
}
