## MODIFIED Requirements

### Requirement: REQ-006 Especialistas agnósticos del backend
As a pantheon maintainer I want the specialists and Bifröst's instructions to name memory only as "Munin", so that switching the Munin backend needs no other edit.

Specialists other than Munin, and `skills/bifrost/references/orchestrator.md`, SHALL refer to memory as "Munin" without naming `mimir_*` tools or a specific backend.

#### Scenario: Revisión de referencias
- **WHEN** `mimir_` is searched in `skills/` excluding `skills/munin-mimir/` (which includes `skills/bifrost/references/orchestrator.md`)
- **THEN** there are no matches
