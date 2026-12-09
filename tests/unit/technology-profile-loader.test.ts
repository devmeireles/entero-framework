import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import {
  loadTechnologyProfile,
  type TechnologyProfileLoadError,
} from "../../src/knowledge/technology-profile-loader.js";

const projectRoot = process.cwd();

const options = {
  schemaPath: resolve(projectRoot, "schemas/technology-profile.schema.json"),
  commonSchemaPath: resolve(projectRoot, "schemas/knowledge-document.schema.json"),
};

describe("Technology profile loader", () => {
  it("loads the TypeScript and Node.js profile", async () => {
    const profile = await loadTechnologyProfile(
      resolve(projectRoot, "knowledge/technology-profiles/typescript/node.yaml"),
      options,
    );

    expect(profile.kind).toBe("technology-profile");
    expect(profile.profile).toBe("typescript/node");
    expect(profile.platform.runtimeVersion).toBe(">=22.0.0");
    expect(profile.commands.map(({ name }) => name)).toContain("typecheck");
  });

  it.each([
    ["typescript/next", "typescript/next.yaml"],
    ["typescript/express", "typescript/express.yaml"],
    ["typescript/trpc", "typescript/trpc.yaml"],
    ["database/postgresql", "database/postgresql.yaml"],
    ["typescript/prisma", "typescript/prisma.yaml"],
    ["typescript/drizzle", "typescript/drizzle.yaml"],
  ])("loads the %s profile", async (profileId, fileName) => {
    const profile = await loadTechnologyProfile(
      resolve(projectRoot, "knowledge/technology-profiles", fileName),
      options,
    );

    expect(profile.profile).toBe(profileId);
    expect(profile.status).toBe("active");
  });

  it("reports schema-invalid technology profiles", async () => {
    await expect(
      loadTechnologyProfile(
        resolve(projectRoot, "tests/fixtures/invalid-technology-profile.yaml"),
        options,
      ),
    ).rejects.toMatchObject({
      name: "TechnologyProfileLoadError",
      stage: "schema",
    } satisfies Partial<TechnologyProfileLoadError>);
  });

  it("reports missing technology profile files", async () => {
    await expect(
      loadTechnologyProfile("/non-existent/technology-profile.yaml", options),
    ).rejects.toMatchObject({
      name: "TechnologyProfileLoadError",
      stage: "read",
    } satisfies Partial<TechnologyProfileLoadError>);
  });
});
