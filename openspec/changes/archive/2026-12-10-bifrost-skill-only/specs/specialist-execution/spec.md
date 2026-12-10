## MODIFIED Requirements

### Requirement: REQ-005 Modelo y esfuerzo de Bifröst
As a pantheon user I want `/bifrost` to orchestrate with `opus` and effort `medium`, so that it decides the steps well without paying high effort on every turn.

The `/bifrost` skill SHALL set model `opus` and effort `medium`, with the same duration rule as the main-thread specialists. There is no global Bifröst: without `/bifrost`, the session MUST NOT apply Bifröst's instructions.

#### Scenario: Bifröst bajo demanda
- **WHEN** the human types `/bifrost` with a request in a session with `sonnet`
- **THEN** that turn runs with `opus` and effort `medium`, and the human's next message goes back to `sonnet`

#### Scenario: Bifröst global
- **WHEN** the human writes a request without `/bifrost` after installing the plugin
- **THEN** Bifröst is not active, and `~/.claude/CLAUDE.md` was not created or replaced by the installer

#### Scenario: Fila de Bifröst en la tabla
- **WHEN** the Bifröst row of the pantheon table in `skills/bifrost/references/orchestrator.md` is read
- **THEN** it shows `opus`, `medium` for `/bifrost`, the same as `skills/bifrost/SKILL.md`, and does not describe a global session mode
