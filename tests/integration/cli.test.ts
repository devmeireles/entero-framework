import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";

import { parse } from "yaml";
import { afterEach, describe, expect, it, vi } from "vitest";

import { runCli } from "../../src/cli/cli.js";

const temporaryDirectories: string[] = [];

async function createTemporaryDirectory(): Promise<string> {
  const directory = await mkdtemp(resolve(tmpdir(), "entero-cli-integration-"));
  temporaryDirectories.push(directory);
  return directory;
}

async function readGeneratedBundleContent(directory: string): Promise<string> {
  const bundleDirectory = resolve(directory, ".entero", "generated", "knowledge");
  const files = await readdir(bundleDirectory);
  const contents = await Promise.all(
    files
      .filter((file) => file.endsWith(".md"))
      .map((file) => readFile(resolve(bundleDirectory, file), "utf8")),
  );
  return contents.join("\n");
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

describe("Entero CLI integration", () => {
  it("initializes a project and validates its Manifest and resolved knowledge", async () => {
    const directory = await createTemporaryDirectory();
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);

    const initExitCode = await runCli(
      [
        "init",
        "--name",
        "cli-integration-project",
        "--architecture",
        "modular-monolith",
        "--profile",
        "typescript/node",
        "--lifecycle",
        "greenfield",
      ],
      directory,
    );

    expect(initExitCode).toBe(0);

    const manifestContent = await readFile(resolve(directory, ".entero", "manifest.yaml"), "utf8");

    expect(parse(manifestContent)).toMatchObject({
      project: {
        name: "cli-integration-project",
      },
    });

    const validationExitCode = await runCli(["validate"], directory);

    expect(validationExitCode).toBe(0);
    expect(log).toHaveBeenCalled();
  });

  it("selects Microservices guidance without requiring another technology profile", async () => {
    const directory = await createTemporaryDirectory();
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

    await expect(
      runCli(
        ["init", "--architecture", "microservices", "--profile", "typescript/node"],
        directory,
      ),
    ).resolves.toBe(0);
    await expect(runCli(["validate"], directory)).resolves.toBe(0);
    await expect(runCli(["generate"], directory)).resolves.toBe(0);

    const generated = await readGeneratedBundleContent(directory);

    expect(generated).toContain("Microservice Boundaries and Contracts");
    expect(generated).toContain("Transactional Outbox");
    expect(generated).toContain("Distributed Monolith");
    expect(generated).not.toContain("Modular Monolith Module API Boundary");
    expect(error).not.toHaveBeenCalled();
  });

  it("writes a concise index and linked responsibility files", async () => {
    const directory = await createTemporaryDirectory();

    await expect(
      runCli(
        [
          "init",
          "--name",
          "bundle-integration-project",
          "--architecture",
          "modular-monolith",
          "--profile",
          "typescript/node",
        ],
        directory,
      ),
    ).resolves.toBe(0);
    await expect(runCli(["generate"], directory)).resolves.toBe(0);

    const index = await readFile(
      resolve(directory, ".entero", "generated", "knowledge.md"),
      "utf8",
    );
    const bundleFiles = await readdir(resolve(directory, ".entero", "generated", "knowledge"));
    const bundleContent = await readGeneratedBundleContent(directory);

    expect(index).toContain("[Domain Modeling](knowledge/domain-modeling.md)");
    expect(index).not.toContain("Ubiquitous Language");
    expect(bundleFiles).toContain("domain-modeling.md");
    expect(bundleFiles).toContain("testing.md");
    expect(bundleFiles).toContain("architecture-boundaries.md");
    expect(bundleContent).toContain("Ubiquitous Language");
    expect(bundleContent).toContain("Greenfield Feature Testing Workflow");
  });

  it("resolves and generates guidance for combined technology profiles", async () => {
    const directory = await createTemporaryDirectory();
    const profiles = [
      "typescript/node",
      "typescript/next",
      "typescript/express",
      "typescript/trpc",
      "database/postgresql",
      "typescript/prisma",
      "typescript/drizzle",
    ];

    await expect(
      runCli(
        [
          "init",
          "--architecture",
          "modular-monolith",
          ...profiles.flatMap((profile) => ["--profile", profile]),
        ],
        directory,
      ),
    ).resolves.toBe(0);
    await expect(runCli(["validate"], directory)).resolves.toBe(0);
    await expect(runCli(["generate"], directory)).resolves.toBe(0);

    const generated = await readGeneratedBundleContent(directory);

    expect(generated).toContain("Next.js");
    expect(generated).toContain("Express");
    expect(generated).toContain("tRPC");
    expect(generated).toContain("PostgreSQL");
    expect(generated).toContain("Prisma");
    expect(generated).toContain("Drizzle ORM");
  });

  it("returns a non-zero exit code when the Project Manifest is missing", async () => {
    const directory = await createTemporaryDirectory();
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

    const exitCode = await runCli(["validate"], directory);

    expect(exitCode).toBe(1);
    expect(error).toHaveBeenCalled();
  });

  it("returns a non-zero exit code when the Project Manifest is invalid", async () => {
    const directory = await createTemporaryDirectory();
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

    await runCli(["init"], directory);

    await import("node:fs/promises").then(({ writeFile }) =>
      writeFile(resolve(directory, ".entero", "manifest.yaml"), "manifestVersion: 99\n", "utf8"),
    );

    const exitCode = await runCli(["validate"], directory);

    expect(exitCode).toBe(1);
    expect(error).toHaveBeenCalled();
  });
});
