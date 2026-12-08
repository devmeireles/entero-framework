import { mkdir, writeFile } from "node:fs/promises";
import { basename, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { stringify } from "yaml";

import type { ProjectLifecycle } from "../resolver/contracts/resolution-context.js";
import { KnowledgeResolver } from "../resolver/knowledge-resolver.js";
import { buildKnowledgeRegistry } from "../registry/knowledge-registry-builder.js";
import { createRuleDocumentLoader } from "../registry/rule-document-loader.js";
import { createPrincipleDocumentLoader } from "../registry/principle-document-loader.js";
import { createSpecificationDocumentLoader } from "../registry/specification-document-loader.js";
import { createPatternDocumentLoader } from "../registry/pattern-document-loader.js";
import { createAntiPatternDocumentLoader } from "../registry/anti-pattern-document-loader.js";
import { loadProjectManifest } from "../manifest/project-manifest-loader.js";
import { ValidationEngine } from "../validator/validation-engine.js";
import { ArtifactWriter } from "../generator/artifact-writer.js";
import { KnowledgeGenerator } from "../generator/knowledge-generator.js";
import { GenericMarkdownAdapter } from "../adapters/generic/generic-markdown-adapter.js";
import { AgentsMdAdapter } from "../adapters/agents-md/agents-md-adapter.js";
import { CodexAdapter } from "../adapters/codex/codex-adapter.js";
import { CopilotAdapter } from "../adapters/copilot/copilot-adapter.js";
import { ClaudeAdapter } from "../adapters/claude/claude-adapter.js";

const FRAMEWORK_ROOT = fileURLToPath(new URL("../../", import.meta.url));

interface InitOptions {
  readonly name: string;
  readonly architecture: string;
  readonly profiles: readonly string[];
  readonly lifecycle: ProjectLifecycle;
}

function printHelp(): void {
  console.log(`
Entero Framework

Usage:
  entero <command> [options]

Commands:
  init       Initialize Entero in the current project
  validate   Validate project architecture
  generate   Generate architecture instructions
  help       Show this help message

Init options:
  --name <name>              Project name (defaults to current directory name)
  --architecture <name>      Architecture (defaults to modular-monolith)
  --profile <name>            Technology profile (repeatable; defaults to none)
  --lifecycle <name>          greenfield or brownfield (defaults to greenfield)

Generate options:
  --adapter <name>            Adapter: generic, agents-md, codex, copilot, claude
  --output <path>             Output directory (defaults to .entero/generated)

General options:
  --help, -h                 Show this help message
  --version, -v              Show version

Examples:
  entero init --architecture modular-monolith --profile typescript/node
  entero init --lifecycle brownfield
  entero validate
  entero generate
`);
}

interface GenerateOptions {
  readonly adapter: "generic" | "agents-md" | "codex" | "copilot" | "claude";
  readonly output: string | undefined;
}

function parseGenerateOptions(args: readonly string[]): GenerateOptions {
  let adapter: "generic" | "agents-md" | "codex" | "copilot" | "claude" = "generic";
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

function readOption(args: readonly string[], index: number, option: string): string {
  const value = args[index + 1];

  if (value === undefined || value.startsWith("--")) {
    throw new Error(`Option "${option}" requires a value.`);
  }

  return value;
}

function parseInitOptions(args: readonly string[], workingDirectory: string): InitOptions {
  let name = basename(resolve(workingDirectory));
  let architecture = "modular-monolith";
  let lifecycle: ProjectLifecycle = "greenfield";
  const profiles: string[] = [];

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];

    if (argument === "--name") {
      name = readOption(args, index, argument);
      index += 1;
      continue;
    }

    if (argument === "--architecture") {
      architecture = readOption(args, index, argument);
      index += 1;
      continue;
    }

    if (argument === "--profile") {
      profiles.push(readOption(args, index, argument));
      index += 1;
      continue;
    }

    if (argument === "--lifecycle") {
      const value = readOption(args, index, argument);

      if (value !== "greenfield" && value !== "brownfield") {
        throw new Error(`Invalid lifecycle "${value}". Expected greenfield or brownfield.`);
      }

      lifecycle = value;
      index += 1;
      continue;
    }

    throw new Error(`Unknown init option: ${argument}`);
  }

  if (name.trim().length === 0) {
    throw new Error("Project name cannot be empty.");
  }

  if (!/^[a-z][a-z0-9-]*$/.test(architecture)) {
    throw new Error(
      `Invalid architecture "${architecture}". Use lowercase letters, numbers, and hyphens.`,
    );
  }

  for (const profile of profiles) {
    if (!/^[a-z][a-z0-9-]*(\/[a-z][a-z0-9-]*)+$/.test(profile)) {
      throw new Error(`Invalid profile "${profile}". Expected a path such as typescript/node.`);
    }
  }

  if (new Set(profiles).size !== profiles.length) {
    throw new Error("Duplicate profiles are not allowed.");
  }

  return {
    name,
    architecture,
    profiles,
    lifecycle,
  };
}

