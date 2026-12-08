import { ValidationEngine } from "../validator/validation-engine.js";
import { resolveProject } from "./project-context.js";

export async function validateProject(workingDirectory: string = process.cwd()): Promise<boolean> {
  const { manifest, resolution } = await resolveProject(workingDirectory);
  const report = await new ValidationEngine().validate({ manifest, resolution });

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
