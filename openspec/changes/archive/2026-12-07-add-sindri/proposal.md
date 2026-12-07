# Proposal

## Why

Tras abrir Forseti una PR en GitHub, cada ronda de revisión obliga al humano a perseguir a mano comentarios sin resolver, checks en rojo y conflictos con la base, y a coordinar Brokkr y Forseti uno por uno. Sindri, compañero de Brokkr, "lima" el trabajo ya entregado: prepara la ronda entera y la aplica con un solo sí.

## What Changes

- Nuevo especialista **Sindri** (`skills/sindri/`, `references/role.md`), solo GitHub (`gh`), en el hilo principal (`sonnet`/`medium`) porque pregunta al humano.
- Arranque manual por ronda: `/sindri <PR>` o vía Bifröst, que lo ofrece tras abrir Forseti una PR. Sin tarea programada, sin vigilar ni hacer polling.
- Reúne de una PR propia los hilos sin resolver (inline y generales), los checks en rojo con su log, los conflictos con la base y las revisiones "changes requested" (script `scripts/collect.mjs`), y clasifica cada punto como arreglo, respuesta o discusión.
- Vista previa de la ronda (patrón de Tyr): arreglos para Brokkr, borradores de respuesta con su razonamiento, commit y push previstos, y los puntos fuera de alcance devueltos al humano. Nada cambia ni se publica sin un sí.
- Con el sí: Brokkr arregla, Forseti hace commit y push (orden completo abajo), Sindri responde en cada hilo atendido citando el commit y lo resuelve. Valida el CI de GitHub, no hay validación local aparte.
- Nunca fusiona, nunca vuelve a pedir revisión, no toca PRs ajenas (son de Tyr) ni implementa cambios de alcance. Con una PR ajena, fusionada o cerrada se detiene antes de la vista previa.
- Orden de la ronda aplicada: `gh pr checkout` si hace falta, Forseti trae la base si hay conflictos, Brokkr arregla y resuelve conflictos, Forseti hace commit y push, Sindri responde y resuelve hilos (design D4).
- Registro en el panteón: `bifrost/CLAUDE.md` (tabla del panteón, tabla de decisión, oferta tras Forseti), excepciones en Brokkr y Forseti para trabajar con la ronda aprobada, `README.md`, versión `1.14.0`.

Fuera de alcance: Bitbucket, merge, re-pedir revisión, PRs ajenas, cambios de alcance.

## Capabilities

### New Capabilities

- `pr-review-rounds`: rondas de revisión de una PR propia de GitHub preparadas por Sindri y aplicadas con un solo sí.

### Modified Capabilities

- `specialist-execution`: REQ-002, Sindri entre los especialistas que corren en el hilo principal.

## Impact

- Nuevo: `skills/sindri/` (`SKILL.md`, `references/role.md`, `scripts/collect.mjs`), `tests/sindri/collect.test.mjs`.
- Textos: `bifrost/CLAUDE.md`, `skills/brokkr/`, `skills/forseti/`, `README.md`; versión `1.14.0` en `.claude-plugin/plugin.json`.
- Sin eval en `evals/`: `claude plugin eval` solo simula MCP y Sindri usa `gh` por `Bash` (design D5).
