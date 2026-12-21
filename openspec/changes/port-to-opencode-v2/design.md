# Design

## Context

The plugin is four small modules: `src/index.ts` (V1 entry), `src/config.ts` (V1 `config` hook that injects one agent), `src/utils/detection.ts` (file-existence check), and `src/prompts.ts` (persona prompt). See proposal.md for why it must change.

Three V2 constraints shape the approach:

- V2 has no mutable global config object. Agents are registered through `ctx.agent.transform(editor => ...)`, a synchronous transform that OpenCode can replay whenever it rebuilds the agent registry.
- Every V2 agent starts from a base policy of `{ action: "*", resource: "*", effect: "allow" }`, plus `ask` for `.env` reads. Agent rules are appended after it, and the last matching rule wins.
- A non-empty agent `system` replaces the provider's base prompt for that agent. Project instructions, skills, and references are still added.

## Goals / Non-Goals

**Goals:**
- Put each agent's whole permission policy in one ordered, reviewable rule list per agent.
- Keep the transforms pure and cheap so replaying them is safe.

**Non-Goals:**
- Gating built-in agents (for example, blocking `build` edits when no change is active). This is the deferred "scope 3". The design leaves room for it as a later opt-in plugin option, but nothing here implements it.
- Re-detecting OpenSpec without a reload.
- Checking that the OpenSpec skills are installed.

## Decisions

### Entry point: `Plugin.define` with detection in `setup`

```ts
export default Plugin.define({
  id: "openspec",
  async setup(ctx) {
    if (!isOpenSpecProject(ctx.location.directory)) return
    await ctx.agent.transform((editor) => {
      editor.update("openspec-plan", applyPlanAgent)
      editor.update("openspec-apply", applyApplyAgent)
    })
  },
})
```

Detection runs once in `setup`, outside the transform. It becomes a synchronous function that takes a directory, and the duplicate detection in `config.ts` (with its mock context) goes away.

*Alternative:* call `existsSync` inside the transform so a rebuild picks up a new `openspec/`. Rejected because transforms must avoid I/O, and V2 only rebuilds when something triggers it, so this would not reliably detect a new project anyway.

### Agent definitions as pure data plus an `update` callback

Each agent is built from exported constants (`PLAN_PERMISSIONS`, `APPLY_PERMISSIONS`, the two prompts) that the `editor.update` callbacks assign. Tests can then check the rule lists directly without a running OpenCode. Fields set: `mode: "primary"`, `name`, `description`, `system`, `color`, `permissions`.

`editor.update` creates the agent if it doesn't exist. If the user also defines `agents.openspec-plan` or `agents.openspec-apply` in config, the callback places the plugin's rules *before* the user's own rules for that agent. Because the last match wins, a user can deliberately adjust either agent, for example by allowing `bun test *` for the apply agent. Top-level `permissions` still come before agent rules, so the plugin's rules override them, and a broad global rule can't loosen the sandbox by accident.

*Alternative:* assign `permissions` in full and discard the user's per-agent rules. Rejected because users could then never allow their project's test or build commands for the apply agent.

**Verified in OpenCode 2.6.6 (task 1.2)** with a probe plugin and `opencode run --standalone`:

- Plugin agent transforms run before config agents are merged. `editor.get("<config agent>")` returns `undefined` inside the transform, and the agent's `agents.<id>.permissions` from config are appended *after* the plugin's rules in the final agent. So putting the plugin's rules first happens automatically: the transform assigns the plugin's list and never needs to find or reorder user rules.
- `editor.update` on a new ID starts the agent with V2's base policy already in `permissions` (`* * allow` and the `.env` rules). The planning agent *assigns* its full deny-first list, which replaces the base on purpose. The apply agent *appends* its guards to the existing list, which keeps the base.
- `edit` and `read` resources are project-relative paths, such as `openspec/changes/demo/notes.md`, so `openspec/*` matches as intended. The probe allowed an edit under `openspec/` and denied `src/index.ts` through the leading `* * deny`.

### Planning agent permissions: deny-all first

```text
*                   *                        deny
read                *                        allow
glob | grep         *                        allow
webfetch | websearch *                       allow
question            *                        allow
execute             *                        allow   (Code Mode; nested tools still check their own rules)
edit                openspec/*               allow
skill               *                        allow
skill               openspec-apply-change    deny
subagent            explore                  allow
shell               openspec *               allow
shell               git status * | git log * | git diff * | git show *   allow
shell               ls * | cat * | find * | grep * | pwd * | which * | echo * | env | printenv *   allow
shell               find * -exec * | -execdir * | -ok * | -okdir * | -delete*   deny
shell               *>*                      deny
external_directory  *                        ask
read                *.env | *.env.*          ask
read                *.env.example            allow
```

