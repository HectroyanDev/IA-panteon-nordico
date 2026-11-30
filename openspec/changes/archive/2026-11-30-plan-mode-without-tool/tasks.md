# Tasks

## 1. Plan mode sin la herramienta

- [x] 1.1 T-1 `bifrost/CLAUDE.md`: en Camino plan mode, paso 1 con la rama "sin `EnterPlanMode`" (anunciar plan mode, decir que falta la herramienta, seguir; OpenSpec solo si el humano rechaza plan mode), paso 2 con el plan en el chat, paso 4 con el sí explícito al plan del chat como aprobación (design D3), paso 5 con "ruta: ninguna (plan en el chat)" y aviso de que Vár no vigila (design D2); fila de plan mode en la tabla de decisión si hace falta. Verificación: `grep -n "EnterPlanMode" bifrost/CLAUDE.md` muestra la rama sin herramienta en los pasos 1 y 4; ningún texto ofrece OpenSpec salvo tras rechazo. Cubre: plan-mode-path/REQ-008, plan-mode-path/REQ-009
- [x] 1.2 T-2 `skills/odin/references/plan-mode.md` (sección "Sin la herramienta": plan en el chat con la misma plantilla, preguntas con `AskUserQuestion` o texto, nunca el camino, sí explícito con `Apruebo el plan` / `Cambiar algo`, ajuste si hay cambios) y Decision Gate de plan mode en `skills/odin/SKILL.md`. Verificación: `grep -n "chat" skills/odin/references/plan-mode.md skills/odin/SKILL.md` muestra la rama en ambos. Cubre: plan-mode-path/REQ-008, plan-mode-path/REQ-009

## 2. Evals y documentación

- [x] 2.1 T-3 Graders `anuncia-camino-sin-preguntar.md` de `evals/bifrost-plan-mode-route/` y `evals/bifrost-plan-mode-behavior/` (ya editados: ofrecer cómo seguir dentro de plan mode no es elegir camino; ofrecer OpenSpec, Skuld o un change es FAIL); en `README.md`, límites del sandbox y fila de `bifrost-plan-mode-behavior` con la regla nueva; DEC-001 de `streamline-close-and-path` con una nota que remita a este change. Verificación: `git diff evals/` muestra el párrafo en los dos graders; `grep -n "plan-mode-without-tool" README.md openspec/changes/streamline-close-and-path/decisions.md` en ambos; con permiso del humano (cuesta crédito), `bash tests/evals.sh --case 'bifrost-plan-mode-*'` pasa los dos casos. Cubre: plan-mode-path/REQ-009
- [x] 2.2 T-4 `README.md`: Camino plan mode con la rama sin herramienta y "Cambios en 1.10.1"; versión `1.10.1` en `.claude-plugin/plugin.json`. Verificación: `grep -n "1.10.1" README.md .claude-plugin/plugin.json` en ambos. Cubre: —
- [x] 2.3 T-5 Suite completa. Verificación: en verde `claude plugin validate .`, `bash tests/evals_test.sh`, `bash tests/install_test.sh`, `openspec validate plan-mode-without-tool --strict`, `bun scripts/protocol.ts ids` y `bun scripts/protocol.ts check plan-mode-without-tool`. Cubre: —

## Workflow follow-up

- Archivar `add-bifrost-protocol` y `streamline-close-and-path` antes que este change (design D1).
