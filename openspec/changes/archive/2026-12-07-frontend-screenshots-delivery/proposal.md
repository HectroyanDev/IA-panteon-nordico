# Proposal

## Why

Quien revisa un cambio con pantallas tiene que levantar la app para ver el resultado, porque la entrega de Bifröst solo describe en texto lo que cambió. Heimdall ya valida el cambio con la app delante: si captura las pantallas en ese momento, la entrega puede enseñarlas.

## What Changes

- **Declaración de frontend**: el plan de Odín (plan mode) y el `proposal.md` de Skuld (OpenSpec) llevan una sección opcional `## Frontend` con las pantallas que hay que enseñar, cómo llegar a cada una y, si se sabe, cómo arrancar la app. Sin esa sección no hay capturas (design D1).
- **Captura en Heimdall**: con frontend declarado, Heimdall arranca la app, captura cada pantalla después de implementar en escritorio y en móvil, guarda los PNG en el scratchpad y su informe los lista por pantalla y tamaño (design D2, D3). Es la única escritura que hace.
- **Sin app**: si no consigue arrancarla o llegar a una pantalla, Heimdall devuelve la pregunta a Bifröst, que pregunta al humano con `AskUserQuestion` cómo arrancarla (comando o URL) o si se dispensan las capturas (design D4).
- **Entrega**: Bifröst envía cada captura con `SendUserFile` y una línea sobre qué enseña; si se dispensaron, lo dice. Nada se guarda en el repo.
- Sin frontend declarado, el flujo no cambia.

Fuera de alcance: capturas del estado anterior, adjuntarlas a la PR, guardarlas en el repo.

## Capabilities

### New Capabilities

- `frontend-screenshots`: declaración de pantallas, captura en Heimdall y entrega en el chat.

### Modified Capabilities

Ninguna: la sección `## Frontend` es opcional y no cambia los requisitos de `plan-mode-path` ni de `pantheon-handoff-contracts`.

## Impact

- `skills/odin/references/plan-mode.md` (plantilla del plan), `skills/odin/references/role.md`.
- `skills/skuld/SKILL.md`, `skills/skuld/references/role.md`.
- `skills/heimdall/SKILL.md`, `skills/heimdall/references/role.md`.
- `bifrost/CLAUDE.md` (fuente del `~/.claude/CLAUDE.md` global, enlazado por `install.sh`); `skills/bifrost/SKILL.md` solo lo lee y no cambia.
- `README.md` y versión `1.14.0` en `.claude-plugin/plugin.json`.
- Sin evals nuevos: el caso exigiría arrancar una app real dentro de `claude plugin eval`.
