import { resolve } from "node:path";

import { AgentsMdAdapter } from "../adapters/agents-md/agents-md-adapter.js";
import { ClaudeAdapter } from "../adapters/claude/claude-adapter.js";
import { CodexAdapter } from "../adapters/codex/codex-adapter.js";
import { CopilotAdapter } from "../adapters/copilot/copilot-adapter.js";
import { GenericMarkdownAdapter } from "../adapters/generic/generic-markdown-adapter.js";
import { ArtifactWriter } from "../generator/artifact-writer.js";
import { KnowledgeGenerator } from "../generator/knowledge-generator.js";
import { ValidationEngine } from "../validator/validation-engine.js";
import { resolveProject } from "./project-context.js";

export const GENERATE_ADAPTER_OPTIONS = [
  {
    adapter: "agents-md",
    label: "AGENTS.md (works with many coding agents)",
    outputPath: "AGENTS.md",
  },
  { adapter: "copilot", label: "GitHub Copilot", outputPath: ".github/copilot-instructions.md" },
  { adapter: "claude", label: "Claude Code", outputPath: "CLAUDE.md" },
  { adapter: "codex", label: "Codex", outputPath: "AGENTS.md" },
  {
    adapter: "generic",
    label: "Generic Markdown knowledge file",
    outputPath: ".entero/generated/knowledge.md",
  },
] as const;

export type GenerateAdapter = (typeof GENERATE_ADAPTER_OPTIONS)[number]["adapter"];

export const GENERATE_ADAPTERS: readonly GenerateAdapter[] = GENERATE_ADAPTER_OPTIONS.map(
  ({ adapter }) => adapter,
);

export interface GenerateOptions {
  readonly adapter: GenerateAdapter;
  readonly output: string | undefined;
}

export interface GenerateCommandOptions {
  readonly adapter?: GenerateAdapter;
  readonly output?: string;
}

function readOption(args: readonly string[], index: number, option: string): string {
  const value = args[index + 1];

  if (value === undefined || value.startsWith("--")) {
    throw new Error(`Option "${option}" requires a value.`);
  }

  return value;
}

export function parseGenerateOptions(args: readonly string[]): GenerateOptions {
  let adapter: GenerateAdapter = "generic";
  let output: string | undefined;

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];

    if (argument === "--adapter") {
      const value = readOption(args, index, argument);
      if (
        value !== "generic" &&
        value !== "agents-md" &&
        value !== "codex" &&
        value !== "copilot" &&
        value !== "claude"
      ) {
        throw new Error(`Unknown generate adapter "${value}".`);
      }
      adapter = value;
      index += 1;
      continue;
    }

    if (argument === "--output") {
      output = readOption(args, index, argument);
      index += 1;
      continue;
    }

    throw new Error(`Unknown generate option: ${argument}`);
  }

  return { adapter, output };
}

export async function generateProjectWithOptions(
  options: GenerateOptions,
  workingDirectory: string,
): Promise<readonly string[]> {
  const { manifest, resolution } = await resolveProject(workingDirectory);
  const validation = await new ValidationEngine().validate({ manifest, resolution });

  if (!validation.passed) {
    const errors = validation.issues
      .filter((issue) => issue.severity === "error")
      .map((issue) => `${issue.code}: ${issue.message}`)
      .join("\n");

    throw new Error(`Generation blocked by validation errors.\n${errors}`);
  }

  console.log(
    `Entero validation: PASSED (${validation.summary.errors} error(s), ` +
      `${validation.summary.warnings} warning(s)).`,
  );
  console.log(`Documents resolved: ${resolution.documents.length}`);

  const adapter =
    options.adapter === "generic"
      ? new GenericMarkdownAdapter()
      : options.adapter === "agents-md"
        ? new AgentsMdAdapter()
        : options.adapter === "codex"
          ? new CodexAdapter()
          : options.adapter === "copilot"
            ? new CopilotAdapter()
            : new ClaudeAdapter();

  const artifacts = new KnowledgeGenerator(adapter).generate(resolution);
  const outputDirectory = resolve(
    workingDirectory,
    options.output ?? (options.adapter === "generic" ? ".entero/generated" : "."),
  );
  const writtenPaths = await new ArtifactWriter().write(outputDirectory, artifacts);

  console.log(`Entero generation: ${artifacts.length} artifact(s).`);
  for (const path of writtenPaths) {
    console.log(`  ${path}`);
  }

  return writtenPaths;
}

export async function generateProject(
  args: readonly string[],
  workingDirectory: string = process.cwd(),
): Promise<readonly string[]> {
  return generateProjectWithOptions(parseGenerateOptions(args), workingDirectory);
}
