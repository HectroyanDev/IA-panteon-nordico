# Proposal

## Why

Sobre 486 ejecuciones de subagentes medidas, Tyr se lleva el 37 % del gasto (`opus`, $0.98 de mediana), Heimdall `opus` el 11 % ($1.64) y Skuld el 9 % ($1.90). La salida es el 10–30 % del coste y el resto es caché; bajar de `high` a `medium` ahorra un 15–35 % estimado por ejecución. Hoy casi todo corre con esfuerzo alto aunque el resultado no mejore, y no hay forma de gastar más solo donde un fallo cuesta caro.

## What Changes

- Reparto de modelo y esfuerzo: Skuld, Odín y `/bifrost` pasan a `opus`/`medium`; Tyr y sus tres lentes a `opus`/`medium`; Forseti, Hela y Midgard a `sonnet`/`low`. Heimdall sigue en `opus`/`high` (en `sonnet` salió más caro por ejecución, $2.82). Brokkr, Hugin, Bragi, Hugin-graphify y Munin no cambian.
- Escalada en cambios críticos: si un change o un plan toca autenticación/permisos, pagos/dinero, multi-tenant, migraciones de datos o criptografía, Bifröst pregunta antes de cargar a Heimdall si subir a `xhigh`; en una PR así, se propone `high` para Tyr y sus lentes. Si el humano marca el cambio o la PR como crítica, se escala sin preguntar.
- Juez de Vár: el juicio automático pasa a `sonnet`/`medium`; `/var` a mano sigue en `opus`/`high`.
- Tabla del panteón (`bifrost/CLAUDE.md`), `README.md` y specs muestran los mismos valores que los `SKILL.md`.

Fuera de alcance: cambiar el modelo de Heimdall, el de `/var` o el de los especialistas que no se nombran; medir de nuevo el gasto (se hará con `scripts/token-report.ts` tras usarlo).

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `specialist-execution`: nuevos valores de modelo y esfuerzo (REQ-001, REQ-002, REQ-005) y escalada en cambios críticos (REQ-006 nuevo).
- `plan-drift-watch`: el juicio de alineación (REQ-008) pasa a `sonnet`/`medium`. Esta capability la crea `add-var-drift-watcher`, aún abierto.

## Impact

- Frontmatter de `skills/{skuld,odin,bifrost,tyr,forseti,hela,midgard}/SKILL.md`.
- `bifrost/CLAUDE.md` (tabla del panteón, especialistas en subagente, escalada; `~/.claude/CLAUDE.md` es un symlink a este archivo en modo `link`), `skills/tyr/` (`SKILL.md`, `references/reviewers.md`), `README.md`, versión `1.10.0` en `.claude-plugin/plugin.json`.
- `hooks/var/watch.ts` y `hooks/var.test.tsx`.
- Orden de archivo: `add-var-drift-watcher` y `add-bifrost-protocol` antes que este change (design.md, D4).
