# Tasks

## 1. Declaración

- [x] 1.1 T-1 `skills/odin/references/plan-mode.md` (plantilla y reglas) y `skills/odin/references/role.md`: sección opcional `## Frontend` tras `Enfoque` con el formato de design D1; si el cambio toca frontend y faltan las pantallas, Odín las pregunta; sin frontend, la sección no aparece. Verificación: `grep -n "## Frontend" skills/odin/references/plan-mode.md skills/odin/references/role.md` lo muestra en ambos y la regla de las cuatro secciones obligatorias sigue igual. Cubre: frontend-screenshots/REQ-001
- [x] 1.2 T-2 `skills/skuld/SKILL.md` (Hard Rules) y `skills/skuld/references/role.md`: `## Frontend` en `proposal.md` cuando las historias tocan pantallas (design D1); sin poder nombrarlas, bloqueo a Bifröst con opciones. Verificación: `grep -n "Frontend" skills/skuld/SKILL.md skills/skuld/references/role.md` lo muestra en ambos. Cubre: frontend-screenshots/REQ-001

## 2. Captura

- [x] 2.1 T-3 `skills/heimdall/SKILL.md` (Hard Rules, Decision Gates, Execution Steps, Plan-mode path, Output Contract) y `skills/heimdall/references/role.md`: con `## Frontend` en el plan o el proposal, arrancar la app, capturar cada pantalla en escritorio (1440x900) y móvil (390x844) con Chrome sin cabeza en la ruta `Capturas en:` del encargo, parar la app y listar las capturas en una tabla; única escritura permitida, nada en el repo (D2, D3); sin app o sin pantalla, devolver la pregunta a Bifröst (D4); sin la sección, nada cambia. Verificación: `grep -n "Frontend\|Capturas en\|headless" skills/heimdall/SKILL.md skills/heimdall/references/role.md` lo muestra en ambos; "Write no file" lleva la excepción de las capturas. Cubre: frontend-screenshots/REQ-001

## 3. Entrega

- [x] 3.1 T-4 `bifrost/CLAUDE.md` (camino plan mode pasos 6 y 7, Anti-waterfall, Especialistas en subagente): pasar `## Frontend` y `Capturas en: <scratchpad>/capturas/<change o plan>/` en el encargo de Heimdall; su pregunta de arranque va con `AskUserQuestion` (`Indicar comando o URL` / `Dispensar capturas`), la dispensa a `decisions.md` en OpenSpec; en la entrega, `SendUserFile` por captura con una línea sobre qué enseña, o aviso de dispensa (D3, D4). `skills/bifrost/SKILL.md` no cambia. Verificación: `grep -n "SendUserFile\|Capturas en\|Dispensar capturas" bifrost/CLAUDE.md` lo muestra; `bash tests/evals_test.sh` en verde. Cubre: frontend-screenshots/REQ-001
- [x] 3.2 T-5 `README.md` (flujo de Heimdall y "Cambios en 1.14.0") y versión `1.14.0` en `.claude-plugin/plugin.json`. Verificación: `grep -n "1.14.0" README.md .claude-plugin/plugin.json` lo muestra en ambos. Cubre: —

## 4. Cierre

- [x] 4.1 T-6 (manual) Probar las capturas en la app. Verificación: en un repo con frontend, pedir a Bifröst un ajuste de una pantalla por plan mode; aprobar el plan con `## Frontend`; ver que Heimdall captura escritorio y móvil, que Bifröst las envía con `SendUserFile` y su línea, que no aparece nada en `git status`; repetir sin la app arrancable y ver la pregunta `Indicar comando o URL` / `Dispensar capturas`; repetir con un cambio sin frontend y ver que no hay capturas ni preguntas. Cubre: frontend-screenshots/REQ-001 (dispensada: DEC-001)
- [x] 4.2 T-7 Suite completa. Verificación: en verde `claude plugin test .`, `bash tests/evals_test.sh`, `bash tests/protocol_test.sh`, `bash tests/install_test.sh`, `claude plugin validate .`, `openspec validate --all --strict`, `bun scripts/protocol.ts ids` y `bun scripts/protocol.ts check frontend-screenshots-delivery`. Cubre: — (dispensada: DEC-002)
