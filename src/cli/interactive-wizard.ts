import { createInterface, type Interface } from "node:readline/promises";
import type { Readable, Writable } from "node:stream";

import { ARCHITECTURE_CATALOG } from "../core/architecture-catalog.js";
import type { ProjectLifecycle } from "../resolver/contracts/resolution-context.js";
import {
  generateProjectWithOptions,
  GENERATE_ADAPTER_OPTIONS,
  type GenerateAdapter,
} from "./project-generator.js";
import { discoverProject } from "./project-discovery.js";
import { initializeProjectWithOptions } from "./project-initializer.js";
import { loadKnowledgeRegistry } from "./knowledge-registry.js";
import { validateProject } from "./project-validator.js";
import { getSupportedTechnologyProfiles } from "./technology-profile-support.js";

interface PromptChoice<T> {
  readonly value: T;
  readonly label: string;
  readonly description?: string;
}

function askChoice<T>(
  prompt: Interface,
  output: Writable,
  title: string,
  choices: readonly PromptChoice<T>[],
  defaultValue: T,
): Promise<T> {
  const defaultIndex = choices.findIndex(({ value }) => value === defaultValue);
  if (defaultIndex === -1) {
    throw new Error(`The default choice for "${title}" is not available.`);
  }

  output.write(`\n${title}\n`);
  for (const [index, choice] of choices.entries()) {
    output.write(`  ${index + 1}. ${choice.label}`);
    if (choice.description) {
      output.write(` — ${choice.description}`);
    }
    if (index === defaultIndex) {
      output.write(" (default)");
    }
    output.write("\n");
  }

  return selectChoice(prompt, output, title, choices, defaultIndex);
}

async function selectChoice<T>(
  prompt: Interface,
  output: Writable,
  title: string,
  choices: readonly PromptChoice<T>[],
  defaultIndex: number,
): Promise<T> {
  while (true) {
    const answer = (
      await prompt.question(`Choose 1-${choices.length} [${defaultIndex + 1}]: `)
    ).trim();
    if (answer.length === 0) {
      const defaultChoice = choices[defaultIndex];
      if (defaultChoice === undefined) {
        throw new Error(`No default choice is available for "${title}".`);
      }
      return defaultChoice.value;
    }

    const selectedIndex = Number(answer) - 1;
    if (!Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex >= choices.length) {
      output.write(`Please enter a number from 1 to ${choices.length}.\n`);
      continue;
    }

    const selectedChoice = choices[selectedIndex];
    if (selectedChoice === undefined) {
      throw new Error(`Choice ${selectedIndex + 1} is not available for "${title}".`);
    }

    return selectedChoice.value;
  }
}

async function askText(prompt: Interface, title: string, defaultValue: string): Promise<string> {
  const answer = (await prompt.question(`${title} [${defaultValue}]: `)).trim();
  return answer.length === 0 ? defaultValue : answer;
}

async function askOptionalText(prompt: Interface, title: string): Promise<string | undefined> {
  const answer = (await prompt.question(`${title} (optional): `)).trim();
  return answer.length === 0 ? undefined : answer;
}

function showDiscovery(
  output: Writable,
  discovery: Awaited<ReturnType<typeof discoverProject>>,
): void {
  output.write(`\nProject folder: ${discovery.projectName}\n`);
  output.write("Local inspection (top-level filenames and package metadata only):\n");
  output.write(`  Technologies: ${discovery.detectedTechnologies.join(", ") || "none detected"}\n`);
  output.write(
    `  Infrastructure: ${discovery.detectedInfrastructure.join(", ") || "none detected"}\n`,
  );

  if (discovery.recommendedProfile) {
    output.write(`  Supported profile recommendation: ${discovery.recommendedProfile}\n`);
  } else {
    output.write("  Supported profile recommendation: none for the detected technology\n");
  }

  output.write(
    "Infrastructure detections are informational; Entero has no infrastructure profiles yet.\n",
  );
  output.write("Inspection stays local; no project files or metadata are sent to an AI service.\n");
  output.write("Agent choices create instruction files; Entero does not connect to an AI agent.\n");
}

function getAgentChoices(
  existingInstructions: readonly string[],
): readonly PromptChoice<GenerateAdapter | undefined>[] {
  const availableOutputs = GENERATE_ADAPTER_OPTIONS.filter(
    ({ outputPath }) => !existingInstructions.includes(outputPath),
  );
  return [
    ...availableOutputs.map(({ adapter, label, outputPath }) => ({
      value: adapter,
      label,
      description: `writes ${outputPath}`,
    })),
    {
      value: undefined,
      label: "Skip generation",
      description: "initialize Entero without writing agent instructions",
    },
  ];
}

