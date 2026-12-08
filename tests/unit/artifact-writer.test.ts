import { mkdtemp, readFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { ArtifactWriter } from "../../src/generator/artifact-writer.js";

const temporaryDirectories: string[] = [];

async function createTemporaryDirectory(): Promise<string> {
  const directory = await mkdtemp(resolve(tmpdir(), "entero-writer-"));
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

describe("ArtifactWriter", () => {
  it("writes artifacts", async () => {
    const directory = await createTemporaryDirectory();
    const writer = new ArtifactWriter();

    const written = await writer.write(directory, [
      { relativePath: "knowledge.md", content: "# Knowledge\n" },
    ]);

    expect(written).toEqual([resolve(directory, "knowledge.md")]);
    await expect(readFile(resolve(directory, "knowledge.md"), "utf8")).resolves.toBe(
      "# Knowledge\n",
    );
  });

  it("creates nested directories", async () => {
    const directory = await createTemporaryDirectory();
    const writer = new ArtifactWriter();

    await writer.write(directory, [{ relativePath: "nested/knowledge.md", content: "nested" }]);

    await expect(readFile(resolve(directory, "nested", "knowledge.md"), "utf8")).resolves.toBe(
      "nested",
    );
  });

  it("does not overwrite existing files", async () => {
    const directory = await createTemporaryDirectory();
    const writer = new ArtifactWriter();

    await writer.write(directory, [{ relativePath: "knowledge.md", content: "original" }]);

    await expect(
      writer.write(directory, [{ relativePath: "knowledge.md", content: "replacement" }]),
    ).rejects.toThrow("already exists");

    await expect(readFile(resolve(directory, "knowledge.md"), "utf8")).resolves.toBe("original");
  });

  it("preflights all paths before writing any artifact", async () => {
    const directory = await createTemporaryDirectory();
    const writer = new ArtifactWriter();

    await writer.write(directory, [{ relativePath: "existing.md", content: "original" }]);

    await expect(
      writer.write(directory, [
        { relativePath: "existing.md", content: "replacement" },
        { relativePath: "new.md", content: "new content" },
      ]),
    ).rejects.toThrow("already exists");

    await expect(readFile(resolve(directory, "new.md"), "utf8")).rejects.toMatchObject({
      code: "ENOENT",
    });
  });

  it("rejects symlinks at the target or in parent directories", async () => {
    const directory = await createTemporaryDirectory();
    const writer = new ArtifactWriter();
    const target = resolve(directory, "knowledge.md");

    await symlink(resolve(directory, "elsewhere.md"), target);

    await expect(
      writer.write(directory, [{ relativePath: "knowledge.md", content: "content" }]),
    ).rejects.toThrow("symbolic link");

    const nestedRoot = resolve(directory, "nested");
    await symlink(resolve(directory, "elsewhere"), nestedRoot);

    await expect(
      writer.write(directory, [{ relativePath: "nested/knowledge.md", content: "content" }]),
    ).rejects.toThrow("symbolic link");
  });

  it("rejects path traversal", async () => {
    const directory = await createTemporaryDirectory();

    await expect(
      new ArtifactWriter().write(directory, [
        { relativePath: "../outside.md", content: "outside" },
      ]),
    ).rejects.toThrow("Invalid generated artifact path");
  });

  it("rejects absolute paths", async () => {
    const directory = await createTemporaryDirectory();

    await expect(
      new ArtifactWriter().write(directory, [
        { relativePath: resolve(directory, "knowledge.md"), content: "outside" },
      ]),
    ).rejects.toThrow("Invalid generated artifact path");
  });

  it("rejects duplicate paths", async () => {
    const directory = await createTemporaryDirectory();

    await expect(
      new ArtifactWriter().write(directory, [
        { relativePath: "knowledge.md", content: "first" },
        { relativePath: "knowledge.md", content: "second" },
      ]),
    ).rejects.toThrow("duplicate");
  });
});
