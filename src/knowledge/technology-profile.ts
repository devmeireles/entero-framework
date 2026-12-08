import type { KnowledgeDocument } from "../core/knowledge-document.js";

export interface TechnologyProfilePlatform {
  readonly language: string;
  readonly runtime: string;
  readonly runtimeVersion: string;
  readonly moduleSystem: string;
  readonly moduleResolution: string;
  readonly target: string;
  readonly packageManager: string;
}

export interface TechnologyProfileCommand {
  readonly name: string;
  readonly command: string;
  readonly purpose: string;
}

export interface TechnologyProfile extends KnowledgeDocument {
  readonly kind: "technology-profile";
  readonly profile: string;
  readonly summary: string;
  readonly platform: TechnologyProfilePlatform;
  readonly guidance: readonly string[];
  readonly commands: readonly TechnologyProfileCommand[];
}
