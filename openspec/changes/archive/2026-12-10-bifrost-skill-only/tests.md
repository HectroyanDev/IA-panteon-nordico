# Tests

Command: `bash tests/install_test.sh` (installer and repo-content cases; temp HOME, fake `claude`) and
`node --test tests/language/language.test.mjs` (the `node --test tests/language` directory form finds no tests on this Node version, with or without the change).

Current run (before implementation): install_test.sh 83 pass / 34 fail; language.test.mjs 24 pass / 1 fail.

Existing cases rewritten because they asserted the old behaviour: `c_bifrost_*` (symlink, backup, link to skill), `c_reinstall_keeps_backup` (removed), `c_uninstall_restores_backup` and `c_uninstall_foreign_claude_md` (replaced by the legacy/foreign cases), `c_idempotent`, `c_defaults_yes`, `c_interactive_*`, `c_config_contents`, `c_config_hugin_graphify`, `c_help`, `c_all_flags_no_questions`, `c_invalid_mode_and_bifrost` (now `c_invalid_mode`). Every `--bifrost=skill` was dropped from ordinary commands, the `seed_config` helper no longer writes `BIFROST_MODE`/`CLAUDE_MD_BACKUP`, and the repo copy / fixture `claude` no longer copy `bifrost/`.

| ref | archivo::test | estado |
| --- | --- | --- |
| bifrost-activation/REQ-001 | tests/install_test.sh::c_bifrost_skill_frontmatter | rojo |
| bifrost-activation/REQ-001 | tests/install_test.sh::c_bifrost_skill_loads_orchestrator | rojo |
| bifrost-activation/REQ-001 | tests/install_test.sh::c_bifrost_single_source | rojo |
| bifrost-activation/REQ-001 | tests/install_test.sh::c_bifrost_texts_no_global | rojo |
| bifrost-activation/REQ-001 | tests/language/language.test.mjs::STEP-2 (path now skills/bifrost/references/orchestrator.md) | rojo |
| bifrost-activation/REQ-001 | "Not invoked by the model" behaviour | sin test: model behaviour; only the frontmatter flag is testable (covered by c_bifrost_skill_frontmatter) |
| bifrost-activation/REQ-001 | "Invocar Bifröst bajo demanda" | sin test: needs a live Claude Code session (T-7 manual) |
| bifrost-activation/REQ-001 | openspec/specs/ part of "No global Bifröst in the texts" | sin test: stays red until Hela syncs the deltas into openspec/specs/ at archive, so it cannot gate Brokkr |
| bifrost-activation/REQ-004 | tests/install_test.sh::c_bifrost_legacy_install_restores_backup | rojo |
| bifrost-activation/REQ-004 | tests/install_test.sh::c_bifrost_legacy_install_no_backup | rojo |
| bifrost-activation/REQ-004 | tests/install_test.sh::c_bifrost_legacy_install_valid_target | rojo |
| bifrost-activation/REQ-004 | tests/install_test.sh::c_bifrost_legacy_update_restores_backup | rojo |
| bifrost-activation/REQ-004 | tests/install_test.sh::c_bifrost_legacy_update_no_backup | rojo |
| bifrost-activation/REQ-004 | tests/install_test.sh::c_bifrost_legacy_uninstall_restores_backup | rojo |
| bifrost-activation/REQ-004 | tests/install_test.sh::c_bifrost_legacy_uninstall_no_backup | rojo |
| bifrost-activation/REQ-004 | tests/install_test.sh::c_bifrost_foreign_file_untouched | rojo (install on a foreign file backs it up today) |
| bifrost-activation/REQ-004 | tests/install_test.sh::c_bifrost_foreign_symlink_untouched | ya en verde: the current installer already leaves a foreign symlink alone on update/uninstall; guards against regressions |
| bifrost-activation/REQ-004 | tests/install_test.sh::c_bifrost_foreign_symlink_keeps_backup | ya en verde: same guard; the backup must not move when the symlink is foreign |
| pantheon-installer/REQ-002 | tests/install_test.sh::c_bifrost_removed_flag (`link`, `skill`, `foo`: warning, exit 0, no CLAUDE.md) | rojo |
| pantheon-installer/REQ-002 | tests/install_test.sh::c_bifrost_removed_flag_with_other_flags | rojo |
| pantheon-installer/REQ-002 | tests/install_test.sh::c_defaults_yes (no CLAUDE.md, no Bifröst output) | rojo |
| pantheon-installer/REQ-002 | tests/install_test.sh::c_all_flags_no_questions, c_interactive_answers, c_interactive_defaults, c_interactive_partial_flags, c_hugin_prompt_only, c_hugin_prompt_graphify, c_hugin_interactive_invalid and the Mimisbrunnr prompt case (no Bifröst question) | rojo |
| pantheon-installer/REQ-002 | tests/install_test.sh::c_help (help does not list `--bifrost`) | rojo |
| pantheon-installer/REQ-002 | tests/install_test.sh::c_bifrost_installer_source_clean (no `BIFROST_SRC`, `bifrost_link`, `--bifrost=link\|skill` in install.sh) | rojo |
| pantheon-installer/REQ-002 | tests/install_test.sh::c_invalid_mode | ya en verde: invalid `--mode` still aborts; the `--bifrost=global` abort check was removed |
| pantheon-installer/REQ-006 | tests/install_test.sh::c_bifrost_clean_install | rojo |
| pantheon-installer/REQ-006 | tests/install_test.sh::c_config_contents, c_config_hugin_graphify (no `BIFROST_MODE`/`CLAUDE_MD_BACKUP`, no CLAUDE.md) | rojo |
| pantheon-installer/REQ-006 | tests/install_test.sh::c_idempotent (foreign CLAUDE.md untouched, no backup) | rojo |
| pantheon-installer/REQ-006 | existing Vár / GRAPHIFY_INSTALLED_BY preservation cases (c_var_*, c_reinstall_keeps_graphify_by) | ya en verde: unchanged by the change; they now seed a config without the legacy keys |
| specialist-execution/REQ-005 | tests/install_test.sh::c_bifrost_orchestrator_not_global (no `Bifröst global`/`este archivo`/`sesión (global)`/`sin frontmatter`; table row says `/bifrost`, `opus`, `medium`) | rojo |
| specialist-execution/REQ-005 | "Bifröst bajo demanda" (opus applies for the turn only) | sin test: model/runtime behaviour (T-7 manual) |
| specialist-execution/REQ-005 | "Bifröst global" (request without `/bifrost`) | sin test: model behaviour; the installer half (no CLAUDE.md) is covered by c_bifrost_clean_install |
| munin-memory-backends/REQ-006 | tests/install_test.sh::c_bifrost_no_mimir_refs | ya en verde: `grep -rn mimir_ skills --exclude-dir=munin-mimir` is empty today; it must stay empty once `orchestrator.md` moves into `skills/` |

## Notes for Brokkr

- The warning for `--bifrost=<any>` only has to contain the literal `--bifrost`; the cases do not pin the rest of the text.
- Legacy cases use a dangling link `<repo>/bifrost/CLAUDE.md` (the folder is gone in the test repo copy) and one case with the target present.
- `c_bifrost_texts_no_global` lets README.md and ONBOARDING.md keep matches only on lines that contain one of: `ya no existe`, `no longer`, `removed`, `retirad`, `elimin`, `migra`, `legacy`, `heredad`, `antigu`, `1.22`. Write the removed-flag and migration lines with one of those words.
- `c_bifrost_orchestrator_not_global` expects the table row to start with `| **Bifröst**`.
