## MODIFIED Requirements

### Requirement: REQ-002 Modo interactivo y flags
As a pantheon user I want the installer to ask only the options that still exist and to warn me about the removed `--bifrost` flag, so that old install commands keep working without setting up a global Bifröst.

`install` SHALL ask interactively each option (`mode`, `munin`, `hugin`) it does not receive by flag, and also `mimir` when the Munin backend is `mimir`, `claude mcp get mimisbrunnr` fails and `--mimir` is not given. With `--yes`, options without a flag MUST take their default value (`mode=link`, `munin=mimir`, `hugin=plain`, `mimir=install`) without asking. An invalid flag value MUST abort without changes. `install` MUST NOT ask anything about Bifröst; `--bifrost=<any value>` MUST print a warning that the option no longer exists and the install MUST continue without creating `~/.claude/CLAUDE.md`.

#### Scenario: Todo por flags
- **WHEN** the human runs `./install.sh install --mode=link --munin=memory --hugin=plain`
- **THEN** the script asks no question and applies those options

#### Scenario: Flag no válido
- **WHEN** the human runs `./install.sh install --munin=engram`
- **THEN** the script reports the valid values and exits with a non-zero code without changing anything

#### Scenario: Flag de Hugin no válido
- **WHEN** the human runs `./install.sh install --hugin=ctags`
- **THEN** the script reports that the valid values are `plain` and `graphify` and exits with a non-zero code without changing anything

#### Scenario: Flag de Mimir no válido
- **WHEN** the human runs `./install.sh install --mimir=maybe`
- **THEN** the script reports that the valid values are `install` and `skip` and exits with a non-zero code without changing anything or calling `claude`

#### Scenario: Valores por defecto
- **WHEN** the human runs `./install.sh install --yes`
- **THEN** the script installs in `link` mode, with Munin `mimir` and Hugin `plain`, without asking, without installing graphify and without creating `~/.claude/CLAUDE.md`, and installs the Mimisbrunnr MCP if `claude mcp get mimisbrunnr` fails

#### Scenario: Pregunta del backend de Hugin
- **WHEN** the human runs `./install.sh install --mode=link --munin=memory` without `--yes`
- **THEN** the script asks only the Hugin backend, with `plain` as default

#### Scenario: Pregunta de instalar Mimisbrunnr
- **WHEN** `claude mcp get mimisbrunnr` fails and the human runs `./install.sh install --mode=link --munin=mimir --hugin=plain` without `--yes`
- **THEN** the script asks only whether to install the Mimisbrunnr MCP, with `install` as default

#### Scenario: Sin pregunta de Mimisbrunnr si ya está registrado
- **WHEN** `claude mcp get mimisbrunnr` succeeds and the human runs `./install.sh install --mode=link --munin=mimir --hugin=plain` without `--yes`
- **THEN** the script asks no question

#### Scenario: Sin pregunta de Mimisbrunnr con Munin memory
- **WHEN** `claude mcp get mimisbrunnr` fails and the human runs `./install.sh install --mode=link --munin=memory --hugin=plain` without `--yes`
- **THEN** the script asks no question and neither builds nor registers Mimisbrunnr

#### Scenario: Removed Bifröst flag
- **WHEN** the human runs `./install.sh install --yes --bifrost=link` (or `--bifrost=skill`, or any other value)
- **THEN** the script prints a warning that `--bifrost` no longer exists, ends with success and `~/.claude/CLAUDE.md` is not created

### Requirement: REQ-006 Configuración persistida
As a pantheon user I want the config to keep only the options that still exist, so that nothing in it suggests a global Bifröst.

`install` SHALL write `${XDG_CONFIG_HOME:-~/.config}/nordic-pantheon/config` with the install options (mode, Munin and Hugin backends), `GRAPHIFY_INSTALLED_BY` and Vár's watch (`VAR_ENABLED`, `VAR_MINUTES`, `VAR_TOOL_CALLS`). It MUST NOT write `BIFROST_MODE` nor `CLAUDE_MD_BACKUP`. Reinstalling MUST overwrite the values without losing a non-empty `GRAPHIFY_INSTALLED_BY` or the previous Vár values.

#### Scenario: Config tras instalar
- **WHEN** `./install.sh install --mode=link --munin=memory --hugin=plain` finishes on a clean `HOME`
- **THEN** the config file contains `INSTALL_MODE=link`, `MUNIN_BACKEND=memory` and `HUGIN_BACKEND=plain`, contains neither `BIFROST_MODE` nor `CLAUDE_MD_BACKUP`, and `~/.claude/CLAUDE.md` does not exist

#### Scenario: Reinstalar conserva quién instaló graphify
- **WHEN** the config says `GRAPHIFY_INSTALLED_BY=pipx` and the human reinstalls with `--hugin=graphify` or `--hugin=plain`
- **THEN** the config still says `GRAPHIFY_INSTALLED_BY=pipx`

#### Scenario: Umbrales de Vár por defecto
- **WHEN** `./install.sh install --yes` finishes without a previous config
- **THEN** the config file contains `VAR_ENABLED=on`, `VAR_MINUTES=10` and `VAR_TOOL_CALLS=40`

#### Scenario: Reinstalar conserva los umbrales de Vár
- **WHEN** the config says `VAR_MINUTES=15` and `VAR_TOOL_CALLS=60` and the human reinstalls with other options
- **THEN** the config still says `VAR_MINUTES=15` and `VAR_TOOL_CALLS=60`

#### Scenario: Reinstalar conserva la vigilancia desactivada
- **WHEN** the config says `VAR_ENABLED=off` and the human reinstalls with other options
- **THEN** the config still says `VAR_ENABLED=off`
