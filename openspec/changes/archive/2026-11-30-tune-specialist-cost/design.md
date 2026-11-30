# Design

## Context

El modelo y el esfuerzo de cada especialista viven en el frontmatter de su `SKILL.md` y la herramienta Skill no los sobrescribe. La escalada necesita fijar el esfuerzo por ejecución, y la herramienta Agent solo admite `effort` cuando un `CLAUDE.md` o una skill lo pide de forma explícita. `~/.claude/CLAUDE.md` es, en modo `link` del instalador, un symlink a `bifrost/CLAUDE.md`; `skills/bifrost/SKILL.md` solo lee ese archivo y no duplica reglas, así que basta con cambiar `bifrost/CLAUDE.md` y el frontmatter de `/bifrost`.

## Decisions

### D1. Valores en el frontmatter, una sola fuente
Los nuevos valores se escriben solo en el frontmatter de cada `SKILL.md`; la tabla del panteón, el párrafo "Especialistas en subagente" de `bifrost/CLAUDE.md` y el `README.md` los copian. `skills/var/SKILL.md` no cambia.

### D2. Escalada de Heimdall con Agent
Antes de cargar a Heimdall (camino OpenSpec o plan mode), Bifröst mira si el change o el plan toca la lista crítica de REQ-006 con lo que ya tiene: proposal, specs, design o plan y los archivos que lista el resumen de Brokkr. No explora código. Si la toca y el humano no la ha marcado, pregunta con `AskUserQuestion` (`Subir a xhigh` / `Mantener high`) y el motivo. Con el sí, o si el humano la marcó, lanza Heimdall con `Agent` (`subagent_type: general-purpose`, `model: opus`, `effort: xhigh`), con la ruta de `skills/heimdall/SKILL.md` (en `REPO_DIR`) en `## Skills to load before work` y el encargo completo de siempre. Si no, carga `nordic-pantheon:heimdall` como hoy. La regla dice `effort` de forma literal en `bifrost/CLAUDE.md` para que la herramienta Agent lo admita, y la línea "No cambies su modelo al delegar" gana la excepción de la escalada.

### D3. Escalada de Tyr en sus lentes, en el hilo principal
Tyr corre en el hilo principal porque pregunta antes de publicar, y sus lentes son subagentes. Lanzar Tyr entero con `Agent` lo dejaría sin `AskUserQuestion` para la vista previa, así que la escalada se aplica a las lentes: tras el mapa de líneas (paso 2), Tyr comprueba si el diff toca la lista crítica y, salvo `--auto`, pregunta en el hilo principal si subir las lentes a `high`. Con el sí, o con `--critical` (que el humano escribe, o que Bifröst pasa cuando el humano marca la PR como crítica), lanza las lentes con `effort: high`; si no, con `effort: medium`. `references/reviewers.md` pide ese `effort` de forma explícita. El hilo de Tyr (fusión, veredicto, vista previa) sigue en `opus`/`medium`. Con `--auto` o `nightly` no hay a quién preguntar: solo escala con `--critical`.

*Alternativa descartada*: `Agent` con Tyr completo en `opus`/`high`. Rompe la vista previa con `AskUserQuestion`, que es regla dura de Tyr.

### D4. Orden de archivo
El delta de `specialist-execution` modifica los títulos `REQ-NNN` que deja `add-bifrost-protocol`, y el de `plan-drift-watch` modifica `REQ-008`, que crea `add-var-drift-watcher`. Orden de archivo: `add-var-drift-watcher` y `add-bifrost-protocol` antes que este change. Hasta entonces `openspec archive` rechazaría estos deltas; Hela lo detecta por esta frase (D2 de `streamline-close-and-path`).

## Risks / Trade-offs

- [Menos calidad con `medium`] → Heimdall se queda en `high` y los cambios críticos escalan; tras unas semanas se compara con `scripts/token-report.ts`.
- [Bifröst no detecta una zona crítica] → el humano puede marcarla él mismo; la lista es corta y explícita.
- [El juez de Vár en `sonnet` marca más falsos desvíos] → una corrección de Vár solo recuerda el plan y `/var` en `opus` sigue disponible.
- [Tyr escalado no sube su propio hilo] → la revisión la hacen las lentes; la fusión y la vista previa no ganan con más esfuerzo (D3).
