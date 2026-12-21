import { describe, expect, test } from "bun:test";
import { APPLY_PERMISSIONS, OPENSPEC_SKILLS } from "../src/permissions";
import { V2_BASE_POLICY, evaluate } from "./evaluate";

const rules = [...V2_BASE_POLICY, ...APPLY_PERMISSIONS];
const apply = (action: string, resource: string) => evaluate(rules, action, resource);

describe("apply agent permissions", () => {
  test("allows editing code and OpenSpec artifacts", () => {
    expect(apply("edit", "src/index.ts")).toBe("allow");
    expect(apply("edit", "openspec/changes/foo/tasks.md")).toBe("allow");
  });

  test("allows the OpenSpec CLI and read-only inspection commands", () => {
    expect(apply("shell", "openspec instructions apply --change foo --json")).toBe("allow");
    expect(apply("shell", "git diff")).toBe("allow");
  });

  test("asks before any other shell command", () => {
    for (const command of ["bun test", "npm install", "git commit -m x", "find . -delete"]) {
      expect(apply("shell", command)).toBe("ask");
    }
  });

  test("hides the archive skill and allows the apply skill", () => {
    expect(apply("skill", OPENSPEC_SKILLS.archive)).toBe("deny");
    expect(apply("skill", OPENSPEC_SKILLS.apply)).toBe("allow");
  });

  test("asks before leaving the project and keeps the .env asks", () => {
    expect(apply("external_directory", "/Users/someone/elsewhere/*")).toBe("ask");
    expect(apply("read", ".env")).toBe("ask");
  });
});
