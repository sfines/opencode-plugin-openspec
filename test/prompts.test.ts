import { describe, expect, test } from "bun:test";
import { APPLY_AGENT_PROMPT, PLAN_AGENT_PROMPT } from "../src/prompts";

const LAYOUT_STRINGS = ["openspec/", "specs/", "/openspec.", "openspec init", "openspec status"];

describe("agent prompts", () => {
  test("planning prompt defers to the OpenSpec skills", () => {
    expect(PLAN_AGENT_PROMPT).toContain("openspec-*");
    expect(PLAN_AGENT_PROMPT).toContain("cannot change implementation code");
  });

  test("apply prompt points to the apply skill", () => {
    expect(APPLY_AGENT_PROMPT).toContain("openspec-apply-change");
  });

  test.each([
    ["planning", PLAN_AGENT_PROMPT],
    ["apply", APPLY_AGENT_PROMPT],
  ])("%s prompt does not restate the OpenSpec layout or commands", (_name, prompt) => {
    for (const text of LAYOUT_STRINGS) {
      expect(prompt).not.toContain(text);
    }
  });
});
