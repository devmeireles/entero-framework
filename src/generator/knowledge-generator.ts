
import type { ResolutionResult } from "../resolver/contracts/resolution-result.js";
import type { GeneratedArtifact } from "./contracts/generated-artifact.js";
import type { GeneratorAdapter } from "./contracts/generator-adapter.js";

export class KnowledgeGenerator {
  public constructor(private readonly adapter: GeneratorAdapter) {}

  public generate(resolution: ResolutionResult): readonly GeneratedArtifact[] {
    const artifacts = this.adapter.generate(resolution);

    const paths = artifacts.map((artifact) => artifact.relativePath);

    if (new Set(paths).size !== paths.length) {
      throw new Error(
        `Adapter "${this.adapter.id}" generated duplicate artifact paths.`,
      );
    }

    return artifacts;
  }
}
