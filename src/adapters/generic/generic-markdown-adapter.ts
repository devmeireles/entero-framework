import type { AntiPattern } from "../../knowledge/anti-pattern.js";
import type { KnowledgeDocument } from "../../core/knowledge-document.js";
import type { Glossary } from "../../knowledge/glossary.js";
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
import { formatWorkflowMarkdown, requireWorkflow } from "../core/workflow-formatting.js";
import { formatGlossaryMarkdown, requireGlossary } from "../core/glossary-formatting.js";
import {
  formatTechnologyProfileMarkdown,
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

function formatList(items: readonly string[]): string {
  if (items.length === 0) {
    return "_None._";
  }

  return items.map((item) => `- ${item}`).join("\n");
}

function formatMetadata(document: KnowledgeDocument): string {
  const lines = [
    `- ID: \`${document.id}\``,
    `- Version: ${document.version}`,
    `- Status: ${document.status}`,
  ];

  if (document.tags.length > 0) {
    lines.push(`- Tags: ${document.tags.join(", ")}`);
  }

  if (document.references.length > 0) {
    lines.push(
      `- References: ${document.references
        .map((reference) => `\`${reference.id}\` (${reference.relationship})`)
        .join(", ")}`,
    );
  }

  return lines.join("\n");
}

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
      requireWorkflow(document, "Generic Markdown");
      break;
    case "glossary":
      requireGlossary(document, "Generic Markdown");
      break;
    case "technology-profile":
      requireTechnologyProfile(document, "Generic Markdown");
      break;
    default:
      throw new Error(`Generic adapter does not support document kind "${document.kind}".`);
  }

  return document as SupportedKnowledgeDocument;
}

function formatDocument(document: SupportedKnowledgeDocument): string {
  switch (document.kind) {
    case "principle":
      return [
        `### ${document.title}`,
        "",
        formatMetadata(document),
        "",
        "**Statement**",
        "",
        document.statement,
        "",
        "**Description**",
        "",
        document.description,
        "",
        "**Rationale**",
        "",
        document.rationale,
        "",
        "**Implications**",
        "",
        formatList(document.implications),
      ].join("\n");
    case "rule":
      return [
        `### ${document.title}`,
        "",
        formatMetadata(document),
        "",
        `**Classification:** \`${document.classification}\``,
        "",
        `**Scope:** ${document.scope.join(", ")}`,
        "",
        "**Description**",
        "",
        document.description,
        "",
        "**Rationale**",
        "",
        document.rationale,
      ].join("\n");
    case "specification":
      return [
        `### ${document.title}`,
        "",
        formatMetadata(document),
        "",
        "**Objective**",
        "",
        document.objective,
        "",
        "**Requirements**",
        "",
        formatList(document.requirements),
        "",
        "**Acceptance Criteria**",
        "",
        formatList(document.acceptanceCriteria),
      ].join("\n");
    case "pattern":
      return [
        `### ${document.title}`,
        "",
        formatMetadata(document),
        "",
        "**Intent**",
        "",
        document.intent,
        "",
        "**Context**",
        "",
        document.context,
        "",
        "**Problem**",
        "",
        document.problem,
        "",
        "**Solution**",
        "",
        document.solution,
        "",
        "**Consequences**",
        "",
        formatList(document.consequences),
        "",
        "**Implementation Guidance**",
        "",
        formatList(document.implementationGuidance),
      ].join("\n");
    case "anti-pattern":
      return [
        `### ${document.title}`,
        "",
        formatMetadata(document),
        "",
        "**Description**",
        "",
        document.description,
        "",
        "**Symptoms**",
        "",
        formatList(document.symptoms),
        "",
        "**Causes**",
        "",
        formatList(document.causes),
        "",
        "**Consequences**",
        "",
        formatList(document.consequences),
        "",
        "**Recommended Alternatives**",
        "",
        formatList(document.recommendedAlternatives),
      ].join("\n");
    case "workflow":
      return formatWorkflowMarkdown(document);
    case "glossary":
      return formatGlossaryMarkdown(document);
    case "technology-profile":
      return formatTechnologyProfileMarkdown(document);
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

function formatDocumentGroup(documents: readonly SupportedKnowledgeDocument[]): string[] {
  const lines: string[] = [];

  for (const section of sections) {
    const sectionDocuments = documents.filter((document) => document.kind === section.kind);
    if (sectionDocuments.length === 0) {
      continue;
    }

    lines.push(`## ${section.title}`, "");
    for (const document of sectionDocuments) {
      lines.push(formatDocument(document), "");
    }
  }

  return lines;
}

export class GenericMarkdownAdapter implements GeneratorAdapter {
  public readonly id = "generic";

  public generate(resolution: ResolutionResult): readonly GeneratedArtifact[] {
    const documents = resolution.documents.map(({ document }) => narrowDocument(document));
    const bundles = groupKnowledgeDocuments(documents);
    const indexPath = "knowledge.md";
    const bundleDirectory = "knowledge";
    const indexLines = [
      "# Entero Architecture Guidance",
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
      "Read the relevant knowledge files before planning or changing the project.",
      "These files contain the selected guidance grouped by responsibility.",
      "",
      "## Knowledge Files",
      "",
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
          ...formatDocumentGroup(bundleDocuments),
        ];

        return {
          relativePath: getBundleRelativePath(bundle, bundleDirectory),
          content: `${bundleLines.join("\n").trimEnd()}\n`,
        };
      }),
    ];
  }
}
