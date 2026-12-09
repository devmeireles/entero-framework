import type { AntiPattern } from "../../knowledge/anti-pattern.js";
import type { Glossary } from "../../knowledge/glossary.js";
import type { KnowledgeDocument } from "../../core/knowledge-document.js";
import type { Pattern } from "../../knowledge/pattern.js";
import type { Principle } from "../../knowledge/principle.js";
import type { Rule } from "../../knowledge/rule.js";
import type { Specification } from "../../knowledge/specification.js";
import type { TechnologyProfile } from "../../knowledge/technology-profile.js";
import type { Workflow } from "../../knowledge/workflow.js";
import type { ResolutionResult } from "../../resolver/contracts/resolution-result.js";
import type { GeneratedArtifact } from "../../generator/contracts/generated-artifact.js";
import type { GeneratorAdapter } from "../../generator/contracts/generator-adapter.js";
import {
  getBundleIndexLinks,
  getBundleRelativePath,
  groupKnowledgeDocuments,
} from "../core/knowledge-bundles.js";
import {
  formatWorkflowInstructionDetails,
  formatWorkflowInstructionSummary,
  requireWorkflow,
} from "../core/workflow-formatting.js";
import {
  formatGlossaryInstructionDetails,
  formatGlossaryInstructionSummary,
  requireGlossary,
} from "../core/glossary-formatting.js";
import {
  formatTechnologyProfileInstructionDetails,
  formatTechnologyProfileInstructionSummary,
  requireTechnologyProfile,
} from "../core/technology-profile-formatting.js";

type SupportedKnowledgeDocument =
  | Principle
  | Rule
  | Specification
  | Pattern
  | AntiPattern
  | Workflow
  | Glossary
  | TechnologyProfile;

function requireString(document: KnowledgeDocument, field: string): string {
  if (!(field in document) || typeof document[field as keyof KnowledgeDocument] !== "string") {
    throw new Error(`Document "${document.id}" has an invalid or missing "${field}" field.`);
  }

  return document[field as keyof KnowledgeDocument] as string;
}

function requireStringArray(document: KnowledgeDocument, field: string): readonly string[] {
  const value = field in document ? document[field as keyof KnowledgeDocument] : undefined;

  if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
    throw new Error(`Document "${document.id}" has an invalid or missing "${field}" field.`);
  }

  return value;
}

function narrowDocument(document: KnowledgeDocument): SupportedKnowledgeDocument {
  switch (document.kind) {
    case "principle":
      requireString(document, "statement");
      requireString(document, "description");
      requireString(document, "rationale");
      requireStringArray(document, "implications");
      break;
    case "rule":
      requireString(document, "classification");
      requireStringArray(document, "scope");
      requireString(document, "description");
      requireString(document, "rationale");
      break;
    case "specification":
      requireString(document, "objective");
      requireStringArray(document, "requirements");
      requireStringArray(document, "acceptanceCriteria");
      break;
    case "pattern":
      requireString(document, "intent");
      requireString(document, "context");
      requireString(document, "problem");
      requireString(document, "solution");
      requireStringArray(document, "consequences");
      requireStringArray(document, "implementationGuidance");
      break;
    case "anti-pattern":
      requireString(document, "description");
      requireStringArray(document, "symptoms");
      requireStringArray(document, "causes");
      requireStringArray(document, "consequences");
      requireStringArray(document, "recommendedAlternatives");
      break;
    case "workflow":
      requireWorkflow(document, "AGENTS.md");
      break;
    case "glossary":
      requireGlossary(document, "AGENTS.md");
      break;
    case "technology-profile":
      requireTechnologyProfile(document, "AGENTS.md");
      break;
    default:
      throw new Error(`AGENTS.md adapter does not support document kind "${document.kind}".`);
  }

  return document as SupportedKnowledgeDocument;
}

function formatDocument(document: SupportedKnowledgeDocument): string {
  switch (document.kind) {
    case "principle":
      return `- **${document.title}:** ${document.statement}`;
    case "rule":
      return `- **${document.classification} - ${document.title}:** ${document.description}`;
    case "specification":
      return `- **${document.title}:** ${document.objective}`;
    case "pattern":
      return `- **${document.title}:** ${document.intent}`;
    case "anti-pattern":
      return `- **Avoid ${document.title}:** ${document.description}`;
    case "workflow":
      return formatWorkflowInstructionSummary(document);
    case "glossary":
      return formatGlossaryInstructionSummary(document);
    case "technology-profile":
      return formatTechnologyProfileInstructionSummary(document);
  }
}

