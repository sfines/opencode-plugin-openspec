import type { Agent } from "@opencode/plugin";
import type { AgentEditor } from "@opencode/plugin/promise/agent";
import { APPLY_PERMISSIONS, PLAN_PERMISSIONS } from "./permissions";
import { APPLY_AGENT_PROMPT, PLAN_AGENT_PROMPT } from "./prompts";

export const PLAN_AGENT_ID = "openspec-plan";
export const APPLY_AGENT_ID = "openspec-apply";

/**
 * Registers the OpenSpec agents. Runs as an agent transform, so it must stay
 * synchronous and free of I/O.
 *
 * Config entries for the same agent IDs merge after plugin transforms, so a
 * user's own `agents.<id>.permissions` still apply after these rules.
 */
export function applyOpenSpecAgents(editor: AgentEditor): void {
  editor.update(PLAN_AGENT_ID, (agent) => {
    agent.mode = "primary";
    agent.name = "OpenSpec Plan" as Agent.Name;
    agent.description = "Plans OpenSpec changes. Can edit OpenSpec artifacts only, never implementation code.";
    agent.color = "#FF6B6B";
    // `instructions` adds to OpenCode's base prompt instead of replacing it.
    agent.instructions = PLAN_AGENT_PROMPT;
    // Replaces V2's allow-all base policy: the list starts with deny-all.
    agent.permissions = PLAN_PERMISSIONS.map((rule) => ({ ...rule }));
  });

  editor.update(APPLY_AGENT_ID, (agent) => {
    agent.mode = "primary";
    agent.name = "OpenSpec Apply" as Agent.Name;
    agent.description = "Implements the tasks of an OpenSpec change.";
    agent.color = "#4ECDC4";
    agent.instructions = APPLY_AGENT_PROMPT;
    // Keeps V2's base policy and adds the workflow guards after it.
    agent.permissions = [...agent.permissions, ...APPLY_PERMISSIONS.map((rule) => ({ ...rule }))];
  });
}
