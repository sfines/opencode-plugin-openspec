# Spec Delta

## Purpose

Decides whether the location where OpenCode V2 loads the plugin is an OpenSpec project, so that the OpenSpec agents appear only where the OpenSpec workflow applies.

## ADDED Requirements

### Requirement: Plugin loads under OpenCode V2
The plugin SHALL load as an OpenCode V2 plugin with a stable plugin ID of `openspec`. It SHALL NOT provide an OpenCode V1 entrypoint.

#### Scenario: Plugin appears in the V2 plugin list
- **WHEN** the plugin is listed under `plugins` in an OpenCode V2 configuration and OpenCode loads a location
- **THEN** the active plugin list for that location includes a plugin with ID `openspec`

#### Scenario: V1 is not supported
- **WHEN** an OpenCode V1 installation loads the package
- **THEN** the package provides no V1 hooks or agents

### Requirement: Agents register only in OpenSpec projects
The plugin SHALL register the `openspec-plan` and `openspec-apply` agents only when the plugin's location directory contains `openspec/config.yaml` or the legacy `openspec/AGENTS.md`.

#### Scenario: Current OpenSpec project
- **WHEN** the plugin loads in a directory that contains `openspec/config.yaml`
- **THEN** the agents `openspec-plan` and `openspec-apply` are available

#### Scenario: Legacy OpenSpec project
- **WHEN** the plugin loads in a directory that contains `openspec/AGENTS.md` but not `openspec/config.yaml`
- **THEN** the agents `openspec-plan` and `openspec-apply` are available

#### Scenario: Not an OpenSpec project
- **WHEN** the plugin loads in a directory that contains neither file
- **THEN** neither `openspec-plan` nor `openspec-apply` is available, and no other agent is changed

### Requirement: Detection happens at plugin load
The plugin SHALL decide whether a location is an OpenSpec project when the plugin loads for that location. A project initialized later SHALL get the agents after OpenCode reloads the plugin.

#### Scenario: OpenSpec initialized after load
- **WHEN** `openspec init` runs in a location where the plugin already loaded without detecting OpenSpec
- **THEN** the OpenSpec agents are not available until the plugin is reloaded, for example with `/reload`, and are available after the reload
