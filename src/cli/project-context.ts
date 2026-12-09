import { resolve } from "node:path";

import type { ProjectManifest } from "../manifest/project-manifest.js";
import { loadProjectManifest } from "../manifest/project-manifest-loader.js";
import { KnowledgeResolver } from "../resolver/knowledge-resolver.js";
import type { ResolutionResult } from "../resolver/contracts/resolution-result.js";
import { assertSupportedArchitecture } from "./architecture-support.js";
import { assertSupportedTechnologyProfiles } from "./technology-profile-support.js";
import { FRAMEWORK_ROOT, loadKnowledgeRegistry } from "./knowledge-registry.js";

export interface ResolvedProject {
  readonly manifest: ProjectManifest;
  readonly resolution: ResolutionResult;
}

export async function resolveProject(workingDirectory: string): Promise<ResolvedProject> {
  const manifestPath = resolve(workingDirectory, ".entero", "manifest.yaml");
  const manifestSchemaPath = resolve(FRAMEWORK_ROOT, "schemas", "project-manifest.schema.json");
  const manifest = await loadProjectManifest(manifestPath, manifestSchemaPath);
  assertSupportedArchitecture(manifest.architecture);
  const registry = await loadKnowledgeRegistry();
  assertSupportedTechnologyProfiles(manifest.profiles, registry);
  const resolver = new KnowledgeResolver(registry);
  const resolvedKnowledge = resolver.resolve({
    architecture: manifest.architecture,
    profiles: manifest.profiles,
    projectLifecycle: manifest.projectLifecycle,
  });
  const resolution = manifest.project.description
    ? {
        ...resolvedKnowledge,
        context: {
          ...resolvedKnowledge.context,
          projectDescription: manifest.project.description,
        },
      }
    : resolvedKnowledge;

  return { manifest, resolution };
}