- The leading deny-all exists because V2's allow-all base policy would otherwise grant every unlisted tool. The `.env` rules are restored at the end because the `read * allow` rule would otherwise override the base policy's `.env` asks.
- Planning edits are limited to `openspec/*`, with no `edit * deny` needed, because the leading `* * deny` already covers edits.
- In V2, a shell pattern ending in ` *` also matches the bare command, so V1's separate `"openspec"` and `"openspec *"` entries collapse into one.
- Allowed inspection commands must not be able to write. `env` is allowed only bare, because `env <cmd>` runs any command. `find`'s executing and deleting forms are denied. Any command containing `>` is denied: the integration check (6.1) showed that V2's shell scanner does not treat a redirect target as an edit, so `echo x >> src/index.ts` wrote to code until this rule was added. Command substitution (`$(...)`) and `&&` chains are already split by the scanner and denied.
- Dropped V1 keys: `list`, `lsp`, `codesearch`, `doom_loop`, `todoread`, `todowrite`. They are not V2 Core actions, and todos are off by default.
- `subagent` is limited to `explore`. A subagent uses its own permissions, not its parent's, so allowing `general` would let the planning agent edit code through a child session.

*Alternative:* translate the V1 map one-to-one onto V2's allow-all base. Rejected because it silently grants MCP tools, image and video generation, and plugin tools.

### Apply agent permissions: base policy plus guards

```text
(V2 base: * * allow, .env asks)
shell               *                        ask
shell               openspec *               allow
shell               <same read-only list as the planning agent>   allow
skill               *                        allow
skill               openspec-archive-change  deny
external_directory  *                        ask
```

The apply agent needs full tool access to implement code, so it keeps the base allow and adds guards only where the workflow needs them. It doesn't include project-specific test or build allowances, because the plugin can't know the right commands for each project. Users add those under `agents.openspec-apply.permissions`, which come after the plugin's rules.

### Prompts: short planning-mode and apply-mode text as agent `instructions`

Each prompt is a few lines: the phase the agent is in, what it can and cannot change, and "use the installed OpenSpec skills (`openspec-*`) for each workflow step". It doesn't describe OpenSpec paths or commands.

The text goes in the Agent `instructions` field, not `system`. **Verified in OpenCode 2.6.6:** a `system` value replaces OpenCode's base prompt ("You are an AI agent running in OpenCode..."), while `instructions` is appended to the instruction-sources part and the base prompt is kept, so the agents keep OpenCode's own tool-use and environment guidance. The `instructions` object form (`{ selected, unselected }`) puts `unselected` text into *other* agents' prompts, which this plugin doesn't want, so both agents use the plain string form.

*Alternative:* keep the prompts in `system` as V1 did. Rejected: it discards the base prompt, and the plugin would have to re-explain tool use that OpenCode already covers.

### Packaging

- `dependencies: { "@opencode/plugin": "^2.6.6" }`. Remove `@opencode-ai/plugin` and `@opencode-ai/sdk`.
- `exports: { ".": "./dist/index.js" }`, keep the Bun build, and keep `main` for tooling.
- Bump to `1.0.0`. The 0.1.x line stays as the V1 release.

## Risks / Trade-offs

- [Edit rules may match absolute paths, not project-relative ones, so `openspec/*` would never match] → Resolved by task 1.2: resources are project-relative.
- [Other shell features could write files without an edit check, the way redirects did] → The planning agent allows only a short list of inspection commands, and `*>*` blocks redirects. Writes outside these, such as `git diff --output=<file>`, remain possible gaps. Consider reporting the redirect behavior to OpenCode as a scanner issue.
- [Config agents merge after plugin transforms in 2.6.6; a future OpenCode could change that order] → The integration check (6.1) confirms the order, and the README describes how user rules interact with the plugin's rules.
- [User per-agent rules can loosen the planning sandbox] → Intended: it takes explicit config for that agent ID. The README calls this out.
- [The apply agent asks for every non-read-only shell command, which can be noisy] → Accepted for safety. The README shows how to allow test and build commands under `agents.openspec-apply.permissions`.
- [The prompts rely on the OpenSpec skills being installed] → The README notes that `openspec init` installs them. The permissions still enforce the limits without them.
- [OpenSpec may rename skills, which would silently bypass the skill deny rules] → Keep the skill IDs in one constant and note them in the README. A failed deny only exposes a skill; it never loosens the edit sandbox.
- [Detection at load time means agents are missing right after `openspec init`] → Documented in the README: run `/reload`.

## Migration Plan

1. Publish `1.0.0` for V2 only. Users on OpenCode V1 pin `opencode-plugin-openspec@0.1.4`.
2. In the README, give the V2 config (`"plugins": ["opencode-plugin-openspec"]`) and link to OpenCode's V1 → V2 migration guide.
3. Rollback: users re-pin `0.1.4` on V1. There's nothing to roll back on V2, since the V1 build never ran there.

## Open Questions

None. The earlier question about `system` versus `instructions` was resolved in favor of `instructions` and verified against OpenCode 2.6.6.
