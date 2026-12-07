# Tasks

## 1. Núcleo

- [x] 1.1 T-1 `skills/saga/scripts/patterns.mjs` (`report`, `commit`; design D3) y `tests/saga/patterns.test.mjs`: 3 orígenes distintos → patrón `nuevo`; 2 → nada; 3 apariciones del mismo change → nada; evals no cuentan; informado sin apariciones nuevas → no sale; con una nueva → `recurrente`; sin `commit` nada queda informado; ids repetidos no duplican. Verificación: `node --test tests/saga/*.test.mjs` en verde. Cubre: saga-retrospective/REQ-001
- [x] 1.2 T-2 `skills/saga/scripts/build.mjs` y `assets/template.html` (D4, D5) con `tests/fixtures/saga/state` (un patrón nuevo, uno recurrente, una fuente caída) y `state-empty`; `tests/saga/build.test.mjs`: mismo snapshot da mismo HTML, texto con marcado sale literal, patrón sin `proposal` o `eval` falla, etiqueta recurrente visible. Verificación: `node --test tests/saga/*.test.mjs` en verde. Cubre: saga-retrospective/REQ-001

## 2. Skill

- [x] 2.1 T-3 `skills/saga/SKILL.md` (`model: sonnet`, `effort: medium`, `allowed-tools` sin `Edit`), `references/role.md` y `references/collect.md`: modos, fuentes y ventana (D2), clasificación con los `kind` existentes (D3), propuestas (D4), publicar y `commit`, solo lectura (D6), prompt de la tarea programada. Verificación: `claude plugin validate .` en verde; `grep -n "Edit" skills/saga/SKILL.md` no lo lista en `allowed-tools`; `grep -n "solo lectura\|no modifica" skills/saga/SKILL.md` en Hard Rules. Cubre: saga-retrospective/REQ-001
- [x] 2.2 T-4 `bifrost/CLAUDE.md`: fila de Saga en la tabla del panteón (hilo principal, `sonnet`, `medium`, tarea semanal), párrafo de escenas con Midgard y Saga fuera del anti-waterfall, filas en la tabla de decisión ("¿qué falla en el panteón?" → Saga; "aprobar patrones de Saga" → plan mode con Odín, Brokkr y Heimdall, omitir Saga y OpenSpec) (D7); replicar en `skills/bifrost/` si repite la regla. `skills/_shared/scenes.md`: Saga como segunda escena. Verificación: `grep -n "Saga" bifrost/CLAUDE.md skills/_shared/scenes.md` lo muestra en las tres partes y en scenes; `bash tests/evals_test.sh` en verde. Cubre: saga-retrospective/REQ-001

## 3. Cierre

- [x] 3.1 T-5 `README.md` (tabla del panteón, sección de Saga en Escenas, `node --test tests/saga/*.test.mjs` en pruebas, "Cambios en 1.17.0") y versión `1.17.0` en `.claude-plugin/plugin.json`. Verificación: `grep -n "1.17.0" README.md .claude-plugin/plugin.json` en ambos. Cubre: —
- [x] 3.2 T-6 (manual) Primera ejecución y repetición en la app. Verificación: guardar con `signals.ts add` tres señales del mismo tipo en tres changes distintos; lanzar `/saga`: se publica un artifact privado con ese patrón, sus tres apariciones, propuesta y eval, y existe la tarea "Saga" semanal; `git status` del panteón sin cambios. Lanzar `/saga refresh` sin señales nuevas: el patrón no sale y la URL es la misma. Añadir una señal más del mismo tipo y repetir: sale marcado recurrente. Cubre: saga-retrospective/REQ-001
- [x] 3.3 T-7 Suite. Verificación: en verde `node --test tests/saga/*.test.mjs tests/midgard/*.test.mjs`, `bash tests/signals_test.sh`, `claude plugin test .`, `bash tests/evals_test.sh`, `bash tests/protocol_test.sh`, `claude plugin validate .` y `bun scripts/protocol.ts check saga-retrospectiva`. Cubre: —
