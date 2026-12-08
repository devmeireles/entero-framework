import type { KnowledgeDocument } from "../../core/knowledge-document.js";
import type { Workflow, WorkflowPhase } from "../../knowledge/workflow.js";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isWorkflowPhase(value: unknown): value is WorkflowPhase {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    typeof value.objective === "string" &&
    isStringArray(value.activities) &&
    isStringArray(value.completionCriteria)
  );
}

export function requireWorkflow(document: KnowledgeDocument, adapterId: string): Workflow {
  const candidate: unknown = document;

  if (
    !isRecord(candidate) ||
    typeof candidate.objective !== "string" ||
    typeof candidate.trigger !== "string" ||
    !isStringArray(candidate.completionCriteria) ||
    !Array.isArray(candidate.phases) ||
    !candidate.phases.every(isWorkflowPhase)
  ) {
    throw new Error(
      `${adapterId} adapter received workflow "${document.id}" with invalid or missing workflow fields.`,
    );
  }

  return document as Workflow;
}

export function formatWorkflowMarkdown(workflow: Workflow): string {
  const lines = [
    `### ${workflow.title}`,
    "",
    `- ID: \`${workflow.id}\``,
    `- Version: ${workflow.version}`,
    `- Status: ${workflow.status}`,
    "",
    "**Objective**",
    "",
    workflow.objective,
    "",
    "**Trigger**",
    "",
    workflow.trigger,
  ];

  if (workflow.tags.length > 0) {
    lines.push("", `**Tags:** ${workflow.tags.join(", ")}`);
  }

  if (workflow.references.length > 0) {
    lines.push(
      "",
      `**References:** ${workflow.references
        .map((reference) => `\`${reference.id}\` (${reference.relationship})`)
        .join(", ")}`,
    );
  }

  for (const [index, phase] of workflow.phases.entries()) {
    lines.push(
      "",
      `#### ${index + 1}. ${phase.title}`,
      "",
      phase.objective,
      "",
      "**Activities**",
      "",
    );
    lines.push(...phase.activities.map((activity) => `- ${activity}`));
    lines.push("", "**Completion criteria**", "");
    lines.push(...phase.completionCriteria.map((criterion) => `- ${criterion}`));
  }

  lines.push("", "**Workflow completion criteria**", "");
  lines.push(...workflow.completionCriteria.map((criterion) => `- ${criterion}`));

  return lines.join("\n");
}

export function formatWorkflowInstructionSummary(workflow: Workflow): string {
  return `- **${workflow.title}:** ${workflow.objective}`;
}

export function formatWorkflowInstructionDetails(workflow: Workflow): readonly string[] {
  return [
    `  - Trigger: ${workflow.trigger}`,
    ...workflow.phases.flatMap((phase, index) => [
      `  - Phase ${index + 1}: ${phase.title} — ${phase.objective}`,
      ...phase.activities.map((activity) => `    - ${activity}`),
      ...phase.completionCriteria.map((criterion) => `    - Complete when: ${criterion}`),
    ]),
    ...workflow.completionCriteria.map((criterion) => `  - Workflow complete when: ${criterion}`),
  ];
}
