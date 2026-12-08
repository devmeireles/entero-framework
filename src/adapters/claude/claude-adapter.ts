import type { ResolutionResult } from "../../resolver/contracts/resolution-result.js";
import type { GeneratedArtifact } from "../../generator/contracts/generated-artifact.js";
import type { GeneratorAdapter } from "../../generator/contracts/generator-adapter.js";
import { formatProviderMarkdown } from "../core/provider-markdown-adapter.js";

export class ClaudeAdapter implements GeneratorAdapter {
  public readonly id = "claude";

  public generate(resolution: ResolutionResult): readonly GeneratedArtifact[] {
    return [formatProviderMarkdown("Claude", "Claude Code Instructions", "CLAUDE.md", resolution)];
  }
}