export async function initializeProject(
  args: readonly string[],
  workingDirectory: string = process.cwd(),
): Promise<void> {
  const options = parseInitOptions(args, workingDirectory);
  const enteroDirectory = resolve(workingDirectory, ".entero");
  const manifestPath = resolve(enteroDirectory, "manifest.yaml");

  await mkdir(resolve(enteroDirectory, "decisions"), {
    recursive: true,
  });

  const manifest = {
    manifestVersion: 1,
    project: {
      name: options.name,
    },
    architecture: options.architecture,
    profiles: options.profiles,
    projectLifecycle: options.lifecycle,
  };

  try {
    await writeFile(manifestPath, stringify(manifest), {
      encoding: "utf8",
      flag: "wx",
    });
  } catch (error: unknown) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "EEXIST") {
      throw new Error(`Project Manifest already exists at "${manifestPath}". It was not modified.`);
    }

    throw error;
  }

  console.log(`Entero initialized in "${workingDirectory}".`);
  console.log(`Project Manifest: ${manifestPath}`);
  console.log("Review the Manifest before running entero validate.");
}

export async function validateProject(workingDirectory: string = process.cwd()): Promise<boolean> {
  const manifestPath = resolve(workingDirectory, ".entero", "manifest.yaml");

  const manifestSchemaPath = resolve(FRAMEWORK_ROOT, "schemas", "project-manifest.schema.json");

  const commonSchemaPath = resolve(FRAMEWORK_ROOT, "schemas", "knowledge-document.schema.json");

  const manifest = await loadProjectManifest(manifestPath, manifestSchemaPath);

  const knowledgeDirectory = resolve(FRAMEWORK_ROOT, "knowledge");

  const registry = await buildKnowledgeRegistry({
    knowledgeDirectory,
    loaders: [
      createRuleDocumentLoader({
        schemaPath: resolve(FRAMEWORK_ROOT, "schemas", "rule.schema.json"),
        commonSchemaPath,
      }),
      createPrincipleDocumentLoader({
        schemaPath: resolve(FRAMEWORK_ROOT, "schemas", "principle.schema.json"),
        commonSchemaPath,
      }),
      createSpecificationDocumentLoader({
        schemaPath: resolve(FRAMEWORK_ROOT, "schemas", "specification.schema.json"),
        commonSchemaPath,
      }),
      createPatternDocumentLoader({
        schemaPath: resolve(FRAMEWORK_ROOT, "schemas", "pattern.schema.json"),
        commonSchemaPath,
      }),
      createAntiPatternDocumentLoader({
        schemaPath: resolve(FRAMEWORK_ROOT, "schemas", "anti-pattern.schema.json"),
        commonSchemaPath,
      }),
    ],
  });

  const resolver = new KnowledgeResolver(registry);
  const resolution = resolver.resolve({
    architecture: manifest.architecture,
    profiles: manifest.profiles,
    projectLifecycle: manifest.projectLifecycle,
  });

  const engine = new ValidationEngine();
  const report = await engine.validate({
    manifest,
    resolution,
  });

  console.log(`\nEntero validation: ${report.passed ? "PASSED" : "FAILED"}`);
  console.log(`Documents resolved: ${resolution.documents.length}`);

  if (report.issues.length > 0) {
    for (const issue of report.issues) {
      const document = issue.documentId ? ` [${issue.documentId}]` : "";

      console.log(`  ${issue.severity.toUpperCase()} ${issue.code}${document}: ${issue.message}`);
    }
  } else {
    console.log("  No validation issues found.");
  }

  console.log(
    `\nSummary: ${report.summary.errors} error(s), ` +
      `${report.summary.warnings} warning(s), ` +
      `${report.summary.infos} info(s).`,
  );

  return report.passed;
}

