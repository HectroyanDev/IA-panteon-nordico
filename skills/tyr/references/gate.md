# Filtro previo (gate) de `nightly`

Las tareas programadas de Tyr (diurna y nocturna) siguen este procedimiento **antes** de cargar la skill de Tyr. Se lee este archivo, no se carga `nordic-pantheon:tyr`: cargarla sube el hilo a Opus, y la mayoría de las pasadas no tienen nada que revisar. El gate cuesta unas pocas llamadas ligeras (sin diffs, sin `files`, sin comentarios) y decide si hay trabajo.

La fuente de verdad sigue siendo la firma de Tyr en la plataforma (`scripts/classify.mjs`). La caché del gate (`seen.json`) solo evita trabajo: nunca decide que una PR está revisada, y ante la duda (caché ausente o corrupta, fuente caída, SHA que no se puede comparar) se revisa de más, no de menos. Solo lectura en las plataformas.

## Argumentos de la tarea

Los mismos de `nightly` (`references/nightly.md`) más `--origin day|night` (solo etiqueta el log). Si falta `--github-owner` o `--bitbucket`, esa fuente no se consulta.

## Procedimiento

`<scratchpad>` es el directorio temporal de la ejecución (el mismo que usa `nightly`).

1. **Bitbucket** (solo con `--bitbucket`): `discover`/`executeRead` con `listMyBitbucketReviewRequests` (`workspaceId`, `state: OPEN`, `draft`, `pagelen: 50`) y escribe `<scratchpad>/bb-list.json` con una entrada por PR: `[{ "url": <links.html.href>, "updatedOn": <updated_on>, "draft": <draft> }]`. La lista no trae el head SHA (`source` llega vacío). Si la llamada falla, escribe `{ "ok": false, "error": "<texto>" }`: el gate la tratará como fuente caída.
2. **Gate:** `node scripts/gate.mjs --github-owner <org> --bb <scratchpad>/bb-list.json --out <scratchpad>/gate.json --origin <day|night>` (sin `--bb` si no hay Bitbucket, sin `--github-owner` si no hay GitHub). En GitHub hace las dos búsquedas y un `gh pr view` por PR (head SHA, borrador, autor), excluye las propias y las cerradas y compara con la caché. Escribe `gate.json` y una línea en `gate-log.jsonl`; en `${XDG_STATE_HOME:-$HOME/.local/state}/nordic-pantheon/tyr-nightly/` también está `seen.json` (0600).
3. **Ronda `needHead`** (solo si `gate.json` trae `needHead` no vacío): en Bitbucket `updatedOn` cambia con cualquier comentario, incluidos los de Tyr, así que no basta para saber si hay commits nuevos. Ni la lista ni `getBitbucketRepoPullRequest` traen el hash del head (`source` solo lleva el nombre de la rama), así que por cada URL de `needHead` (`workspaceId`, `repoId` y `prId` salen de la URL `…/<workspace>/<repo>/pull-requests/<id>`) haz dos lecturas pequeñas: `getBitbucketRepoPullRequest` con `responseFields: ["source.branch.name"]` (sin prefijo `data.`; sin filtro devuelve la descripción entera) y `getBitbucketRepoBranch` (`repoId`, `branchName`) y toma `data.target.hash`. Escríbelo como `headSha` en esa entrada de `bb-list.json`. Vuelve a ejecutar el gate con las mismas opciones **más `--final`**: lo que siga sin `headSha` (alguna llamada falló) pasa a `changed` con motivo `updated`. Como mucho una ronda más; no se piden diffs ni comentarios.
4. **Sin trabajo** (`work: false`, sin `needHead` pendiente): fin, sin cargar Tyr.
   - Diurna: nada más. Ni Slack ni mensaje; el rastro es `gate-log.jsonl`.
   - Nocturna: un mensaje de Slack de una línea, `Tyr nocturno · {fecha}: nada que revisar ({n} sin cambios).`, con `n` = número de `present` de `gate.json`; si una fuente se omitió o cayó, dilo en esa línea. Mismo escapado que en `references/nightly.md`.
5. **Con trabajo** (`work: true`): carga `nordic-pantheon:tyr` y ejecuta `nightly <argumentos> --only <scratchpad>/gate.json` con el máximo de la tarea (`--max 3 --quiet-empty` la diurna, `--max 10` la nocturna). `nightly` limita la recogida a `changed`; las fuentes de `fullSources` se recogen enteras.
6. **Confirmar:** al terminar `nightly` (con `plan.json` y los `tyr-result`), escribe `<scratchpad>/results.json` (`[{ "url": <PR>, "error": <texto, solo si falló> }]`, una entrada por PR de `todo`) y ejecuta `node scripts/gate.mjs --commit --gate <scratchpad>/gate.json --plan <scratchpad>/plan.json --results <scratchpad>/results.json --origin <day|night>`. Marca como vistas las saltadas por `classify` y las de `todo` sin error; deja sin marcar las aplazadas y las que fallaron (la siguiente pasada las vuelve a ver) y borra de la caché las PRs que ya no aparecen. Con `--dry-run` no se hace el `--commit`, salvo que `XDG_STATE_HOME` apunte a un directorio de prueba: una pasada en seco no publicó nada y no debe dar por vista una PR.

## Fallo abierto

Si una fuente falla (`gh` sin sesión, error de `gh search`, Bitbucket sin respuesta o con reautenticación pendiente), el gate no la oculta: `gate.json` la lista en `failedSources` y en `fullSources`, `work` es verdadero y `nightly` la recoge entera, como antes del gate. Una PR de GitHub cuyo `gh pr view` falla entra en `changed` con motivo `unverified`. Los errores quedan en `gate.json` (`errors`) y en `gate-log.jsonl`; la nocturna los nombra en el informe.

## `gate.json`

`{ work, changed: [url], reasons: { url: "new" | "head-changed" | "updated" | "unverified" }, needHead: [url], fullSources, failedSources, sourcesOk, present, meta, refresh, errors }`. `changed` son las PRs no vistas o con head distinto (los borradores no cuentan como trabajo); `present` son todas las abiertas y ajenas que vio el gate.
