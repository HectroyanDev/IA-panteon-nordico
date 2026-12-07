# Proposal

Épica: openspec/epics/saga.md

## Why

Las señales de calidad del panteón se pierden al acabar la conversación: Heimdall devuelve sus hallazgos solo en el chat, el registro de juicios de Vár vive en el estado de la sesión (`$.state`, como mucho 100 entradas) y solo el camino OpenSpec deja un `drift.json` en el change, y los informes de las evals quedan en `evals/results/<fecha>/` sin un formato común con lo demás. De 16 changes archivados, solo uno tiene `validation.json`. Sin esas señales guardadas, Saga (historia `retrospectiva`) no tiene qué revisar.

## What Changes

- **Almacén de señales** fuera de todo repo: `${XDG_STATE_HOME:-$HOME/.local/state}/nordic-pantheon/signals/`, un archivo JSON por señal con un esquema común (design D1, D2). Al estar fuera del repo, guardar una señal en plan mode no toca `openspec/` ni el plan aprobado.
- **`scripts/signals.ts`** (bun): `add` valida y guarda una señal o un lote; `add-evals <aggregate-result.json>` convierte un informe de evals; `list [--since <ISO>]` las lee (design D3).
- **Heimdall**: al terminar cada validación, en OpenSpec y en plan mode, guarda sus hallazgos con `signals.ts add`. Es su única escritura además de las capturas; un fallo al guardar es un aviso en el informe y no cambia el veredicto (design D4).
- **Vár**: el módulo guarda cada juicio `desvío` (automático o de `/var`) en el almacén con su hilo, su `ref` y el plan o change de origen, en los dos caminos. `drift.json` sigue igual (design D5).
- **Evals**: `tests/evals.sh` guarda el resultado de cada caso y ejecución (pasa o falla, motivo, fecha) tras cada ejecución; sin `bun`, avisa y no cambia el código de salida (design D6).
- `README.md` (sección de señales) y versión `1.16.0` en `.claude-plugin/plugin.json`.

Fuera de alcance: leer o analizar las señales (Saga, historia `retrospectiva`), migrar los `drift.json` y `validation.json` existentes, borrar señales antiguas.

## Capabilities

### New Capabilities

- `pantheon-signals`: almacén de señales de calidad (hallazgos de Heimdall, desvíos de Vár, resultados de evals) que sobrevive a la conversación y a la sesión.

### Modified Capabilities

Ninguna: guardar señales fuera del repo no cambia los requisitos de `plan-mode-path` (REQ-007: nada bajo `openspec/`), `plan-drift-watch` (REQ-012 registro en sesión, REQ-015 sin escribir plan, `tasks.md` ni Munin) ni `pantheon-evals` (REQ-010 resultados locales).

## Impact

- Nuevos: `scripts/signals.ts`, `tests/signals_test.sh`, `tests/fixtures/signals/`.
- Modificados: `skills/heimdall/SKILL.md` y `references/role.md`, `hooks/var/watch.ts` (y `hooks/var.test.tsx`), `tests/evals.sh` y `tests/evals_test.sh`, `README.md`, `.claude-plugin/plugin.json`.
- Sin cambios en `install.sh`: `$.fs.write` y `signals.ts` crean el directorio al escribir.
