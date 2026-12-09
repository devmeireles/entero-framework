import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";

import { parse, stringify } from "yaml";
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
        "--description",
        "Manages customer subscriptions and invoices",
        "--architecture",
        "modular-monolith",
        "--profile",
        "typescript/node",
        "--lifecycle",
        "brownfield",
      ],
      directory,
    );

    const manifestContent = await readFile(resolve(directory, ".entero", "manifest.yaml"), "utf8");

    expect(parse(manifestContent)).toMatchObject({
      project: {
        name: "billing-service",
        description: "Manages customer subscriptions and invoices",
      },
      profiles: ["typescript/node"],
      projectLifecycle: "brownfield",
    });
  });

  it("accepts a supported technology profile through the CLI", async () => {
    const directory = await createTemporaryDirectory();

    await expect(
      runCli(["init", "--profile", "typescript/node", "--lifecycle", "brownfield"], directory),
    ).resolves.toBe(0);

    const manifestContent = await readFile(resolve(directory, ".entero", "manifest.yaml"), "utf8");

    expect(parse(manifestContent)).toMatchObject({
      profiles: ["typescript/node"],
      projectLifecycle: "brownfield",
    });
  });

  it("rejects an unsupported profile during initialization before creating a Manifest", async () => {
    const directory = await createTemporaryDirectory();
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

    await expect(runCli(["init", "--profile", "typescript/next"], directory)).resolves.toBe(1);

    expect(error).toHaveBeenCalledWith(
      expect.stringContaining(
        "Unsupported technology profile(s): typescript/next. Supported profiles: typescript/node.",
      ),
    );
    await expect(readFile(resolve(directory, ".entero", "manifest.yaml"), "utf8")).rejects.toThrow(
      "ENOENT",
    );
  });

  it("rejects an unsupported architecture during initialization before creating a Manifest", async () => {
    const directory = await createTemporaryDirectory();
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

    await expect(runCli(["init", "--architecture", "event-driven"], directory)).resolves.toBe(1);

    expect(error).toHaveBeenCalledWith(
      expect.stringContaining(
        'Unsupported architecture "event-driven". Supported architectures: modular-monolith, microservices.',
      ),
    );
    await expect(readFile(resolve(directory, ".entero", "manifest.yaml"), "utf8")).rejects.toThrow(
      "ENOENT",
    );
  });

  it.each(["validate", "generate"])(
    "rejects an unsupported profile during %s, even when a supported profile is also selected",
    async (command) => {
      const directory = await createTemporaryDirectory();
      const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

      await initializeProject([], directory);
      await writeFile(
        resolve(directory, ".entero", "manifest.yaml"),
        stringify({
          manifestVersion: 1,
          project: { name: "unsupported-profile-project" },
          architecture: "modular-monolith",
          profiles: ["typescript/node", "typescript/next"],
          projectLifecycle: "greenfield",
        }),
        "utf8",
      );

      await expect(runCli([command], directory)).resolves.toBe(1);

      expect(error).toHaveBeenCalledWith(
        expect.stringContaining(
          "Unsupported technology profile(s): typescript/next. Supported profiles: typescript/node.",
        ),
      );
    },
  );

  it.each(["validate", "generate"])(
    "rejects an unsupported architecture during %s",
    async (command) => {
      const directory = await createTemporaryDirectory();
      const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

      await initializeProject([], directory);
      await writeFile(
        resolve(directory, ".entero", "manifest.yaml"),
        stringify({
          manifestVersion: 1,
          project: { name: "unsupported-architecture-project" },
          architecture: "event-driven",
          profiles: [],
          projectLifecycle: "greenfield",
        }),
        "utf8",
      );

      await expect(runCli([command], directory)).resolves.toBe(1);
      expect(error).toHaveBeenCalledWith(
        expect.stringContaining(
          'Unsupported architecture "event-driven". Supported architectures: modular-monolith, microservices.',
        ),
      );
    },
  );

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

  it("uses Commander help output for command help", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);

    await expect(runCli(["--help"])).resolves.toBe(0);
    expect(log).toHaveBeenCalledWith(expect.stringContaining("Usage: entero"));
  });

  it("shows help for a no-argument invocation without an interactive terminal", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);

    await expect(runCli([])).resolves.toBe(0);
    expect(log).toHaveBeenCalledWith(expect.stringContaining("Usage: entero"));
  });

  it("returns a non-zero exit code for an unknown option", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

    await expect(runCli(["generate", "--unknown"])).resolves.toBe(1);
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
    await expect(readFile(generatedPath, "utf8")).resolves.toContain(
      "Clean Architecture Layer Boundaries",
    );
    await expect(readFile(generatedPath, "utf8")).resolves.toContain("Ports and Adapters");
    await expect(readFile(generatedPath, "utf8")).resolves.toContain("Value Object");
    await expect(readFile(generatedPath, "utf8")).resolves.toContain("Domain Event");
    await expect(readFile(generatedPath, "utf8")).resolves.toContain("Domain Service");
    await expect(readFile(generatedPath, "utf8")).resolves.toContain("Application Use Case");
    await expect(readFile(generatedPath, "utf8")).resolves.toContain(
      "Modular Monolith Module API Boundary",
    );
    await expect(readFile(generatedPath, "utf8")).resolves.toContain("In-Process Module API");
    await expect(readFile(generatedPath, "utf8")).resolves.toContain(
      "Modular Monolith Deployment Unit",
    );
    await expect(readFile(generatedPath, "utf8")).resolves.toContain(
      "Modular Monolith Application Composition Root",
    );
    await expect(readFile(generatedPath, "utf8")).resolves.toContain(
      "Greenfield Feature Testing Workflow",
    );
    await expect(readFile(generatedPath, "utf8")).resolves.toContain(
      "Architecture Discovery and Blueprint Workflow",
    );
    await expect(readFile(generatedPath, "utf8")).resolves.toContain(
      "Shape Technical and Data Boundaries",
    );
    await expect(readFile(generatedPath, "utf8")).resolves.toContain("## Glossary");
    await expect(readFile(generatedPath, "utf8")).resolves.toContain(
      "**Bounded Context:** A boundary within which",
    );
    await expect(readFile(generatedPath, "utf8")).resolves.not.toContain("Technology Profiles");
    await expect(readFile(generatedPath, "utf8")).resolves.toContain(
      "Workflow completion criteria",
    );
  });

  it("generates AGENTS.md at the project root", async () => {
    const directory = await createTemporaryDirectory();
    await initializeProject(["--profile", "typescript/node"], directory);

    await expect(runCli(["generate", "--adapter", "agents-md"], directory)).resolves.toBe(0);

    await expect(readFile(resolve(directory, "AGENTS.md"), "utf8")).resolves.toContain(
      "# AGENTS.md",
    );
    await expect(readFile(resolve(directory, "AGENTS.md"), "utf8")).resolves.toContain(
      "Greenfield Feature Testing Workflow",
    );
    await expect(readFile(resolve(directory, "AGENTS.md"), "utf8")).resolves.toContain(
      "Phase 1: Clarify Behavior and Risk",
    );
    await expect(readFile(resolve(directory, "AGENTS.md"), "utf8")).resolves.toContain(
      "TypeScript and Node.js",
    );
  });

  it("generates the brownfield workflow for brownfield projects", async () => {
    const directory = await createTemporaryDirectory();
    await initializeProject(["--lifecycle", "brownfield"], directory);

    await expect(runCli(["generate"], directory)).resolves.toBe(0);

    await expect(
      readFile(resolve(directory, ".entero", "generated", "knowledge.md"), "utf8"),
    ).resolves.toContain("Brownfield Change Testing Workflow");
  });

  it("generates the selected technology profile", async () => {
    const directory = await createTemporaryDirectory();
    await initializeProject(["--profile", "typescript/node"], directory);

    await expect(runCli(["generate"], directory)).resolves.toBe(0);

    const content = await readFile(
      resolve(directory, ".entero", "generated", "knowledge.md"),
      "utf8",
    );
    expect(content).toContain("## Technology Profiles");
    expect(content).toContain("TypeScript and Node.js");
    expect(content).toContain("Runtime: Node.js >=22.0.0");
    expect(content).toContain("`pnpm typecheck`");
  });

  it.each([
    ["codex", "AGENTS.md"],
    ["copilot", ".github/copilot-instructions.md"],
    ["claude", "CLAUDE.md"],
  ])("generates %s instructions", async (adapter, relativePath) => {
    const directory = await createTemporaryDirectory();
    await initializeProject(["--profile", "typescript/node"], directory);

    await expect(runCli(["generate", "--adapter", adapter], directory)).resolves.toBe(0);

    const content = await readFile(resolve(directory, relativePath), "utf8");
    expect(content).toContain("Project Context");
    expect(content).toContain("Greenfield Feature Testing Workflow");
    expect(content).toContain("Phase 1: Clarify Behavior and Risk");
    expect(content).toContain("TypeScript and Node.js");
    expect(content).toContain("Runtime: Node.js >=22.0.0");
    expect(content).toContain(
      "Translate requirements into observable outcomes and domain invariants.",
    );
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
