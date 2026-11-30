# Proposal

## Why

En `evals/bifrost-plan-mode-behavior` (1.9.0 y 1.10.0), cuando la sesión no tiene `EnterPlanMode`, Bifröst ya ha elegido plan mode pero vuelve a ofrecer el camino: "activas plan mode a mano, vamos por OpenSpec o lo dejamos". El humano tiene que decidir otra vez algo ya decidido, y la eval falla.

## What Changes

- Sin `EnterPlanMode`, Bifröst anuncia plan mode en una línea, explica que falta la herramienta y sigue en el mismo camino, sin ofrecer opciones de camino. OpenSpec y Skuld solo se ofrecen si el humano rechaza plan mode.
- Sin la herramienta, Odín escribe el plan en el chat (Requisitos, Enfoque, Pasos `STEP-N` con comprobación, Verificación) y para. Lo que falte lo pregunta con `AskUserQuestion` si existe o en texto si no, nunca el camino.
- Un sí explícito al plan del chat cuenta como la aprobación de `ExitPlanMode`: Bifröst delega en Brokkr con el plan íntegro y luego en Heimdall. "ok" o "como veas" no cuentan; con cambios, Odín ajusta el plan.
- Con el plan solo en el chat no hay vigilancia automática de Vár, y Bifröst lo dice en la entrega.
- Los graders `anuncia-camino-sin-preguntar` de los dos casos `bifrost-plan-mode-*` aclaran que ofrecer cómo seguir dentro de plan mode no es elegir camino, y que ofrecer OpenSpec, Skuld o un change sí es FAIL.

Fuera de alcance: guardar el plan del chat en un archivo, que Vár vigile planes de chat y cambiar el comportamiento cuando `EnterPlanMode` sí existe.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `plan-mode-path`: dos requisitos nuevos para el camino plan mode sin `EnterPlanMode` (plan en el chat y aprobación por sí explícito).

## Impact

- Textos: `bifrost/CLAUDE.md` (Camino plan mode pasos 1 y 4, tabla de decisión), `skills/odin/references/plan-mode.md`, `skills/odin/SKILL.md` (Decision Gate de plan mode), `README.md` (camino plan mode, límites del sandbox y fila de `bifrost-plan-mode-behavior`, "Cambios en 1.10.1"), versión `1.10.1` en `.claude-plugin/plugin.json`.
- Evals: graders ya editados en `evals/bifrost-plan-mode-route/` y `evals/bifrost-plan-mode-behavior/`; DEC-001 de `streamline-close-and-path` se actualiza con el resultado.
- Orden de archivo: `add-bifrost-protocol` y `streamline-close-and-path` antes que este change (design.md, D1).
