# Proposal

## Why

Bifröst can be installed as the global orchestrator: `install.sh --bifrost=link` symlinks `~/.claude/CLAUDE.md` to the repo's `bifrost/CLAUDE.md`, so its instructions load in every Claude Code session, including those that never use the pantheon, and they take the place of the user's own global `CLAUDE.md`. The user wants Bifröst only when they ask for it with `/bifrost`.

## What Changes

- **Single source moved**: `git mv bifrost/CLAUDE.md skills/bifrost/references/orchestrator.md`. The `bifrost/` folder disappears. `skills/bifrost/SKILL.md` reads the instructions from `references/orchestrator.md` and drops the "global orchestrator" wording (Activation Contract, step 2, the "already active" hard rule).
- **Activation only via `/bifrost`**: `skills/bifrost/SKILL.md` frontmatter gets `disable-model-invocation: true` (Claude Code field, seen in official plugins), so the model never loads it from its description; `model: opus` and `effort: medium` stay.
- **Installer without a Bifröst option**: `install.sh` drops `BIFROST_SRC`, the `--bifrost` help lines, the interactive question, the `--yes` default, `bifrost_link`, and `BIFROST_MODE`/`CLAUDE_MD_BACKUP` in `config_write`. `--bifrost=<any value>` prints a warning that the option no longer exists and the install continues. `cache_matches_repo` stops diffing the `bifrost` dir.
- **Automatic migration**: `install`, `update` and `uninstall` remove `~/.claude/CLAUDE.md` when it is a symlink to the repo's old `bifrost/CLAUDE.md` (the link is dangling after the move) and restore `CLAUDE_MD_BACKUP` from the config if that file exists. A `CLAUDE.md` that does not point there is left untouched. The rewritten config has no `CLAUDE_MD_BACKUP`.
- **Text that described a global Bifröst**: the orchestrator instructions (header lines about the session `CLAUDE.md`, "este archivo", the pantheon table row for Bifröst, the model note on "Bifröst global"), `README.md`, `ONBOARDING.md`, tests (`tests/install_test.sh`, `tests/fixtures/bin/claude`, `tests/language/language.test.mjs`) and the specs below.
- `README.md` section "Cambios en 1.22.0" and version `1.22.0` in `.claude-plugin/plugin.json`.

Out of scope: changing the content of Bifröst's orchestration rules beyond the activation wording; the specialists' own skills.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `bifrost-activation`: Bifröst is a skill only (REQ-001), the global symlink and the `skill` mode are removed (REQ-002, REQ-003), and REQ-004 becomes the retirement of the legacy symlink on install, update and uninstall.
- `pantheon-installer`: REQ-002 loses the `bifrost` option and gains the removed-flag warning; REQ-006 no longer writes `BIFROST_MODE` or the `CLAUDE.md` backup.
- `specialist-execution`: REQ-005 no longer describes a global Bifröst and points to the new source path.
- `munin-memory-backends`: REQ-006 checks the new source path.

## Impact

- Moved: `bifrost/CLAUDE.md` → `skills/bifrost/references/orchestrator.md`.
- Modified: `skills/bifrost/SKILL.md`, `install.sh`, `tests/install_test.sh`, `tests/fixtures/bin/claude`, `tests/language/language.test.mjs`, `README.md`, `ONBOARDING.md`, `.claude-plugin/plugin.json`.
- Existing users with the global symlink: the next `./install.sh install` or `update` retires it. The `bifrost-activation` Purpose line in the main spec still mentions the global mode; Hela updates it at archive time.
