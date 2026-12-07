# Design

## Context

Hoy: Heimdall no escribe archivos (salvo capturas); el módulo de Vár guarda sus juicios en `$.state` (estado de sesión, `LOG_LIMIT` 100, ver `types/index.d.ts`) y, solo en el camino OpenSpec, añade cada veredicto a `drift.json` del change (`recordDrift` en `hooks/var/watch.ts`); `tests/evals.sh` deja `evals/results/<fecha>/aggregate-result.json` (ignorado por git), con `passed` y la `explanation` de cada grader por caso y ejecución. Tres escritores, procesos distintos (Heimdall puede correr en paralelo en una épica).

## Decisions

**D1. Almacén fuera del repo.** `${XDG_STATE_HOME:-$HOME/.local/state}/nordic-pantheon/signals/<fuente>/<at>-<id>.json` (`<fuente>`: `heimdall`, `var`, `eval`; `<at>` en ISO sin `:`; `<id>` aleatorio corto). `NORDIC_SIGNALS_DIR` lo sustituye (pruebas). Mismo criterio que el estado de las escenas: fuera del repo, `install.sh` no lo toca, y plan mode no escribe bajo `openspec/` (escenario 4). Alternativa descartada: `validation.json` en el change (no existe en plan mode y rompe `plan-mode-path/REQ-007`).

**D2. Un archivo por señal.** Sin bloqueos entre procesos ni líneas mezcladas, que un JSONL compartido sí tendría con varios Heimdall a la vez. Escritura atómica en `signals.ts` (temporal + `rename`); el lector salta los archivos que no son JSON válido. Esquema común (`schema_version: 1`):

```json
{ "schema_version": 1, "source": "heimdall|var|eval", "at": "<ISO>",
  "repo": "<checkout principal, absoluto>",
  "origin": { "kind": "change|plan|eval-run", "id": "<nombre del change, ruta del plan o 'chat', fecha del informe>" },
  "severity": "CRITICAL|WARNING|SUGGESTION|desvío|pass|fail",
  "subject": "<especialista, archivo, STEP-N/T-n o caso de eval>",
  "description": "<texto>", "extra": { } }
```

`repo` es el checkout principal (`git rev-parse --path-format=absolute --git-common-dir`, su padre), también desde un worktree de épica.

**D3. `scripts/signals.ts`.** `add` lee de stdin una señal o un array, completa `schema_version`, `at` y `repo` si faltan, valida (fuente, origen, severidad y `description` obligatorios) y escribe; sale con 1 si alguna no valida. `add-evals <archivo>` crea una señal por caso y ejecución del brazo `with`: `pass` o `fail`, `subject` el caso, `description` las `explanation` de los graders que fallan (o `error`), `at` el `startedAt` de la ejecución, origen `eval-run` con la carpeta del informe. `list [--since <ISO>] [--source <f>]` imprime un array JSON ordenado por `at`. Pruebas en `tests/signals_test.sh` con `NORDIC_SIGNALS_DIR` temporal.

**D4. Heimdall guarda lo suyo.** Al final de cada validación ejecuta `bun "<REPO_DIR>/scripts/signals.ts" add` con un array: un elemento por hallazgo (CRITICAL, WARNING y SUGGESTION) con `subject` = especialista o archivo, y origen `change` (nombre) u `plan` (ruta del plan o `chat`). Sin hallazgos, nada. La regla "no escribas archivos salvo capturas" pasa a "salvo capturas y las señales vía `signals.ts`". Si `bun` o el script fallan, una línea de aviso en el informe; el veredicto no cambia. Alternativa descartada: que Bifröst guarde desde el informe en texto (pierde estructura y depende de que lo recuerde).

**D5. Vár guarda sus desvíos.** Junto a `recordDrift`, `recordSignal` escribe con `$.fs.write` (crea los directorios) cada entrada con veredicto `desvío`, automática o de `/var`, en los dos caminos: `subject` = hilo, `extra` = `{ ref, planStep, correction, persistent, origin: "auto|/var" }`, origen `change` (`changeName`) u `plan` (`path` del plan). Ruta según D1 con `$.env.get('XDG_STATE_HOME')`/`HOME`, como `loadSettings`. `repo` es el checkout principal (D2) sin ejecutar git: si `<cwd>/.git` es un archivo `gitdir: <ruta>/.git/worktrees/<n>`, `<ruta>`; si es un directorio (la lectura falla) o no se puede leer, el cwd. Un fallo deja una nota en el registro y nada más. `alineado` y `menor` no se guardan. Vár sigue sin escribir el plan ni `tasks.md` (`plan-drift-watch/REQ-015`).

**D6. Evals.** En `tests/evals.sh`, si `LATEST` tiene `aggregate-result.json`, `bun "$REPO_DIR/scripts/signals.ts" add-evals` sobre él. Sin `bun` o con error, aviso por stderr; el script sale con el código de `claude plugin eval`.

## Risks / Trade-offs

- El almacén crece sin límite: unos KB por señal; borrar viejas queda fuera de alcance.
- Una señal de Heimdall depende de que el modelo siga la regla: se cubre con la prueba manual de T-6.
