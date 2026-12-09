import type { ProjectManifest } from "../manifest/project-manifest.js";
import { checkModuleBoundaries } from "../fitness/module-boundary-checker.js";
import { loadFitnessConfiguration } from "../fitness/fitness-config.js";
import { resolveProject } from "./project-context.js";

function assertSupportedProject(manifest: ProjectManifest): void {
  if (manifest.architecture !== "modular-monolith") {
    throw new Error(
      'The initial module-boundary fitness check supports architecture "modular-monolith" only.',
    );
  }
  if (!manifest.profiles.includes("typescript/node")) {
    throw new Error(
      'The module-boundary fitness check requires the "typescript/node" technology profile.',
    );
  }
}

export async function runFitnessFunctions(
  workingDirectory: string = process.cwd(),
): Promise<boolean> {
  const { manifest } = await resolveProject(workingDirectory);
  assertSupportedProject(manifest);
  const configuration = await loadFitnessConfiguration(workingDirectory);
  const { violations, dependencyCycles } = await checkModuleBoundaries(
    workingDirectory,
    configuration.modules,
  );

  console.log("\nEntero fitness checks:");
  console.log("  Module public API boundaries");
  console.log("  Module dependency cycles");

  let failureCount = 0;
  if (violations.length > 0) {
    failureCount += violations.length;
    for (const violation of violations) {
      console.log(
        `  FAIL MODULE_PRIVATE_IMPORT ${violation.importer}:${violation.line}: ` +
          `"${violation.targetModule}" must be imported through its public API; ` +
          `found "${violation.imported}".`,
      );
    }
  } else {
    console.log(
      `  PASS checked ${configuration.modules.length} module(s) for private cross-module imports.`,
    );
  }

  if (dependencyCycles.length > 0) {
    failureCount += dependencyCycles.length;
    for (const cycle of dependencyCycles) {
      console.log(
        `  FAIL MODULE_DEPENDENCY_CYCLE ${cycle.modules.join(" -> ")}: module dependencies must be acyclic.`,
      );
    }
  } else {
    console.log(`  PASS no dependency cycles across ${configuration.modules.length} module(s).`);
  }

  if (failureCount > 0) {
    console.log(`\nResult: FAILED (${failureCount} fitness violation(s)).`);
    return false;
  }

  console.log("\nResult: PASSED.");
  return true;
}
