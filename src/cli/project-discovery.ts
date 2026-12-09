import { readdir, readFile } from "node:fs/promises";
import { basename, resolve } from "node:path";

import type { SupportedTechnologyProfile } from "./technology-profile-support.js";

export interface ProjectDiscovery {
  readonly projectName: string;
  readonly detectedTechnologies: readonly string[];
  readonly detectedInfrastructure: readonly string[];
  readonly recommendedProfiles: readonly string[];
  readonly existingCodebase: boolean;
  readonly enteroInitialized: boolean;
  readonly existingInstructions: readonly string[];
}

const PROFILE_DEPENDENCIES = [
  { id: "typescript/next", label: "Next.js", packages: ["next"] },
  { id: "typescript/express", label: "Express", packages: ["express"] },
  { id: "typescript/trpc", label: "tRPC", packages: ["@trpc/server"] },
  {
    id: "database/postgresql",
    label: "PostgreSQL",
    packages: ["pg", "postgres", "@prisma/adapter-pg"],
  },
  {
    id: "typescript/prisma",
    label: "Prisma",
    packages: ["@prisma/client", "prisma"],
  },
  { id: "typescript/drizzle", label: "Drizzle ORM", packages: ["drizzle-orm"] },
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function declaresTypeScript(packageData: Record<string, unknown>): boolean {
  return ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"].some(
    (section) => {
      const dependencies = packageData[section];
      return isRecord(dependencies) && "typescript" in dependencies;
    },
  );
}

function isDirectory(
  entries: readonly { readonly name: string; isDirectory(): boolean }[],
  name: string,
): boolean {
  return entries.some((entry) => entry.name === name && entry.isDirectory());
}

export async function discoverProject(
  workingDirectory: string,
  supportedProfiles: readonly SupportedTechnologyProfile[],
): Promise<ProjectDiscovery> {
  const projectEntries = await readdir(workingDirectory, { withFileTypes: true });
  const projectFiles = new Set(
    projectEntries.filter((entry) => entry.isFile()).map((entry) => entry.name),
  );
  const projectDirectories = new Set(
    projectEntries.filter((entry) => entry.isDirectory()).map((entry) => entry.name),
  );
  const detectedTechnologies: string[] = [];
  const detectedInfrastructure: string[] = [];
  const hasPackageJson = projectFiles.has("package.json");
  let hasTypeScript = projectFiles.has("tsconfig.json");
  const packageNames = new Set<string>();

  if (hasPackageJson) {
    let packageData: unknown;
    try {
      packageData = JSON.parse(await readFile(resolve(workingDirectory, "package.json"), "utf8"));
    } catch (error: unknown) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new Error(`Could not inspect package.json: ${detail}`, { cause: error });
    }

    if (!isRecord(packageData)) {
      throw new Error("Could not inspect package.json: expected a JSON object.");
    }

    hasTypeScript ||= declaresTypeScript(packageData);
    for (const section of [
      "dependencies",
      "devDependencies",
      "peerDependencies",
      "optionalDependencies",
    ]) {
      const dependencies = packageData[section];
      if (isRecord(dependencies)) {
        for (const packageName of Object.keys(dependencies)) {
          packageNames.add(packageName);
        }
      }
    }

    detectedTechnologies.push("Node.js");
  }

  if (hasTypeScript) {
    detectedTechnologies.push("TypeScript");
  }
  if (
    projectFiles.has("pyproject.toml") ||
    projectFiles.has("requirements.txt") ||
    projectFiles.has("setup.py")
  ) {
    detectedTechnologies.push("Python");
  }
  if (projectFiles.has("go.mod")) {
    detectedTechnologies.push("Go");
  }
  if (projectFiles.has("Cargo.toml")) {
    detectedTechnologies.push("Rust");
  }
  if ([...projectFiles].some((file) => file.endsWith(".csproj") || file.endsWith(".sln"))) {
    detectedTechnologies.push(".NET");
  }
  if (projectFiles.has("pom.xml") || projectFiles.has("build.gradle")) {
    detectedTechnologies.push("Java");
  }

  if (projectFiles.has("Dockerfile")) {
    detectedInfrastructure.push("Docker");
  }
  if (
    ["compose.yaml", "compose.yml", "docker-compose.yaml", "docker-compose.yml"].some((file) =>
      projectFiles.has(file),
    )
  ) {
    detectedInfrastructure.push("Docker Compose");
  }
  if ([...projectFiles].some((file) => file.endsWith(".tf"))) {
    detectedInfrastructure.push("Terraform");
  }
  if (projectDirectories.has("k8s") || projectDirectories.has("kubernetes")) {
    detectedInfrastructure.push("Kubernetes");
  }
  if (projectFiles.has("Chart.yaml")) {
    detectedInfrastructure.push("Helm");
  }

  const supportedProfileIds = new Set(supportedProfiles.map(({ id }) => id));
  const recommendedProfiles: string[] = [];
  if (hasPackageJson && hasTypeScript && supportedProfileIds.has("typescript/node")) {
    recommendedProfiles.push("typescript/node");
  }
  for (const { id, label, packages } of PROFILE_DEPENDENCIES) {
    if (
      supportedProfileIds.has(id) &&
      packages.some((packageName) => packageNames.has(packageName)) &&
      (!id.startsWith("typescript/") || hasTypeScript)
    ) {
      recommendedProfiles.push(id);
      detectedTechnologies.push(label);
    }
  }

  const hasEnteroDirectory = isDirectory(projectEntries, ".entero");
  const enteroEntries = hasEnteroDirectory
    ? await readdir(resolve(workingDirectory, ".entero"), { withFileTypes: true })
    : [];
  const generatedDirectory = enteroEntries.find(
    (entry) => entry.name === "generated" && entry.isDirectory(),
  );
  const generatedEntries = generatedDirectory
    ? await readdir(resolve(workingDirectory, ".entero", "generated"), {
        withFileTypes: true,
      })
    : [];
  const generatedKnowledgeDirectory = generatedEntries.find(
    (entry) => entry.name === "knowledge" && entry.isDirectory(),
  );
  const generatedKnowledgeEntries = generatedKnowledgeDirectory
    ? await readdir(resolve(workingDirectory, ".entero", "generated", "knowledge"), {
        withFileTypes: true,
      })
    : [];
  const githubDirectory = isDirectory(projectEntries, ".github")
    ? await readdir(resolve(workingDirectory, ".github"), { withFileTypes: true })
    : [];
  const existingInstructions = [
    ...(projectFiles.has("AGENTS.md") ? ["AGENTS.md"] : []),
    ...(projectFiles.has("CLAUDE.md") ? ["CLAUDE.md"] : []),
    ...(generatedEntries.some((entry) => entry.isFile() && entry.name === "knowledge.md")
      ? [".entero/generated/knowledge.md"]
      : []),
    ...generatedKnowledgeEntries
      .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
      .map((entry) => `.entero/generated/knowledge/${entry.name}`),
    ...(githubDirectory.some((entry) => entry.isFile() && entry.name === "copilot-instructions.md")
      ? [".github/copilot-instructions.md"]
      : []),
  ];

  return {
    projectName: basename(resolve(workingDirectory)) || "application",
    detectedTechnologies,
    detectedInfrastructure,
    recommendedProfiles,
    existingCodebase:
      detectedTechnologies.length > 0 ||
      ["src", "app", "server", "services", "tests"].some((name) => projectDirectories.has(name)),
    enteroInitialized: enteroEntries.some(
      (entry) => entry.isFile() && entry.name === "manifest.yaml",
    ),
    existingInstructions,
  };
}
