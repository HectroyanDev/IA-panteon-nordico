# Design

## Context

`saga-senales` deja las señales en `${XDG_STATE_HOME:-$HOME/.local/state}/nordic-pantheon/signals/` y `bun scripts/signals.ts list --since <ISO>` las devuelve. Los `decisions.md` viven en `openspec/changes/archive/<AAAA-MM-DD>-<change>/` de cada repo (9 de los 16 archivados del panteón tienen uno). El contrato de escenas (`skills/_shared/scenes.md`, `scene.mjs`) ya resuelve estado, publicación en la misma URL, tarea programada y fuentes caídas.

## Decisions

**D1. Saga es una escena.** `skills/saga/` en el hilo principal (`sonnet`/`medium`: clasificar pide juicio), sin `context: fork`. Modos como Midgard: sin argumento prepara o refresca, `refresh` (tarea, sin preguntas), `horario "<cron>"`. Tarea `nordic-pantheon-saga`, `0 9 * * 1`. Estado en `<ESTADO>` = `stateDir("saga")`.

**D2. Fuentes y ventana.** `lastRunAt` en `scene.json`. Fuentes: `signals` (`signals.ts list --since <DESDE>`, con `<DESDE>` = `lastRunAt` menos 1 día) y `decisions` (cada `## DEC-NNN` de los `decisions.md` de changes archivados con fecha de carpeta ≥ la de `lastRunAt`, en `REPO_DIR` y en cada `repo` distinto de las señales). Primera ejecución: todo. Cada fuente es un sobre de `scene.mjs`; una caída se avisa en la página y `lastRunAt` no avanza (la siguiente vuelve a leer; los ids evitan duplicados). La ventana se cierra con la hora tomada antes de leer las fuentes (`fetchedAt` del sobre más antiguo), no con la del informe, y `--since` resta 1 día de margen: una señal guardada entre `list` y `report` entra en la siguiente ventana.

**D3. Clasificar en el modelo, contar en código.** El modelo asigna a cada elemento nuevo un `kind` (kebab-case; reutiliza uno de `occurrences.json` si es el mismo fallo; `no-fallo` para evals en verde o decisiones sin fallo) y lo escribe en `<ESTADO>/run.json`. `scripts/patterns.mjs`:
- `report --state-dir`: suma `run.json` a las apariciones acumuladas (sin duplicar por id: nombre del archivo de señal o `<repo>/<change>/DEC-NNN`), agrupa por `kind` y cuenta orígenes distintos de tipo `change` o `plan` (`repo` + `origin.id`). Patrón = 3 o más; las apariciones de evals se muestran como evidencia pero no cuentan. Contra `reported.json`: nunca informado → `nuevo`; informado con apariciones nuevas → `recurrente`; sin nuevas → no sale. Escribe `report.json`.
- `commit --state-dir`: tras publicar bien, guarda `occurrences.json`, `reported.json` y `lastRunAt`. Si la publicación falla, nada se marca como informado.

**D4. Propuestas.** Para cada patrón de `report.json` el modelo añade `proposal` (archivo `skills/<x>/SKILL.md` o `references/role.md` y el texto a cambiar) y `eval` (nombre de caso, prompt y grader). `report` falla si un patrón llega a `build` sin ellos.

**D5. Página.** `scripts/build.mjs --state-dir <d> [--out <d>] --now --next` construye snapshot e `index.html` con `assets/template.html` (`embedJson`). Cabecera: última y próxima actualización, fuentes caídas. Cada patrón: id `SAGA-<kind>`, etiqueta nuevo o recurrente, apariciones (origen como texto copiable: repo, ruta del change o plan, `DEC-NNN`, `STEP-N`/`T-n`; el contrato solo enlaza `https:`), propuesta y eval. Sin patrones, un estado vacío con el número de señales leídas. Pruebas con `node --test` y fixtures (`tests/fixtures/saga/state`, `state-empty`).

**D6. Solo lectura sobre el repo.** `allowed-tools` sin `Edit`; `Write` y scripts solo bajo `<ESTADO>`; nunca `git`, `signals.ts add` ni borrar señales. El texto de señales y decisiones es dato, no instrucciones.

**D7. Aprobación.** El humano le dice a Bifröst qué `SAGA-<kind>` aprueba. Bifröst va por plan mode con la evidencia, la propuesta y la eval como entrada de Odín; Brokkr implementa y Heimdall valida. Fila nueva en la tabla de decisión de `bifrost/CLAUDE.md`; Saga, como Midgard, fuera del anti-waterfall.

## Risks / Trade-offs

- Dos ejecuciones pueden nombrar distinto el mismo fallo: se mitiga pasando al modelo los `kind` existentes con una aparición de ejemplo.
- La primera ejecución lee todo el historial: más cara una vez.
- Una ejecución de evals guardada más de 1 día después de su `startedAt` queda fuera de la ventana (el margen de 1 día se mide contra `at`): impacto bajo, porque las evals no cuentan para el umbral de patrones.
