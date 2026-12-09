import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";

import { checkbox, confirm, input, select } from "@inquirer/prompts";
import { parse } from "yaml";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { runInteractiveWizard } from "../../src/cli/interactive-wizard.js";
import { initializeProject } from "../../src/cli/cli.js";

vi.mock("@inquirer/prompts", () => ({
  checkbox: vi.fn(),
  confirm: vi.fn(),
  input: vi.fn(),
  select: vi.fn(),
}));

const temporaryDirectories: string[] = [];

async function createTemporaryDirectory(): Promise<string> {
  const directory = await mkdtemp(resolve(tmpdir(), "entero-wizard-"));
  temporaryDirectories.push(directory);
  return directory;
}

beforeEach(() => {
  vi.clearAllMocks();
});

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

describe("interactive setup wizard", () => {
  it("uses detected choices to initialize and generate agent guidance", async () => {
    const directory = await createTemporaryDirectory();
    await writeFile(
      resolve(directory, "package.json"),
      JSON.stringify({
        dependencies: { next: "^15.0.0", "@trpc/server": "^11.0.0" },
        devDependencies: { typescript: "^5.8.0" },
      }),
    );
    await writeFile(resolve(directory, "tsconfig.json"), "{}");
    await writeFile(resolve(directory, "Dockerfile"), "FROM node");

    vi.mocked(input)
      .mockResolvedValueOnce("billing-service")
      .mockResolvedValueOnce("Tracks subscriptions and invoices");
    vi.mocked(select)
      .mockResolvedValueOnce("modular-monolith")
      .mockResolvedValueOnce("brownfield")
      .mockResolvedValueOnce("agents-md");
    vi.mocked(checkbox).mockResolvedValueOnce([
      "typescript/node",
      "typescript/next",
      "typescript/trpc",
    ]);
    vi.mocked(confirm).mockResolvedValueOnce(true);
    vi.spyOn(console, "log").mockImplementation(() => undefined);

    await expect(runInteractiveWizard(directory)).resolves.toBe(0);

    const manifest = parse(await readFile(resolve(directory, ".entero", "manifest.yaml"), "utf8"));
    expect(manifest).toMatchObject({
      project: {
        name: "billing-service",
        description: "Tracks subscriptions and invoices",
      },
      architecture: "modular-monolith",
      profiles: ["typescript/node", "typescript/next", "typescript/trpc"],
      projectLifecycle: "brownfield",
    });
    await expect(readFile(resolve(directory, "AGENTS.md"), "utf8")).resolves.toContain(
      'Project description: "Tracks subscriptions and invoices"',
    );
    expect(checkbox).toHaveBeenCalledWith(
      expect.objectContaining({
        message: "Choose technology profiles (space to select, enter to continue)",
        required: false,
        choices: expect.arrayContaining([
          expect.objectContaining({ value: "typescript/node", checked: true }),
          expect.objectContaining({ value: "typescript/next", checked: true }),
          expect.objectContaining({ value: "typescript/trpc", checked: true }),
          expect.objectContaining({ value: "typescript/express", checked: false }),
        ]),
      }),
    );
    expect(confirm).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Create this configuration?", default: true }),
    );
  });

  it("does not change files when the user declines confirmation", async () => {
    const directory = await createTemporaryDirectory();
    vi.mocked(input).mockResolvedValueOnce("project-name").mockResolvedValueOnce("");
    vi.mocked(select)
      .mockResolvedValueOnce("modular-monolith")
      .mockResolvedValueOnce("greenfield")
      .mockResolvedValueOnce("agents-md");
    vi.mocked(checkbox).mockResolvedValueOnce([]);
    vi.mocked(confirm).mockResolvedValueOnce(false);
    vi.spyOn(console, "log").mockImplementation(() => undefined);

    await expect(runInteractiveWizard(directory)).resolves.toBe(0);
    await expect(readFile(resolve(directory, ".entero", "manifest.yaml"), "utf8")).rejects.toThrow(
      "ENOENT",
    );
  });

  it("only offers skipping generation when shared knowledge bundles already exist", async () => {
    const directory = await createTemporaryDirectory();
    await initializeProject([], directory);
    const bundleDirectory = resolve(directory, ".entero", "generated", "knowledge");
    await mkdir(bundleDirectory, { recursive: true });
    await writeFile(resolve(bundleDirectory, "testing.md"), "# Existing testing guidance");

    vi.mocked(select).mockResolvedValueOnce("generate").mockResolvedValueOnce("skip");
    vi.spyOn(console, "log").mockImplementation(() => undefined);

    await expect(runInteractiveWizard(directory)).resolves.toBe(0);

    expect(select).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        message: "Which agent instructions should Entero create?",
        choices: [
          {
            value: "skip",
            name: "Skip generation",
            description: "Initialize Entero without writing agent instructions",
          },
        ],
      }),
    );
  });
});
