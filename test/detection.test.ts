import { afterEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isOpenSpecProject } from "../src/utils/detection";

const dirs: string[] = [];

function project(files: string[]): string {
  const dir = mkdtempSync(join(tmpdir(), "openspec-detect-"));
  dirs.push(dir);
  for (const file of files) {
    const path = join(dir, file);
    mkdirSync(join(path, ".."), { recursive: true });
    writeFileSync(path, "");
  }
  return dir;
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("isOpenSpecProject", () => {
  test("detects current layout via openspec/config.yaml", () => {
    expect(isOpenSpecProject(project(["openspec/config.yaml"]))).toBe(true);
  });

  test("detects legacy layout via openspec/AGENTS.md", () => {
    expect(isOpenSpecProject(project(["openspec/AGENTS.md"]))).toBe(true);
  });

  test("rejects a directory without either file", () => {
    expect(isOpenSpecProject(project(["README.md", "openspec/other.md"]))).toBe(false);
  });
});
