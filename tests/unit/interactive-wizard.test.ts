import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { PassThrough } from "node:stream";

import { parse } from "yaml";
import { afterEach, describe, expect, it, vi } from "vitest";

import { runInteractiveWizard } from "../../src/cli/interactive-wizard.js";

const temporaryDirectories: string[] = [];

async function createTemporaryDirectory(): Promise<string> {
  const directory = await mkdtemp(resolve(tmpdir(), "entero-wizard-"));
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

function answerPrompts(input: PassThrough, output: PassThrough, answers: readonly string[]): void {
  let answerIndex = 0;
  output.on("data", (chunk: Buffer) => {
    const text = chunk.toString();
    if (
      !text.includes("Project name [") &&
      !text.includes("In one sentence") &&
      !text.includes("Choose 1-")
    ) {
      return;
    }

    const answer = answers[answerIndex];
    if (answer === undefined) {
      throw new Error("The wizard asked for more input than expected.");
    }

    answerIndex += 1;
    input.write(`${answer}\n`);
  });
}

describe("interactive setup wizard", () => {
  it("uses detected choices to initialize and generate agent guidance", async () => {
    const directory = await createTemporaryDirectory();
    await writeFile(
      resolve(directory, "package.json"),
      JSON.stringify({ devDependencies: { typescript: "^5.8.0" } }),
    );
    await writeFile(resolve(directory, "tsconfig.json"), "{}");
    await writeFile(resolve(directory, "Dockerfile"), "FROM node");

    const input = new PassThrough();
    const output = new PassThrough();
    Object.assign(input, { isTTY: true, setRawMode: () => input });
    Object.assign(output, { isTTY: true });
    let transcript = "";
    answerPrompts(input, output, [
      "billing-service",
      "Tracks subscriptions and invoices",
      "",
      "",
      "",
      "",
      "",
    ]);
    output.on("data", (chunk: Buffer) => {
      const text = chunk.toString();
      transcript += text;
    });
    vi.spyOn(console, "log").mockImplementation(() => undefined);

    await expect(runInteractiveWizard(directory, input, output)).resolves.toBe(0);

    const manifest = parse(await readFile(resolve(directory, ".entero", "manifest.yaml"), "utf8"));
    expect(manifest).toMatchObject({
      project: {
        name: "billing-service",
        description: "Tracks subscriptions and invoices",
      },
      architecture: "modular-monolith",
      profiles: ["typescript/node"],
      projectLifecycle: "brownfield",
    });
    await expect(readFile(resolve(directory, "AGENTS.md"), "utf8")).resolves.toContain(
      "TypeScript and Node.js",
    );
    await expect(readFile(resolve(directory, "AGENTS.md"), "utf8")).resolves.toContain(
      'Project description: "Tracks subscriptions and invoices"',
    );
    expect(transcript).toContain("Infrastructure detections are informational");
    expect(transcript).toContain("Inspection stays local");
  });

  it("does not change files when the user declines confirmation", async () => {
    const directory = await createTemporaryDirectory();
    const input = new PassThrough();
    const output = new PassThrough();
    Object.assign(input, { isTTY: true, setRawMode: () => input });
    Object.assign(output, { isTTY: true });
    answerPrompts(input, output, ["project-name", "", "", "", "", "", "2"]);

    await expect(runInteractiveWizard(directory, input, output)).resolves.toBe(0);
    await expect(readFile(resolve(directory, ".entero", "manifest.yaml"), "utf8")).rejects.toThrow(
      "ENOENT",
    );
  });
});
