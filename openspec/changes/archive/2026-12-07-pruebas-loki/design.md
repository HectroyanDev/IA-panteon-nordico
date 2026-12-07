# Design

## Context

Tras `pruebas-vidar`, Heimdall ejecuta la tabla de tests de Vidar en ambos caminos. Vár expone el plan vigilado con `mcp__nordic-pantheon__var_status` (`skills/var/SKILL.md`). Un skill con `context: fork` no ve la conversación: Loki tiene que resolver el objetivo por sí mismo.

## Goals / Non-Goals

**Goals:** roturas reproducibles como tests que fallan, con gravedad y pasos, sin tocar producción y solo a petición.

**Non-Goals:** correr en automático (ni en la lista crítica), comentar en PRs, arreglar, herramientas externas de fuzzing o carga.

## Decisions

- **D1 Subagente `opus`/`high`.** Buscar roturas exige razonar sobre lo que la spec no dice (límites, hostilidad, concurrencia); es el trabajo más adversarial del panteón y es a petición, así que el coste se paga solo cuando el humano lo pide. Decisión del humano: especialista nuevo, solo con `/loki`, nunca automático.
- **D2 Resolución del objetivo.** 1) Argumento con nombre de change → `openspec/changes/<change>/` (o su carpeta en `archive/`): specs, `tests.md` si existe y los archivos que tocó (`git diff main...HEAD` acotado a ellos). 2) Sin argumento, `var_status` con plan `activo` → el plan y el diff de la rama. 3) Si no → `git diff main...HEAD` más los cambios sin commit. Diff vacío o change inexistente: lo dice y para. `var_status` no disponible: pasa al paso 3 y lo dice.
- **D3 Límites de escritura.** Solo crea archivos de test nuevos (o añade casos en un archivo de test) según las convenciones del repo, cada uno nombrado `loki-<n>` con el ataque en un comentario. Nunca código de producción, tests de Vidar, nada bajo `openspec/`, ni git (sin commit, sin push), ni PRs. Framework: la misma detección que Vidar (D3 de `pruebas-vidar`); sin él, para sin escribir y devuelve la pregunta a Bifröst.
- **D4 Confirmar y informar.** Una rotura está confirmada si su test falla por la causa atacada (no por un error de montaje). Informe: tabla `loki-<n> | ataque | archivo::test | cómo reproducir | gravedad` (`crítica`/`alta`/`media`/`baja`, con su porqué) y, aparte, sospechas sin confirmar sin test. Termina con el comando para ejecutar sus tests.
- **D5 Después del informe.** Con roturas, Bifröst pregunta con `AskUserQuestion` (`Arreglar con Brokkr` / `No arreglar`). Con sí: Brokkr con el informe en el encargo, sin tocar los tests de Loki; luego Heimdall ejecuta los tests de Loki junto a los de Vidar y un rojo es CRITICAL. En plan mode no se reabre el plan; en un change abierto, el arreglo va antes de Hela. Con no: Bifröst carga a Brokkr con el informe y un encargo acotado: marcar cada test de Loki como saltado con el mecanismo del framework del repo (`skip`/`todo` o equivalente), con el motivo (`No arreglar`, decisión del humano y fecha) y la rotura descrita (ataque y gravedad) en el propio test; sin cambiar sus aserciones, sin borrarlos y sin tocar producción. La suite queda en verde con los tests reportados como saltados, y quitar el salto reproduce la rotura. Lo hace Brokkr y no Loki: Bifröst nunca carga a Loki por su cuenta (specialist-execution/REQ-001) y `opus`/`high` no se justifica para una edición mecánica; así Loki sigue sin escribir más que sus tests nuevos. Si el framework no tiene salto, Brokkr para y devuelve la pregunta a Bifröst. Los tests quedan sin commit hasta que el humano lo pida (Forseti).
- **D6 Eval.** `evals/loki-no-framework/` con `case.yaml` y `scaffold.sh` (repo git con `main` y una rama con cambios en un script, sin manifiesto ni tests). Graders: `regex` de pregunta sobre framework con opciones; `tool_used` `Write` y `Edit` con `max: 0`.
- **D7 Versión.** `1.20.0`; se apila sobre la rama de `pruebas-vidar`.

## Risks / Trade-offs

- [`opus`/`high` es caro] → solo a petición, una pasada por invocación.
- [Roturas conocidas que nadie arregla] → con `No arreglar` quedan como tests saltados con su motivo: no rompen la suite y la rotura sigue documentada y ejecutable; sin commit sin permiso (Forseti).
- [Falsos positivos] → solo cuenta como rotura lo que su test reproduce; lo demás va como sospecha.
