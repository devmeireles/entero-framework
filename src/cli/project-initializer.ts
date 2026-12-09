import { mkdir, writeFile } from "node:fs/promises";
import { basename, resolve } from "node:path";
import { stringify } from "yaml";

import type { ProjectLifecycle } from "../resolver/contracts/resolution-context.js";
import { assertSupportedArchitecture } from "./architecture-support.js";
import { loadKnowledgeRegistry } from "./knowledge-registry.js";
import { assertSupportedTechnologyProfiles } from "./technology-profile-support.js";

export interface InitOptions {
  readonly name: string;
  readonly description?: string;
  readonly architecture: string;
  readonly profiles: readonly string[];
  readonly lifecycle: ProjectLifecycle;
}

export interface InitCommandOptions {
  readonly name?: string;
  readonly description?: string;
  readonly architecture?: string;
  readonly profile?: readonly string[];
  readonly lifecycle?: string;
}

function normalizeInitOptions(options: InitOptions): InitOptions {
  if (options.name.trim().length === 0) {
    throw new Error("Project name cannot be empty.");
  }

  const description = options.description?.trim();
  if (!/^[a-z][a-z0-9-]*$/.test(options.architecture)) {
    throw new Error(
      `Invalid architecture "${options.architecture}". Use lowercase letters, numbers, and hyphens.`,
    );
  }

  for (const profile of options.profiles) {
    if (!/^[a-z][a-z0-9-]*(\/[a-z][a-z0-9-]*)+$/.test(profile)) {
      throw new Error(`Invalid profile "${profile}". Expected a path such as typescript/node.`);
    }
  }

  if (new Set(options.profiles).size !== options.profiles.length) {
    throw new Error("Duplicate profiles are not allowed.");
  }

  return {
    name: options.name,
    architecture: options.architecture,
    profiles: options.profiles,
    lifecycle: options.lifecycle,
    ...(description ? { description } : {}),
  };
}

function defaultInitOptions(workingDirectory: string): InitOptions {
  return {
    name: basename(resolve(workingDirectory)),
    architecture: "modular-monolith",
    profiles: [],
    lifecycle: "greenfield",
  };
}

export function resolveInitCommandOptions(
  options: InitCommandOptions,
  workingDirectory: string,
): InitOptions {
  const defaults = defaultInitOptions(workingDirectory);
  const lifecycle = options.lifecycle ?? defaults.lifecycle;

  if (lifecycle !== "greenfield" && lifecycle !== "brownfield") {
    throw new Error(`Invalid lifecycle "${lifecycle}". Expected greenfield or brownfield.`);
  }

  return normalizeInitOptions({
    name: options.name ?? defaults.name,
    ...(options.description === undefined ? {} : { description: options.description }),
    architecture: options.architecture ?? defaults.architecture,
    profiles: options.profile ?? defaults.profiles,
    lifecycle,
  });
}

function readOption(args: readonly string[], index: number, option: string): string {
  const value = args[index + 1];

  if (value === undefined || value.startsWith("--")) {
    throw new Error(`Option "${option}" requires a value.`);
  }

  return value;
}

export function parseInitOptions(args: readonly string[], workingDirectory: string): InitOptions {
  const options = defaultInitOptions(workingDirectory);
  let name = options.name;
  let description = "";
  let architecture = options.architecture;
  let lifecycle = options.lifecycle;
  const profiles: string[] = [];

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];

    if (argument === "--name") {
      name = readOption(args, index, argument);
      index += 1;
      continue;
    }

    if (argument === "--description") {
      description = readOption(args, index, argument);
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

  return normalizeInitOptions({
    name,
    architecture,
    profiles,
    lifecycle,
    ...(description.length > 0 ? { description } : {}),
  });
}

export async function initializeProjectWithOptions(
  rawOptions: InitOptions,
  workingDirectory: string,
): Promise<void> {
  const options = normalizeInitOptions(rawOptions);
  assertSupportedArchitecture(options.architecture);

  if (options.profiles.length > 0) {
    assertSupportedTechnologyProfiles(options.profiles, await loadKnowledgeRegistry());
  }

  const enteroDirectory = resolve(workingDirectory, ".entero");
  const manifestPath = resolve(enteroDirectory, "manifest.yaml");

  await mkdir(resolve(enteroDirectory, "decisions"), {
    recursive: true,
  });

  const manifest = {
    manifestVersion: 1,
    project: {
      name: options.name,
      ...(options.description ? { description: options.description } : {}),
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

export async function initializeProject(
  args: readonly string[],
  workingDirectory: string = process.cwd(),
): Promise<void> {
  await initializeProjectWithOptions(parseInitOptions(args, workingDirectory), workingDirectory);
}
