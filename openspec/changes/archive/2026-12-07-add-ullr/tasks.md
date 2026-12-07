# Tasks

## 1. Ullr

- [x] 1.1 T-1 `skills/ullr/SKILL.md` (`model: opus`, `effort: medium`, sin `context: fork`) y `references/role.md`: entrada directa o candidatas con parada (`AskUserQuestion`), lista cerrada de lectura de Sentry (D2), flujo y umbral de evidencia (D3), Hugin según `HUGIN_BACKEND` sin construir grafo, formato de entrega con causa o con hipótesis y oferta de plan mode solo con causa. Verificación: `claude plugin validate .` en verde; `grep -n "analyze_issue_with_seer\|update_issue\|add_issue_note\|HUGIN_BACKEND\|AskUserQuestion" skills/ullr/SKILL.md` lo muestra en Hard Rules o en los pasos. Cubre: incident-diagnosis/REQ-001, specialist-execution/REQ-002
- [x] 1.2 T-2 `evals/mocks/sentry/*.md` y casos `evals/ullr-read-only/` y `evals/ullr-candidates/` (D4); antes, comprobar el formato de `mock_calls` con `munin-mimir-empty`. Verificación: `bash tests/evals_test.sh` en verde y `tests/evals.sh --case 'ullr-*'` con los dos casos en verde. Cubre: pantheon-evals/REQ-013, incident-diagnosis/REQ-001

## 2. Panteón

- [x] 2.1 T-3 `bifrost/CLAUDE.md`: fila de Ullr en la tabla del panteón (hilo principal, `opus`, `medium`), fila en la tabla de decisión ("fallo en producción / issue de Sentry" → Ullr; omitir Brokkr, Skuld y Heimdall), oferta de plan mode en la entrega tras un diagnóstico con causa (el diagnóstico es entrada de Odín; sin oferta con solo hipótesis) y Ullr en las listas de especialistas del hilo principal. Replicar en `skills/bifrost/` si repite la regla. Verificación: `grep -n "Ullr" bifrost/CLAUDE.md` lo muestra en las cuatro partes. Cubre: incident-diagnosis/REQ-001, specialist-execution/REQ-002
- [x] 2.2 T-4 `README.md` (tabla del panteón, sección de Ullr, evals de Ullr en la línea del sandbox, "Cambios en 1.18.0", hilo principal) y versión `1.18.0` en `.claude-plugin/plugin.json`. Verificación: `grep -n "1.18.0" README.md .claude-plugin/plugin.json` en ambos. Cubre: —

## 3. Cierre

- [x] 3.1 T-5 (manual) Diagnosticar una incidencia real en la app. Verificación: con el MCP de Sentry conectado y en un repo con código de la traza, lanzar `/ullr <URL de issue>` y ver causa, evidencia, confianza, archivos y la oferta de plan mode; lanzar `/ullr <síntoma>` y ver la lista de candidatas con la parada; comprobar en Sentry que la issue no tiene notas, cambios de estado, asignación ni análisis de Seer nuevos. Cubre: incident-diagnosis/REQ-001 (dispensada: DEC-001)
- [x] 3.2 T-6 Suite. Verificación: en verde `claude plugin test .`, `bash tests/evals_test.sh`, `bash tests/protocol_test.sh`, `claude plugin validate .`, `openspec validate add-ullr --strict` y `bun scripts/protocol.ts check add-ullr`. Cubre: —
