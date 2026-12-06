import { readdir } from "node:fs/promises";
import { join } from "node:path";

const SUPPORTED_EXTENSIONS = new Set([".yaml", ".yml"]);

export async function discoverKnowledgeDocuments(
  directoryPath: string,
): Promise<readonly string[]> {
  const entries = await readdir(directoryPath, {
    withFileTypes: true,
  });

  const discoveredFiles: string[] = [];

  for (const entry of entries) {
    const entryPath = join(directoryPath, entry.name);

    if (entry.isDirectory()) {
      const nestedFiles = await discoverKnowledgeDocuments(entryPath);
      discoveredFiles.push(...nestedFiles);
      continue;
    }

    if (!entry.isFile()) {
      continue;
    }

    const extension = entry.name.slice(entry.name.lastIndexOf("."));

    if (SUPPORTED_EXTENSIONS.has(extension)) {
      discoveredFiles.push(entryPath);
    }
  }

  return discoveredFiles.sort((left, right) =>
    left.localeCompare(right),
  );
}

