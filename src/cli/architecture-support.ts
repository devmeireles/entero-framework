import { ARCHITECTURE_CATALOG, isSupportedArchitecture } from "../core/architecture-catalog.js";

export function assertSupportedArchitecture(architecture: string): void {
  if (isSupportedArchitecture(architecture)) {
    return;
  }

  const supported = ARCHITECTURE_CATALOG.map(({ id }) => id).join(", ");
  throw new Error(
    `Unsupported architecture "${architecture}". Supported architectures: ${supported}.`,
  );
}
