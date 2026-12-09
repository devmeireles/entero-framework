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
  const automatedChecks = configuration.fitnessFunctions.filter(({ mode }) => mode === "automated");
  const manualChecks = configuration.fitnessFunctions.filter((check) => check.mode === "manual");

  console.log("\nEntero fitness checks:");
  for (const check of automatedChecks) {
    console.log(`  AUTOMATED ${check.id}: ${check.constraint}`);
    console.log(`    Scope: ${check.scope}`);
    console.log(`    Pass: ${check.passCriteria}`);
    console.log(
      `    Owner: ${check.owner}; cadence: ${check.cadence}; evidence: ${check.evidence}`,
    );
  }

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
    console.log(`  PASS ${configuration.modules.length} configured module(s) use public APIs.`);
  }

  if (dependencyCycles.length > 0) {
    failureCount += dependencyCycles.length;
    for (const cycle of dependencyCycles) {
      console.log(
        `  FAIL MODULE_DEPENDENCY_CYCLE ${cycle.modules.join(" -> ")}: module dependencies must be acyclic.`,
      );
    }
  } else {
    console.log(
      `  PASS dependency graph is acyclic across ${configuration.modules.length} module(s).`,
    );
  }

  for (const check of manualChecks) {
    console.log(`  MANUAL NOT RUN ${check.id}: ${check.constraint}`);
    console.log(`    Scope: ${check.scope}`);
    console.log(`    Pass: ${check.passCriteria}`);
    console.log(
      `    Owner: ${check.owner}; cadence: ${check.cadence}; evidence: ${check.evidence}`,
    );
    console.log(`    Reason: ${check.manualReason}`);
  }

  if (failureCount > 0) {
    console.log(
      `\nResult: FAILED (${failureCount} automated violation(s)); ` +
        `${manualChecks.length} manual check(s) not run.`,
    );
    return false;
  }

  console.log(
    `\nResult: AUTOMATED CHECKS PASSED (${automatedChecks.length}); ` +
      `MANUAL CHECKS NOT RUN (${manualChecks.length}).`,
  );
  return true;
}
