import { posix } from "node:path";

import type { KnowledgeDocument } from "../../core/knowledge-document.js";

export interface KnowledgeBundle {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly documents: readonly KnowledgeDocument[];
}

interface BundleDefinition {
  readonly id: string;
  readonly title: string;
  readonly description: string;
}

const BUNDLE_DEFINITIONS: readonly BundleDefinition[] = [
  {
    id: "domain-modeling",
    title: "Domain Modeling",
    description: "DDD principles, domain rules, patterns, specifications, and anti-patterns.",
  },
  {
    id: "architecture-boundaries",
    title: "Architecture Boundaries",
    description:
      "Clean Architecture, selected architecture boundaries, and conformance requirements.",
  },
  {
    id: "testing",
    title: "Testing",
    description: "Testing principles, strategy, and lifecycle-specific test workflows.",
  },
  {
    id: "workflows",
    title: "Architecture Workflows",
    description: "Architecture discovery and conformance procedures.",
  },
  {
    id: "technology",
    title: "Technology Profile",
    description: "Technology-specific conventions and commands selected for this project.",
  },
  {
    id: "glossary",
    title: "Glossary",
    description: "Shared terms used by the selected architecture guidance.",
  },
];

function getBundleId(document: KnowledgeDocument): string {
  if (document.kind === "glossary") {
    return "glossary";
  }
  if (document.kind === "technology-profile") {
    return "technology";
  }
  if (document.kind === "workflow" && document.id.startsWith("workflow.testing.")) {
    return "testing";
  }
  if (document.kind === "workflow") {
    return "workflows";
  }
  if (document.id.includes(".testing.")) {
    return "testing";
  }
  if (document.id.includes(".ddd.")) {
    return "domain-modeling";
  }

  return "architecture-boundaries";
}

export function groupKnowledgeDocuments(
  documents: readonly KnowledgeDocument[],
): readonly KnowledgeBundle[] {
  const grouped = new Map(
    BUNDLE_DEFINITIONS.map((definition) => [
      definition.id,
      { ...definition, documents: [] as KnowledgeDocument[] },
    ]),
  );

  for (const document of documents) {
    const bundle = grouped.get(getBundleId(document));
    if (bundle === undefined) {
      throw new Error(`No generated knowledge bundle is defined for "${document.id}".`);
    }
    bundle.documents.push(document);
  }

  return [...grouped.values()].filter(
    ({ documents: groupedDocuments }) => groupedDocuments.length > 0,
  );
}

export function getBundleRelativePath(bundle: KnowledgeBundle, directory: string): string {
  return posix.join(directory, `${bundle.id}.md`);
}

export function getBundleIndexLinks(
  indexPath: string,
  bundles: readonly KnowledgeBundle[],
  bundleDirectory: string,
): readonly string[] {
  return bundles.map((bundle) => {
    const bundlePath = getBundleRelativePath(bundle, bundleDirectory);
    const linkPath = posix.relative(posix.dirname(indexPath), bundlePath);
    return `- [${bundle.title}](${linkPath}) — ${bundle.description}`;
  });
}
