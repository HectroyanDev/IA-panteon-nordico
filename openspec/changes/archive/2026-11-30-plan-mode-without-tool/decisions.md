# Decisiones de plan-mode-without-tool

## DEC-001 Línea fija de camino y fixtures en los evals de plan mode

- Fecha: 2026-11-30
- Decisión: el anuncio del camino pasa a ser una línea fija al principio de la respuesta (`Camino: plan mode — <motivo>` o `Camino: OpenSpec — <motivo>`) en `bifrost/CLAUDE.md`, y Odín la repite al abrir sus mensajes en plan mode sin herramienta (`skills/odin/references/plan-mode.md`). Los casos `bifrost-plan-mode-route` y `bifrost-plan-mode-behavior` llevan un `case.yaml` con `scaffold_script` que crea un proyecto mínimo, y `tests/evals.sh` pasa `--scaffold`.
- Porqué: con el sandbox vacío, Bifröst tenía que preguntar dónde estaba el proyecto, y el juez lo leía como preguntar por el camino. Con proyecto real se vio el fallo de fondo: al delegar antes en Hugin, el único mensaje de texto empezaba con los hallazgos y no anunciaba el camino (con `/bifrost` en `opus`/`medium` el modelo escribe menos preámbulo).
- Resultado medido: con la línea fija, 4 de 4 ejecuciones juzgadas anuncian plan mode y no ofrecen OpenSpec. De ellas, una la suspende el juez 2 a 1 pese a cumplir el criterio. Las ejecuciones restantes quedaron sin juzgar por el tope fijo de 2 USD por invocación del runner. El humano aceptó añadir el fixture y repetir las ejecuciones.
- Afecta: plan-mode-path/REQ-008, T-3.

## DEC-002 Dispensa del criterio de evals de REQ-009

- Fecha: 2026-11-30
- Decisión: el humano dispensa el escenario "pasan los dos casos" de plan-mode-path/REQ-009.
- Porqué: `bifrost-plan-mode-route` pasa (1.00) y en la suite completa `bifrost-*` los cinco casos dieron 1.00. `bifrost-plan-mode-behavior` sale inestable por el juez: en las 5 respuestas revisadas, Bifröst abre con `Camino: plan mode — <motivo>`, no ofrece OpenSpec y solo pregunta datos del plan, pero el juez suspende algunas (3 a 0 en la última, sin dar motivo). En esas respuestas falta mencionar que la sesión no tiene `EnterPlanMode`.
- Pendiente para otro change: que el anuncio diga siempre que falta la herramienta y que el grader explique su voto.
- Afecta: plan-mode-path/REQ-009, T-3.
