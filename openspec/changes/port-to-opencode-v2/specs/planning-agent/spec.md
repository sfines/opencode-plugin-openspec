# Spec Delta

## Purpose

Provides the `openspec-plan` agent, which keeps a session in the OpenSpec planning phase: it can explore the project and write OpenSpec artifacts, and OpenCode's permissions stop it from changing implementation code.

## ADDED Requirements

### Requirement: Planning agent is a selectable primary agent
In an OpenSpec project, the plugin SHALL provide an agent with ID `openspec-plan` that the user can select as a session's primary agent. It SHALL have a description identifying it as the OpenSpec planning agent.

#### Scenario: Agent selectable
- **WHEN** the user opens the agent picker in an OpenSpec project
- **THEN** `openspec-plan` is listed as a primary agent with its description

### Requirement: Planning agent defers the workflow to OpenSpec skills
The planning agent's instructions SHALL state that it is in planning mode, cannot change implementation code, and must follow the installed OpenSpec skills for workflow steps. They SHALL NOT restate OpenSpec's directory layout or command names.

#### Scenario: Workflow request
- **WHEN** the user asks the planning agent to propose a change
- **THEN** the agent's instructions direct it to load the matching OpenSpec skill rather than follow a built-in procedure

### Requirement: Planning agent edits only OpenSpec artifacts
The planning agent SHALL be allowed to create and edit files under the project's `openspec/` directory and SHALL be denied every other edit, write, or patch inside the project.

#### Scenario: Editing a change artifact
- **WHEN** the planning agent edits `openspec/changes/<name>/proposal.md`
- **THEN** the edit proceeds without a permission prompt

#### Scenario: Editing implementation code
- **WHEN** the planning agent attempts to edit `src/index.ts`
- **THEN** the edit is denied

#### Scenario: Editing legacy root files
- **WHEN** the planning agent attempts to edit `AGENTS.md`, `project.md`, or `specs/foo/spec.md` at the project root
- **THEN** the edit is denied

### Requirement: Planning agent denies tools it does not explicitly allow
The planning agent SHALL deny every permission action that its rules do not explicitly allow or ask about, including MCP tools, media generation, and tools added by other plugins.

#### Scenario: Unlisted tool
- **WHEN** the planning agent attempts to use an MCP tool or `generate_image`
- **THEN** the action is denied

### Requirement: Planning agent can explore freely
The planning agent SHALL be allowed to read files, glob, grep, fetch web pages, search the web, and ask the user questions without a permission prompt.

#### Scenario: Reading code
- **WHEN** the planning agent reads `src/config.ts`
- **THEN** the read proceeds without a permission prompt

### Requirement: Planning agent shell access is limited
The planning agent SHALL be allowed to run `openspec` CLI commands and read-only inspection commands (`git status`, `git log`, `git diff`, `git show`, `ls`, `cat`, `find`, `grep`, `pwd`, `which`, `echo`, `env`, `printenv`). It SHALL be denied all other shell commands.

#### Scenario: OpenSpec CLI
- **WHEN** the planning agent runs `openspec status --change foo --json`
- **THEN** the command runs without a permission prompt

#### Scenario: Mutating command
- **WHEN** the planning agent runs `git commit -m x`, `npm install`, or `rm -rf src`
- **THEN** the command is denied

#### Scenario: Writing through an allowed command
- **WHEN** the planning agent runs an allowed command with an output redirect, such as `echo x >> src/index.ts`, or with `find -exec`, `find -delete`, or `env <command>`
- **THEN** the command is denied

### Requirement: Planning agent cannot load the apply skill
The planning agent SHALL be denied the `openspec-apply-change` skill, so the skill is neither advertised to nor loadable by the agent. It SHALL be allowed every other skill, including the planning and archive OpenSpec skills.

#### Scenario: Apply skill hidden
- **WHEN** the planning agent lists or tries to load `openspec-apply-change`
- **THEN** the skill is not advertised and loading it is denied

#### Scenario: Planning skills available
- **WHEN** the planning agent loads `openspec-explore`, `openspec-propose`, `openspec-update-change`, `openspec-sync-specs`, `openspec-archive-change`, or `openspec`
- **THEN** the skill loads without a permission prompt

### Requirement: Planning agent cannot escape its sandbox through subagents
The planning agent SHALL be allowed to launch only the read-only `explore` subagent and SHALL be denied launching any other subagent.

#### Scenario: Read-only subagent
- **WHEN** the planning agent launches the `explore` subagent
- **THEN** the subagent starts without a permission prompt

#### Scenario: Writing subagent
- **WHEN** the planning agent attempts to launch `general` or `openspec-apply`
- **THEN** the launch is denied

### Requirement: Planning agent asks before leaving the project
The planning agent SHALL ask the user before reading or editing paths outside the project.

#### Scenario: External path
- **WHEN** the planning agent reads a file outside the project directory
- **THEN** OpenCode asks the user for permission first
