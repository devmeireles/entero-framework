import { describe, expect, it } from "vitest";

import type {
  KnowledgeDocumentApplicability,
} from "../../src/core/knowledge-document.js";

import {
  matchApplicability,
} from "../../src/resolver/services/applicability-matcher.js";

import type {
  ResolutionContext,
} from "../../src/resolver/contracts/resolution-context.js";

const context: ResolutionContext = {
  architecture: "modular-monolith",
  profiles: ["typescript/node", "typescript/next"],
  projectLifecycle: "greenfield",
};

describe("Applicability matcher", () => {
  it("should match an unrestricted document", () => {
    const applicability: KnowledgeDocumentApplicability = {};

    expect(
      matchApplicability(applicability, context),
    ).toEqual({
      matchedDimensions: [],
    });
  });

  it("should match when all declared dimensions are compatible", () => {
    const applicability: KnowledgeDocumentApplicability = {
      architectures: ["modular-monolith"],
      profiles: ["typescript/node"],
      projectLifecycle: ["greenfield"],
    };

    expect(
      matchApplicability(applicability, context),
    ).toEqual({
      matchedDimensions: [
        "architecture",
        "profile",
        "projectLifecycle",
      ],
    });
  });

  it("should reject an incompatible architecture", () => {
    const applicability: KnowledgeDocumentApplicability = {
      architectures: ["microservices"],
    };

    expect(
      matchApplicability(applicability, context),
    ).toBeUndefined();
  });

  it("should reject when none of the required profiles match", () => {
    const applicability: KnowledgeDocumentApplicability = {
      profiles: ["dotnet/aspnet"],
    };

    expect(
      matchApplicability(applicability, context),
    ).toBeUndefined();
  });

  it("should reject an incompatible project lifecycle", () => {
    const applicability: KnowledgeDocumentApplicability = {
      projectLifecycle: ["brownfield"],
    };

    expect(
      matchApplicability(applicability, context),
    ).toBeUndefined();
  });

  it("should treat empty applicability arrays as unrestricted", () => {
    const applicability: KnowledgeDocumentApplicability = {
      architectures: [],
      profiles: [],
      projectLifecycle: [],
    };

    expect(
      matchApplicability(applicability, context),
    ).toEqual({
      matchedDimensions: [],
    });
  });
});
