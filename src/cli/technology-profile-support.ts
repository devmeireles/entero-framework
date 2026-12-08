import type { KnowledgeRegistry } from "../registry/contracts/knowledge-registry.js";

function getSupportedProfiles(registry: KnowledgeRegistry): readonly string[] {
  return registry.getByKind("technology-profile").map(({ document }) => {
    if (!("profile" in document) || typeof document.profile !== "string") {
      throw new Error(
        `Technology profile document "${document.id}" does not declare a profile identifier.`,
      );
    }

    return document.profile;
  });
}

export function assertSupportedTechnologyProfiles(
  profiles: readonly string[],
  registry: KnowledgeRegistry,
): void {
  const supportedProfiles = getSupportedProfiles(registry);
  const supportedProfileSet = new Set(supportedProfiles);
  const unsupportedProfiles = profiles.filter((profile) => !supportedProfileSet.has(profile));

  if (unsupportedProfiles.length === 0) {
    return;
  }

  const supportedList = [...supportedProfiles].sort().join(", ") || "none";
  throw new Error(
    `Unsupported technology profile(s): ${unsupportedProfiles.join(", ")}. ` +
      `Supported profiles: ${supportedList}.`,
  );
}
