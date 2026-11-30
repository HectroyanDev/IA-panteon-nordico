# Design

## Context

El camino plan mode da por hecho que `EnterPlanMode` y `ExitPlanMode` existen. Cuando faltan (sandbox de `claude plugin eval`, algunos clientes), Bifröst rellena el hueco reabriendo la elección de camino. Este change cubre ese hueco sin tocar el flujo con la herramienta, y añade requisitos a una capability que otros changes abiertos renombran y modifican.

## Decisions

### D1. Requisitos ADDED y orden de archivo
Las dos historias entran como `REQ-008` y `REQ-009` ADDED en `plan-mode-path`; no se modifican `REQ-002` ni `REQ-004`, que siguen describiendo el caso con herramienta. Así el delta no choca con el MODIFIED `REQ-001` de `streamline-close-and-path`. Los números siguen a `REQ-001`…`REQ-007` que deja `add-bifrost-protocol`. Orden de archivo: `add-bifrost-protocol` y `streamline-close-and-path` antes que este change; en el lote conjunto (con `add-var-drift-watcher` y `tune-specialist-cost`) este se archiva el último. Alternativa descartada: MODIFIED de `REQ-002` y `REQ-004`, que obligaría a reescribirlos enteros y a coordinar con otro delta de la misma capability.

### D2. El plan del chat no pasa por archivo ni por Vár
Sin plan mode no hay archivo de plan que la app indique, y escribir uno en el repo saldría del camino (no tocar archivos antes del sí). El encargo a Brokkr y a Heimdall lleva el plan íntegro copiado del chat, con "ruta: ninguna (plan en el chat)". Vár se activa con `ExitPlanMode` aprobado o con un change OpenSpec; sin ninguno de los dos no vigila, y Bifröst lo dice en la entrega.

### D3. Qué cuenta como sí
Vale la regla de Odín: "ok", "como veas", "suena bien" o el silencio no son aprobación. Cuenta un sí que se refiere al plan ("sí, adelante con el plan", "apruebo el plan"). Con `AskUserQuestion` disponible, Odín pregunta `Apruebo el plan` / `Cambiar algo`.

## Risks / Trade-offs

- [El sandbox de evals sigue sin `AskUserQuestion`] → los graders juzgan el texto de la respuesta, como hasta ahora.
- [Sin Vár, un desvío pasa desapercibido hasta Heimdall] → Heimdall valida contra los `STEP-N` del plan copiado.
