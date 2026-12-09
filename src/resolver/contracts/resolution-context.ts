export type ProjectLifecycle = "greenfield" | "brownfield";

export interface ResolutionContext {
  readonly architecture: string;
  readonly profiles: readonly string[];
  readonly projectLifecycle: ProjectLifecycle;
  readonly projectDescription?: string;
}
