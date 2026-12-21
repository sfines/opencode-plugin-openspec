# Tasks

## 1. Setup and V2 behavior checks

- [x] 1.1 Replace the `@opencode-ai/plugin` and `@opencode-ai/sdk` peer dependencies with `@opencode/plugin@^2.6.6`, add `exports: { ".": "./dist/index.js" }`, set the version to `1.0.0`, add a `bun test` script, and verify `bun install` and `bun run build` succeed
- [x] 1.2 Test in a real OpenCode V2 session using a throwaway local plugin: check whether `edit` permission resources are project-relative or absolute, and what `agent.permissions` holds inside `ctx.agent.transform`. Record the results in design.md and verify that `openspec/*` blocks or allows edits as the planning-agent spec expects

## 2. Entry point and detection

- [x] 2.1 Rewrite `src/utils/detection.ts` as a synchronous `isOpenSpecProject(directory)` that checks `openspec/config.yaml` and `openspec/AGENTS.md`, and verify with unit tests covering the current, legacy, and non-OpenSpec layouts
- [x] 2.2 Rewrite `src/index.ts` as `Plugin.define({ id: "openspec", setup })`: detect with `ctx.location.directory` and register nothing when detection fails. Remove the V1 `config` hook and the duplicate detection in `config.ts`. Verify that `tsc --noEmit` passes and that no `@opencode-ai/*` import remains

## 3. Planning agent

- [x] 3.1 Define `PLAN_PERMISSIONS` as the ordered deny-first rule list from design.md, adjusted for the results of 1.2, with the OpenSpec skill IDs in a shared constant. Verify with unit tests that run a last-match-wins evaluator over the rules for each planning-agent spec scenario: openspec edit allowed, `src/` and root `AGENTS.md` edits denied, MCP and `generate_image` denied, shell allowlist, apply skill denied, only `explore` allowed as a subagent, and asks for external directories and `.env`
- [x] 3.2 Write the short planning-mode prompt in `src/prompts.ts`, which defers to the `openspec-*` skills without naming OpenSpec paths or commands. Verify with a unit test that the prompt mentions the skills and contains no `openspec/`, `specs/`, or `/openspec.` strings
- [x] 3.3 Register `openspec-plan` (`mode: "primary"`, name, description, color, `system`, permissions placed before the user's own rules) through `ctx.agent.transform`. Verify with a unit test using a fake `AgentEditor`, covering creation and a pre-existing user agent with its own rules

## 4. Apply agent

- [x] 4.1 Define `APPLY_PERMISSIONS` from design.md and verify with unit tests for each apply-agent spec scenario: code and `tasks.md` edits allowed, `openspec *` allowed, other shell commands ask, archive skill denied, apply skill allowed, external directories ask
- [x] 4.2 Write the short apply-mode prompt, which points to `openspec-apply-change`, and verify with the same kind of unit test as 3.2
- [x] 4.3 Register `openspec-apply` in the same transform and verify with fake-editor unit tests that both agents are created and that `build` and the default agent are not touched (no `editor.default` call, no `build` update)

## 5. Documentation

- [x] 5.1 Rewrite README.md for V2: the `plugins` config key, both agents and what each allows, the dependency on OpenSpec skills installed by `openspec init`, `/reload` after `openspec init`, how to allow test and build commands under `agents.openspec-apply.permissions`, and V1 users pinning `0.1.4`. Verify that every config snippet in it is valid against https://opencode.ai/config.json

## 6. Integration check

- [x] 6.1 Build the package, load it as a local plugin in OpenCode V2 in this repo, and verify: the `openspec` plugin is listed; both agents appear in the picker; `openspec-plan` can edit `openspec/changes/...` but is denied `src/index.ts` and `git commit`; `openspec-apply-change` is not advertised to `openspec-plan`; `openspec-apply` can edit `src/`; in a directory without `openspec/` neither agent appears

## Workflow follow-up

- Publish `1.0.0` to npm and test the installed package, not only the local copy.
- Archive the change after review.
