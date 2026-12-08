import { lstat, mkdir, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve } from "node:path";

import type { GeneratedArtifact } from "./contracts/generated-artifact.js";

export class ArtifactWriter {
  private async assertPathIsNotSymlink(path: string): Promise<void> {
    try {
      const stats = await lstat(path);

      if (stats.isSymbolicLink()) {
        throw new Error(`Generated artifact path "${path}" contains a symbolic link.`);
      }
    } catch (error: unknown) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "ENOENT"
      ) {
        return;
      }

      throw error;
    }
  }

  private async assertParentDirectoriesAreSafe(root: string, target: string): Promise<void> {
    await this.assertPathIsNotSymlink(root);

    let parent = dirname(target);

    while (parent !== root) {
      await this.assertPathIsNotSymlink(parent);
      const nextParent = dirname(parent);
      if (nextParent === parent) {
        break;
      }
      parent = nextParent;
    }
  }

  public async write(
    outputDirectory: string,
    artifacts: readonly GeneratedArtifact[],
  ): Promise<readonly string[]> {
    const root = resolve(outputDirectory);
    const paths = artifacts.map((artifact) => artifact.relativePath);

    if (new Set(paths).size !== paths.length) {
      throw new Error("Generated artifacts contain duplicate relative paths.");
    }

    const targets = artifacts.map((artifact) => {
      if (artifact.relativePath.length === 0 || isAbsolute(artifact.relativePath)) {
        throw new Error(`Invalid generated artifact path "${artifact.relativePath}".`);
      }

      const target = resolve(root, artifact.relativePath);
      const pathFromRoot = relative(root, target);

      if (
        pathFromRoot.length === 0 ||
        pathFromRoot === ".." ||
        pathFromRoot.startsWith(`..${process.platform === "win32" ? "\\" : "/"}`)
      ) {
        throw new Error(`Invalid generated artifact path "${artifact.relativePath}".`);
      }

      return target;
    });

    for (const target of targets) {
      await this.assertParentDirectoriesAreSafe(root, target);
      await this.assertPathIsNotSymlink(target);

      try {
        await lstat(target);
        throw new Error(`Generated file already exists at "${target}". It was not modified.`);
      } catch (error: unknown) {
        if (
          typeof error === "object" &&
          error !== null &&
          "code" in error &&
          error.code === "ENOENT"
        ) {
          continue;
        }

        throw error;
      }
    }

    const writtenPaths: string[] = [];

    for (let index = 0; index < artifacts.length; index += 1) {
      const artifact = artifacts[index];
      const target = targets[index];

      if (!artifact || !target) {
        continue;
      }

      await mkdir(dirname(target), { recursive: true });

      try {
        await writeFile(target, artifact.content, {
          encoding: "utf8",
          flag: "wx",
        });
      } catch (error: unknown) {
        if (
          typeof error === "object" &&
          error !== null &&
          "code" in error &&
          error.code === "EEXIST"
        ) {
          throw new Error(`Generated file already exists at "${target}". It was not modified.`);
        }

        throw error;
      }

      writtenPaths.push(target);
    }

    return writtenPaths;
  }
}
