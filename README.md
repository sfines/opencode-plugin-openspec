# opencode-plugin-openspec

An OpenCode plugin that enforces the [OpenSpec](https://github.com/Fission-AI/OpenSpec) workflow inside OpenCode. It adds a planning agent that can't touch implementation code and an apply agent for implementing changes, and uses OpenCode's permissions to hold each one to its phase.

> **Requires OpenCode V2.** Version 1.x of this plugin supports OpenCode V2 only. On OpenCode V1, pin `opencode-plugin-openspec@0.1.4`.

## Motivation

AI agents asked to plan in OpenCode's normal build mode often start implementing before the plan is finished. OpenSpec's skills tell the agent not to, but that's only a prompt. This plugin makes it a rule: while you're planning, OpenCode itself denies edits to anything outside `openspec/`.

## Agents

The plugin adds two primary agents. Both appear only in OpenSpec projects.

### `openspec-plan` (OpenSpec Plan)

For exploring, proposing, updating, syncing, and archiving changes. It starts from **deny everything** and allows only:

- Reading, glob, grep, web fetch, web search, and asking you questions
- Editing files under `openspec/`
- The `openspec` CLI and read-only commands (`git status`/`log`/`diff`/`show`, `ls`, `cat`, `find`, `grep`, `pwd`, `which`, `echo`, `env`, `printenv`). `find` with `-exec`, `-ok`, or `-delete` is denied, and so is any command with an output redirect (`>`).
- Every skill except `openspec-apply-change`, which is hidden from this agent
- Only the read-only `explore` subagent, since other subagents could edit code on its behalf

It asks before going outside the project and before reading `.env` files. MCP tools, image or video generation, and tools from other plugins are denied.

### `openspec-apply` (OpenSpec Apply)

For implementing the tasks of a change with the `openspec-apply-change` skill. It keeps OpenCode's default access, including editing any project file, with these guards:

- It asks before every shell command except the `openspec` CLI and the read-only commands above.
- It can't load `openspec-archive-change`. Archive from `openspec-plan`.
- It asks before going outside the project.

The built-in agents (`build`, `plan`, and others) and your default agent are not changed.

## Requirements

- OpenCode V2
- An OpenSpec project: `openspec/config.yaml`, or the legacy `openspec/AGENTS.md`
- The OpenSpec skills (`openspec-explore`, `openspec-propose`, `openspec-apply-change`, and others), which `openspec init` installs. The agents defer the workflow to these skills. Without them the permissions still apply, but the agents have no workflow guidance.

## Installation

### For Humans

**Option 1: Let your agent do it (Recommended)**

Copy and paste this prompt to your LLM agent (Claude Code, AmpCode, Cursor, etc.):

```
Install opencode-plugin-openspec by following the instructions here:
https://raw.githubusercontent.com/Octane0411/opencode-plugin-openspec/main/README.md
```

**Option 2: Manual Installation**

Add the package to `plugins` in your OpenCode configuration, either globally in `~/.config/opencode/opencode.json` or in the project's `opencode.json` or `.opencode/opencode.json`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["opencode-plugin-openspec"]
}
```

OpenCode installs the plugin and applies the config change automatically.

### For LLM Agents

If you are an AI agent tasked with setting up this plugin, follow these steps:

**IMPORTANT**: Do NOT run `npm install` or any terminal commands. You only need to edit the configuration file.

1. **Locate Configuration**: Find the user's OpenCode configuration file, typically `~/.config/opencode/opencode.json` or `.opencode/opencode.json` in the workspace root.
2. **Read Configuration**: Read the content of the configuration file.
3. **Update Configuration**: Add `"opencode-plugin-openspec"` to the `plugins` array (OpenCode V2 uses `plugins`, not `plugin`). If the array does not exist, create it. Preserve all other settings.
   ```json
   {
     "plugins": ["opencode-plugin-openspec"]
   }
   ```
4. **Verify**: Tell the user the plugin has been added. OpenCode loads it automatically; no restart is needed.

## Usage

1. Open an OpenSpec project in OpenCode. If you only just ran `openspec init`, run `/reload` so the plugin detects it.
2. Select **OpenSpec Plan** and plan your change with the OpenSpec skills, for example `/opsx:propose`.
3. When the change is ready, switch to **OpenSpec Apply** and implement it, for example `/opsx:apply`.
4. Switch back to **OpenSpec Plan** to review and archive the change.

## Customizing

Rules you add under `agents.openspec-plan.permissions` or `agents.openspec-apply.permissions` apply after the plugin's rules, and the last matching rule wins. For example, to let the apply agent run your tests and build without asking:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "agents": {
    "openspec-apply": {
      "permissions": [
        { "action": "shell", "resource": "bun test *", "effect": "allow" },
        { "action": "shell", "resource": "bun run build *", "effect": "allow" }
      ]
    }
  }
}
```

Rules under these agent IDs can also loosen the planning sandbox, so add them deliberately. Top-level `permissions` come before the plugin's rules and don't override them.

## Development

1. Clone the repository:
   ```bash
   git clone https://github.com/Octane0411/opencode-plugin-openspec.git
   cd opencode-plugin-openspec
   ```

2. Install dependencies:
   ```bash
   bun install
   ```

3. Run the tests and typecheck:
   ```bash
   bun test
   bun run typecheck
   ```

4. Build the plugin:
   ```bash
   bun run build
   ```

5. Run watch mode for development:
   ```bash
   bun run watch
   ```

## License

MIT
