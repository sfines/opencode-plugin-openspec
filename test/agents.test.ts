import { describe, expect, test } from "bun:test";
import type { AgentEditor } from "@opencode/plugin/promise/agent";
import { APPLY_AGENT_ID, PLAN_AGENT_ID, applyOpenSpecAgents } from "../src/agents";
import { APPLY_PERMISSIONS, PLAN_PERMISSIONS, type PermissionRule } from "../src/permissions";
import { APPLY_AGENT_PROMPT, PLAN_AGENT_PROMPT } from "../src/prompts";
import { V2_BASE_POLICY, evaluate } from "./evaluate";

type AgentDraft = {
  id: string;
  name: string;
  mode: "primary" | "subagent" | "all";
  hidden: boolean;
  request: Record<string, unknown>;
  permissions: PermissionRule[];
  description?: string;
  system?: string;
  instructions?: string | { selected: string; unselected: string };
  color?: string;
};

// Mirrors the 2.6.6 editor: `update` on a new ID starts from the base policy.
function fakeEditor(existing: AgentDraft[] = []) {
  const agents = new Map(existing.map((agent) => [agent.id, agent]));
  const updated: string[] = [];
  const defaults: Array<string | undefined> = [];
  const removed: string[] = [];
  const draft = (id: string): AgentDraft => ({
    id,
    name: id,
    mode: "primary",
    hidden: false,
    request: { settings: {}, headers: {}, body: {} },
    permissions: V2_BASE_POLICY.map((rule) => ({ ...rule })),
  });
  const editor = {
    list: () => [...agents.values()],
    get: (id: string) => agents.get(id),
    default: (id: string | undefined) => void defaults.push(id),
    update: (id: string, fn: (agent: AgentDraft) => void) => {
      updated.push(id);
      const agent = agents.get(id) ?? draft(id);
      fn(agent);
      agents.set(id, agent);
    },
    remove: (id: string) => void removed.push(id),
  };
  return { editor: editor as unknown as AgentEditor, agents, updated, defaults, removed };
}

describe("openspec-plan registration", () => {
  test("creates a primary planning agent with the sandbox rules", () => {
    const { editor, agents } = fakeEditor();
    applyOpenSpecAgents(editor);

    const agent = agents.get(PLAN_AGENT_ID)!;
    expect(agent.mode).toBe("primary");
    expect(agent.name).toBe("OpenSpec Plan");
    expect(agent.description).toContain("OpenSpec");
    expect(agent.color).toBe("#FF6B6B");
    expect(agent.instructions).toBe(PLAN_AGENT_PROMPT);
    expect(agent.system).toBeUndefined();
    expect(agent.permissions).toEqual([...PLAN_PERMISSIONS]);
  });

  test("replaces rules already on the agent so the sandbox cannot be widened from before", () => {
    const { editor, agents } = fakeEditor([
      {
        id: PLAN_AGENT_ID,
        name: PLAN_AGENT_ID,
        mode: "subagent",
        hidden: false,
        request: {},
        permissions: [{ action: "edit", resource: "*", effect: "allow" }],
      },
    ]);
    applyOpenSpecAgents(editor);

    const agent = agents.get(PLAN_AGENT_ID)!;
    expect(agent.mode).toBe("primary");
    expect(evaluate(agent.permissions, "edit", "src/index.ts")).toBe("deny");
  });

  test("lets rules merged after the plugin, such as a user's config, adjust the agent", () => {
    const { editor, agents } = fakeEditor();
    applyOpenSpecAgents(editor);

    const merged = [
      ...agents.get(PLAN_AGENT_ID)!.permissions,
      { action: "shell", resource: "bun test *", effect: "allow" } as const,
    ];
    expect(evaluate(merged, "shell", "bun test")).toBe("allow");
  });
});

describe("openspec-apply registration", () => {
  test("creates a primary apply agent that keeps the base policy and adds guards", () => {
    const { editor, agents } = fakeEditor();
    applyOpenSpecAgents(editor);

    const agent = agents.get(APPLY_AGENT_ID)!;
    expect(agent.mode).toBe("primary");
    expect(agent.name).toBe("OpenSpec Apply");
    expect(agent.description).toContain("OpenSpec change");
    expect(agent.instructions).toBe(APPLY_AGENT_PROMPT);
    expect(agent.system).toBeUndefined();
    expect(agent.permissions).toEqual([...V2_BASE_POLICY, ...APPLY_PERMISSIONS]);
  });

  test("keeps rules already on the agent before its guards", () => {
    const earlier: PermissionRule = { action: "shell", resource: "make *", effect: "allow" };
    const { editor, agents } = fakeEditor([
      { id: APPLY_AGENT_ID, name: APPLY_AGENT_ID, mode: "primary", hidden: false, request: {}, permissions: [earlier] },
    ]);
    applyOpenSpecAgents(editor);

    expect(agents.get(APPLY_AGENT_ID)!.permissions).toEqual([earlier, ...APPLY_PERMISSIONS]);
  });
});

describe("built-in agents", () => {
  test("only the two OpenSpec agents are touched and the default agent is not changed", () => {
    const { editor, updated, defaults, removed } = fakeEditor();
    applyOpenSpecAgents(editor);

    expect(updated).toEqual([PLAN_AGENT_ID, APPLY_AGENT_ID]);
    expect(defaults).toEqual([]);
    expect(removed).toEqual([]);
  });
});
