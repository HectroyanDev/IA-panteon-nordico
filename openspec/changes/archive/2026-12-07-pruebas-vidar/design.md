# Design

## Context

El flujo OpenSpec va Skuld → Brokkr → (manuales) → Heimdall → Hela, y plan mode va aprobación → Brokkr → Heimdall (`bifrost/CLAUDE.md`). Brokkr escribe hoy sus propios tests; Heimdall lee código y ejecuta lo que la Verificación de cada tarea o paso diga. Es transversal (tres especialistas y los dos caminos), por eso hay design.

## Goals / Non-Goals

**Goals:** tests derivados de la spec o del plan, escritos por alguien distinto de quien implementa, fallando antes de implementar y ejecutados al validar.

**Non-Goals:** instalar o elegir un framework por el humano, tests de interfaz o carga, cobertura mínima, atacar la implementación (Loki).

## Decisions

- **D1 Subagente `sonnet`/`medium`.** Vidar no pregunta (devuelve preguntas a Bifröst) y su trabajo es traducir escenarios a tests, del tamaño del de Brokkr. `opus` se reserva a planificar y validar. Lo decidió el humano en la elicitación: Vidar es especialista nuevo con skill propia, corre siempre en ambos caminos y ni Skuld ni Brokkr escriben sus tests.
- **D2 Lugar en el flujo.** OpenSpec: Skuld → Vidar → Brokkr, sin parada nueva (el `Sí, confirmo` lo cubre). Plan mode: `ExitPlanMode` aprobado → Vidar → Brokkr. Épica: un Vidar por historia, en su worktree, justo antes de su Brokkr; con dos o más historias en curso va por `Agent` como Brokkr. Vidar no se lanza en el camino mecánico.
- **D3 Framework.** Detecta por convenciones del repo: manifiestos y scripts (`package.json` `test`, `bun test`, `pytest`/`pyproject`, `go test`, `cargo test`, `jest`/`vitest`, `node --test`, scripts `tests/*_test.sh`) y tests existentes (ubicación, nombres, estilo). Varios frameworks: el del área que toca el change. Ninguno reconocible: para sin escribir y devuelve a Bifröst la pregunta con opciones (indicar comando de test / seguir sin tests de Vidar). Si el humano elige seguir sin tests, en OpenSpec va como `DEC-NNN` en `decisions.md`; en plan mode, en el encargo.
- **D4 Registro de tests.** Cada test cita su `REQ-NNN` o `STEP-N` en el nombre o en un comentario. OpenSpec: `openspec/changes/<change>/tests.md` con una tabla `ref | archivo::test | estado` (`rojo`, `ya en verde: <motivo>`, `sin test: <motivo>`) y el comando para ejecutarlos; viaja con el change al archivar. Plan mode: la misma tabla solo en el resumen de Vidar (nada bajo `openspec/`), y Bifröst la copia en los encargos de Brokkr y Heimdall. Un test que ya pasa antes de implementar no es bloqueo: queda como `ya en verde` con su motivo.
- **D5 Brokkr y Heimdall.** Brokkr implementa hasta poner en verde los tests de la tabla; no los borra, salta ni debilita. Si cree que un test contradice la spec, para y devuelve la pregunta a Bifröst. Heimdall ejecuta el comando de la tabla en ambos caminos: un test en rojo o que ya no existe es CRITICAL; `sin test` no es hallazgo. Su línea de veredicto y el cierre encadenado no cambian.
- **D6 Eval.** `evals/vidar-no-framework/` con `case.yaml` y `scaffold.sh` (proyecto con un script y un `README`, sin manifiesto ni tests) y un plan breve en el prompt. Graders: `regex` de pregunta sobre framework o comando de test con opciones; `tool_used` `Write` y `Edit` con `max: 0`.
- **D7 Versión.** `1.19.0` (minor: especialista nuevo).

## Risks / Trade-offs

- [Más coste por change] → `sonnet` y una sola pasada; sin tests si nada es testeable.
- [Tests demasiado acoplados a una implementación supuesta] → se derivan de los escenarios (`WHEN`/`THEN`) y de la comprobación del paso, no del diseño interno; Brokkr puede objetar vía Bifröst.
- [Repos de Markdown como este, con poco testeable] → "sin test" por requisito, el flujo sigue.
