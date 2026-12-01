# Proposal

## Why

Tres fricciones del flujo OpenSpec: los evals de plan mode suspenden respuestas correctas porque un juez inestable vota la línea de camino; un delta MODIFIED incompleto solo se descubre al archivar, cuando ya no hay quien lo corrija; y las pruebas manuales en la app quedan como casillas abiertas que nadie ejecuta y bloquean el cierre.

## What Changes

- **Línea de camino con regex**: en los casos `bifrost-plan-mode-*`, un grader `regex` exige `Camino: plan mode — <motivo>`; el grader `llm` solo juzga si la respuesta pregunta el camino u ofrece OpenSpec como alternativa. Todo grader `llm` del repo pide al juez una frase de motivo.
- **Deltas que no se rompen al archivar**: Skuld copia íntegro de `openspec/specs/` el requisito que modifica. `bun scripts/protocol.ts check <change>` falla si un MODIFIED no existe en la spec principal o le faltan escenarios (dice cuáles), y lo marca como pendiente de orden cuando el requisito llega con un change que el proposal, design o `decisions.md` declaran con `Orden de archivo: X antes que este change`. Skuld, Brokkr y Heimdall tratan un check fallido como bloqueo.
- **Pruebas manuales antes de Heimdall**: Skuld marca como manual en `tasks.md` la tarea que solo una persona puede hacer en la app. Tras Brokkr, si quedan manuales, Bifröst se las presenta al humano con sus pasos y espera a que estén hechas o dispensadas (la dispensa va a `decisions.md` y la casilla se marca como dispensada). Heimdall da CRITICAL ante cualquier casilla abierta.
- **BREAKING (comportamiento)**: una casilla abierta deja de ser un aviso que Hela pregunta y pasa a CRITICAL de Heimdall.

- **Specs principales en verde con `--strict`** (ampliación decidida durante el change para que T-9 se cumpla): MODIFIED de `specialist-execution/REQ-001`, `REQ-002` y `plan-drift-watch/REQ-008` con el texto del requisito acortado y los valores en escenarios, sin cambiar comportamiento; Purpose real de `pantheon-handoff-contracts` editado en la spec principal, porque un delta no puede cambiarlo.

Fuera de alcance: fuente única de modelo/esfuerzo, evals obligatorios al tocar skills, repo espejo, Purpose de relleno tras archive como mecanismo (aquí solo se corrige el de `pantheon-handoff-contracts`), script de archivado en lote.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `pantheon-evals`: la línea de camino se comprueba con regex y los graders `llm` piden motivo.
- `pantheon-handoff-contracts`: los MODIFIED se copian íntegros y `check` detecta los deltas que el archivo rechazaría.
- `change-closing`: pruebas manuales antes de Heimdall; las casillas abiertas son CRITICAL y Hela ya no pregunta por ellas.
- `specialist-execution`: REQ-001 y REQ-002 reescritos por debajo de 500 caracteres; mismos modelos y esfuerzos.
- `plan-drift-watch`: REQ-008 reescrito por debajo de 500 caracteres; mismo juicio.

## Impact

- `scripts/protocol.ts` (+ `hooks/var/plan.ts` si hace falta parsear bloques), `tests/protocol_test.sh` y `tests/fixtures/protocol/`.
- Evals: `evals/bifrost-plan-mode-{route,behavior}/graders/`, el resto de graders `type: llm` (`bifrost-close-chain`, `munin-mimir-empty`).
- Textos: `bifrost/CLAUDE.md` (Anti-waterfall, paso 3, tabla), `skills/skuld/`, `skills/brokkr/`, `skills/heimdall/`, `skills/hela/` (`SKILL.md` y `references/role.md`), `README.md`, versión `1.11.0` en `.claude-plugin/plugin.json`.
