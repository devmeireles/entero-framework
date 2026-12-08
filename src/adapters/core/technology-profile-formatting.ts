import type { KnowledgeDocument } from "../../core/knowledge-document.js";
import type {
  TechnologyProfile,
  TechnologyProfileCommand,
  TechnologyProfilePlatform,
} from "../../knowledge/technology-profile.js";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function hasStringFields(value: unknown, fields: readonly string[]): boolean {
  return isRecord(value) && fields.every((field) => typeof value[field] === "string");
}

function isTechnologyProfileCommand(value: unknown): value is TechnologyProfileCommand {
  return hasStringFields(value, ["name", "command", "purpose"]);
}

export function requireTechnologyProfile(
  document: KnowledgeDocument,
  adapterId: string,
): TechnologyProfile {
  const candidate: unknown = document;

  if (
    !isRecord(candidate) ||
    typeof candidate.profile !== "string" ||
    typeof candidate.summary !== "string" ||
    !hasStringFields(candidate.platform, [
      "language",
      "runtime",
      "runtimeVersion",
      "moduleSystem",
      "moduleResolution",
      "target",
      "packageManager",
    ]) ||
    !isStringArray(candidate.guidance) ||
    !Array.isArray(candidate.commands) ||
    !candidate.commands.every(isTechnologyProfileCommand)
  ) {
    throw new Error(
      `${adapterId} adapter received technology profile "${document.id}" with invalid or missing profile fields.`,
    );
  }

  return document as TechnologyProfile;
}

export function formatTechnologyProfileMarkdown(profile: TechnologyProfile): string {
  const lines = [
    `### ${profile.title}`,
    "",
    `- ID: \`${profile.id}\``,
    `- Version: ${profile.version}`,
    `- Status: ${profile.status}`,
    `- Profile: \`${profile.profile}\``,
    "",
    "**Summary**",
    "",
    profile.summary,
    "",
    "**Platform**",
    "",
    `- Language: ${profile.platform.language}`,
    `- Runtime: ${profile.platform.runtime} ${profile.platform.runtimeVersion}`,
    `- Module system: ${profile.platform.moduleSystem}`,
    `- Module resolution: ${profile.platform.moduleResolution}`,
    `- Compilation target: ${profile.platform.target}`,
    `- Package manager: ${profile.platform.packageManager}`,
    "",
    "**Guidance**",
    "",
    ...profile.guidance.map((item) => `- ${item}`),
    "",
    "**Commands**",
    "",
    ...profile.commands.map(
      ({ name, command, purpose }) => `- \`${command}\` (${name}): ${purpose}`,
    ),
  ];

  if (profile.tags.length > 0) {
    lines.push("", `**Tags:** ${profile.tags.join(", ")}`);
  }

  if (profile.references.length > 0) {
    lines.push(
      "",
      `**References:** ${profile.references
        .map((reference) => `\`${reference.id}\` (${reference.relationship})`)
        .join(", ")}`,
    );
  }

  return lines.join("\n");
}

export function formatTechnologyProfileInstructionSummary(profile: TechnologyProfile): string {
  return `- **${profile.title} (\`${profile.profile}\`):** ${profile.summary}`;
}

export function formatTechnologyProfileInstructionDetails(
  profile: TechnologyProfile,
): readonly string[] {
  const platform: TechnologyProfilePlatform = profile.platform;

  return [
    `  - Runtime: ${platform.runtime} ${platform.runtimeVersion}`,
    `  - Language: ${platform.language}`,
    `  - Module system: ${platform.moduleSystem}; resolution: ${platform.moduleResolution}; target: ${platform.target}`,
    `  - Package manager: ${platform.packageManager}`,
    ...profile.guidance.map((item) => `  - Guidance: ${item}`),
    ...profile.commands.map(
      ({ name, command, purpose }) => `  - ${name}: \`${command}\` — ${purpose}`,
    ),
  ];
}
