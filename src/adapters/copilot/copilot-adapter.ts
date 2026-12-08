import type { ResolutionResult } from "../../resolver/contracts/resolution-result.js";
import type { GeneratedArtifact } from "../../generator/contracts/generated-artifact.js";
import type { GeneratorAdapter } from "../../generator/contracts/generator-adapter.js";
import { formatProviderMarkdown } from "../core/provider-markdown-adapter.js";

export class CopilotAdapter implements GeneratorAdapter {
  public readonly id = "copilot";

  public generate(resolution: ResolutionResult): readonly GeneratedArtifact[] {
    return [
      formatProviderMarkdown(
        "Copilot",
        "GitHub Copilot Instructions",
        ".github/copilot-instructions.md",
        resolution,
      ),
    ];
  }
}
