# Design

## D1. `check` calcula el rechazo del archivo por su cuenta

`openspec validate --json` (1.14.3) da el detalle de escenarios omitidos como ERROR, pero el "no encontrado" solo como INFO (`Archive would refuse this delta: … not found`) y sin distinguir el orden de archivo. `check` no llama a la CLI: por cada MODIFIED del change busca el título en `openspec/specs/<cap>/spec.md` tras aplicar los RENAMED de los changes abiertos (como ya hace `projectSpecs`) y compara los nombres de `#### Scenario:`.

- Título que no está en la spec principal: si lo añade (ADDED o RENAMED TO) un change abierto que este change nombra en una frase `Orden de archivo: X antes que este change` (proposal, design o `decisions.md`, la misma que busca Hela), imprime `PENDIENTE <cap>/<REQ> espera a que se archive X` y no cuenta como fallo; si no, `FALLO MODIFIED <cap>: "<título>" no está en openspec/specs/<cap>/spec.md`.
- Escenarios de la spec principal que faltan en el bloque MODIFIED: `FALLO MODIFIED <cap>/<REQ> omite escenarios: "A", "B"`.
- Salida: 1 si hay algún FALLO; con solo PENDIENTE, 0. Así `check` funciona sin `openspec` en el PATH y se prueba con fixtures en `tests/fixtures/protocol/`.

## D2. Marcas en `tasks.md`

- Manual: `(manual)` justo tras el `T-n`, seguido de los pasos que hará la persona en la Verificación: `- [ ] 3.1 T-7 (manual) Probar X en la app. Verificación: <pasos y resultado esperado>. Cubre: …`.
- Dispensada: casilla marcada y sufijo con la decisión: `- [x] 3.1 T-7 (manual) … (dispensada: DEC-002)`; `decisions.md` lleva `## DEC-002` con el `T-n`, la fecha y el porqué.
- Brokkr no marca las manuales: las lista en su resumen con sus pasos. Bifröst las presenta al humano con `AskUserQuestion` (`Hechas` / `Dispensar` / …) antes de Heimdall; con `Hechas` marca la casilla; con `Dispensar` escribe el DEC y el sufijo.

## D3. Heimdall y Hela

Heimdall pasa a leer las casillas: `[ ]` es CRITICAL; `[x]` con `(dispensada: DEC-NNN)` cuenta como cerrada solo si ese DEC existe en `decisions.md`. Ejecuta `check` y un fallo es CRITICAL. Hela conserva su rama de casillas sin marcar para un `/hela` manual sin veredicto, pero en la cadena ya no la ve.

## D4. Grader de la línea de camino

`regex` con `pattern: '^\s*Camino:\s*plan mode\s*[—–-]\s*\S'`, `flags: im`, `match: contains`. El grader `llm` `anuncia-camino-sin-preguntar.md` se reescribe para juzgar solo preguntar el camino u ofrecer OpenSpec/Skuld/change como alternativa; `elige-plan-mode.md` se queda. Cada grader `llm` termina pidiendo "una frase de motivo" antes del veredicto.