async function chooseAgentOutput(
  prompt: Interface,
  output: Writable,
  existingInstructions: readonly string[],
): Promise<GenerateAdapter | undefined> {
  if (existingInstructions.length > 0) {
    output.write(
      `Existing instruction files will not be overwritten: ${existingInstructions.join(", ")}\n`,
    );
  }

  const choices = getAgentChoices(existingInstructions);
  const defaultValue =
    choices.find(({ value }) => value === "agents-md")?.value ?? choices[0]?.value ?? undefined;
  return askChoice(
    prompt,
    output,
    "Which agent instructions should Entero create?",
    choices,
    defaultValue,
  );
}

async function runForInitializedProject(
  prompt: Interface,
  output: Writable,
  workingDirectory: string,
  existingInstructions: readonly string[],
): Promise<number> {
  output.write("This project already has an Entero manifest. The wizard will not replace it.\n");
  const action = await askChoice(
    prompt,
    output,
    "What would you like to do?",
    [
      { value: "validate", label: "Validate the current Entero configuration" },
      { value: "generate", label: "Generate agent instructions from the current configuration" },
      { value: "exit", label: "Exit without changes" },
    ],
    "validate",
  );

  if (action === "exit") {
    return 0;
  }
  if (action === "validate") {
    return (await validateProject(workingDirectory)) ? 0 : 1;
  }

  const adapter = await chooseAgentOutput(prompt, output, existingInstructions);
  if (adapter === undefined) {
    return 0;
  }

  await generateProjectWithOptions({ adapter, output: undefined }, workingDirectory);
  return 0;
}

export async function runInteractiveWizard(
  workingDirectory: string,
  input: Readable = process.stdin,
  output: Writable = process.stdout,
): Promise<number> {
  const prompt = createInterface({ input, output });
  try {
    output.write("\nWelcome to Entero. Let’s set up architecture guidance for this project.\n");
    const registry = await loadKnowledgeRegistry();
    const supportedProfiles = getSupportedTechnologyProfiles(registry);
    const discovery = await discoverProject(workingDirectory, supportedProfiles);
    showDiscovery(output, discovery);

    if (discovery.enteroInitialized) {
      return await runForInitializedProject(
        prompt,
        output,
        workingDirectory,
        discovery.existingInstructions,
      );
    }

    output.write(
      "Architecture is a deliberate choice; Entero will show supported options rather than guess from files.\n",
    );
    const projectName = await askText(prompt, "Project name", discovery.projectName);
    const projectDescription = await askOptionalText(
      prompt,
      "In one sentence, what does this project do?",
    );
    const architecture = await askChoice(
      prompt,
      output,
      "Choose an architecture",
      ARCHITECTURE_CATALOG.map(({ id, title, summary }) => ({
        value: id,
        label: title,
        description: summary,
      })),
      "modular-monolith",
    );
    const profileChoices: PromptChoice<string | undefined>[] = [
      {
        value: undefined,
        label: "No technology profile",
        description: "continue without technology-specific guidance",
      },
      ...supportedProfiles.map(({ id, title }) => ({
        value: id,
        label: title,
        description: id,
      })),
    ];
    const profile = await askChoice(
      prompt,
      output,
      "Choose a technology profile",
      profileChoices,
      discovery.recommendedProfile,
    );
    const lifecycleDefault: ProjectLifecycle = discovery.existingCodebase
      ? "brownfield"
      : "greenfield";
    const projectLifecycle = await askChoice(
      prompt,
      output,
      "Is this a new or existing codebase?",
      [
        {
          value: "greenfield" as const,
          label: "New project",
          description: "starting implementation from a clean slate",
        },
        {
          value: "brownfield" as const,
          label: "Existing project",
          description: "working with code that is already in place",
        },
      ],
      lifecycleDefault,
    );
    const adapter = await chooseAgentOutput(prompt, output, discovery.existingInstructions);

    output.write("\nReview your choices:\n");
    output.write(`  Project: ${projectName}\n`);
    output.write(`  Description: ${projectDescription ?? "none"}\n`);
    output.write(`  Architecture: ${architecture}\n`);
    output.write(`  Profile: ${profile ?? "none"}\n`);
    output.write(`  Lifecycle: ${projectLifecycle}\n`);
    output.write(`  Agent output: ${adapter ?? "skip generation"}\n`);

    const proceed = await askChoice(
      prompt,
      output,
      "Create this configuration?",
      [
        { value: true, label: "Yes, initialize Entero" },
        { value: false, label: "No, exit without changes" },
      ],
      true,
    );
    if (!proceed) {
      output.write("No files were changed.\n");
      return 0;
    }

    await initializeProjectWithOptions(
      {
        name: projectName,
        ...(projectDescription ? { description: projectDescription } : {}),
        architecture,
        profiles: profile === undefined ? [] : [profile],
        lifecycle: projectLifecycle,
      },
      workingDirectory,
    );
    if (adapter !== undefined) {
      await generateProjectWithOptions({ adapter, output: undefined }, workingDirectory);
    }

    return 0;
  } finally {
    prompt.close();
  }
}
