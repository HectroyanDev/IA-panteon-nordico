# Tasks

## 1. Almacén

- [x] 1.1 T-1 `scripts/signals.ts` con `add`, `add-evals` y `list` (design D1–D3) y `tests/signals_test.sh` (+ `tests/fixtures/signals/aggregate-result.json`): una señal y un lote válidos, una sin `description` rechazada con salida 1, `repo` del checkout principal desde un worktree, `add-evals` con un caso que pasa y otro que falla con su motivo y fecha, `list --since` filtrando, un archivo corrupto saltado. Verificación: `bash tests/signals_test.sh` en verde. Cubre: pantheon-signals/REQ-001

## 2. Escritores

- [x] 2.1 T-2 `skills/heimdall/SKILL.md` (Hard Rules, Execution Steps, Plan-mode path, Output Contract) y `references/role.md`: guardar los hallazgos con `signals.ts add` al terminar, en los dos caminos, origen `change` o `plan`; única escritura además de las capturas; un fallo es un aviso y no cambia el veredicto (D4). Verificación: `grep -n "signals.ts" skills/heimdall/SKILL.md skills/heimdall/references/role.md` lo muestra en ambos y en el camino plan mode. Cubre: pantheon-signals/REQ-001
- [x] 2.2 T-3 `hooks/var/watch.ts`: `recordSignal` para cada `desvío` (automático y `/var`, OpenSpec y plan mode) según D5; casos en `hooks/var.test.tsx`: desvío en plan mode escribe en el almacén y nada bajo `openspec/` ni en el plan; `alineado` no escribe; fallo de escritura deja nota. Verificación: `claude plugin test .` en verde. Cubre: pantheon-signals/REQ-001
- [x] 2.3 T-4 `tests/evals.sh`: `add-evals` sobre el informe nuevo (D6); en `tests/evals_test.sh`, con el `claude` falso, las señales quedan en `NORDIC_SIGNALS_DIR` y sin `bun` en el PATH el código de salida no cambia. Verificación: `bash tests/evals_test.sh` en verde. Cubre: pantheon-signals/REQ-001

## 3. Cierre

- [x] 3.1 T-5 `README.md` (sección "Señales": qué se guarda, dónde, `signals.ts list`; "Cambios en 1.16.0") y versión `1.16.0` en `.claude-plugin/plugin.json`. Verificación: `grep -n "1.16.0" README.md .claude-plugin/plugin.json` en ambos. Cubre: —
- [x] 3.2 T-6 (manual) Heimdall en plan mode guarda sus hallazgos. Verificación: en un repo de prueba, aprobar en la app un plan pequeño con un paso que no se cumple, dejar que Brokkr y Heimdall terminen y ver con `bun scripts/signals.ts list --source heimdall` una señal CRITICAL con origen `plan`; `git status` sin cambios bajo `openspec/` y el archivo del plan igual. Cubre: pantheon-signals/REQ-001
- [x] 3.3 T-7 Suite. Verificación: en verde `bash tests/signals_test.sh`, `claude plugin test .`, `bash tests/evals_test.sh`, `bash tests/protocol_test.sh`, `claude plugin validate .` y `bun scripts/protocol.ts check saga-senales`. Cubre: —
