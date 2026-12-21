# Proposal

## Why

The plugin is built on the OpenCode V1 plugin API (`@opencode-ai/plugin`), and V1 plugin implementations do not run in OpenCode V2, so the plugin currently does nothing for V2 users. Its system prompt also describes a legacy OpenSpec layout (`openspec/AGENTS.md`, `specs/**/*.spec.md`, `/openspec.proposal`) that current OpenSpec no longer uses; current OpenSpec ships its workflow as skills (`openspec-explore`, `openspec-propose`, `openspec-apply-change`, ...). The plugin's lasting value is enforcing that workflow inside OpenCode through permissions, which prompts and skills alone cannot guarantee.

## What Changes

- **BREAKING**: Port the plugin to the OpenCode V2 plugin API (`@opencode/plugin`, `Plugin.define` with `setup(ctx)`), and register agents through `ctx.agent.transform` instead of the V1 `config` hook. Drop V1 support entirely; release as a new major version.
- **BREAKING**: Replace the architect-persona prompt with a short planning-mode prompt that defers the workflow to the installed OpenSpec skills.
- **BREAKING**: Express agent permissions as V2 ordered rule lists that start from deny-all, so tools not explicitly allowed (MCP tools, image/video generation, plugin tools) are not silently granted by V2's allow-all base policy.
- **BREAKING**: Narrow planning-agent edits to `openspec/**`. Drop the legacy `project.md`, root `AGENTS.md`, and root `specs/**` edit allowances.
- Gate OpenSpec skills per agent: the planning agent cannot see or load `openspec-apply-change`, and the apply agent cannot see or load `openspec-archive-change`.
- Add a new `openspec-apply` primary agent for implementing tasks from an OpenSpec change, with code edits allowed and the apply skill available. Leave the built-in `build` agent unchanged.
- Keep project detection based on `openspec/config.yaml` (with the legacy `openspec/AGENTS.md` fallback) at plugin load time.
- Update packaging (`@opencode/plugin` dependency, `exports`) and the README (V2 `plugins` config key, the two agents, and the reload needed after `openspec init`).

## Capabilities

### New Capabilities
- `project-detection`: How the plugin decides a location is an OpenSpec project and when it registers its agents.
- `planning-agent`: The `openspec-plan` agent: its prompt, its permission sandbox restricted to OpenSpec artifacts, and the skills it can use.
- `apply-agent`: The `openspec-apply` agent: its prompt, its permissions for implementing code from a change, and the skills it can use.

### Modified Capabilities
<!-- None: the project has no existing specs. -->

## Impact

- Code: `src/index.ts`, `src/config.ts`, `src/utils/detection.ts`, and `src/prompts.ts` are rewritten. The V1 types and hooks are removed.
- Dependencies: the `@opencode-ai/plugin` and `@opencode-ai/sdk` peer dependencies are replaced by `@opencode/plugin` (2.x).
- Users: V1 users must stay on the 0.1.x release. V2 users must change config from `plugin` to `plugins`. Anyone relying on the planning agent editing `project.md`, `AGENTS.md`, or root `specs/**` loses that access.
- Runtime: depends on the OpenSpec skills being installed (for example by `openspec init`) for the workflow guidance. Without them, the agents still enforce permissions but give less guidance.
