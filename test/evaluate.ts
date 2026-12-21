import type { Effect, PermissionRule } from "../src/permissions";

// V2's default rules for every agent, as reported by OpenCode 2.6.6.
export const V2_BASE_POLICY: readonly PermissionRule[] = [
  { action: "*", resource: "*", effect: "allow" },
  { action: "read", resource: "*.env", effect: "ask" },
  { action: "read", resource: "*.env.*", effect: "ask" },
  { action: "read", resource: "*.env.example", effect: "allow" },
];

function wildcard(pattern: string): RegExp {
  const body = pattern
    .split("")
    .map((char) => {
      if (char === "*") return ".*";
      if (char === "?") return ".";
      return char.replace(/[.+^${}()|[\]\\]/g, "\\$&");
    })
    .join("");
  return new RegExp(`^${body}$`, "s");
}

function matches(pattern: string, value: string, action: string): boolean {
  if (wildcard(pattern).test(value)) return true;
  // A shell pattern ending in " *" also matches the command without arguments.
  return action === "shell" && pattern.endsWith(" *") && pattern.slice(0, -2) === value;
}

/** Mirrors V2 rule evaluation: last matching rule wins, no match means ask. */
export function evaluate(rules: readonly PermissionRule[], action: string, resource: string): Effect {
  let effect: Effect = "ask";
  for (const rule of rules) {
    if (matches(rule.action, action, action) && matches(rule.resource, resource, action)) {
      effect = rule.effect;
    }
  }
  return effect;
}
