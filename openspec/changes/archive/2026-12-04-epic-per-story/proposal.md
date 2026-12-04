# Proposal

## Why

Un trabajo con más de 3 historias hoy obliga a Skuld a parar y proponer partirlo, y después cada change se planifica, implementa y cierra en serie, en la misma rama. Una épica permite confirmar todas las historias de una vez, implementar en paralelo las independientes y cerrar cada una con su rama y su PR sin esperar a las demás.

## What Changes

- **Épica**: `openspec/epics/<épica>.md` con las historias, sus escenarios y dependencias, confirmada con un único `Sí, confirmo`. Un change por historia, `<épica>-<historia>`, que enlaza a la épica. Dos historias que tocan el mismo requisito: la segunda depende de la primera y se anota en la épica. Con una sola historia, el flujo de hoy. Al archivar la última historia, Hela mueve la épica a `openspec/epics/archive/` con fecha.
- **Paralelo**: hasta 3 Brokkr a la vez, cada uno en su worktree; el resto espera. Cada historia pasa por manuales, Heimdall y Hela al terminar, sin esperar a las demás y respetando dependencias. Con una historia en curso Brokkr se carga como skill con la ruta del worktree; con dos o más, vía `Agent` general-purpose `sonnet`/`medium` sin `isolation`.
- **Vár**: con más de una historia en curso no vigila y Bifröst lo dice; con una sola vigila como hoy, aceptando la ruta absoluta del worktree.
- **Git por historia**: Forseti crea sin preguntar la rama `<épica>-<historia>` (desde `main` si es independiente, desde la rama de su dependencia si no) y su worktree con `git worktree add`, y mueve allí la carpeta del change. Al archivar cada historia hace commit local sin preguntar (DEC-001). Con el permiso de la épica hace push y PR de cada historia, nunca merge; la PR apilada dice sobre cuál va y el orden de fusión.
- **BREAKING (regla git)**: Forseti deja de pedir permiso para ramas, worktrees y commits locales de historias de una épica; push y PR siguen necesitando permiso.

Fuera de alcance: Vár vigilando varias historias a la vez, fusión automática, cambios en plan mode.

## Capabilities

### New Capabilities

- `epic-workflow`: épica, historias en paralelo con su cierre, rama y PR por historia.

### Modified Capabilities

- `pantheon-handoff-contracts`: REQ-002, el `Sí, confirmo` de una épica cubre todas sus historias.
- `plan-drift-watch`: REQ-004, plan activo en un worktree y sin vigilancia con varias historias en curso.
- `specialist-execution`: REQ-001, Brokkr vía `Agent` con dos o más historias en curso.

## Impact

- `hooks/var/watch.ts` (`onApplyStarted`) y `hooks/var.test.tsx`.
- Textos: `bifrost/CLAUDE.md`, `skills/odin/`, `skills/skuld/`, `skills/brokkr/`, `skills/forseti/`, `skills/hela/`, `skills/heimdall/` (`SKILL.md` y `references/role.md`), `README.md`, versión `1.13.0` en `.claude-plugin/plugin.json`.
