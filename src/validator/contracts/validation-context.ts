import type {
  ProjectManifest,
} from "../../manifest/project-manifest.js";

import type {
  ResolutionResult,
} from "../../resolver/contracts/resolution-result.js";

export interface ValidationContext {
  readonly manifest: ProjectManifest;
  readonly resolution: ResolutionResult;
}
