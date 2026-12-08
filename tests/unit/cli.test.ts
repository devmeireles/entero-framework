import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";

import { parse } from "yaml";
import { afterEach, describe, expect, it, vi } from "vitest";

import { initializeProject, runCli } from "../../src/cli/cli.js";

const temporaryDirectories: string[] = [];

async function createTemporaryDirectory(): Promise<string> {
  const directory = await mkdtemp(resolve(tmpdir(), "entero-cli-"));
  temporaryDirectories.push(directory);
  return directory;
}

afterEach(async () => {
  vi.restoreAllMocks();

  await Promise.all(
    temporaryDirectories.splice(0).map((directory) =>
      rm(directory, {
        recursive: true,
        force: true,
      }),
    ),
  );
});

describe("Entero CLI initialization", () => {
  it("creates a valid default Project Manifest", async () => {
    const directory = await createTemporaryDirectory();

    await initializeProject([], directory);

    const manifestPath = resolve(directory, ".entero", "manifest.yaml");
    const manifestContent = await readFile(manifestPath, "utf8");
    const manifest: unknown = parse(manifestContent);

    expect(manifest).toEqual({
      manifestVersion: 1,
      project: {
        name: directory.split("/").at(-1),
      },
      architecture: "modular-monolith",
      profiles: [],
      projectLifecycle: "greenfield",
    });
  });

  it("accepts explicit initialization options", async () => {
    const directory = await createTemporaryDirectory();

    await initializeProject(
      [
        "--name",
        "billing-service",
        "--architecture",
        "modular-monolith",
        "--profile",
        "typescript/node",
        "--profile",
        "typescript/next",
        "--lifecycle",
        "brownfield",
      ],
      directory,
    );

    const manifestContent = await readFile(resolve(directory, ".entero", "manifest.yaml"), "utf8");

    expect(parse(manifestContent)).toMatchObject({
      project: {
        name: "billing-service",
      },
      profiles: ["typescript/node", "typescript/next"],
      projectLifecycle: "brownfield",
    });
  });

  it("does not overwrite an existing Manifest", async () => {
    const directory = await createTemporaryDirectory();

    await initializeProject([], directory);

    await expect(initializeProject(["--name", "replacement"], directory)).rejects.toThrow(
      "already exists",
    );

    const manifestContent = await readFile(resolve(directory, ".entero", "manifest.yaml"), "utf8");

    expect(parse(manifestContent)).toMatchObject({
      project: {
        name: directory.split("/").at(-1),
      },
    });
  });

  it("rejects invalid profile values", async () => {
    const directory = await createTemporaryDirectory();

    await expect(initializeProject(["--profile", "TypeScript"], directory)).rejects.toThrow(
      'Invalid profile "TypeScript"',
    );
  });

  it("rejects duplicate profiles", async () => {
    const directory = await createTemporaryDirectory();

    await expect(
      initializeProject(
        ["--profile", "typescript/node", "--profile", "typescript/node"],
        directory,
      ),
    ).rejects.toThrow("Duplicate profiles");
  });
});

describe("Entero CLI command dispatch", () => {
  it("shows help when no command is provided", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);

    await expect(runCli([])).resolves.toBe(0);
    expect(log).toHaveBeenCalled();
  });

  it("returns a non-zero exit code for an unknown command", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

    await expect(runCli(["unknown-command"])).resolves.toBe(1);
    expect(error).toHaveBeenCalled();
  });

  it("generates the default generic artifact", async () => {
    const directory = await createTemporaryDirectory();
    await initializeProject([], directory);

    await expect(runCli(["generate"], directory)).resolves.toBe(0);

    const generatedPath = resolve(directory, ".entero", "generated", "knowledge.md");
    await expect(readFile(generatedPath, "utf8")).resolves.toContain(
      "Entero Architecture Knowledge",
    );
  });

  it("generates AGENTS.md at the project root", async () => {
    const directory = await createTemporaryDirectory();
    await initializeProject([], directory);

    await expect(runCli(["generate", "--adapter", "agents-md"], directory)).resolves.toBe(0);

    await expect(readFile(resolve(directory, "AGENTS.md"), "utf8")).resolves.toContain(
      "# AGENTS.md",
    );
  });

  it.each([
    ["codex", "AGENTS.md"],
    ["copilot", ".github/copilot-instructions.md"],
    ["claude", "CLAUDE.md"],
  ])("generates %s instructions", async (adapter, relativePath) => {
    const directory = await createTemporaryDirectory();
    await initializeProject([], directory);

    await expect(runCli(["generate", "--adapter", adapter], directory)).resolves.toBe(0);

    const content = await readFile(resolve(directory, relativePath), "utf8");
    expect(content).toContain("Project Context");
  });

  it("returns a non-zero exit code when generate cannot use the current project", async () => {
    const directory = await createTemporaryDirectory();
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

    await expect(runCli(["generate"], directory)).resolves.toBe(1);
    expect(error).toHaveBeenCalled();
  });

  it("does not overwrite an existing generated artifact", async () => {
    const directory = await createTemporaryDirectory();
    await initializeProject([], directory);

    await expect(runCli(["generate"], directory)).resolves.toBe(0);
    await expect(runCli(["generate"], directory)).resolves.toBe(1);
  });

  it("blocks generation when the Project Manifest is invalid", async () => {
    const directory = await createTemporaryDirectory();
    await initializeProject([], directory);
    await writeFile(
      resolve(directory, ".entero", "manifest.yaml"),
      "manifestVersion: 99\n",
      "utf8",
    );
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

    await expect(runCli(["generate"], directory)).resolves.toBe(1);
    expect(error).toHaveBeenCalled();

    await expect(
      readFile(resolve(directory, ".entero", "generated", "knowledge.md"), "utf8"),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });
});
