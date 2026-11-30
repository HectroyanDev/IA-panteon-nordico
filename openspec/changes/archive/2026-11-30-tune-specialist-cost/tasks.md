# Tasks

## 1. Reparto de modelo y esfuerzo

- [x] 1.1 T-1 Frontmatter: `effort: medium` en `skills/skuld`, `skills/odin`, `skills/bifrost` y `skills/tyr`; `effort: low` en `skills/forseti`, `skills/hela` y `skills/midgard` (modelos sin cambio; `skills/heimdall` y `skills/var` intactos). Verificación: `grep -n "^model:\|^effort:" skills/*/SKILL.md` muestra los valores de REQ-001 y REQ-002; `claude plugin validate .` pasa. Cubre: specialist-execution/REQ-001, specialist-execution/REQ-002, specialist-execution/REQ-005
- [x] 1.2 T-2 `bifrost/CLAUDE.md`: filas de Bifröst, Odín, Skuld, Tyr, Forseti, Hela, Midgard y Vár (juicio `sonnet`, `medium`) en la tabla del panteón, y valores del párrafo "Especialistas en subagente" (Odín `opus`/`medium`, Forseti y Hela `sonnet`/`low`, `/bifrost` `opus`/`medium`). Verificación: cada fila coincide con el frontmatter de su `SKILL.md`; `bash tests/evals_test.sh` en verde. Cubre: specialist-execution/REQ-001, specialist-execution/REQ-002, specialist-execution/REQ-005

## 2. Escalada en cambios críticos

- [x] 2.1 T-3 `bifrost/CLAUDE.md`: regla de escalada de Heimdall según design D2 (lista crítica, pregunta con motivo, `Agent` con `model: opus` y `effort: xhigh` y la ruta de `skills/heimdall/SKILL.md`, marca del humano sin pregunta) en el procedimiento, el camino plan mode y "Especialistas en subagente"; excepción en "No cambies su modelo"; `--critical` al cargar a Tyr si el humano marca la PR. Verificación: `grep -n "xhigh\|--critical" bifrost/CLAUDE.md` muestra la regla en esas secciones. Cubre: specialist-execution/REQ-006
- [x] 2.2 T-4 `skills/tyr/` (`SKILL.md`, `references/reviewers.md`): comprobación de la lista crítica tras el paso 2, pregunta salvo `--auto`, flag `--critical`, lentes con `effort: medium` o `high` explícito (design D3). Verificación: `grep -n "effort" skills/tyr/references/reviewers.md` muestra ambos valores; `grep -n "\-\-critical" skills/tyr/SKILL.md` lo muestra en Decision Gates; `node --test tests/tyr/` en verde. Cubre: specialist-execution/REQ-006

## 3. Juez de Vár

- [x] 3.1 T-5 `hooks/var/watch.ts`: `JUDGE_MODEL = 'sonnet'` y `effort: 'medium'`; `hooks/var.test.tsx` espera `sonnet`/`medium`. Verificación: `claude plugin test .` y `tsc -p .` en verde; `grep -n "^model:\|^effort:" skills/var/SKILL.md` sigue en `opus`/`high`. Cubre: plan-drift-watch/REQ-008

## 4. Cierre

- [x] 4.1 T-6 `README.md`: tabla del panteón, fila de Vár, "Cambiar el modelo de un especialista" (`/bifrost` `opus`/`medium`, escalada) y "Cambios en 1.10.0"; versión `1.10.0` en `.claude-plugin/plugin.json`. Verificación: la tabla coincide con los frontmatter; `grep -n "1.10.0" README.md .claude-plugin/plugin.json` en ambos. Cubre: —
- [x] 4.2 T-7 Suite completa. Verificación: en verde `claude plugin test .`, `tsc -p .`, `bash tests/evals_test.sh`, `bash tests/install_test.sh`, `claude plugin validate .`, `openspec validate tune-specialist-cost --strict`, `bun scripts/protocol.ts ids` y `bun scripts/protocol.ts check tune-specialist-cost`. Cubre: —

## Workflow follow-up

- Archivar `add-var-drift-watcher` y `add-bifrost-protocol` antes que este change (design D4).
