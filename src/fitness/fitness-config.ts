import { lstat, readFile, realpath } from "node:fs/promises";
import { extname, isAbsolute, relative, resolve, sep } from "node:path";

import { parse } from "yaml";

export interface ModuleDefinition {
  readonly name: string;
  readonly root: string;
  readonly publicApi: string;
  readonly absoluteRoot: string;
  readonly absolutePublicApi: string;
}

export type FitnessFunctionId =
  "module-boundaries" | "data-ownership" | "service-contract-compatibility" | "runtime-indicators";

interface FitnessFunctionMetadata {
  readonly id: FitnessFunctionId;
  readonly constraint: string;
  readonly scope: string;
  readonly passCriteria: string;
  readonly owner: string;
  readonly cadence: string;
  readonly evidence: string;
}

export type FitnessFunctionDefinition =
  | (FitnessFunctionMetadata & {
      readonly mode: "automated";
      readonly implementation: "module-boundaries";
    })
  | (FitnessFunctionMetadata & {
      readonly mode: "manual";
      readonly manualReason: string;
    });

export interface FitnessConfiguration {
  readonly version: 1;
  readonly modules: readonly ModuleDefinition[];
  readonly fitnessFunctions: readonly FitnessFunctionDefinition[];
}

export const SOURCE_EXTENSIONS = new Set([".ts", ".tsx", ".mts", ".cts"]);
export const FITNESS_CONFIG_PATH = ".entero/fitness-functions.yaml";

const FITNESS_FUNCTION_MODES: Readonly<Record<FitnessFunctionId, "automated" | "manual">> = {
  "module-boundaries": "automated",
  "data-ownership": "manual",
  "service-contract-compatibility": "manual",
  "runtime-indicators": "manual",
};
const REQUIRED_FITNESS_FUNCTIONS = [
  "module-boundaries",
  "data-ownership",
  "service-contract-compatibility",
  "runtime-indicators",
] as const satisfies readonly FitnessFunctionId[];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isFitnessFunctionId(value: unknown): value is FitnessFunctionId {
  return typeof value === "string" && Object.hasOwn(FITNESS_FUNCTION_MODES, value);
}

function isFitnessFunctionMode(value: unknown): value is "automated" | "manual" {
  return value === "automated" || value === "manual";
}

function isSafeRelativePath(value: string): boolean {
  if (value.length === 0 || value.includes("\\") || isAbsolute(value)) {
    return false;
  }

  const segments = value.split("/");
  return (
    segments.every((segment) => segment.length > 0 && segment !== "." && segment !== "..") &&
    segments.every((segment) => !segment.includes(":"))
  );
}

function getRecordKeys(value: Record<string, unknown>): readonly string[] {
  return Object.keys(value);
}

export function isWithinDirectory(filePath: string, directory: string): boolean {
  const pathFromDirectory = relative(directory, filePath);
  return (
    pathFromDirectory.length === 0 ||
    (pathFromDirectory !== ".." &&
      !pathFromDirectory.startsWith(`..${sep}`) &&
      !isAbsolute(pathFromDirectory))
  );
}

