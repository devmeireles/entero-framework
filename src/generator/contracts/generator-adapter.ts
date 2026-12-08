
import type { ResolutionResult } from "../../resolver/contracts/resolution-result.js";
import type { GeneratedArtifact } from "./generated-artifact.js";

export interface GeneratorAdapter {
  readonly id: string;

  generate(resolution: ResolutionResult): readonly GeneratedArtifact[];
}
