# Spec Delta

## Purpose

Provides the `openspec-apply` agent, which a user selects on purpose to implement the tasks of an OpenSpec change. It keeps implementation work tied to the OpenSpec apply workflow while leaving the built-in agents unchanged.

## ADDED Requirements

### Requirement: Apply agent is a selectable primary agent
In an OpenSpec project, the plugin SHALL provide an agent with ID `openspec-apply` that the user can select as a session's primary agent. It SHALL have a description identifying it as the agent for implementing OpenSpec changes.

#### Scenario: Agent selectable
- **WHEN** the user opens the agent picker in an OpenSpec project
- **THEN** `openspec-apply` is listed as a primary agent with its description

### Requirement: Apply agent defers the workflow to the apply skill
The apply agent's instructions SHALL state that it implements tasks from an OpenSpec change and must follow the installed `openspec-apply-change` skill. They SHALL NOT restate OpenSpec's directory layout or command names.

#### Scenario: Implementation request
- **WHEN** the user asks the apply agent to implement a change
- **THEN** the agent's instructions direct it to load `openspec-apply-change` rather than follow a built-in procedure

### Requirement: Apply agent can edit project files
The apply agent SHALL be allowed to create and edit files anywhere inside the project, including implementation code and OpenSpec artifacts such as a change's task list.

#### Scenario: Editing code
- **WHEN** the apply agent edits `src/index.ts`
- **THEN** the edit proceeds without a permission prompt

#### Scenario: Checking off a task
- **WHEN** the apply agent edits `openspec/changes/<name>/tasks.md`
- **THEN** the edit proceeds without a permission prompt

### Requirement: Apply agent asks before unlisted shell commands
The apply agent SHALL be allowed to run `openspec` CLI commands and the same read-only inspection commands as the planning agent. It SHALL ask the user before running any other shell command.

#### Scenario: OpenSpec CLI
- **WHEN** the apply agent runs `openspec instructions apply --change foo --json`
- **THEN** the command runs without a permission prompt

#### Scenario: Other command
- **WHEN** the apply agent runs `bun test`
- **THEN** OpenCode asks the user for permission first

### Requirement: Apply agent cannot archive changes
The apply agent SHALL be denied the `openspec-archive-change` skill, so archiving a change happens from the planning agent. It SHALL be allowed every other skill, including `openspec-apply-change`.

#### Scenario: Archive skill hidden
- **WHEN** the apply agent lists or tries to load `openspec-archive-change`
- **THEN** the skill is not advertised and loading it is denied

#### Scenario: Apply skill available
- **WHEN** the apply agent loads `openspec-apply-change`
- **THEN** the skill loads without a permission prompt

### Requirement: Apply agent asks before leaving the project
The apply agent SHALL ask the user before reading or editing paths outside the project.

#### Scenario: External path
- **WHEN** the apply agent edits a file outside the project directory
- **THEN** OpenCode asks the user for permission first

### Requirement: Built-in agents are unchanged
Registering the OpenSpec agents SHALL NOT change the prompt, permissions, or default selection of OpenCode's built-in agents.

#### Scenario: Build agent untouched
- **WHEN** the plugin is active in an OpenSpec project
- **THEN** the `build` agent's permissions and the configured default agent are the same as without the plugin
