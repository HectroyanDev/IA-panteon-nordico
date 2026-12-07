# Tasks

## 1. Loki

- [x] 1.1 T-1 `skills/loki/SKILL.md` (`context: fork`, `model: opus`, `effort: high`) y `references/role.md`: resolución del objetivo (D2), ataques, confirmación y límites de escritura (D3), parada sin framework, informe (D4), sin PRs ni git. Verificación: `claude plugin validate .` en verde; `grep -n "var_status\|main...HEAD\|producción\|gravedad" skills/loki/SKILL.md` lo muestra en Hard Rules o pasos. Cubre: adversarial-testing/REQ-001, specialist-execution/REQ-001
- [x] 1.2 T-2 `evals/loki-no-framework/` (`case.yaml`, `scaffold.sh`, `prompt.md`, graders) según D6. Verificación: `bash tests/evals_test.sh` en verde. Cubre: pantheon-evals/REQ-015

## 2. Panteón

- [x] 2.1 T-3 `bifrost/CLAUDE.md`: fila de Loki en la tabla del panteón (subagente, `opus`, `high`, solo `/loki`), fila en la tabla de decisión ("intentar romper lo implementado" → solo si el humano escribe `/loki`), pregunta tras el informe, arreglo con Brokkr y Heimdall y, con `No arreglar`, Brokkr marca los tests de Loki como saltados (D5), Loki fuera de la Escalada y del Anti-waterfall. Replicar en `skills/bifrost/SKILL.md` si repite la regla. Verificación: `grep -n "Loki" bifrost/CLAUDE.md` lo muestra en esas partes. Cubre: adversarial-testing/REQ-001, specialist-execution/REQ-001
- [x] 2.2 T-4 `skills/brokkr/references/role.md` y `skills/heimdall/references/role.md`: arreglo de roturas de Loki sin tocar sus tests y, con `No arreglar`, solo marcarlos como saltados con motivo y rotura en el test (D5); Heimdall ejecuta los tests de Loki cuando el encargo los trae. Verificación: `grep -n "Loki" skills/brokkr/references/role.md skills/heimdall/references/role.md` con resultado en ambos. Cubre: adversarial-testing/REQ-001
- [x] 2.3 T-5 `README.md` (tabla del panteón, sección de Loki, evals, "Cambios en 1.20.0") y versión `1.20.0` en `.claude-plugin/plugin.json`. Verificación: `grep -n "1.20.0" README.md .claude-plugin/plugin.json` en ambos. Cubre: —

## 3. Cierre

- [x] 3.1 T-6 (manual) Lanzar la eval de Loki (pago). Verificación: el humano ejecuta `tests/evals.sh --case loki-no-framework` y el caso sale en verde. Cubre: pantheon-evals/REQ-015 (dispensada: DEC-001)
- [x] 3.2 T-7 (manual) Probar `/loki` en la app. Verificación: en una rama con cambios y tests, lanzar `/loki` y ver el informe con ataque, reproducción, gravedad y un test en rojo por rotura, `git diff` sin cambios fuera de tests; responder `Arreglar con Brokkr` y ver los tests de Loki en verde tras Heimdall; en otra rotura responder `No arreglar` y ver los tests saltados con su motivo y la suite sin fallos; comprobar que en un change de la lista crítica Loki no corre sin `/loki`. Cubre: adversarial-testing/REQ-001
- [x] 3.3 T-8 Suite. Verificación: en verde `claude plugin test .`, `bash tests/evals_test.sh`, `bash tests/protocol_test.sh`, `claude plugin validate .`, `openspec validate pruebas-loki --strict` y `bun scripts/protocol.ts check pruebas-loki`. Cubre: —
