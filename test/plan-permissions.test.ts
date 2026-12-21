import { describe, expect, test } from "bun:test";
import { OPENSPEC_SKILLS, PLAN_PERMISSIONS } from "../src/permissions";
import { evaluate } from "./evaluate";

const plan = (action: string, resource: string) => evaluate(PLAN_PERMISSIONS, action, resource);

describe("planning agent permissions", () => {
  test("allows edits to OpenSpec artifacts", () => {
    expect(plan("edit", "openspec/changes/foo/proposal.md")).toBe("allow");
    expect(plan("edit", "openspec/config.yaml")).toBe("allow");
  });

  test("denies edits to implementation code and legacy root files", () => {
    for (const path of ["src/index.ts", "AGENTS.md", "project.md", "specs/foo/spec.md", "package.json"]) {
      expect(plan("edit", path)).toBe("deny");
    }
  });

  test("denies tools it does not explicitly allow", () => {
    expect(plan("generate_image", "openai/gpt-image-1")).toBe("deny");
    expect(plan("github_create_issue", "*")).toBe("deny");
    expect(plan("some_plugin_tool", "*")).toBe("deny");
  });

  test("allows exploration without prompting", () => {
    expect(plan("read", "src/config.ts")).toBe("allow");
    expect(plan("glob", "src/**/*.ts")).toBe("allow");
    expect(plan("grep", "isOpenSpecProject")).toBe("allow");
    expect(plan("webfetch", "https://opencode.ai/docs")).toBe("allow");
    expect(plan("websearch", "openspec")).toBe("allow");
    expect(plan("question", "*")).toBe("allow");
  });

  test("allows the OpenSpec CLI and read-only inspection commands", () => {
    for (const command of [
      "openspec",
      "openspec status --change foo --json",
      "git status",
      "git log --oneline",
      "git diff HEAD",
      "git show HEAD",
      "ls -la",
      "cat README.md",
      "find src -name '*.ts'",
      "grep -rn foo src",
      "pwd",
      "which openspec",
      "echo hi",
      "env",
      "printenv HOME",
    ]) {
      expect(plan("shell", command)).toBe("allow");
    }
  });

  test("denies mutating shell commands", () => {
    for (const command of [
      "git commit -m x",
      "npm install",
      "rm -rf src",
      "env rm -rf src",
      "find . -exec rm {} ;",
      "find . -delete",
      "echo '// x' >> src/index.ts",
      "cat README.md > src/index.ts",
      "git log>notes.txt",
    ]) {
      expect(plan("shell", command)).toBe("deny");
    }
  });

  test("hides the apply skill and allows the others", () => {
    expect(plan("skill", OPENSPEC_SKILLS.apply)).toBe("deny");
    for (const id of [
      OPENSPEC_SKILLS.root,
      OPENSPEC_SKILLS.explore,
      OPENSPEC_SKILLS.propose,
      OPENSPEC_SKILLS.update,
      OPENSPEC_SKILLS.sync,
      OPENSPEC_SKILLS.archive,
    ]) {
      expect(plan("skill", id)).toBe("allow");
    }
  });

  test("allows only the explore subagent", () => {
    expect(plan("subagent", "explore")).toBe("allow");
    expect(plan("subagent", "general")).toBe("deny");
    expect(plan("subagent", "openspec-apply")).toBe("deny");
  });

  test("asks before leaving the project and before reading .env files", () => {
    expect(plan("external_directory", "/Users/someone/elsewhere/*")).toBe("ask");
    expect(plan("read", ".env")).toBe("ask");
    expect(plan("read", "config/.env.local")).toBe("ask");
    expect(plan("read", ".env.example")).toBe("allow");
  });
});
