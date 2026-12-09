import { Command, CommanderError, Option } from "commander";

import {
  initializeProjectWithOptions,
  resolveInitCommandOptions,
  type InitCommandOptions,
} from "./project-initializer.js";
import {
  generateProjectWithOptions,
  GENERATE_ADAPTERS,
  type GenerateCommandOptions,
  type GenerateOptions,
} from "./project-generator.js";
import { runInteractiveWizard } from "./interactive-wizard.js";
import { validateProject } from "./project-validator.js";
import { runFitnessFunctions } from "./fitness-functions.js";

export { initializeProject } from "./project-initializer.js";
export { generateProject } from "./project-generator.js";
export { validateProject } from "./project-validator.js";

class CommandValidationFailure extends Error {}

function resolveGenerateOptions(options: GenerateCommandOptions): GenerateOptions {
  const adapter = options.adapter ?? "generic";

  if (!GENERATE_ADAPTERS.includes(adapter)) {
    throw new Error(`Unknown generate adapter "${adapter}".`);
  }

  return {
    adapter,
    output: options.output,
  };
}

function createProgram(workingDirectory: string): Command {
  const program = new Command();
  const configureCommand = (command: Command): Command =>
    command.exitOverride().configureOutput({
      writeOut: (message) => console.log(message.trimEnd()),
      writeErr: () => undefined,
    });

  configureCommand(program)
    .name("entero")
    .description("Agent-first architecture guidance and validation")
    .version("0.1.0", "-v, --version", "Show version")
    .showHelpAfterError(false);

  const initCommand = configureCommand(
    program
      .command("init")
      .description("Initialize Entero in the current project")
      .option("--name <name>", "Project name")
      .option("--description <text>", "Brief description of the project")
      .option(
        "--architecture <name>",
        "Supported architecture: modular-monolith or microservices",
        "modular-monolith",
      )
      .option(
        "--profile <name>",
        "Registered technology profile (repeatable)",
        (value: string, previous: string[]) => [...previous, value],
        [],
      )
      .addOption(
        new Option("--lifecycle <name>", "Project lifecycle")
          .choices(["greenfield", "brownfield"])
          .default("greenfield"),
      ),
  );
  initCommand.action(async (options: InitCommandOptions) => {
    await initializeProjectWithOptions(
      resolveInitCommandOptions(options, workingDirectory),
      workingDirectory,
    );
  });

  const validateCommand = configureCommand(
    program.command("validate").description("Validate project architecture"),
  );
  validateCommand.action(async () => {
    const passed = await validateProject(workingDirectory);

    if (!passed) {
      throw new CommandValidationFailure();
    }
  });

  const checkCommand = configureCommand(
    program.command("check").description("Run configured architecture fitness checks"),
  );
  checkCommand.action(async () => {
    const passed = await runFitnessFunctions(workingDirectory);

    if (!passed) {
      throw new CommandValidationFailure();
    }
  });

  const generateCommand = configureCommand(
    program
      .command("generate")
      .description("Generate architecture instructions")
      .addOption(
        new Option("--adapter <name>", "Output adapter")
          .choices([...GENERATE_ADAPTERS])
          .default("generic"),
      )
      .option("--output <path>", "Output directory"),
  );
  generateCommand.action(async (options: GenerateCommandOptions) => {
    await generateProjectWithOptions(resolveGenerateOptions(options), workingDirectory);
  });

  return program;
}

export async function runCli(
  args: readonly string[],
  workingDirectory: string = process.cwd(),
): Promise<number> {
  const program = createProgram(workingDirectory);

  try {
    if (args.length === 0) {
      if (process.stdin.isTTY && process.stdout.isTTY) {
        return await runInteractiveWizard(workingDirectory);
      }

      program.outputHelp();
      return 0;
    }

    await program.parseAsync([...args], { from: "user" });
    return 0;
  } catch (error: unknown) {
    if (error instanceof CommandValidationFailure) {
      return 1;
    }

    if (error instanceof CommanderError) {
      if (error.code === "commander.helpDisplayed" || error.code === "commander.version") {
        return 0;
      }

      console.error(`Entero: ${error.message}`);
      return error.exitCode;
    }

    const message = error instanceof Error ? error.message : String(error);

    console.error(`Entero: ${message}`);
    return 1;
  }
}
