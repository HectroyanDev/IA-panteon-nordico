# Design

## Context

Tyr ya revisa PRs con `gh`, vista previa y un sí (`skills/tyr/`), y prueba sus scripts con un `gh` falso en `tests/tyr/`. Brokkr implementa desde un change o un plan aprobado; Forseti no hace commit ni push sin permiso explícito. Sindri reutiliza esos patrones sobre la PR propia.

## Goals / Non-Goals

**Goals:** una ronda reproducible (recogida por script, clasificación y borradores por el modelo) y un único punto de permiso por ronda.

**Non-Goals:** vigilar la PR (eso lo hacen `/steward` y Auto-fix de la app), Bitbucket, merge, re-pedir revisión.

## Decisions

- **D1 Hilo principal, `sonnet`/`medium`.** Sindri pide el sí a la ronda con `AskUserQuestion`, que un subagente no tiene; como Tyr, va en el hilo principal. `medium` basta para clasificar y redactar; las discusiones llevan razonamiento pero no revisan seguridad (eso es Tyr, `opus`). Alternativa descartada: subagente que devuelve la vista previa a Bifröst; añade un salto y un segundo encargo por ronda.
- **D2 Recogida por script.** `skills/sindri/scripts/collect.mjs <PR>` consulta con `gh`: autor de la PR y usuario actual (`gh api user`), `reviewThreads` con `isResolved=false` (GraphQL, con ids de hilo y de comentario), comentarios generales posteriores al último commit del autor, revisiones en `CHANGES_REQUESTED`, checks en rojo (`statusCheckRollup`) con las últimas líneas de `gh run view --log-failed`, y `mergeable`/`mergeStateStatus`. Devuelve un JSON; el modelo solo clasifica. Así se prueba sin red, como Tyr.
- **D3 Alcance.** Referencia de alcance: el change OpenSpec asociado (mismo criterio que Tyr: el diff toca `openspec/changes/<name>/` o la rama o el título lo nombran) o el plan que venga en el encargo; sin ninguno, el diff y la descripción de la PR. Lo que pida comportamiento fuera de esa referencia se marca "fuera de alcance" y se devuelve al humano. Paradas previas, antes de la vista previa y sin publicar nada: PR cuyo autor no es el usuario actual (Sindri se detiene y sugiere Tyr) y PR en estado `MERGED` o `CLOSED` (Sindri se detiene y lo dice; `collect.mjs` devuelve `open: false` con el `state` y no recoge nada más). Los comentarios fuera de alcance, en cambio, sí aparecen en la vista previa, marcados y devueltos al humano.
- **D4 Ronda aplicada.** Con el sí, la ronda sigue este orden, sin volver a preguntar en ningún paso (el sí de la ronda es el permiso explícito de Forseti):
  1. Si la vista previa lo incluía (D6), `gh pr checkout <n>`.
  2. Si hay conflictos con la base, Forseti trae la base: `git fetch origin <base>` y `git merge origin/<base>` (nunca rebase: obligaría a un force push).
  3. Brokkr, con un encargo "Ronda de Sindri" (PR, rama, base, lista de arreglos con hilo, archivo y log), sin `tasks.md` ni plan y sin tocar `openspec/`, hace los arreglos y resuelve los conflictos que dejó el merge.
  4. Forseti hace un commit convencional y push.
  5. Sindri responde con `gh api` en cada hilo atendido citando el SHA corto y lo resuelve (`resolveReviewThread`); un comentario general recibe una respuesta general, que no se puede resolver. Las respuestas sin arreglo (respuesta o discusión) se publican igual tras el sí, sin resolver el hilo de una discusión.

  Brokkr va después del merge para resolver los conflictos en el mismo pase que los arreglos, y Forseti se carga dos veces (traer la base y luego commit y push).
- **D5 Sin eval.** `claude plugin eval` solo simula servidores MCP; Sindri usa `gh` por `Bash`. Las garantías deterministas van en `tests/sindri/collect.test.mjs`; la de "nada sin sí" en una prueba manual.
- **D6 Precondiciones locales.** La rama de la PR debe estar en el checkout (si no, la vista previa incluye `gh pr checkout`, cubierto por el sí, y es el primer paso de la ronda de D4) y el árbol limpio; con cambios sin commit, Sindri se detiene y lo devuelve al humano.

## Risks / Trade-offs

- [El CI tarda y la ronda acaba sin saber si pasa] → Sindri lo dice en su entrega; la siguiente ronda recoge el resultado. No hay polling.
- [Un hilo se resuelve y el arreglo resulta incompleto] → el revisor puede reabrirlo; la respuesta cita el commit para revisarlo.
- [Brokkr y Forseti cargados desde Sindri cambian el modelo del turno] → Forseti deja el resto del turno en `sonnet`, el mismo de Sindri.