export async function loadFitnessConfiguration(
  workingDirectory: string,
): Promise<FitnessConfiguration> {
  const configPath = resolve(workingDirectory, FITNESS_CONFIG_PATH);
  let content: string;

  try {
    content = await readFile(configPath, "utf8");
  } catch (error: unknown) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Could not read ${FITNESS_CONFIG_PATH}: ${detail}. Define modules, their publicApi paths, and required fitness-function declarations before running "entero check".`,
      { cause: error },
    );
  }

  let candidate: unknown;
  try {
    candidate = parse(content);
  } catch (error: unknown) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not parse ${FITNESS_CONFIG_PATH}: ${detail}`, { cause: error });
  }

  if (
    !isRecord(candidate) ||
    getRecordKeys(candidate).some(
      (key) => key !== "version" && key !== "modules" && key !== "fitnessFunctions",
    ) ||
    candidate.version !== 1 ||
    !Array.isArray(candidate.modules) ||
    candidate.modules.length < 2 ||
    !Array.isArray(candidate.fitnessFunctions)
  ) {
    throw new Error(
      `${FITNESS_CONFIG_PATH} requires "version: 1", at least two modules, and a fitnessFunctions list.`,
    );
  }

  const fitnessFunctionIds = new Set<FitnessFunctionId>();
  const fitnessFunctions: FitnessFunctionDefinition[] = [];
  for (const [index, item] of candidate.fitnessFunctions.entries()) {
    if (
      !isRecord(item) ||
      !isFitnessFunctionId(item.id) ||
      !isFitnessFunctionMode(item.mode) ||
      !isNonEmptyString(item.constraint) ||
      !isNonEmptyString(item.scope) ||
      !isNonEmptyString(item.passCriteria) ||
      !isNonEmptyString(item.owner) ||
      !isNonEmptyString(item.cadence) ||
      !isNonEmptyString(item.evidence)
    ) {
      throw new Error(
        `${FITNESS_CONFIG_PATH} fitnessFunctions[${index}] requires an id, mode, constraint, scope, passCriteria, owner, cadence, and evidence.`,
      );
    }

    const id = item.id;
    const expectedMode = FITNESS_FUNCTION_MODES[id];
    const commonKeys = [
      "id",
      "mode",
      "constraint",
      "scope",
      "passCriteria",
      "owner",
      "cadence",
      "evidence",
    ];
    if (fitnessFunctionIds.has(id) || item.mode !== expectedMode) {
      throw new Error(
        `${FITNESS_CONFIG_PATH} fitnessFunctions[${index}] has a duplicate id or unsupported mode.`,
      );
    }

    fitnessFunctionIds.add(id);
    const commonDefinition = {
      id,
      constraint: item.constraint,
      scope: item.scope,
      passCriteria: item.passCriteria,
      owner: item.owner,
      cadence: item.cadence,
      evidence: item.evidence,
    };

    if (item.mode === "automated") {
      if (
        item.implementation !== "module-boundaries" ||
        getRecordKeys(item).some((key) => !commonKeys.includes(key) && key !== "implementation")
      ) {
        throw new Error(
          `${FITNESS_CONFIG_PATH} fitnessFunctions[${index}] must use the supported "module-boundaries" implementation.`,
        );
      }

      fitnessFunctions.push({
        ...commonDefinition,
        mode: "automated",
        implementation: "module-boundaries",
      });
      continue;
    }

    if (
      !isNonEmptyString(item.manualReason) ||
      getRecordKeys(item).some((key) => !commonKeys.includes(key) && key !== "manualReason")
    ) {
      throw new Error(
        `${FITNESS_CONFIG_PATH} fitnessFunctions[${index}] manual checks require a manualReason.`,
      );
    }

    fitnessFunctions.push({
      ...commonDefinition,
      mode: "manual",
      manualReason: item.manualReason,
    });
  }

  const missingFitnessFunctions = REQUIRED_FITNESS_FUNCTIONS.filter(
    (id) => !fitnessFunctionIds.has(id),
  );
  if (missingFitnessFunctions.length > 0) {
    throw new Error(
      `${FITNESS_CONFIG_PATH} must declare fitness functions: ${missingFitnessFunctions.join(", ")}.`,
    );
  }

  const names = new Set<string>();
  const roots = new Set<string>();
  const modules: ModuleDefinition[] = [];

  for (const [index, item] of candidate.modules.entries()) {
    if (
      !isRecord(item) ||
      getRecordKeys(item).some((key) => !["name", "root", "publicApi"].includes(key)) ||
      typeof item.name !== "string" ||
      !/^[a-z][a-z0-9-]*$/.test(item.name) ||
      typeof item.root !== "string" ||
      typeof item.publicApi !== "string" ||
      !isSafeRelativePath(item.root) ||
      !isSafeRelativePath(item.publicApi)
    ) {
      throw new Error(
        `${FITNESS_CONFIG_PATH} modules[${index}] requires a valid name, relative root, and relative publicApi path.`,
      );
    }

    const absoluteRoot = resolve(workingDirectory, item.root);
    const absolutePublicApi = resolve(workingDirectory, item.publicApi);
    const publicApiFromRoot = relative(absoluteRoot, absolutePublicApi);

    if (
      names.has(item.name) ||
      roots.has(absoluteRoot) ||
      publicApiFromRoot.length === 0 ||
      publicApiFromRoot === ".." ||
      publicApiFromRoot.startsWith(`..${sep}`) ||
      !SOURCE_EXTENSIONS.has(extname(absolutePublicApi))
    ) {
      throw new Error(
        `${FITNESS_CONFIG_PATH} modules[${index}] has a duplicate name/root or a publicApi outside its source root.`,
      );
    }

    names.add(item.name);
    roots.add(absoluteRoot);
    modules.push({
      name: item.name,
      root: item.root,
      publicApi: item.publicApi,
      absoluteRoot,
      absolutePublicApi,
    });
  }

  const projectRoot = await realpath(workingDirectory);
  const resolvedModules: ModuleDefinition[] = [];
  for (const module of modules) {
    try {
      const rootStats = await lstat(module.absoluteRoot);
      const publicApiStats = await lstat(module.absolutePublicApi);
      if (!rootStats.isDirectory() || rootStats.isSymbolicLink()) {
        throw new Error(`Module "${module.name}" root must be a non-symlink directory.`);
      }
      if (!publicApiStats.isFile() || publicApiStats.isSymbolicLink()) {
        throw new Error(`Module "${module.name}" publicApi must be a non-symlink source file.`);
      }
    } catch (error: unknown) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new Error(
        `Invalid source paths for module "${module.name}" in ${FITNESS_CONFIG_PATH}: ${detail}`,
        { cause: error },
      );
    }

    const realRoot = await realpath(module.absoluteRoot);
    const realPublicApi = await realpath(module.absolutePublicApi);
    if (
      !isWithinDirectory(realRoot, projectRoot) ||
      !isWithinDirectory(realPublicApi, realRoot) ||
      extname(realPublicApi) !== extname(module.absolutePublicApi)
    ) {
      throw new Error(
        `Module "${module.name}" paths must resolve inside the project, with publicApi inside its source root.`,
      );
    }

    resolvedModules.push({
      ...module,
      absoluteRoot: realRoot,
      absolutePublicApi: realPublicApi,
    });
  }

  for (const module of resolvedModules) {
    for (const other of resolvedModules) {
      if (module === other) {
        continue;
      }

      const rootRelation = relative(module.absoluteRoot, other.absoluteRoot);
      if (
        rootRelation.length === 0 ||
        (!isAbsolute(rootRelation) && rootRelation !== ".." && !rootRelation.startsWith(`..${sep}`))
      ) {
        throw new Error(
          `${FITNESS_CONFIG_PATH} module roots must not overlap: "${module.name}" and "${other.name}".`,
        );
      }
    }
  }

  return {
    version: 1,
    modules: resolvedModules,
    fitnessFunctions,
  };
}
