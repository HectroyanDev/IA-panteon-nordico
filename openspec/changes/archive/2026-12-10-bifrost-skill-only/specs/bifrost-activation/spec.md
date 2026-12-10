## MODIFIED Requirements

### Requirement: REQ-001 Bifröst como skill
As a pantheon user I want Bifröst to be only a skill I activate with `/bifrost`, so that it is not loaded in every session nor occupies my `~/.claude/CLAUDE.md`.

The plugin SHALL include the skill `nordic-pantheon:bifrost`, invoked with `/bifrost`, which applies the instructions in `skills/bifrost/references/orchestrator.md`. Those instructions MUST have a single source, that file; the `bifrost/` folder MUST NOT exist. The skill frontmatter MUST set `disable-model-invocation: true`, so the model never loads it from its description, and keep `model: opus` and `effort: medium`.

#### Scenario: Invocar Bifröst bajo demanda
- **WHEN** the human types `/bifrost` in a session with the plugin loaded
- **THEN** the session applies the instructions in `skills/bifrost/references/orchestrator.md` with `opus` and effort `medium`

#### Scenario: Una sola fuente
- **WHEN** `skills/bifrost/references/orchestrator.md` is edited in the repo with the plugin in `link` mode
- **THEN** the next `/bifrost` reflects the change without touching any other file, and `bifrost/CLAUDE.md` does not exist

#### Scenario: Not invoked by the model
- **WHEN** the human writes "orquesta esto con el panteón" without `/bifrost`
- **THEN** the model does not load `nordic-pantheon:bifrost`, because its frontmatter has `disable-model-invocation: true`

#### Scenario: No global Bifröst in the texts
- **WHEN** `skills/bifrost/`, `README.md`, `ONBOARDING.md` and `openspec/specs/` are searched for a global Bifröst or an installed `CLAUDE.md` (`Bifröst global`, `bifrost/CLAUDE.md`, `--bifrost=link`, `BIFROST_MODE`)
- **THEN** the only matches describe the removed flag or the migration of the legacy symlink

### Requirement: REQ-004 Restauración al desinstalar
As a pantheon user who had Bifröst installed globally I want the installer to retire the old `~/.claude/CLAUDE.md` symlink on its own, so that my sessions stop loading a dangling link and my previous `CLAUDE.md` comes back.

`install`, `update` and `uninstall` SHALL remove `~/.claude/CLAUDE.md` only when it is a symlink to the repo's `bifrost/CLAUDE.md` (dangling or not) and, if the config holds a `CLAUDE_MD_BACKUP` that exists, MUST move it back to `~/.claude/CLAUDE.md`. A `~/.claude/CLAUDE.md` that does not point to that path MUST stay untouched. The config written by `install` MUST NOT contain `CLAUDE_MD_BACKUP`.

#### Scenario: Restaurar backup
- **WHEN** `~/.claude/CLAUDE.md` is the legacy symlink, the config holds an existing `CLAUDE_MD_BACKUP` and the human runs `./install.sh install --yes`
- **THEN** `~/.claude/CLAUDE.md` is the original file again and the config has no `CLAUDE_MD_BACKUP`

#### Scenario: CLAUDE.md ajeno
- **WHEN** `~/.claude/CLAUDE.md` is a regular file or a symlink to another path and the human runs `install`, `update` or `uninstall`
- **THEN** the script does not touch it

#### Scenario: Legacy symlink without backup
- **WHEN** `~/.claude/CLAUDE.md` is the legacy symlink, `CLAUDE_MD_BACKUP` is empty and the human runs `./install.sh update`
- **THEN** `~/.claude/CLAUDE.md` no longer exists and `update` ends with success

#### Scenario: Migration on uninstall
- **WHEN** `~/.claude/CLAUDE.md` is the legacy symlink with an existing backup and the human runs `./install.sh uninstall`
- **THEN** `~/.claude/CLAUDE.md` is the original file again

## REMOVED Requirements

### Requirement: REQ-002 Bifröst global por symlink
**Reason**: Bifröst is only activated with `/bifrost`; the installer no longer links `~/.claude/CLAUDE.md`.
**Migration**: `install`, `update` and `uninstall` retire the legacy symlink and restore the backup (REQ-004).

### Requirement: REQ-003 Bifröst solo como skill
**Reason**: Skill-only is now the only behaviour, so there is no `--bifrost=skill` mode to choose.
**Migration**: Drop `--bifrost` from install commands; it only prints a warning (`pantheon-installer` REQ-002).
