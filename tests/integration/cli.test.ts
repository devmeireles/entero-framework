import { mkdtemp, readFile, rm } from "node:fs/promises";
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
