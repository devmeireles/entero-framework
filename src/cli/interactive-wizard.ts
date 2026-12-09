import { confirm, input, select } from "@inquirer/prompts";

import { ARCHITECTURE_CATALOG } from "../core/architecture-catalog.js";
import type { ProjectLifecycle } from "../resolver/contracts/resolution-context.js";
import { discoverProject } from "./project-discovery.js";
import {
  generateProjectWithOptions,
  GENERATE_ADAPTER_OPTIONS,
  type GenerateAdapter,
} from "./project-generator.js";
import { initializeProjectWithOptions } from "./project-initializer.js";
import { loadKnowledgeRegistry } from "./knowledge-registry.js";
import { validateProject } from "./project-validator.js";
import { getSupportedTechnologyProfiles } from "./technology-profile-support.js";

interface WizardChoice<T> {
  readonly value: T;
  readonly name: string;
  readonly description?: string;
}

type AgentChoice = GenerateAdapter | "skip";

function choose<T>(
  message: string,
  choices: readonly WizardChoice<T>[],
  defaultValue: T,
): Promise<T> {
  return select<T>({
    message,
    choices: choices.map(({ value, name, description }) => ({
      value,
      name,
      ...(description === undefined ? {} : { description }),
    })),
    default: defaultValue,
  });
}

function showDiscovery(discovery: Awaited<ReturnType<typeof discoverProject>>): void {
  console.log(`\nProject folder: ${discovery.projectName}`);
  console.log("Local inspection (top-level filenames and package metadata only):");
  console.log(`  Technologies: ${discovery.detectedTechnologies.join(", ") || "none detected"}`);
  console.log(
    `  Infrastructure: ${discovery.detectedInfrastructure.join(", ") || "none detected"}`,
  );
  console.log(
    `  Supported profile recommendation: ${discovery.recommendedProfile ?? "none for detected technology"}`,
  );
  console.log("Infrastructure detections are informational; no infrastructure profiles exist yet.");
  console.log("Inspection stays local; project files and metadata are not sent to an AI service.");
  console.log("Agent choices create instruction files; Entero does not connect to an AI agent.");
}

function getAgentChoices(
  existingInstructions: readonly string[],
): readonly WizardChoice<AgentChoice>[] {
  const hasExistingKnowledgeBundles = existingInstructions.some((path) =>
    path.startsWith(".entero/generated/knowledge/"),
  );
  const availableOutputs = GENERATE_ADAPTER_OPTIONS.filter(
    ({ outputPath }) => !hasExistingKnowledgeBundles && !existingInstructions.includes(outputPath),
  );

  return [
    ...availableOutputs.map(({ adapter, label, outputPath }) => ({
      value: adapter,
      name: label,
      description: `Writes ${outputPath}`,
    })),
    {
      value: "skip",
      name: "Skip generation",
      description: "Initialize Entero without writing agent instructions",
    },
  ];
}

async function chooseAgentOutput(existingInstructions: readonly string[]): Promise<AgentChoice> {
  if (existingInstructions.length > 0) {
    console.log(
      `Existing instruction files will not be overwritten: ${existingInstructions.join(", ")}`,
    );
  }

  const choices = getAgentChoices(existingInstructions);
  const defaultValue = choices.find(({ value }) => value === "agents-md")?.value ?? "skip";
  return choose("Which agent instructions should Entero create?", choices, defaultValue);
}

async function runForInitializedProject(
  workingDirectory: string,
  existingInstructions: readonly string[],
): Promise<number> {
  console.log("This project already has an Entero manifest. The wizard will not replace it.");
  const action = await choose(
    "What would you like to do?",
    [
      { value: "validate", name: "Validate the current Entero configuration" },
      { value: "generate", name: "Generate agent instructions from the current configuration" },
      { value: "exit", name: "Exit without changes" },
    ],
    "validate",
  );

  if (action === "exit") {
    return 0;
  }
  if (action === "validate") {
    return (await validateProject(workingDirectory)) ? 0 : 1;
  }

  const adapter = await chooseAgentOutput(existingInstructions);
  if (adapter === "skip") {
    return 0;
  }

  await generateProjectWithOptions({ adapter, output: undefined }, workingDirectory);
  return 0;
}

function isPromptCancelled(error: unknown): boolean {
  return error instanceof Error && error.name === "ExitPromptError";
}

export async function runInteractiveWizard(workingDirectory: string): Promise<number> {
  try {
    console.log("\nWelcome to Entero. Let’s set up architecture guidance for this project.");
    const registry = await loadKnowledgeRegistry();
    const supportedProfiles = getSupportedTechnologyProfiles(registry);
    const discovery = await discoverProject(workingDirectory, supportedProfiles);
    showDiscovery(discovery);

    if (discovery.enteroInitialized) {
      return await runForInitializedProject(workingDirectory, discovery.existingInstructions);
    }

    console.log(
      "Architecture is a deliberate choice; Entero will show supported options rather than guess from files.",
    );
    const projectName = (
      await input({
        message: "Project name",
        default: discovery.projectName,
        validate: (value) => value.trim().length > 0 || "Project name is required.",
      })
    ).trim();
    const description = (
      await input({
        message: "In one sentence, what does this project do? (optional)",
        default: "",
      })
    ).trim();
    const architecture = await choose(
      "Choose an architecture",
      ARCHITECTURE_CATALOG.map(({ id, title, summary }) => ({
        value: id,
        name: title,
        description: summary,
      })),
      "modular-monolith",
    );
    const profile = await choose(
      "Choose a technology profile",
      [
        {
          value: "none",
          name: "No technology profile",
          description: "Continue without technology-specific guidance",
        },
        ...supportedProfiles.map(({ id, title }) => ({
          value: id,
          name: `${title} (${id})`,
        })),
      ],
      discovery.recommendedProfile ?? "none",
    );
    const lifecycleDefault: ProjectLifecycle = discovery.existingCodebase
      ? "brownfield"
      : "greenfield";
    const lifecycle = await choose(
      "Is this a new or existing codebase?",
      [
        {
          value: "greenfield" as const,
          name: "New project",
          description: "Starting implementation from a clean slate",
        },
        {
          value: "brownfield" as const,
          name: "Existing project",
          description: "Working with code that is already in place",
        },
      ],
      lifecycleDefault,
    );
    const agent = await chooseAgentOutput(discovery.existingInstructions);

    console.log("\nReview your choices:");
    console.log(`  Project: ${projectName}`);
    console.log(`  Description: ${description || "none"}`);
    console.log(`  Architecture: ${architecture}`);
    console.log(`  Profile: ${profile}`);
    console.log(`  Lifecycle: ${lifecycle}`);
    console.log(`  Agent output: ${agent}`);

    const proceed = await confirm({
      message: "Create this configuration?",
      default: true,
    });
    if (!proceed) {
      console.log("No files were changed.");
      return 0;
    }

    await initializeProjectWithOptions(
      {
        name: projectName,
        ...(description.length > 0 ? { description } : {}),
        architecture,
        profiles: profile === "none" ? [] : [profile],
        lifecycle,
      },
      workingDirectory,
    );
    if (agent !== "skip") {
      await generateProjectWithOptions({ adapter: agent, output: undefined }, workingDirectory);
    }

    return 0;
  } catch (error: unknown) {
    if (isPromptCancelled(error)) {
      console.log("\nSetup cancelled. No files were changed.");
      return 0;
    }

    throw error;
  }
}
