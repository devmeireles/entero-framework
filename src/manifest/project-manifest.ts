import type { ProjectLifecycle } from "../resolver/contracts/resolution-context.js";

export interface ProjectManifest {
  readonly manifestVersion: 1;

  readonly project: {
    readonly name: string;
    readonly description?: string;
  };

  readonly architecture: string;

  readonly profiles: readonly string[];

  readonly projectLifecycle: ProjectLifecycle;
}