function formatDetails(document: SupportedKnowledgeDocument): readonly string[] {
  switch (document.kind) {
    case "principle":
      return [
        `  - Rationale: ${document.rationale}`,
        ...document.implications.map((item) => `  - Implication: ${item}`),
      ];
    case "rule":
      return [`  - Scope: ${document.scope.join(", ")}`, `  - Rationale: ${document.rationale}`];
    case "specification":
      return [
        ...document.requirements.map((item) => `  - Requirement: ${item}`),
        ...document.acceptanceCriteria.map((item) => `  - Acceptance: ${item}`),
      ];
    case "pattern":
      return [
        `  - Problem: ${document.problem}`,
        `  - Solution: ${document.solution}`,
        ...document.implementationGuidance.map((item) => `  - Guidance: ${item}`),
      ];
    case "anti-pattern":
      return [
        ...document.symptoms.map((item) => `  - Symptom: ${item}`),
        ...document.recommendedAlternatives.map((item) => `  - Alternative: ${item}`),
      ];
    case "workflow":
      return formatWorkflowInstructionDetails(document);
    case "glossary":
      return formatGlossaryInstructionDetails(document);
    case "technology-profile":
      return formatTechnologyProfileInstructionDetails(document);
  }
}

const sections = [
  { kind: "principle", title: "Principles" },
  { kind: "rule", title: "Rules" },
  { kind: "specification", title: "Specifications" },
  { kind: "pattern", title: "Patterns" },
  { kind: "anti-pattern", title: "Anti-patterns" },
  { kind: "glossary", title: "Glossary" },
  { kind: "technology-profile", title: "Technology Profiles" },
  { kind: "workflow", title: "Workflows" },
] as const;

function formatBundle(documents: readonly SupportedKnowledgeDocument[]): string[] {
  const lines: string[] = [];

  for (const section of sections) {
    const sectionDocuments = documents.filter((document) => document.kind === section.kind);
    if (sectionDocuments.length === 0) {
      continue;
    }

    lines.push(`## ${section.title}`, "");
    for (const document of sectionDocuments) {
      lines.push(formatDocument(document), ...formatDetails(document), "");
    }
  }

  return lines;
}

export class AgentsMdAdapter implements GeneratorAdapter {
  public readonly id = "agents-md";

  public generate(resolution: ResolutionResult): readonly GeneratedArtifact[] {
    const documents = resolution.documents.map(({ document }) => narrowDocument(document));
    const bundles = groupKnowledgeDocuments(documents);
    const indexPath = "AGENTS.md";
    const bundleDirectory = ".entero/generated/knowledge";
    const indexLines = [
      "# AGENTS.md",
      "",
      "## Project Context",
      "",
      `- Architecture: \`${resolution.context.architecture}\``,
      `- Profiles: ${
        resolution.context.profiles.length > 0
          ? resolution.context.profiles.map((profile) => `\`${profile}\``).join(", ")
          : "None"
      }`,
      `- Lifecycle: \`${resolution.context.projectLifecycle}\``,
      ...(resolution.context.projectDescription
        ? [`- Project description: ${JSON.stringify(resolution.context.projectDescription)}`]
        : []),
      "",
      "## Entero knowledge files",
      "",
      "Read the knowledge files relevant to the task before planning or changing the project.",
      ...getBundleIndexLinks(indexPath, bundles, bundleDirectory),
    ];

    return [
      {
        relativePath: indexPath,
        content: `${indexLines.join("\n").trimEnd()}\n`,
      },
      ...bundles.map((bundle) => {
        const bundleDocuments = bundle.documents.map((document) => narrowDocument(document));
        const bundleLines = [
          `# ${bundle.title}`,
          "",
          bundle.description,
          "",
          ...formatBundle(bundleDocuments),
        ];

        return {
          relativePath: getBundleRelativePath(bundle, bundleDirectory),
          content: `${bundleLines.join("\n").trimEnd()}\n`,
        };
      }),
    ];
  }
}
