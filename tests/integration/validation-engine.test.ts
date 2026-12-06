import { describe, expect, it } from "vitest";

import type {
  ProjectManifest,
} from "../../src/manifest/project-manifest.js";

import {
  InMemoryKnowledgeRegistry,
} from "../../src/registry/knowledge-registry.js";

import type {
  RegisteredKnowledgeDocument,
} from "../../src/registry/contracts/registered-document.js";

import type {
  ResolutionContext,
} from "../../src/resolver/contracts/resolution-context.js";

import {
  KnowledgeResolver,
} from "../../src/resolver/knowledge-resolver.js";

import {
  ValidationEngine,
} from "../../src/validator/validation-engine.js";

import type {
  ValidationContext,
} from "../../src/validator/contracts/validation-context.js";

import type {
  KnowledgeDocument,
} from "../../src/core/knowledge-document.js";

function createDocument(
  id: string,
  references: KnowledgeDocument["references"] = [],
): RegisteredKnowledgeDocument {
  const document: KnowledgeDocument = {
    id,
    kind: "rule",
    title: id,
    version: "1.0.0",
    status: "active",
    references,
    applicability: {},
    tags: [],
  };

  return {
    document,
    sourcePath: `${id}.yaml`,
  };
}

function createManifest(): ProjectManifest {
  return {
    manifestVersion: 1,
    project: {
      name: "validation-fixture",
    },
    architecture: "modular-monolith",
    profiles: ["typescript/node"],
    projectLifecycle: "greenfield",
  };
}

function createContext(): ValidationContext {
  const manifest = createManifest();

  const resolutionContext: ResolutionContext = {
    architecture: manifest.architecture,
    profiles: manifest.profiles,
    projectLifecycle: manifest.projectLifecycle,
  };

  const registry = new InMemoryKnowledgeRegistry([
    createDocument("rule.domain.first"),
  ]);

  const resolver = new KnowledgeResolver(registry);

  return {
    manifest,
    resolution: resolver.resolve(resolutionContext),
  };
}

describe("Validation Engine integration", () => {
  it("should validate a consistent project context", async () => {
    const engine = new ValidationEngine();
    const report = await engine.validate(createContext());

    expect(report.passed).toBe(true);
    expect(report.summary.errors).toBe(0);
    expect(report.results).toHaveLength(2);
  });

  it("should detect manifest and resolution mismatches", async () => {
    const context = createContext();

    const inconsistentContext: ValidationContext = {
      ...context,
      resolution: {
        ...context.resolution,
        context: {
          ...context.resolution.context,
          architecture: "microservices",
        },
      },
    };

    const engine = new ValidationEngine();
    const report = await engine.validate(inconsistentContext);

    expect(report.passed).toBe(false);
    expect(report.issues).toContainEqual(
      expect.objectContaining({
        code: "manifest.architecture-mismatch",
        severity: "error",
      }),
    );
  });

  it("should detect dependencies missing from the resolution result", async () => {
    const dependencyId = "rule.domain.missing";

    const context = createContext();

    const document = createDocument(
      "rule.domain.dependent",
      [
        {
          id: dependencyId,
          relationship: "depends-on",
        },
      ],
    );

    const inconsistentContext: ValidationContext = {
      ...context,
      resolution: {
        ...context.resolution,
        documents: [
          {
            ...document,
            reasons: [
              {
                type: "applicability",
                matchedDimensions: [],
              },
            ],
          },
        ],
      },
    };

    const engine = new ValidationEngine();
    const report = await engine.validate(inconsistentContext);

    expect(report.passed).toBe(false);
    expect(report.issues).toContainEqual(
      expect.objectContaining({
        code: "knowledge.missing-dependency",
        documentId: "rule.domain.dependent",
      }),
    );
  });
});
