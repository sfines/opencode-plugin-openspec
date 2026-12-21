import { existsSync } from "node:fs";
import { join } from "node:path";

/**
 * Checks if a directory is an OpenSpec project.
 *
 * Detection logic:
 * 1. Checks for `openspec/config.yaml` (Primary indicator - current OPSX format)
 * 2. Checks for `openspec/AGENTS.md` (Fallback - legacy format)
 */
export function isOpenSpecProject(directory: string): boolean {
  const openspecDir = join(directory, "openspec");
  return (
    existsSync(join(openspecDir, "config.yaml")) ||
    existsSync(join(openspecDir, "AGENTS.md"))
  );
}
