import type { KnowledgeRegistry } from "../registry/contracts/knowledge-registry.js";

export interface SupportedTechnologyProfile {
  readonly id: string;
  readonly title: string;
}

export function getSupportedTechnologyProfiles(
  registry: KnowledgeRegistry,
): readonly SupportedTechnologyProfile[] {
  return registry.getByKind("technology-profile").map(({ document }) => {
    if (!("profile" in document) || typeof document.profile !== "string") {
      throw new Error(
        `Technology profile document "${document.id}" does not declare a profile identifier.`,
      );
    }

    return {
      id: document.profile,
      title: document.title,
    };
  });
}

export function assertSupportedTechnologyProfiles(
  profiles: readonly string[],
  registry: KnowledgeRegistry,
): void {
  const supportedProfiles = getSupportedTechnologyProfiles(registry);
  const supportedProfileSet = new Set(supportedProfiles.map(({ id }) => id));
  const unsupportedProfiles = profiles.filter((profile) => !supportedProfileSet.has(profile));

  if (unsupportedProfiles.length === 0) {
    return;
  }

  const supportedList =
    supportedProfiles
      .map(({ id }) => id)
      .sort()
      .join(", ") || "none";
  throw new Error(
    `Unsupported technology profile(s): ${unsupportedProfiles.join(", ")}. ` +
      `Supported profiles: ${supportedList}.`,
  );
}
