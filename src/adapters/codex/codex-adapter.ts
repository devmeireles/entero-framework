import type { ResolutionResult } from "../../resolver/contracts/resolution-result.js";
import type { GeneratedArtifact } from "../../generator/contracts/generated-artifact.js";
import type { GeneratorAdapter } from "../../generator/contracts/generator-adapter.js";
import { formatProviderMarkdown } from "../core/provider-markdown-adapter.js";

export class CodexAdapter implements GeneratorAdapter {
  public readonly id = "codex";

  public generate(resolution: ResolutionResult): readonly GeneratedArtifact[] {
    return [formatProviderMarkdown("Codex", "Codex Instructions", "AGENTS.md", resolution)];
  }
}
