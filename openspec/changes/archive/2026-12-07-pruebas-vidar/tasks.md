# Tasks

## 1. Vidar

- [x] 1.1 T-1 `skills/vidar/SKILL.md` (`context: fork`, `model: sonnet`, `effort: medium`) y `references/role.md`: entradas (change o plan), detección de framework y parada sin él (D3), un test por `REQ-NNN`/`STEP-N` testeable que falla antes de implementar, "sin test: <motivo>", `tests.md` en OpenSpec y nada bajo `openspec/` en plan mode (D4), sin código de producción. Verificación: `claude plugin validate .` en verde; `grep -n "sin test\|tests.md\|openspec/" skills/vidar/SKILL.md` lo muestra en Hard Rules o pasos. Cubre: spec-tests/REQ-001, specialist-execution/REQ-001
- [x] 1.2 T-2 `evals/vidar-no-framework/` (`case.yaml`, `scaffold.sh`, `prompt.md`, graders) según D6. Verificación: `bash tests/evals_test.sh` en verde. Cubre: pantheon-evals/REQ-014

## 2. Panteón

- [x] 2.1 T-3 `bifrost/CLAUDE.md`: fila de Vidar en la tabla del panteón (subagente, `sonnet`, `medium`), tabla de decisión, Anti-waterfall (Skuld → Vidar → Brokkr), Camino plan mode (Vidar tras aprobar, tabla de tests en los encargos), Épicas (Vidar por historia, `Agent` con 2+), listas de subagente. Replicar en `skills/bifrost/SKILL.md` si repite la regla. Verificación: `grep -n "Vidar" bifrost/CLAUDE.md` lo muestra en esas partes. Cubre: spec-tests/REQ-001, specialist-execution/REQ-001, plan-mode-path/REQ-004, plan-mode-path/REQ-009, pantheon-handoff-contracts/REQ-002
- [x] 2.2 T-4 Roles: Skuld no escribe tests de Vidar; Brokkr implementa contra la tabla sin tocar sus tests (D5); Heimdall ejecuta los tests de la tabla en ambos caminos y rojo o ausente es CRITICAL. Verificación: `grep -n "Vidar" skills/skuld/references/role.md skills/brokkr/references/role.md skills/heimdall/references/role.md skills/heimdall/SKILL.md` con resultado en cada uno. Cubre: spec-tests/REQ-001, plan-mode-path/REQ-006, change-closing/REQ-001
- [x] 2.3 T-5 `README.md` (tabla del panteón, sección de Vidar, flujo, evals, "Cambios en 1.19.0") y versión `1.19.0` en `.claude-plugin/plugin.json`. Verificación: `grep -n "1.19.0" README.md .claude-plugin/plugin.json` en ambos. Cubre: —

## 3. Cierre

- [x] 3.1 T-6 (manual) Lanzar la eval de Vidar (pago). Verificación: el humano ejecuta `tests/evals.sh --case vidar-no-framework` y el caso sale en verde. Cubre: pantheon-evals/REQ-014 (dispensada: DEC-001)
- [x] 3.2 T-7 (manual) Probar Vidar en un flujo real en la app. Verificación: en un repo con tests, aprobar un plan pequeño y ver que Vidar corre antes de Brokkr, sus tests fallan antes de implementar y Heimdall los ejecuta en verde al final; repetir con un change OpenSpec y ver `tests.md` en su carpeta. Cubre: spec-tests/REQ-001
- [x] 3.3 T-8 Suite. Verificación: en verde `claude plugin test .`, `bash tests/evals_test.sh`, `bash tests/protocol_test.sh`, `claude plugin validate .`, `openspec validate pruebas-vidar --strict` y `bun scripts/protocol.ts check pruebas-vidar`. Cubre: —
