import type {
  RegisteredKnowledgeDocument,
} from "../../registry/contracts/registered-document.js";

import type {
  ResolutionContext,
} from "./resolution-context.js";

export type ApplicabilityDimension =
  | "architecture"
  | "profile"
  | "projectLifecycle";

export type ResolutionReason =
  | {
      readonly type: "applicability";
      readonly matchedDimensions: readonly ApplicabilityDimension[];
    }
  | {
      readonly type: "dependency";
      readonly requiredBy: string;
    };

export interface ResolvedKnowledgeDocument
  extends RegisteredKnowledgeDocument {
  readonly reasons: readonly ResolutionReason[];
}

export interface ResolutionResult {
  readonly context: ResolutionContext;
  readonly documents: readonly ResolvedKnowledgeDocument[];
}
