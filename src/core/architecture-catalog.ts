export interface ArchitectureCatalogEntry {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
}

export const ARCHITECTURE_CATALOG = [
  {
    id: "modular-monolith",
    title: "Modular Monolith",
    summary:
      "One deployable application with explicit module ownership, public contracts, and enforceable internal boundaries.",
  },
  {
    id: "microservices",
    title: "Microservices",
    summary:
      "Independently deployable services aligned to business capabilities, with explicit data ownership and network contracts.",
  },
] as const satisfies readonly ArchitectureCatalogEntry[];

export type SupportedArchitectureId = (typeof ARCHITECTURE_CATALOG)[number]["id"];

export function isSupportedArchitecture(
  architecture: string,
): architecture is SupportedArchitectureId {
  return ARCHITECTURE_CATALOG.some(({ id }) => id === architecture);
}
