import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import {
  discoverKnowledgeDocuments,
} from "../../src/registry/services/document-discovery.js";

describe("Knowledge document discovery", () => {
  let temporaryDirectory: string | undefined;

  afterEach(async () => {
    if (temporaryDirectory !== undefined) {
      await rm(temporaryDirectory, {
        recursive: true,
        force: true,
      });
    }
  });

  it("should discover YAML files recursively in deterministic order", async () => {
    temporaryDirectory = await mkdtemp(
      join(tmpdir(), "entero-registry-"),
    );

    const nestedDirectory = join(temporaryDirectory, "nested");

    await mkdir(nestedDirectory);

    await writeFile(
      join(temporaryDirectory, "second.yaml"),
      "kind: rule",
    );

    await writeFile(
      join(temporaryDirectory, "ignored.json"),
      "{}",
    );

    await writeFile(
      join(nestedDirectory, "first.yml"),
      "kind: rule",
    );

    const files = await discoverKnowledgeDocuments(
      temporaryDirectory,
    );

    expect(files).toEqual([
      join(nestedDirectory, "first.yml"),
      join(temporaryDirectory, "second.yaml"),
    ]);
  });
});

