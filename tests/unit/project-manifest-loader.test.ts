import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import {
  type ProjectManifestLoadError,
  ProjectManifestValidationError,
} from "../../src/manifest/project-manifest-error.js";

import {
  loadProjectManifest,
} from "../../src/manifest/project-manifest-loader.js";

const fixturesDirectory = resolve(
  process.cwd(),
  "tests/fixtures",
);

const schemaPath = resolve(
  process.cwd(),
  "schemas/project-manifest.schema.json",
);

describe("Project Manifest loader", () => {
  it("should load a valid manifest", async () => {
    const manifest = await loadProjectManifest(
      resolve(
        fixturesDirectory,
        "valid-project-manifest.yaml",
      ),
      schemaPath,
    );

    expect(manifest.manifestVersion).toBe(1);
    expect(manifest.project.name).toBe("my-application");
    expect(manifest.architecture).toBe("modular-monolith");
    expect(manifest.profiles).toEqual([
      "typescript/node",
      "typescript/next",
    ]);
    expect(manifest.projectLifecycle).toBe("greenfield");
  });

  it("should reject an invalid manifest", async () => {
    await expect(
      loadProjectManifest(
        resolve(
          fixturesDirectory,
          "invalid-project-manifest.yaml",
        ),
        schemaPath,
      ),
    ).rejects.toThrow(ProjectManifestValidationError);
  });

  it("should report a missing manifest file", async () => {
    await expect(
      loadProjectManifest(
        resolve(fixturesDirectory, "missing.yaml"),
        schemaPath,
      ),
    ).rejects.toMatchObject({
      name: "ProjectManifestLoadError",
      stage: "read",
    } satisfies Partial<ProjectManifestLoadError>);
  });
});
