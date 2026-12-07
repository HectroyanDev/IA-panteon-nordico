# Proposal

Épica: openspec/epics/saga.md

Orden de archivo: saga-senales antes que este change

## Why

Los fallos que se repiten en el panteón (el mismo tipo de hallazgo de Heimdall, el mismo desvío de Vár, la misma eval en rojo) se corrigen caso a caso y vuelven a aparecer, porque nadie mira las señales en conjunto. Con las señales ya guardadas (`saga-senales`), Saga las revisa cada semana y propone mejoras concretas a las skills con su evidencia, sin tocar nada.

## What Changes

- Nueva escena **Saga** (`skills/saga/`, `nordic-pantheon:saga`, `/saga`), segunda tras Midgard y con el mismo contrato (`skills/_shared/scenes.md`): hilo principal, `sonnet`/`medium`, artifact privado siempre en la misma URL, tarea programada local semanal (`0 9 * * 1`, `nordic-pantheon-saga`) (design D1).
- Lee desde su última ejecución las señales del almacén (`signals.ts list --since`) y los `decisions.md` de los changes archivados del repo del panteón y de cada repo que aparece en las señales (design D2).
- El modelo clasifica cada elemento nuevo en un tipo de fallo; un script determinista acumula las apariciones entre ejecuciones y decide qué es patrón (3 o más changes o planes distintos), qué es nuevo y qué es recurrente (design D3).
- Cada patrón sale con sus apariciones enlazadas a su origen, el cambio propuesto a `role.md` o `SKILL.md` y la eval que lo cubriría (design D4, D5).
- Saga no modifica ninguna skill, eval ni archivo del repo: solo escribe en su estado de escena (design D6). Los patrones aprobados los lleva Bifröst por plan mode (design D7).
- `bifrost/CLAUDE.md` (tabla del panteón, escenas, tabla de decisión), `skills/_shared/scenes.md`, `README.md` y versión `1.17.0`.

Depende de `saga-senales` (almacén y `scripts/signals.ts`); no toca sus requisitos, pero sin él Saga no tiene qué leer.

Fuera de alcance: implementar los patrones, crear las evals propuestas, migrar `drift.json` o `validation.json` antiguos, borrar señales.

## Frontend

- Arranque: `node skills/saga/scripts/build.mjs --state-dir tests/fixtures/saga/state --out /tmp/saga-preview --now 2026-12-14T09:00:00Z --next 2026-12-21T09:00:00Z` en `file:///tmp/saga-preview/`
- Informe con patrones: `file:///tmp/saga-preview/index.html` — abrir tras el arranque (fixture con un patrón nuevo y uno recurrente)
- Informe sin patrones: `file:///tmp/saga-preview-empty/index.html` — mismo comando con `--state-dir tests/fixtures/saga/state-empty --out /tmp/saga-preview-empty`

## Capabilities

### New Capabilities

- `saga-retrospective`: retrospectiva semanal de las señales del panteón con patrones, evidencia, propuestas y evals, publicada como escena.

### Modified Capabilities

Ninguna: Saga cumple el contrato de `pantheon-scenes` sin cambiarlo y solo lee el almacén de `pantheon-signals`.

## Impact

- Nuevos: `skills/saga/` (`SKILL.md`, `references/role.md`, `references/collect.md`, `scripts/patterns.mjs`, `scripts/build.mjs`, `assets/template.html`), `tests/saga/*.test.mjs`, `tests/fixtures/saga/`.
- Modificados: `bifrost/CLAUDE.md`, `skills/_shared/scenes.md`, `README.md`, `.claude-plugin/plugin.json`.
- Coste: una sesión `sonnet`/`medium` por semana; la clasificación crece con las señales nuevas de la semana.
