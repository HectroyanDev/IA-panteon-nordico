# Design

## Context

El MCP de Sentry ofrece lectura (`get_sentry_resource`, `search_issues`, `get_issue_details`, `get_event_stacktrace`, `get_issue_breadcrumbs`, `get_trace_details`, `search_logs`, `find_releases`, `get_release_details`…) y también escritura (`update_issue`, `add_issue_note`, `create_*`) y Seer (`analyze_issue_with_seer`, que deja rastro en la issue). Hugin explora el repo en subagente; Tyr y Sindri ya corren en el hilo principal porque preguntan. `claude plugin eval` simula servidores MCP con `evals/mocks/<server>/<tool>.md` (caso `munin-mimir-empty`).

## Goals / Non-Goals

**Goals:** un diagnóstico con evidencia trazable en una sola invocación, sin efectos en Sentry, que Odín pueda usar como entrada de un plan.

**Non-Goals:** arreglar, escribir en Sentry, Seer, Jira, vigilar issues en segundo plano.

## Decisions

- **D1 Hilo principal, `opus`/`medium`.** Elegir candidata exige `AskUserQuestion`, que un subagente no tiene, y un subagente no puede lanzar otro: un Ullr en `context: fork` no podría cargar a Hugin. En el hilo principal pregunta él y carga a Hugin como skill. `opus` porque el trabajo es correlacionar fuentes y razonar la causa; `medium` basta (no revisa seguridad). Alternativa descartada: subagente que devuelve la lista a Bifröst y Bifröst lanza a Hugin; dos encargos por incidencia y la evidencia de Sentry viaja dos veces.
- **D2 Lista cerrada de lectura.** `SKILL.md` enumera las herramientas de Sentry permitidas: `get_sentry_resource`, `find_organizations`, `find_projects`, `search_issues`, `search_errors`, `search_issue_events`, `get_issue_details`, `get_issue_tag_values`, `get_event_stacktrace`, `get_issue_breadcrumbs`, `get_trace_details`, `get_span_details`, `search_logs`, `find_releases`, `get_release_details`. Todo lo demás está prohibido, con mención expresa de `update_issue`, `add_issue_note`, `create_*`, `update_*`, `delete_*`, `link_issue`/`unlink_issue` y `analyze_issue_with_seer`. No hay hook que lo imponga (no hay forma de acotarlo a la skill activa); lo cubren la regla y la eval D4.
- **D3 Flujo.**
  1. Sin MCP de Sentry en la sesión: lo dice y para.
  2. URL o ID → `get_sentry_resource`. Síntoma o "en alza" → `search_issues` (orden por frecuencia o tendencia), hasta 4 candidatas con eventos, usuarios afectados y primera aparición, `AskUserQuestion` y parada.
  3. Evidencia: detalles, stacktrace, breadcrumbs, traza si la hay, release de primera aparición (`get_release_details`, commits si los trae) y logs por `trace_id` o ventana de tiempo del evento.
  4. Hugin según `HUGIN_BACKEND` (misma regla que Bifröst), con los frames `in_app` (archivo, función, línea) y el release. Si `hugin-graphify` devuelve la pregunta de construir el grafo, Ullr no lo construye: usa el brief devuelto y lo menciona. Archivos ausentes → "diagnóstico solo con Sentry".
  5. La evidencia basta si la causa queda ligada a código concreto o a un cambio del release con al menos dos fuentes concordantes. Entonces: causa, evidencia (con enlaces de Sentry y rutas), confianza (alta/media/baja con su porqué) y archivos implicados, y oferta de plan mode (la hace Bifröst; con `/ullr` directo, Ullr la deja al final). Si no: hipótesis ordenadas, cada una con su dato decisivo, sin oferta.
- **D4 Evals con Sentry simulado.** Mocks en `evals/mocks/sentry/` para las herramientas de lectura y también para `update_issue`, `add_issue_note` y `analyze_issue_with_seer`, para que una llamada indebida exista y quede en `mock_calls`. `ullr-read-only`: ID de issue; `regex` sobre `mock_calls` exige lectura de la issue y prohíbe escritura y Seer (`match: not_contains`); `tool_used` `Write`/`Edit` con `max: 0`. `ullr-candidates`: síntoma; `regex` exige los IDs cortos de al menos dos candidatas del mock y una petición de elegir, y prohíbe en `mock_calls` `get_event_stacktrace` y `get_issue_breadcrumbs`. Sin `AskUserQuestion` en el sandbox, la parada se lee en el texto.

## Risks / Trade-offs

- [La regla de solo lectura depende del modelo] → la eval D4 la comprueba tras cada cambio de instrucciones.
- [`opus` encarece cada diagnóstico] → una invocación por incidencia y a petición; sin polling.
- [El formato de `mock_calls` o la exposición de herramientas no simuladas puede diferir de lo supuesto] → Brokkr lo comprueba con el caso de Munin antes de fijar los graders.
