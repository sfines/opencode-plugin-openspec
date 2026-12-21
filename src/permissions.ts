export type Effect = "allow" | "ask" | "deny";

export interface PermissionRule {
  action: string;
  resource: string;
  effect: Effect;
}

export const OPENSPEC_SKILLS = {
  root: "openspec",
  explore: "openspec-explore",
  propose: "openspec-propose",
  update: "openspec-update-change",
  sync: "openspec-sync-specs",
  apply: "openspec-apply-change",
  archive: "openspec-archive-change",
} as const;

const rule = (action: string, resource: string, effect: Effect): PermissionRule => ({
  action,
  resource,
  effect,
});

// A trailing " *" also matches the bare command in V2.
const INSPECTION_COMMANDS = [
  "openspec *",
  "git status *",
  "git log *",
  "git diff *",
  "git show *",
  "ls *",
  "cat *",
  "find *",
  "grep *",
  "pwd *",
  "which *",
  "echo *",
  "env",
  "printenv *",
];

// Forms of allowed inspection commands that run or delete other things.
const UNSAFE_INSPECTION_FORMS = [
  "find * -exec *",
  "find * -execdir *",
  "find * -ok *",
  "find * -okdir *",
  "find * -delete*",
];

function inspectionShell(unsafeEffect: Effect): PermissionRule[] {
  return [
    ...INSPECTION_COMMANDS.map((command) => rule("shell", command, "allow")),
    ...UNSAFE_INSPECTION_FORMS.map((command) => rule("shell", command, unsafeEffect)),
  ];
}

// V2's base policy is restored after the broad read allow would override it.
const ENV_READS: PermissionRule[] = [
  rule("read", "*.env", "ask"),
  rule("read", "*.env.*", "ask"),
  rule("read", "*.env.example", "allow"),
];

/**
 * Full rule list for the planning agent. It replaces V2's allow-all base
 * policy, so anything not allowed here is denied.
 */
export const PLAN_PERMISSIONS: readonly PermissionRule[] = [
  rule("*", "*", "deny"),

  rule("read", "*", "allow"),
  rule("glob", "*", "allow"),
  rule("grep", "*", "allow"),
  rule("webfetch", "*", "allow"),
  rule("websearch", "*", "allow"),
  rule("question", "*", "allow"),
  rule("execute", "*", "allow"),

  rule("edit", "openspec/*", "allow"),

  rule("skill", "*", "allow"),
  rule("skill", OPENSPEC_SKILLS.apply, "deny"),

  rule("subagent", "explore", "allow"),

  ...inspectionShell("deny"),
  // The shell scanner does not treat redirect targets as edits, so an allowed
  // command could otherwise write files (`echo x > src/index.ts`).
  rule("shell", "*>*", "deny"),

  rule("external_directory", "*", "ask"),
  ...ENV_READS,
];

/**
 * Guards appended to V2's base policy for the apply agent.
 */
export const APPLY_PERMISSIONS: readonly PermissionRule[] = [
  rule("shell", "*", "ask"),
  ...inspectionShell("ask"),

  rule("skill", "*", "allow"),
  rule("skill", OPENSPEC_SKILLS.archive, "deny"),

  rule("external_directory", "*", "ask"),
];