export async function generateProject(
  args: readonly string[],
  workingDirectory: string = process.cwd(),
): Promise<readonly string[]> {
  const options = parseGenerateOptions(args);
  const manifestPath = resolve(workingDirectory, ".entero", "manifest.yaml");
  const manifestSchemaPath = resolve(FRAMEWORK_ROOT, "schemas", "project-manifest.schema.json");
  const commonSchemaPath = resolve(FRAMEWORK_ROOT, "schemas", "knowledge-document.schema.json");

  const manifest = await loadProjectManifest(manifestPath, manifestSchemaPath);
  const knowledgeDirectory = resolve(FRAMEWORK_ROOT, "knowledge");
  const registry = await buildKnowledgeRegistry({
    knowledgeDirectory,
    loaders: [
      createRuleDocumentLoader({
        schemaPath: resolve(FRAMEWORK_ROOT, "schemas", "rule.schema.json"),
        commonSchemaPath,
      }),
      createPrincipleDocumentLoader({
        schemaPath: resolve(FRAMEWORK_ROOT, "schemas", "principle.schema.json"),
        commonSchemaPath,
      }),
      createSpecificationDocumentLoader({
        schemaPath: resolve(FRAMEWORK_ROOT, "schemas", "specification.schema.json"),
        commonSchemaPath,
      }),
      createPatternDocumentLoader({
        schemaPath: resolve(FRAMEWORK_ROOT, "schemas", "pattern.schema.json"),
        commonSchemaPath,
      }),
      createAntiPatternDocumentLoader({
        schemaPath: resolve(FRAMEWORK_ROOT, "schemas", "anti-pattern.schema.json"),
        commonSchemaPath,
      }),
    ],
  });
  const resolver = new KnowledgeResolver(registry);
  const resolution = resolver.resolve({
    architecture: manifest.architecture,
    profiles: manifest.profiles,
    projectLifecycle: manifest.projectLifecycle,
  });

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

  const generator = new KnowledgeGenerator(adapter);
  const artifacts = generator.generate(resolution);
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

export async function runCli(
  args: readonly string[],
  workingDirectory: string = process.cwd(),
): Promise<number> {
  const [command, ...commandArgs] = args;

  try {
    if (command === undefined || command === "help" || command === "--help" || command === "-h") {
      printHelp();
      return 0;
    }

    if (command === "--version" || command === "-v") {
      console.log("Entero Framework v0.1.0");
      return 0;
    }

    if (command === "init") {
      await initializeProject(commandArgs, workingDirectory);
      return 0;
    }

    if (command === "validate") {
      if (commandArgs.length > 0) {
        throw new Error(`Unknown validate option: ${commandArgs[0]}`);
      }

      const passed = await validateProject(workingDirectory);
      return passed ? 0 : 1;
    }

    if (command === "generate") {
      await generateProject(commandArgs, workingDirectory);
      return 0;
    }

    throw new Error(`Unknown command: ${command}`);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);

    console.error(`Entero: ${message}`);
    return 1;
  }
}
