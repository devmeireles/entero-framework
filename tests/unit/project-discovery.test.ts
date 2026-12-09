import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { discoverProject } from "../../src/cli/project-discovery.js";

const temporaryDirectories: string[] = [];

async function createTemporaryDirectory(): Promise<string> {
  const directory = await mkdtemp(resolve(tmpdir(), "entero-discovery-"));
  temporaryDirectories.push(directory);
  return directory;
}

afterEach(async () => {
  await Promise.all(
    temporaryDirectories.splice(0).map((directory) =>
      rm(directory, {
        recursive: true,
        force: true,
      }),
    ),
  );
});

describe("project discovery", () => {
  it("recommends only registered profiles from local project metadata", async () => {
    const directory = await createTemporaryDirectory();
    await writeFile(
      resolve(directory, "package.json"),
      JSON.stringify({ devDependencies: { typescript: "^5.8.0" } }),
    );
    await writeFile(resolve(directory, "tsconfig.json"), "{}");
    await writeFile(resolve(directory, "compose.yaml"), "services: {}");
    await writeFile(resolve(directory, "Dockerfile"), "FROM node");

    const discovery = await discoverProject(directory, [
      { id: "typescript/node", title: "TypeScript and Node.js" },
    ]);

    expect(discovery.detectedTechnologies).toEqual(["Node.js", "TypeScript"]);
    expect(discovery.detectedInfrastructure).toEqual(["Docker", "Docker Compose"]);
    expect(discovery.recommendedProfile).toBe("typescript/node");
    expect(discovery.existingCodebase).toBe(true);
  });

  it("does not recommend a profile that is not registered", async () => {
    const directory = await createTemporaryDirectory();
    await writeFile(resolve(directory, "package.json"), JSON.stringify({}));
    await writeFile(resolve(directory, "tsconfig.json"), "{}");

    const discovery = await discoverProject(directory, []);

    expect(discovery.detectedTechnologies).toEqual(["Node.js", "TypeScript"]);
    expect(discovery.recommendedProfile).toBeUndefined();
  });

  it("reports existing generated knowledge bundles as protected instruction files", async () => {
    const directory = await createTemporaryDirectory();
    const bundleDirectory = resolve(directory, ".entero", "generated", "knowledge");
    await mkdir(bundleDirectory, { recursive: true });
    await writeFile(resolve(bundleDirectory, "testing.md"), "# Testing");

    const discovery = await discoverProject(directory, []);

    expect(discovery.existingInstructions).toContain(".entero/generated/knowledge/testing.md");
  });

  it("reports malformed package metadata rather than silently skipping detection", async () => {
    const directory = await createTemporaryDirectory();
    await writeFile(resolve(directory, "package.json"), "{");

    await expect(discoverProject(directory, [])).rejects.toThrow("Could not inspect package.json");
  });
});
