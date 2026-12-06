import { readFile } from "node:fs/promises";

import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import {
  ProjectManifestValidationError,
} from "../../src/manifest/project-manifest-error.js";

import {
  validateProjectManifest,
} from "../../src/manifest/project-manifest-validator.js";

const schemaPath = resolve(
  process.cwd(),
  "schemas/project-manifest.schema.json",
);

async function loadSchema(): Promise<object> {
  const content = await readFile(schemaPath, "utf8");

  return JSON.parse(content) as object;
}

describe("Project Manifest validator", () => {
  it("should accept a valid manifest", async () => {
    const schema = await loadSchema();

    const manifest = {
      manifestVersion: 1,
      project: {
        name: "my-application",
      },
      architecture: "modular-monolith",
      profiles: ["typescript/node"],
      projectLifecycle: "greenfield",
    };

    const result = validateProjectManifest(manifest, schema);

    expect(result).toEqual(manifest);
  });

  it("should reject an invalid manifest", async () => {
    const schema = await loadSchema();

    const manifest = {
      manifestVersion: 2,
      project: {
        name: "my-application",
        unknownProperty: true,
      },
      architecture: "modular-monolith",
      profiles: ["typescript/node"],
      projectLifecycle: "invalid",
    };

    expect(() =>
      validateProjectManifest(manifest, schema),
    ).toThrow(ProjectManifestValidationError);
  });

  it("should reject duplicate profiles", async () => {
    const schema = await loadSchema();

    const manifest = {
      manifestVersion: 1,
      project: {
        name: "my-application",
      },
      architecture: "modular-monolith",
      profiles: [
        "typescript/node",
        "typescript/node",
      ],
      projectLifecycle: "greenfield",
    };

    expect(() =>
      validateProjectManifest(manifest, schema),
    ).toThrow(ProjectManifestValidationError);
  });

  it("should reject unknown root properties", async () => {
    const schema = await loadSchema();

    const manifest = {
      manifestVersion: 1,
      project: {
        name: "my-application",
      },
      architecture: "modular-monolith",
      profiles: [],
      projectLifecycle: "greenfield",
      unknownProperty: true,
    };

    expect(() =>
      validateProjectManifest(manifest, schema),
    ).toThrow(ProjectManifestValidationError);
  });
});
