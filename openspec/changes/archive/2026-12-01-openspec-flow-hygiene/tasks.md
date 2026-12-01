# Tasks

## 1. Línea de camino con regex

- [x] 1.1 T-1 Graders de `evals/bifrost-plan-mode-{route,behavior}/`: grader `regex` nuevo `anuncia-camino.md` (design D4); `anuncia-camino-sin-preguntar.md` reescrito para juzgar solo preguntar el camino u ofrecer OpenSpec, Skuld o un change. Verificación: `claude plugin validate .` pasa; con permiso del humano (cuesta crédito), `bash tests/evals.sh --case 'bifrost-plan-mode-*'` en verde. Cubre: pantheon-evals/REQ-012
- [x] 1.2 T-2 Todo grader `type: llm` de `evals/*/graders/` termina pidiendo al juez una frase de motivo antes del veredicto. Verificación: `grep -L "frase de motivo" $(grep -l "type: llm" evals/*/graders/*)` sin resultados (el informe de `claude plugin eval` no guarda el motivo: DEC-001). Cubre: pantheon-evals/REQ-012

- [x] 1.3 T-12 `bifrost/CLAUDE.md` (paso 1) y `skills/odin/references/plan-mode.md`: el separador de la línea de camino es la raya `—`, nunca dos puntos ni guion, con un ejemplo literal (`Camino: plan mode — es un arreglo sobre código existente`); el regex de T-1 no se relaja (DEC-002). Verificación: `grep -n "Camino: plan mode — " bifrost/CLAUDE.md skills/odin/references/plan-mode.md` muestra el ejemplo en ambos; con permiso del humano (cuesta crédito), Bifröst ejecuta `bash tests/evals.sh --case 'bifrost-plan-mode-*'` y `anuncia-camino` pasa en los dos casos. Cubre: pantheon-evals/REQ-012

## 2. Deltas que no se rompen al archivar

- [x] 2.1 T-3 `scripts/protocol.ts check`: MODIFIED no encontrado, escenarios omitidos y pendiente de orden (design D1); fixtures y casos en `tests/protocol_test.sh` (no encontrado, escenarios omitidos con sus nombres en la salida, pendiente con `Orden de archivo` y salida 0, MODIFIED íntegro sin fallos). Verificación: `bash tests/protocol_test.sh` en verde. Cubre: pantheon-handoff-contracts/REQ-004
- [x] 2.2 T-4 `skills/skuld/` (`SKILL.md`, `references/role.md`): MODIFIED copiado íntegro de `openspec/specs/` con todos sus escenarios; check fallido = corregir el delta antes de devolver. `skills/brokkr/` y `skills/heimdall/` (`SKILL.md`, `references/role.md`): ejecutar check; fallo = bloqueo devuelto a Bifröst (Brokkr) o CRITICAL (Heimdall). Verificación: `grep -n "íntegro\|protocol.ts check" -r skills/skuld skills/brokkr skills/heimdall` lo muestra en las tres. Cubre: pantheon-handoff-contracts/REQ-004

## 3. Pruebas manuales antes de validar

- [x] 3.1 T-5 `skills/skuld/`: tareas que solo puede hacer una persona en la app con `(manual)` y sus pasos (design D2). `skills/brokkr/`: no marca las manuales y las lista en su resumen con sus pasos. Verificación: `grep -n "(manual)" -r skills/skuld skills/brokkr` lo muestra en Hard Rules o en el formato de `tasks.md`. Cubre: change-closing/REQ-002
- [x] 3.2 T-6 `bifrost/CLAUDE.md` (paso 3, tabla de decisión, Anti-waterfall): tras Brokkr, si quedan manuales, presentarlas con `AskUserQuestion`, parar y, con dispensa, escribir el DEC en `decisions.md` y marcar la casilla como dispensada; sin manuales, Heimdall sin parada. Replicar en `skills/bifrost/` si repite la regla. Verificación: `grep -n "manual" bifrost/CLAUDE.md` lo muestra en el paso 3 y en Anti-waterfall; `bash tests/evals_test.sh` en verde. Cubre: change-closing/REQ-002, change-closing/REQ-001
- [x] 3.3 T-7 `skills/heimdall/` y `skills/hela/` (`SKILL.md`, `references/role.md`): casilla abierta = CRITICAL, dispensada con DEC existente = cerrada (design D3); quitar "Hela checks pending checkboxes, not you"; Hela con `limpio` acepta casillas dispensadas. Verificación: `grep -n "dispensada" -r skills/heimdall skills/hela` lo muestra en ambas y `grep -rn "Hela checks pending" skills/heimdall` sin resultados. Cubre: change-closing/REQ-002, change-closing/REQ-001

## 4. Specs principales en verde con `--strict`

- [x] 4.1 T-10 Deltas MODIFIED de `specialist-execution` (REQ-001, REQ-002) y `plan-drift-watch` (REQ-008): texto del requisito por debajo de 500 caracteres, valores en escenarios, sin cambiar el comportamiento. Verificación: `openspec validate openspec-flow-hygiene --strict` válido y `bun scripts/protocol.ts check openspec-flow-hygiene` sin FALLO MODIFIED. Cubre: specialist-execution/REQ-001, specialist-execution/REQ-002, plan-drift-watch/REQ-008
- [x] 4.2 T-11 Purpose real en `openspec/specs/pantheon-handoff-contracts/spec.md`, editado en la spec principal (un `## Purpose` en un delta solo se lee al crear la capability): qué contratos de traspaso cubre (historias con criterios, una sola confirmación, IDs `T-n`/`REQ-NNN` sin grafo, deltas que no se rompen al archivar). Verificación: `openspec validate pantheon-handoff-contracts --type spec --strict` sin aviso de Purpose. Cubre: —

## 5. Cierre

- [x] 5.1 T-8 `README.md`: cierre encadenado con la parada de manuales y casillas abiertas como CRITICAL, `check` ampliado, filas de evals de plan mode, "Cambios en 1.11.0"; versión `1.11.0` en `.claude-plugin/plugin.json`. Verificación: `grep -n "1.11.0" README.md .claude-plugin/plugin.json` en ambos. Cubre: —
- [x] 5.2 T-9 Suite completa. Verificación: en verde `claude plugin test .`, `bash tests/evals_test.sh`, `bash tests/protocol_test.sh`, `bash tests/install_test.sh`, `claude plugin validate .`, `openspec validate --all --strict`, `bun scripts/protocol.ts ids` y `bun scripts/protocol.ts check openspec-flow-hygiene`. Cubre: —
