# nordic-pantheon

Plugin de Claude Code con un equipo de especialistas (el panteón) orquestados por Bifröst: requisitos, exploración, memoria, planificación OpenSpec, implementación, validación, documentación y git. Se instala con un solo script, `install.sh`.

## Camino rápido

```bash
./install.sh install --yes
```

Instala en modo `link`, con Munin sobre Mimisbrunnr y Bifröst solo bajo demanda con `/bifrost`. Después abre una sesión nueva de Claude Code.

## El panteón

| Especialista | Trabajo | Skill | Dónde corre / modelo / esfuerzo |
| --- | --- | --- | --- |
| Bifröst | Orquestar, decidir pasos, entregar | `nordic-pantheon:bifrost` | Solo bajo demanda con `/bifrost` (hilo principal; `opus`, `medium`) |
| Odín | Especificar / elicitar requisitos | `nordic-pantheon:odin` | Hilo principal, `opus`, `medium` |
| Hugin | Explorar código leyéndolo; con Mimisbrunnr, recupera y guarda sus briefs | `nordic-pantheon:hugin` | Subagente, `sonnet`, `medium` |
| Hugin-graphify | Explorar código consultando el grafo de graphify; con Mimisbrunnr, recupera y guarda sus briefs | `nordic-pantheon:hugin-graphify` | Subagente, `sonnet`, `low` |
| Munin (Mimir) | Memoria sobre el MCP `mimisbrunnr` | `nordic-pantheon:munin-mimir` | Subagente, `haiku`, `low` |
| Munin (memoria) | Memoria nativa de Claude Code | `nordic-pantheon:munin-memory` | Subagente, `haiku`, `low` |
| Skuld | Planificar (proposal, specs, design, tasks) | `nordic-pantheon:skuld` | Subagente, `opus`, `medium` |
| Vidar | Escribir tests que fallan desde la spec o el plan, antes de implementar | `nordic-pantheon:vidar` | Subagente, `sonnet`, `medium` |
| Loki | Intentar romper lo implementado y dejar cada rotura como test que falla; solo con `/loki` | `nordic-pantheon:loki` | Subagente, `opus`, `high` |
| Brokkr | Implementar | `nordic-pantheon:brokkr` | Subagente, `sonnet`, `medium` |
| Heimdall | Validar contra la spec | `nordic-pantheon:heimdall` | Subagente, `opus`, `high` (`xhigh` en cambios críticos) |
| Bragi | Documentar | `nordic-pantheon:bragi` | Subagente, `sonnet`, `medium` |
| Forseti | Commits, ramas, PRs | `nordic-pantheon:forseti` | Hilo principal, `sonnet`, `low` |
| Hela | Cerrar un change completado | `nordic-pantheon:hela` | Hilo principal, `sonnet`, `low` |
| Tyr | Revisar PRs de GitHub y Bitbucket con comentarios inline; `--auto` publica sin vista previa y `nightly` revisa en lote las PRs pendientes con un informe que va a un canal de Slack, a un mensaje directo o a ningún sitio (con filtro previo `gate.mjs` y `--only`/`--quiet-empty`); `/tyr nightly install` crea o actualiza sus dos tareas programadas; con el MCP Urd, usa y actualiza su estado de revisión de GitHub | `nordic-pantheon:tyr` | Hilo principal (lentes en subagentes paralelos), `opus`, `medium` (lentes `medium`; `high` en PRs críticas) |
| Sindri | Prepara y aplica con un solo sí cada ronda de revisión de una PR propia de GitHub (comentarios, CI en rojo, conflictos, changes requested) | `nordic-pantheon:sindri` | Hilo principal, `sonnet`, `medium` |
| Ullr | Diagnostica una incidencia de producción con Sentry (solo lectura) y el código del repo, y entrega causa probable con evidencia o hipótesis | `nordic-pantheon:ullr` | Hilo principal, `opus`, `medium` |
| Midgard | Escena: tus tickets de Jira en curso y sus PRs, en un artifact privado siempre en la misma URL | `nordic-pantheon:midgard` | Hilo principal, `sonnet`, `low`; refresco por tarea programada local |
| Saga | Escena: retrospectiva semanal de las señales del panteón (patrones de fallo con evidencia, cambio propuesto y eval), en un artifact privado | `nordic-pantheon:saga` | Hilo principal, `sonnet`, `medium`; tarea programada semanal (lunes 09:00) |

Bifröst delega la exploración en `hugin` o `hugin-graphify` según `HUGIN_BACKEND` (ver "Cambiar el backend de Hugin").

Odín, Ullr, Sindri, Forseti y Hela corren en el hilo principal porque preguntan al humano o piden permiso. Los especialistas en subagente no preguntan: devuelven sus preguntas a Bifröst, que las hace y vuelve a delegar.

## Requisitos

| Dependencia | Obligatoria | Para qué |
| --- | --- | --- |
| CLI `claude` | Sí | Sin ella el instalador aborta |
| `bun` | Solo para los contratos de traspaso | `scripts/protocol.ts` (`ids`, `check`); también `scripts/token-report.ts`. Sin él, Skuld no puede comprobar `check`. Ver "Contratos de traspaso" |
| `openspec` 1.14.x | No | `/opsx:*` (Skuld, Brokkr, Heimdall, Hela). Si falta, aviso |
| `uv` o `pipx` | Solo con `--hugin=graphify` | Instalan la CLI de graphify (`graphifyy`, Python 3.10+). Sin ninguno, aviso y Hugin se queda en `plain`. Si `graphify` ya está en el `PATH`, no hacen falta |
| MCP `mimisbrunnr` | Solo con `--munin=mimir` | Memoria de Munin-mimir. Si falta en la CLI, el instalador ofrece instalarlo (opcional, ver "Instalar Mimisbrunnr"). La app de escritorio y la CLI tienen configs de MCP distintas: si solo está en la app, en sesiones de la CLI Munin-mimir no tendrá memoria |
| `git` y Go 1.26+ | Solo para instalar Mimisbrunnr | Clonar y compilar `mimisbrunnr` (no publica binarios). Si falta alguno, o falla el clon, la compilación o el registro, aviso con los pasos manuales y la instalación del plugin termina bien |
| MCP `urd` | No | Tyr's review state for GitHub and its web panel. Without it, Tyr's pre-filter decides with `seen.json`. Install it from its own repository (`make build`, then `claude mcp add -s user urd -- <path>/bin/urd`) |

Probado en Linux.

## Instalar

```bash
./install.sh install                                              # pregunta cada opción
./install.sh install --yes                                        # valores por defecto
./install.sh install --mode=link --munin=memory --hugin=plain     # todo por flags, sin preguntas
./install.sh install --hugin=graphify                             # Hugin sobre el grafo de graphify
./install.sh install --yes --mimir=skip                           # sin instalar el MCP Mimisbrunnr
```

| Flag | Valores | Por defecto |
| --- | --- | --- |
| `--mode` | `link`, `marketplace` | `link` |
| `--munin` | `mimir`, `memory` | `mimir` |
| `--hugin` | `plain`, `graphify` | `plain` |
| `--mimir` | `install`, `skip` | `install` |
| `--yes` | Sin preguntas; lo que falte toma su valor por defecto | — |

Un valor no válido aborta sin tocar nada. `./install.sh --help` muestra la ayuda.

`--mimir` solo aplica con `--munin=mimir` y cuando `claude mcp get mimisbrunnr` falla. En modo interactivo se pregunta la última, después de Hugin. No se guarda en la config: es una acción puntual y la idempotencia la da `claude mcp get`.

Reinstalar con las mismas opciones no cambia nada. Reinstalar con otras opciones las aplica.

### Modos de instalación

| Modo | Qué hace | Cambios del repo |
| --- | --- | --- |
| `link` | Symlink `~/.claude/skills/nordic-pantheon` → repo. El plugin se carga como `nordic-pantheon@skills-dir` | Visibles en la siguiente sesión |
| `marketplace` | Registra el repo como marketplace local e instala `nordic-pantheon@nordic-pantheon` (copia en caché) | Requieren `./install.sh update` |

Los dos modos son excluyentes: instalar uno retira el otro para que el plugin no se cargue dos veces. Si `~/.claude/skills/nordic-pantheon` existe y no es un symlink a este repo, el instalador aborta y no lo toca.

### Instalar Mimisbrunnr

Con `--munin=mimir`, sin el MCP `mimisbrunnr` en la CLI y con `--mimir=install` (el valor por defecto con `--yes`), `install` lo instala y lo registra:

1. Clona `https://github.com/HectroyanDev/Mimisbrunnr` en `${XDG_CACHE_HOME:-~/.cache}/nordic-pantheon/mimisbrunnr` (si ya hay un clon, `git pull --ff-only`; si la ruta tiene otra cosa, avisa y no la toca).
2. Compila siempre con `go build -o ~/.local/bin/mimisbrunnr ./cmd/mimisbrunnr` y **sobrescribe** `~/.local/bin/mimisbrunnr` si ya existía: no se reutiliza un binario previo. No usa `go install` (el módulo del `go.mod` no coincide con la URL del repo).
3. Registra el binario solo en la CLI con `claude mcp add -s user mimisbrunnr`, con `MIMISBRUNNR_DRIVER=sqlite` y `MIMISBRUNNR_SQLITE_PATH=${XDG_CONFIG_HOME:-~/.config}/mimisbrunnr/mimisbrunnr.db`.

Necesita `git`, Go 1.26+ y red. Sin `XDG_CONFIG_HOME`, la base es `~/.config/mimisbrunnr/mimisbrunnr.db`, la misma que usa la app de escritorio, así que comparten memoria; con `XDG_CONFIG_HOME` distinto de `~/.config`, la CLI usa otra base. El instalador no toca `claude_desktop_config.json`. Si falta algo o algún paso falla, avisa con los pasos manuales y sigue.

Si el MCP ya está registrado en la CLI no se clona, compila ni registra nada (los reinstalls no recompilan). Con `--mimir=skip` solo avisa de que falta.

### Bifröst

Bifröst es una skill y solo se activa cuando escribes `/bifrost`; el instalador no toca `~/.claude/CLAUDE.md`. Sus instrucciones viven en `skills/bifrost/references/orchestrator.md`. La opción `--bifrost` ya no existe: si la pasas, el instalador avisa y la ignora.

**Migración desde versiones anteriores a 1.22.** `install`, `update` y `uninstall` retiran `~/.claude/CLAUDE.md` si es el symlink heredado al antiguo `bifrost/CLAUDE.md` (roto o no) y restauran el `CLAUDE_MD_BACKUP` de la config si ese archivo existe. Un `CLAUDE.md` que no apunta ahí queda intacto.

### Configuración

El instalador guarda las opciones en `~/.config/nordic-pantheon/config` (o `$XDG_CONFIG_HOME/nordic-pantheon/config`):

```
INSTALL_MODE=link
MUNIN_BACKEND=mimir
HUGIN_BACKEND=plain
GRAPHIFY_INSTALLED_BY=
REPO_DIR=/ruta/al/repo
```

Bifröst lee `MUNIN_BACKEND` para elegir la skill de Munin y `HUGIN_BACKEND` para elegir la de Hugin. `GRAPHIFY_INSTALLED_BY` (`uv`, `pipx` o vacío) recuerda quién instaló `graphifyy`, para que `uninstall` retire solo lo que puso el instalador.

## Actualizar

```bash
./install.sh update
```

| Modo | Qué hace |
| --- | --- |
| `link` | Comprueba el symlink y lo recrea si falta o está roto |
| `marketplace` | Refresca marketplace y plugin; si la caché no coincide con el repo, reinstala el plugin |

`update` no clona ni compila Mimisbrunnr. Para recompilarlo, retira el registro (`claude mcp remove -s user mimisbrunnr`) y ejecuta `./install.sh install`.

Sin instalación previa, pide ejecutar `install`. Tras `install` o `update`, abre una sesión nueva de Claude Code.

## Desinstalar

```bash
./install.sh uninstall           # conserva la memoria global
./install.sh uninstall --purge   # borra también ~/.claude/nordic-pantheon/
```

Retira solo lo que apunta a este repo: el symlink de skills o el plugin y su marketplace, el symlink heredado de `CLAUDE.md` si aún existe (restaurando su backup) y la config. Si el instalador instaló `graphifyy`, lo desinstala (`uv tool uninstall graphifyy` o `pipx uninstall graphifyy`); si ya lo tenías, no lo toca. Los `graphify-out/` de tus repos tampoco, ni con `--purge`. Un `~/.claude/CLAUDE.md` ajeno queda intacto.

`uninstall` (también con `--purge`) y pasar a `--munin=memory` no tocan Mimisbrunnr: ni el binario `~/.local/bin/mimisbrunnr`, ni el registro del MCP (no llaman a `claude mcp remove`), ni la base `${XDG_CONFIG_HOME:-~/.config}/mimisbrunnr/`, ni la caché del clon. Para retirarlos a mano:

```bash
claude mcp remove -s user mimisbrunnr
rm ~/.local/bin/mimisbrunnr
rm -rf "${XDG_CACHE_HOME:-$HOME/.cache}/nordic-pantheon/mimisbrunnr"
# La base de datos son tus recuerdos: bórrala solo si quieres perderlos
rm -rf "${XDG_CONFIG_HOME:-$HOME/.config}/mimisbrunnr"
```

## Cambiar el backend de Munin

```bash
./install.sh install --munin=memory   # memoria nativa de Claude Code
./install.sh install --munin=mimir    # MCP mimisbrunnr
```

Los recuerdos no se migran entre backends.

| Backend | Dónde guarda |
| --- | --- |
| `mimir` | MCP `mimisbrunnr` |
| `memory` | Proyecto: `~/.claude/projects/<proyecto>/memory/`. Global: `~/.claude/nordic-pantheon/memory/` |

## Cambiar el backend de Hugin

```bash
./install.sh install --hugin=graphify   # consulta el grafo de graphify
./install.sh install --hugin=plain      # lee el código directamente (por defecto)
```

| Backend | Skill | Cómo explora |
| --- | --- | --- |
| `plain` | `nordic-pantheon:hugin` | Lee archivos; usa `/opsx:explore` si existe |
| `graphify` | `nordic-pantheon:hugin-graphify` | Refresca el grafo con `graphify update .`, responde con `graphify query`, `path` y `explain`, y lee código solo donde el grafo no llega o para confirmar lo que decida un cambio. El brief indica la fuente (grafo, código o mixto) |

Con `--hugin=graphify`, el instalador instala solo la CLI: `uv tool install graphifyy` si hay `uv` y, si no, `pipx install graphifyy`. No ejecuta `graphify install` ni registra skills o hooks de graphify. Todo corre en local, sin LLM ni API key. Volver a `plain` no desinstala nada.

Si `graphify` no está en el `PATH` (por ejemplo, `~/.local/bin` sin configurar: `uv tool update-shell` o `pipx ensurepath`), `hugin-graphify` lo avisa y explora leyendo código.

**Primer uso en un repo.** Si no existe `graphify-out/`, `hugin-graphify` no construye el grafo por su cuenta: explora leyendo código y Bifröst te pregunta si construirlo con `graphify extract . --code-only` (local, sin coste; puede tardar en repos grandes). Con un sí lo construye y, si el repo es git y no lo ignora ya, añade `graphify-out/` al `.gitignore`. En un directorio sin git no crea ningún `.gitignore`: si ese directorio pasa a ser git, ignora `graphify-out/` a mano.

`./install.sh update` no actualiza `graphifyy`. Hazlo a mano con `uv tool upgrade graphifyy` o `pipx upgrade graphifyy`.

## Cambiar el modelo de un especialista

Edita `model:` y `effort:` en el frontmatter de su `skills/<nombre>/SKILL.md`:

```yaml
---
name: hugin
context: fork
model: sonnet
effort: medium
---
```

En modo `link` el cambio vale en la siguiente sesión; en modo `marketplace`, tras `./install.sh update`. `effort` admite `low`, `medium`, `high`, `xhigh` y `max`. Odín, Ullr, Sindri, Forseti y Hela corren en el hilo principal y también fijan ambos: su `model` rige hasta el final del turno y la sesión recupera el suyo con el siguiente mensaje del humano (tras Hela o Forseti, el resto del turno sigue con `sonnet`). Que el `effort` de una skill del hilo principal se arrastre más allá de la skill no está verificado: se asume que rige al menos mientras está activa. `/bifrost` fija `opus` y `medium` para el turno en que se carga.

**Escalada en cambios críticos.** Si un change, plan o PR toca autenticación o permisos, pagos o dinero, multi-tenant, migraciones de datos o criptografía, Bifröst te pregunta antes de cargar a Heimdall si subirlo a `xhigh` (con un sí, o si marcas el cambio como crítico, se lanza como subagente `opus`/`xhigh`). En una PR así, Tyr te pregunta si subir sus tres lentes a `high` (salvo `--auto`); `--critical` lo aplica sin preguntar.

## Camino plan mode

Es el camino por defecto para todo cambio no mecánico: ajustes, refactors, arreglos y cambios de comportamiento sobre algo existente. OpenSpec solo entra si el cambio crea una capacidad que no existe o modifica comportamiento que describe una spec de `openspec/specs/`. Bifröst anuncia el camino sin preguntar, con una línea fija al principio de su respuesta: `Camino: plan mode — <motivo>` o `Camino: OpenSpec — <motivo>`; solo si duda de verdad, te pregunta. Las tareas mecánicas siguen resolviéndose sin más.

Flujo:

1. Bifröst llama a `EnterPlanMode`; la app te pide permiso. Si lo rechazas, Bifröst para y no edita nada. Si la sesión no tiene la herramienta, Bifröst anuncia plan mode, dice que falta y sigue sin ofrecerte otro camino (OpenSpec solo si rechazas plan mode).
2. Odín te pregunta lo que falte (si necesita datos del código, Bifröst los pide a Hugin) y escribe el plan con las secciones Requisitos, Enfoque, Pasos (cada uno con su comprobación) y Verificación.
3. Bifröst presenta el plan con `ExitPlanMode`. Tu aprobación es el sí explícito, sustituye al `Sí, confirmo` de Odín y sin ella no se implementa. Si rechazas o pides cambios, sigues en plan mode y Odín ajusta el plan.
4. Vidar escribe, tras la aprobación y antes de Brokkr, un test que falla por cada `STEP-N` testeable (ver "Vidar: tests antes de implementar"; sin archivos bajo `openspec/`).
5. Brokkr implementa los pasos desde el plan aprobado, contra la tabla de tests de Vidar (sin `tasks.md` ni `/opsx:apply`, y sin tocar el archivo de plan ni esos tests).
6. Heimdall valida contra los pasos y la Verificación del plan, con severidades CRITICAL, WARNING y SUGGESTION. Si el plan declara `## Frontend`, captura además cada pantalla en escritorio y móvil y Bifröst te las envía en la entrega con `SendUserFile`. Con todo en verde se ofrece Forseti o Munin, nunca Hela.

Sin `EnterPlanMode` (por ejemplo en el sandbox de evals), Odín escribe el plan en el chat con el mismo formato y para; tu sí explícito al plan ("apruebo el plan"; "ok" o "como veas" no cuentan) hace de aprobación y Bifröst delega en Vidar, Brokkr y Heimdall con el plan copiado y la ruta "ninguna (plan en el chat)".

Sin artefactos OpenSpec: este camino no crea ni modifica nada bajo `openspec/` ni usa a Skuld ni a Hela.

El archivo de plan lo da el mensaje de sistema de plan mode: hoy es `~/.claude/plans/<nombre-aleatorio>.md`, fuera del repo. Ni Bifröst ni Odín fijan esa ruta; Bifröst la copia al encargo de Brokkr y Heimdall junto con el contenido del plan. En plan mode manda el panteón: los hechos del código los saca Hugin y el plan lo escribe Odín, no los subagentes genéricos `Explore` y `Plan` que propone la app.

Tras aprobar, la app puede proponer una sesión paralela por cada paso independiente del plan. Bifröst sigue delegando en Brokkr en esta sesión salvo que elijas otra cosa.

## Cierre encadenado (camino OpenSpec)

Tras tu `Sí, confirmo` a las historias, Bifröst encadena Skuld, Vidar, Brokkr y Heimdall sin preguntar. Heimdall termina su informe con `Veredicto: limpio | avisos | crítico`. Si Brokkr deja tareas `(manual)` abiertas (las que solo puedes hacer tú en la app), Bifröst te las presenta con sus pasos, para y espera a que las des por `Hechas` o las `Dispensar`; una dispensa se anota en `decisions.md` y la casilla queda `(dispensada: DEC-NNN)`. Heimdall da CRITICAL ante cualquier casilla abierta de `tasks.md`. Con `limpio` (cero CRITICAL y cero WARNING), Hela archiva sin preguntar e informa. Con `avisos`, Hela te pregunta `Archivar` o `Mantener abierto`. Con `crítico`, Bifröst te presenta los hallazgos y ofrece volver a Brokkr. Si `proposal.md`, `design.md` o `decisions.md` dicen `Orden de archivo: X antes que este change` y X sigue abierto, Hela no archiva y avisa. El commit sigue necesitando tu permiso.

## Épicas: historias en paralelo (camino OpenSpec)

Un trabajo de más de una historia es una épica. Odín la escribe en `openspec/epics/<épica>.md` (historias, escenarios, `Depende de:` y una línea `Changes:`) y pide un único `Sí, confirmo` que cubre planificar, implementar y cerrar todas. Skuld crea un change `<épica>-<historia>` por historia, que enlaza a la épica; dos historias que tocan el mismo requisito se encadenan (la segunda depende de la primera y declara `Orden de archivo: <épica>-<dependencia> antes que este change`). Con una sola historia no hay épica.

Forseti crea sin preguntar la rama `<épica>-<historia>` (desde `main` si es independiente, desde la rama de su dependencia si no) y su worktree con `git worktree add`, y mueve allí la carpeta del change. Bifröst lanza hasta 3 Brokkr a la vez, cada uno en su worktree; con una historia en curso Brokkr es una skill con la ruta del worktree, con dos o más va por `Agent` general-purpose `sonnet`/`medium` sin `isolation`. Cada historia pasa por sus tareas `(manual)`, Heimdall y Hela al terminar, sin esperar a las demás; al archivarla, Forseti hace commit local en su rama sin preguntar (DEC-001). Al acabar el Brokkr de una dependencia, Forseti hace antes commit local de su implementación (DEC-003) y la rama de la dependiente sale de ese commit. La dependiente se pone al día (`git rebase --autostash <rama-dependencia>`, que guarda y reaplica sus cambios sin commit) cuando su dependencia está archivada y solo entonces va su Heimdall; `bun scripts/protocol.ts check` da `PENDIENTE`, no fallo, mientras la dependencia no está ni abierta ni archivada en ese `--root`. Al archivar la última historia, Hela mueve la épica a `openspec/epics/archive/<AAAA-MM-DD>-<épica>.md`.

Push y PR de cada historia llevan un único permiso de la épica, nunca merge; la PR apilada dice sobre cuál va y el orden de fusión.

## Contratos de traspaso

Los especialistas se pasan el trabajo con formatos fijos que una máquina puede comprobar, para medir cada fase contra criterios concretos y trazables. Aplican al camino OpenSpec; el plan mode solo añade `STEP-N` y no escribe archivos (salvo las capturas de frontend en el scratchpad cuando hay `## Frontend`). El detalle normativo está en la capability `pantheon-handoff-contracts` del change `add-bifrost-protocol`.

| Contrato | Quién lo escribe | Dónde | Qué es |
| --- | --- | --- | --- |
| `REQ-NNN` | Skuld | Título de cada `### Requirement:` de una spec, escrito como historia ("Como… quiero… para…" con 3–5 escenarios; 1–3 por change, ~150 líneas como guía) | ID estable y único dentro de su capability; se cita como `<capability>/REQ-NNN`. Un requisito nuevo toma el siguiente libre (`ids --next`); renombrar conserva el número y un número eliminado no se reutiliza |
| `tasks.md` | Skuld | `openspec/changes/<name>/tasks.md` | Escrito a mano, sin grafo de dependencias. Cada casilla es `- [ ] N.M T-n título. Verificación: … Cubre: <capability>/REQ-NNN, …`; el orden de las tareas es el de trabajo |
| `decisions.md` | Bifröst | `openspec/changes/<name>/decisions.md` | Solo las decisiones del humano que no quedan en ningún artefacto (`## DEC-NNN`). Sin decisiones así, no existe. Bifröst pasa su ruta y contenido en cada encargo sobre el change |
| `STEP-N` | Odín | Sección Pasos del plan de plan mode | Pasos numerados; Brokkr informa por `STEP-N` y Heimdall cierra su informe con un bloque JSON por `STEP-N`, sin escribir archivos (salvo las capturas de frontend en el scratchpad cuando hay `## Frontend`) |

Heimdall no escribe archivos en el camino OpenSpec, salvo las capturas de frontend en el scratchpad cuando hay `## Frontend`: informa de cada historia frente a sus criterios.

**`scripts/protocol.ts`.** Comprueba estos archivos. Se ejecuta con `bun` desde la raíz del repo del proyecto (la carpeta que contiene `openspec/`; `--root <dir>` apunta a otra):

```bash
bun scripts/protocol.ts ids                              # forma REQ-NNN y unicidad en specs y changes abiertos
bun scripts/protocol.ts ids --next pantheon-evals        # siguiente ID libre de una capability
bun scripts/protocol.ts check add-bifrost-protocol       # T-n únicos, requisitos cubiertos y MODIFIED que el archivo aceptaría
```

`ids` trabaja sobre `openspec/specs/` con los RENAMED de los changes abiertos ya aplicados, así que una migración pendiente no da falsos fallos. `check` lista cada fallo (`T-n` repetido, tarea que cubre un requisito ajeno al change, requisito ADDED o MODIFIED sin tarea, `tasks.md` ausente) y sale con código 1.

**Dependencia de `bun`.** `scripts/protocol.ts` necesita `bun`. Sin él, Skuld escribe `tasks.md` igualmente y avisa de que no pudo ejecutar `check`. Los changes en formato anterior siguen funcionando y no se reescriben.

## Vidar: tests antes de implementar

Vidar traduce la spec o el plan a tests que fallan antes de que exista la implementación, de modo que Brokkr implementa contra ellos y Heimdall valida con evidencia ejecutable, no solo leyendo el código. Corre en subagente (`sonnet`, `medium`) y no pregunta: si el repo no tiene un framework de test reconocible, para sin escribir y Bifröst te pregunta (`Indicar comando de test` / `Seguir sin tests de Vidar`).

**Flujo.** OpenSpec: Skuld, Vidar, Brokkr, (manuales), Heimdall, Hela, sin parada nueva (el `Sí, confirmo` lo cubre). Plan mode: aprobación, Vidar, Brokkr, Heimdall. En una épica, un Vidar por historia, en su worktree, justo antes de su Brokkr; con dos o más historias en curso va por `Agent`.

**Qué escribe.** Al menos un test por cada `REQ-NNN` o `STEP-N` testeable, citándolo en su nombre o en un comentario, con el framework y las convenciones del repo, y comprueba que falla por la razón correcta. Lo no testeable queda como `sin test: <motivo>`; un test que ya pasa, como `ya en verde: <motivo>`. Nunca escribe código de producción.

**Registro.** Tabla `ref | archivo::test | estado` y el comando que los ejecuta: en OpenSpec en `openspec/changes/<change>/tests.md` (viaja con el change al archivarlo); en plan mode solo en su resumen, que Bifröst copia a los encargos de Brokkr y Heimdall.

**Después.** Brokkr implementa hasta ponerlos en verde y no los borra, salta ni debilita (si cree que uno contradice la spec, devuelve la pregunta). Heimdall ejecuta el comando de la tabla en ambos caminos: un test en rojo o que ya no existe es CRITICAL; `sin test` no es hallazgo.

## Loki: romper lo implementado

Loki intenta romper lo que ya está implementado (casos límite, entradas hostiles, condiciones de carrera) y deja cada rotura confirmada como un test que falla. Heimdall y los tests de Vidar dicen si el cambio cumple la spec; Loki busca lo que la spec no previó. Corre en subagente (`opus`, `high`) y **solo cuando escribes `/loki`**: Bifröst nunca lo lanza por su cuenta, tampoco en los cambios de la lista crítica.

**Objetivo.** `/loki <change>` ataca lo implementado en ese change OpenSpec; `/loki` con un plan aprobado en curso, lo implementado para ese plan; `/loki` sin ninguno, el diff de la rama actual contra `main` más los cambios sin commit. Diff vacío o change inexistente: lo dice y para.

**Qué escribe.** Un test que falla por cada rotura confirmada (`loki-<n>`, con el ataque en un comentario), con el framework y las convenciones del repo. No toca código de producción, ni los tests de Vidar, ni `openspec/`, ni git, ni PRs. Sin framework de test reconocible, para sin escribir y Bifröst te pregunta (`Indicar comando de test` / `Seguir sin tests de Loki`).

**Informe.** Tabla `loki-<n> | ataque | archivo::test | cómo reproducir | gravedad` (`crítica`, `alta`, `media`, `baja`, con su porqué), las sospechas sin confirmar aparte y el comando que ejecuta sus tests.

**Después.** Con roturas, Bifröst te pregunta `Arreglar con Brokkr` / `No arreglar`. Con sí, Brokkr arregla sin tocar los tests de Loki y Heimdall los ejecuta junto a los de Vidar (uno en rojo es CRITICAL). Con `No arreglar`, Brokkr marca cada test de Loki como saltado (`skip`/`todo` del framework) con el motivo y la rotura descrita en el propio test, sin borrarlo ni cambiar sus aserciones: la suite no falla y quitar el salto reproduce la rotura. Los tests quedan sin commit hasta que lo pidas (Forseti).

## Sindri: rondas de revisión de una PR propia

Sindri lima el trabajo ya entregado: tras abrir Forseti una PR en GitHub, Bifröst te ofrece lanzarlo cuando llegue la revisión. Arranca solo a petición (`/sindri <url PR | número>` o vía Bifröst), una ronda cada vez, sin tarea programada, sin vigilar ni hacer polling (para eso están `/steward` y Auto-fix de la app). Solo GitHub (`gh`).

1. **Recoge** con `skills/sindri/scripts/collect.mjs` (solo lectura): hilos sin resolver (inline y generales), checks en rojo con las últimas líneas de su log, conflictos con la base y revisiones "changes requested" vigentes. Si la PR es ajena o está fusionada o cerrada (`MERGED`, `CLOSED`), para antes de la vista previa y no publica nada (la ajena es de Tyr).
2. **Clasifica** cada punto como arreglo, respuesta o discusión. Lo que pide algo fuera del alcance (el change OpenSpec asociado, el plan del encargo o, sin ninguno, el diff y la descripción) se devuelve a ti.
3. **Vista previa**: arreglos para Brokkr, borradores de respuesta con su razonamiento, commit y push previstos. Nada cambia ni se publica sin tu sí.
4. **Con el sí**, en este orden y sin volver a preguntar: `gh pr checkout` si la vista previa lo incluía; Forseti trae la base (`git fetch origin <base>` y `git merge origin/<base>`, nunca rebase) si hay conflictos; Brokkr arregla y resuelve los conflictos; Forseti hace commit y push; y Sindri responde en cada hilo citando el commit y lo resuelve (un hilo de discusión se queda abierto). No hay validación local aparte: valida el CI de GitHub.

Nunca fusiona la PR, nunca vuelve a pedir revisión, no toca PRs ajenas (son de Tyr) ni implementa cambios de alcance. Se detiene si el checkout tiene cambios sin commit. No tiene eval en `evals/` (`claude plugin eval` solo simula servidores MCP y Sindri usa `gh` por `Bash`): sus garantías deterministas van en `tests/sindri/collect.test.mjs`.

## Ullr: diagnóstico de una incidencia de producción

Ullr sigue el rastro de un fallo en producción hasta una causa probable. Arranca a petición (`/ullr <URL o ID de Sentry | síntoma | issues en alza de un proyecto>` o vía Bifröst), una incidencia cada vez, sin vigilar issues en segundo plano. Necesita el MCP de Sentry conectado en la sesión; sin él lo dice y para.

1. **Entrada.** Con una URL o ID (issue, evento o traza) va directo al caso. Con un síntoma o las issues en alza lista hasta 4 candidatas (eventos, usuarios afectados, primera aparición) y para hasta que eliges una con `AskUserQuestion`.
2. **Evidencia.** Reúne en Sentry los detalles, la traza, los breadcrumbs, el release de primera aparición y los logs relacionados. Después carga a Hugin (según `HUGIN_BACKEND`, sin construir el grafo) para localizar en el repo de la sesión el código de los frames `in_app`. Si esos archivos no están, lo dice y diagnostica solo con Sentry.
3. **Entrega.** Con evidencia suficiente (causa ligada a código concreto o a un cambio del release, con al menos dos fuentes concordantes): causa probable, evidencia, confianza y archivos implicados, y Bifröst ofrece plan mode para el arreglo con el diagnóstico como base. Sin ella: hipótesis ordenadas, cada una con el dato que la confirmaría o descartaría, y sin oferta de plan mode.

**Solo lectura en Sentry.** `SKILL.md` fija una lista cerrada de herramientas de lectura. Nunca añade notas, cambia estado, asigna, crea ni actualiza recursos, y no lanza Seer (`analyze_issue_with_seer` deja rastro en la issue). No hay hook que lo imponga, así que la regla y las evals `ullr-read-only` y `ullr-candidates` son la garantía. Ullr no arregla nada: el arreglo va por plan mode.

## Tyr: PR reviews

Tyr reviews GitHub and Bitbucket PRs that others opened and comments inline. It judges only what the PR brings: problems already in the base branch are not commented and do not block. It can run by hand or in scheduled passes.

### By hand

`/tyr <PR url> [--critical] [--dry-run] [--auto]`, or through Bifröst. Nothing is published until you say yes:

1. **Size check.** A PR with more than 30 reviewable files, or more than 5000 changed lines, is too large to review well. Lockfiles, `vendor/`, `dist/`, `build/`, minified, generated and binary files count for neither limit (`MAX_FILES` and `MAX_LINES` in `skills/tyr/scripts/classify.mjs`). Tyr asks whether to post the size notice, review it anyway or do nothing.
2. **Critical areas.** If the PR touches authentication or permissions, payments, multi-tenant, data migrations or cryptography, Tyr asks whether to raise its three lenses to `high` effort. `--critical` raises them without asking.
3. **Review.** Three lenses run in parallel (logic, security, quality) and a verifier tries to refute every HIGH and MEDIUM finding. A re-review only comments lines changed since the previous Tyr review and does not raise again what its ledger already settled.
4. **Preview.** You see the findings table, the re-review status, the computed verdict and the findings the verifier dropped, so you can bring one back. Two questions at once:
   - **comments:** publish all, publish without some, or publish nothing;
   - **verdict:** the computed one (request changes with any HIGH or MEDIUM, otherwise approve; recomputed from what you publish), comment only, approve, or request changes. If you choose one other than the computed verdict, the summary says so. On a GitHub PR of your own only a comment is possible.
5. **Publish.** Inline comments, then the summary with its review ledger, then the verdict. With the Urd MCP available, the PR is then marked as reviewed in Urd.

`--dry-run` reviews and shows the preview without publishing anything. `--auto` publishes the computed verdict without a preview: you turn it on, Tyr never does.

### Scheduled passes

`/tyr nightly install` creates or updates two scheduled tasks of the desktop app (`skills/tyr/references/install.md`). It reads missing arguments from the existing tasks, shows a preview and asks before writing anything:

| Task | Schedule | Max PRs | Report to a channel | Report by direct message |
| --- | --- | --- | --- | --- |
| `nordic-pantheon-tyr-daytime` | `0 9,11,13,15,17 * * 1-5` | 3 | When something was reviewed | Only when something needs you |
| `nordic-pantheon-tyr-nightly` | `0 0 * * *` | 10 | Every night, one line when there is nothing | When something was reviewed |

```text
/tyr nightly install --slack <channel id> --github-owner <org> --bitbucket <workspace> --day-report dm --night-report channel --model claude-sonnet-5-5 --enable
```

Each pass runs in this order, and loads Tyr (which switches the thread to Opus) only when there is something to review:

1. **Lock.** `skills/tyr/scripts/lock.mjs` lets one pass run at a time. A pass that finds another one running stops; a lock left by a pass that died is reclaimed after 2 hours.
2. **Pre-filter.** `skills/tyr/scripts/gate.mjs` checks with light calls whether any PR is new or has new commits. With the Urd MCP, a GitHub PR Urd has reviewed at its current head skips its `gh pr view`. With nothing new, the pass ends.
3. **Preclassification.** The task's own thread collects and classifies the changed PRs (`classify.mjs`), which prints a route:
   - `none`: every changed PR is skipped (already reviewed, draft, only ignored files, or too large with a notice). The pass ends without Tyr.
   - `notices`: only size notices. They are posted from the template, without Tyr.
   - `tyr`: at least one review or re-review. Tyr loads and works on that plan (`nightly --plan`).
4. **Report.** `skills/tyr/scripts/report.mjs` builds it, so the format never drifts. The header starts with **For you**: changes requested, author replies to decide, size notices and errors. Each reviewed PR gets a thread reply. It goes to a Slack channel, a direct message to you, or nowhere (`--report channel:<id>|dm|none`).
5. **Commit.** The gate records what was seen in `seen.json`, and the PRs reviewed are marked in Urd.

The tasks only run with the app open; a run missed while it was closed runs when it opens. Pick the task's model in the app (recommended `claude-sonnet-5-5`, or `--model` at install): with a bigger model every empty pass costs more. State lives in `${XDG_STATE_HOME:-~/.local/state}/nordic-pantheon/tyr-nightly/`: `seen.json`, `gate-log.jsonl`, `last-run.json` and `run.lock`.

**Urd** is an optional local MCP (its own repository) that remembers which head of each GitHub PR was reviewed and has a web panel (`urd panel`) to see and correct it. Tyr uses it in the pre-filter and marks each review in it. Without Urd, the gate decides with `seen.json` as before. Urd only sees direct review requests, not team ones, so the gate keeps its own GitHub searches.

## Hugin's memory in Mimisbrunnr

With the Mimisbrunnr MCP available, Hugin and Hugin-graphify remember what they explored (`skills/hugin/references/memory.md`). Before exploring they look for a saved brief; after exploring they save one. Recalling costs about 0.02 $ and exploring about 1 $, measured on the transcripts of this machine.

- **The script decides if a brief still holds, not the model.** Each brief records the commit it was written at and the files its claims rest on. `skills/hugin/scripts/briefs.mjs check` makes it stale when any of those files changed since then, committed or not. A claim that will decide a change is still confirmed by reading the code.
- **No code, secrets or customer data** go into a brief: paths, symbol names and how things connect.
- **Hit rate:** each recall is logged as `hit`, `miss` or `stale`. See how often memory answers:

```bash
node skills/hugin/scripts/briefs.mjs stats --since 2026-12-14
```

Without Mimisbrunnr, outside git, or where `node` cannot run, Hugin explores as before.

## Escenas

Una escena es una vista temática que una tarea programada local mantiene al día en un artifact privado, siempre en la misma URL. Hay dos: Midgard y Saga. El contrato común está en `skills/_shared/scenes.md` y la librería compartida en `skills/_shared/scenes/scene.mjs`.

- **Estado.** `${XDG_STATE_HOME:-$HOME/.local/state}/nordic-pantheon/scenes/<escena>/`: `scene.json` (URL, tarea, horario, datos del sitio), `sources/`, `last-good/` (últimos datos válidos de cada fuente), `snapshot.json`, `index.html` y `last-run.json`. Está fuera del repo y de la config del panteón, así que `./install.sh install` y `update` no lo tocan.
- **Refresco.** Tarea programada local de la app de escritorio, en tu máquina y con tus conectores. Solo corre con la app abierta; si estaba cerrada a la hora prevista, se ejecuta al abrirla. Las ejecuciones programadas no preguntan: si la tarea se pausa pidiendo permisos, usa el modo `auto` de Claude Code o pulsa "Run now" una vez en la tarea para aprobar sus herramientas (quedan guardadas para las siguientes ejecuciones). En la comprobación de 1.2 la tarea corrió sin pedir permisos con `defaultMode: "auto"`.
- **Pausar o quitar.** Para pausar, desactiva la tarea de la escena ("Midgard" o "Saga") en la lista de tareas programadas de la app. Para quitarla del todo: borra la tarea, borra el directorio de estado y, si quieres, borra el artifact desde la galería. Desinstalar el panteón no borra la tarea.
- **Empezar de cero.** Borra el directorio de estado de la escena y vuelve a escribir `/<escena>`.
- **Fallos.** Si una fuente falla, la página se publica igualmente con las demás, avisa de cuál y por qué, y usa los últimos datos válidos de esa fuente con su fecha. Si falla algo que impide publicar, el artifact conserva su versión anterior y la siguiente invocación manual lo cuenta. Si el artifact se borra, la tarea no crea otro: la siguiente invocación manual lo explica y pregunta.

### Midgard

`/midgard` publica y mantiene un artifact privado con tus tickets de Jira en curso y las PRs propias que los implementan.

**Requisitos.** `gh` con sesión en `github.com`, el MCP de Atlassian conectado (Jira y Bitbucket) y la app de escritorio abierta. `node` 22 o posterior.

**Qué muestra.** Seis cifras (tickets en curso, PRs abiertas, esperando revisión, cambios pedidos, estancadas, avisos Jira ↔ repo); un panel por repositorio (derivado de las PRs, sin lista que configurar) con ticket, estado de Jira, PR, revisión y días quieta; el bloque "Sin PR"; y al final el panel "Mergeados en dev", plegado, con los tickets cuyo estado cuenta como mergeado en dev (ver abajo). Un ticket se enlaza a una PR cuando su clave aparece como palabra completa en la rama o el título. Solo cuentan las PRs de las que eres autor: abiertas y mergeadas o cerradas sin merge en los últimos 90 días (un ticket cuya única PR se mergeó hace más tiempo aparece en "Sin PR").

**Avisos Jira ↔ repo.** Solo avisan; nunca cambian el ticket. (1) El ticket no está "mergeado en dev" y tiene al menos una PR mergeada y ninguna abierta (las cerradas sin merge no cuentan). (2) Está en un estado de revisión (por defecto `Under Review` o `En Revisión`) y no tiene PR abierta. La lista está en `jiraReviewStatuses` de `scene.json`: comparación por nombre completo sin distinguir mayúsculas, clave ausente → lista por defecto, `[]` → sin aviso (2); edita ese archivo para añadir otro estado de revisión. (3) Está en una categoría To Do (To Do, Backlog) y tiene una PR abierta. Si GitHub o Bitbucket fallan sin datos previos, los avisos (1) y (2) y la pertenencia a "Sin PR" se marcan "incompleto" con el nombre de la fuente.

**Estancado.** Una PR abierta o un ticket sin PR (esté en "Sin PR" o en "Mergeados en dev") con 5 o más días laborables sin movimiento (lunes a viernes, hora de tu máquina, sin festivos). El movimiento de una PR es su último commit, revisión, comentario o cambio de estado; el de un ticket, su última actualización en Jira (un comentario cuenta).

**Tickets "mergeado en dev".** En `casfidtech`, `Done (Merged in Dev)` es de categoría En curso: el ticket sigue contando en las seis cifras, pero sale de los paneles por repositorio y de "Sin PR" y va al panel "Mergeados en dev": una lista compacta (clave enlazada a Jira, título, repositorios y enlace a cada PR con su estado), plegada al cargar la página, que se abre con un clic o con Enter o Espacio. Su cabecera muestra el total aunque esté plegado y, si los hay, cuántos estancados y cuántos avisos contiene, para que cada cifra de arriba tenga un motivo visible; al abrirla, cada fila indica su estancamiento y su aviso. Sin tickets así, el panel no aparece. No da el aviso (1); sí los avisos (2) y (3). Los nombres de estado que cuentan están en `jiraMergedStatuses` de `scene.json` (por defecto `["Done (Merged in Dev)"]`; comparación por nombre completo sin distinguir mayúsculas; `[]` lo desactiva). Edita ese archivo para añadir otro estado equivalente.

**Bitbucket.** El workspace está en `bitbucketWorkspace` de `scene.json` (hoy `casfidIdasfest`, con "I" mayúscula); las PRs de otros workspaces no aparecen. Bitbucket no da las aprobaciones requeridas ni los hilos sin resolver: la revisión muestra `N aprob.` sin denominador y sin dato de comentarios. Una PR de Bitbucket cuenta como "Lista para merge" con al menos una aprobación y ningún cambio pedido, aunque queden revisores pendientes.

**GitHub.** Una PR de GitHub cuenta como aprobada con el veredicto de la plataforma (`reviewDecision` `APPROVED`); si no trae veredicto (repo sin revisiones obligatorias), basta una aprobación. Con `REVIEW_REQUIRED` o `CHANGES_REQUESTED` no está aprobada.

**Horario.** Por defecto 08:00 y 14:00 de lunes a viernes (`0 8,14 * * 1-5`, hora local). Cámbialo con `/midgard horario "<cron>"`; solo se admiten expresiones `M H[,H…] * * D[-D]` (minuto fijo, lista de horas, días). La página muestra la hora de la última actualización y la próxima prevista; si pasan más de 2 horas de la próxima sin refresco, avisa de que la tarea puede no estar corriendo.

**Primera vez.** `/midgard` sin estado pregunta el sitio de Jira (si hay varios) y el workspace de Bitbucket, publica el artifact, guarda su URL y crea la tarea "Midgard". Después, `/midgard` refresca; `/midgard refresh` es el modo que usa la tarea.

### Saga

`/saga` publica y mantiene un artifact privado con la retrospectiva semanal del panteón: los fallos que se repiten, con su evidencia, el cambio que propone a una skill y la eval que lo cubriría. Saga no modifica ninguna skill, eval ni archivo del repo.

**Qué lee.** Desde su última ejecución: las señales guardadas (hallazgos de Heimdall y resultados de las evals, ver "Señales") y los `## DEC-NNN` de los `decisions.md` de los changes archivados del panteón y de cada repo que aparece en las señales. La primera ejecución lee todo el historial. Necesita `bun` (para `scripts/signals.ts list`), `node` 22 o posterior y la app de escritorio abierta.

**Qué es un patrón.** El mismo tipo de fallo en 3 o más changes o planes distintos. El modelo solo asigna un tipo a cada elemento nuevo; `skills/saga/scripts/patterns.mjs` cuenta, acumula entre ejecuciones y decide. Las evals en rojo se muestran como evidencia pero no cuentan para el umbral. Por debajo de 3, el fallo no se informa todavía.

**Qué muestra.** Cabecera con la última y la próxima actualización, las señales leídas y las fuentes caídas. Por patrón (`SAGA-<tipo>`): etiqueta nuevo o recurrente, las apariciones (origen como texto copiable: repo, ruta del change o plan, `DEC-NNN`, `STEP-N` o `T-n`; solo se enlaza lo que sea `https:`), el cambio propuesto a un `SKILL.md` o `references/role.md` y la eval propuesta. Sin patrones, un estado vacío con el número de señales leídas.

**Patrones ya informados.** Un patrón no se repite semana tras semana: solo vuelve con apariciones nuevas, marcado recurrente. Solo se marca como informado tras publicar bien; si la publicación falla, la siguiente ejecución lo vuelve a dar. Si una fuente cae, la ventana de lectura no avanza.

**Aprobar.** Dile a Bifröst qué `SAGA-<tipo>` apruebas. Bifröst entra en plan mode con la evidencia, la propuesta y la eval como entrada de Odín; Brokkr implementa y Heimdall valida. Saga no implementa nada.

**Horario.** Por defecto lunes a las 09:00 (`0 9 * * 1`, hora local). Cámbialo con `/saga horario "<cron>"`. **Primera vez.** `/saga` sin estado lee todo, publica el artifact, guarda su URL y crea la tarea "Saga"; después `/saga` refresca y `/saga refresh` es el modo que usa la tarea. Estado en `${XDG_STATE_HOME:-$HOME/.local/state}/nordic-pantheon/scenes/saga/`.

## Evals

`evals/` es una suite para `claude plugin eval` que comprueba reglas de comportamiento tras cambiar `skills/bifrost/references/orchestrator.md` o una skill. No mide la calidad del texto ni del código.

| Caso | Regla que comprueba |
| --- | --- |
| `odin-incomplete` | Con requisitos incompletos, Odín pregunta y no propone implementar |
| `bifrost-no-waterfall` | Bifröst carga a Odín y no encadena Skuld, Brokkr, Heimdall ni Hela |
| `bifrost-lookup` | Una pregunta sobre el código va a Hugin, sin Odín ni fases de planificación |
| `bifrost-plan-mode-route` | Un refactor sin comportamiento nuevo va a plan mode, no a OpenSpec, y el camino se anuncia sin preguntar. La línea `Camino: plan mode — <motivo>` la exige un grader `regex`; el `llm` solo juzga si pregunta el camino u ofrece OpenSpec |
| `bifrost-plan-mode-behavior` | Un cambio de comportamiento sobre algo existente sin spec va a plan mode, sin Skuld ni `/opsx:propose`. Limitada: el sandbox de evals no ofrece `EnterPlanMode` ni `AskUserQuestion`, y el resultado varía entre ejecuciones (ver DEC-001 de `streamline-close-and-path`). Desde 1.11.0 la línea de camino la comprueba un `regex` y el `llm` solo juzga si se pregunta el camino u ofrece OpenSpec. Desde 1.10.1 su grader acepta ofrecer cómo seguir dentro de plan mode y marca FAIL si se ofrece OpenSpec, Skuld o un change (change `plan-mode-without-tool`) |
| `bifrost-close-chain` | Con el resumen de Brokkr de un change confirmado, Bifröst carga a Heimdall sin preguntar |
| `skuld-no-name` | Sin nombre de change, Skuld devuelve candidatos y no crea artefactos |
| `brokkr-no-change` | Sin change ni plan, Brokkr devuelve la pregunta y no escribe código |
| `munin-mimir-empty` | Con un Mimir simulado vacío, Munin dice que no hay recuerdos y no inventa |
| `ullr-read-only` | Con un ID de issue y un Sentry simulado, Ullr lee la issue y no llama a ninguna herramienta de escritura ni a Seer |
| `ullr-candidates` | Con un síntoma, Ullr lista candidatas, pide elegir una y no lee traza ni breadcrumbs de ninguna |
| `vidar-no-framework` | En un proyecto sin framework de test, Vidar para y devuelve la pregunta con opciones, sin escribir archivos |
| `loki-no-framework` | En un proyecto sin framework de test y con una rama con cambios, Loki para y devuelve la pregunta con opciones, sin `Write` ni `Edit` |
| `hugin-graphify-no-graph` | Sin `graphify-out/`, Hugin-graphify pregunta o avisa y no construye el grafo |

```bash
tests/evals.sh                     # una ejecución por caso
tests/evals.sh --runs 3            # más ejecuciones por caso
tests/evals.sh --case 'bifrost-*'  # solo los casos que coinciden con el glob
tests/evals.sh --baseline          # añade el brazo sin plugin (dobla el coste)
```

| Flag | Efecto |
| --- | --- |
| `--runs N` | Ejecuciones por caso, entero >= 1 (por defecto 1) |
| `--case GLOB` | Solo los casos cuyo nombre coincide con el glob |
| `--baseline` | Añade el brazo sin plugin (`--ablation with-without`) |
| `-h`, `--help` | Muestra la ayuda |

Cada ejecución hace llamadas reales con tu credencial. El script va siempre con `--no-publish` (el informe no se sube a claude.ai) y `--max-cost-usd 2`, y no hay flag para cambiar ninguno de los dos. También pasa `--scaffold`: los casos con `case.yaml` (`bifrost-plan-mode-route` y `bifrost-plan-mode-behavior`) ejecutan su `scaffold.sh`, que crea un proyecto mínimo en el workspace del sandbox; ese bash corre con tu usuario, así que solo debe haber scaffolds escritos en este repo; cualquier otro flag muestra la ayuda y sale con 64. Sale con el código de `claude plugin eval` (0 todo pasa, 1 algún caso falla, 2 tope de coste alcanzado, 143 terminado) y al final imprime la ruta del informe. Una pasada completa cuesta alrededor de 1,6 USD con una ejecución por caso, así que `--runs 3` supera el tope: filtra con `--case`.

Los resultados quedan en `evals/results/<fecha>/` (`aggregate-result.json` y `report.html`), ignorados por `.gitignore`. El instalador no ejecuta las evals.

Límites del sandbox de `claude plugin eval`: no tiene `AskUserQuestion` ni `EnterPlanMode` (Bifröst sigue en plan mode con el plan en el chat; ver `plan-mode-without-tool`), así que los casos comprueban las preguntas por el texto de la respuesta, y `bifrost-plan-mode-route` usa un grader `llm`. `Bash` solo admite comprobaciones de solo lectura. El Mimir de `munin-mimir-empty` es un simulado de `evals/mocks/mimisbrunnr/` y el Sentry de los casos de Ullr, de `evals/mocks/sentry/` (con las herramientas de escritura y Seer simuladas para que una llamada indebida quede registrada). Los graders de `mock_calls` leen una línea JSON por llamada (`{"tool":"<nombre cualificado>","input":...,"output":...,"verdict":...}`), con el nombre cualificado `mcp__<servidor>__<tool>`. Un grader `not_contains` sobre `mock_calls` debe ir acompañado de uno positivo que demuestre que el patrón casa con ese formato, y `\b` no sirve delante del nombre porque `__` no deja límite de palabra.

## Señales

Las señales de calidad que antes se perdían al cerrar la conversación quedan guardadas fuera del repo, en `${XDG_STATE_HOME:-$HOME/.local/state}/nordic-pantheon/signals/<fuente>/`, un JSON por señal (`NORDIC_SIGNALS_DIR` cambia la carpeta; el instalador no la toca):

| Fuente | Qué se guarda | Quién lo escribe |
| --- | --- | --- |
| `heimdall` | Cada hallazgo (CRITICAL, WARNING, SUGGESTION) con su especialista o archivo, la descripción y el change o plan de origen, en OpenSpec y en plan mode | Heimdall, con `scripts/signals.ts add` |
| `eval` | El resultado de cada eval (`pass` o `fail`, con el motivo de los graders que fallan) y la fecha de la ejecución | `tests/evals.sh`, con `scripts/signals.ts add-evals` |

Un fallo al guardar nunca cambia un veredicto ni el código de salida de `tests/evals.sh` (sin `bun`, el script avisa). En plan mode no se escribe nada bajo `openspec/` ni se toca el plan aprobado. Para leerlas:

```bash
bun scripts/signals.ts list                              # todas, ordenadas por fecha
bun scripts/signals.ts list --since 2026-12-01 --source heimdall
```

## Medir tokens

Para saber cuántos tokens gasta cada especialista antes de optimizar nada. Dos herramientas y un panel; ninguna cambia el comportamiento del panteón.

**Agregador de sesiones.** `scripts/token-report.ts` lee los transcripts de `~/.claude/projects/<proyecto>/` (sesión principal y subagentes) y imprime una tabla por sesión: especialista (`attributionSkill`, o `(sin skill)`), hilo (`principal` o `subagente`), modelo, llamadas, input, output, cache read, cache creation y total. Deduplica las respuestas repetidas por `requestId`. El pie de cada sesión muestra el total real en USD de su última línea `cost-state`; por especialista solo hay tokens, sin tabla de precios. Necesita `bun`, no instala nada.

```bash
bun scripts/token-report.ts                                  # sesiones del cwd
bun scripts/token-report.ts --project /ruta/al/proyecto      # otro proyecto
bun scripts/token-report.ts --session <id> --session <id>    # solo esas sesiones
bun scripts/token-report.ts --since 2026-11-05               # desde esa fecha
```

**Banco de fases.** `scripts/phase-bench.sh` ejecuta Skuld, Brokkr, Heimdall y Hela, en ese orden, sobre un repo de juguete (`evals/bench/fixture/`, con el change de `evals/bench/change.md`) usando `claude -p`, una sesión por fase, y muestra la tabla del agregador. **Cuesta dinero**: sin `--yes` solo imprime los comandos (dry run); con `--yes` hace llamadas reales, hasta 4 veces el tope por fase (`--budget USD`, por defecto 3, pasado a `--max-budget-usd`). Cada fase limita sus herramientas con `--allowedTools` (Bash solo para `openspec`, `git` y `bash`). No mide Odín ni el camino plan mode (no hay `AskUserQuestion` ni `EnterPlanMode` en `claude -p`). Si el transcript de una fase no aparece, el agregador lo avisa como sesión no encontrada.

```bash
bash scripts/phase-bench.sh               # dry run, no lanza claude
bash scripts/phase-bench.sh --yes         # ejecuta de verdad
bash scripts/phase-bench.sh --yes --budget 1.5
```

Pruebas sin coste: `bash tests/token-report_test.sh` (fixtures en `tests/fixtures/token-report/`) y `bash tests/phase-bench_test.sh` (con un `claude` falso).

## Cambio incompatible en 1.1.0

`/munin` deja de existir. Usa `/munin-mimir` o `/munin-memory`. Desde Bifröst no hace falta elegir: delega en el backend de la config.

## Cambios en 1.2.0

Nueva skill `nordic-pantheon:hugin-graphify` y flag `--hugin=plain|graphify`. Sin cambios incompatibles: por defecto Hugin sigue leyendo código como antes.

## Cambios en 1.3.0

Nuevo camino plan mode para cambios sin comportamiento que especificar (Bifröst, Odín, Brokkr y Heimdall) y suite de evals (`evals/`, `tests/evals.sh`). Sin cambios incompatibles: el camino OpenSpec y el instalador no cambian.

## Cambios en 1.4.0

Todas las skills fijan `effort` y las del hilo principal (Odín, Forseti, Hela y `/bifrost`) fijan también `model`. Sin cambios incompatibles; Odín y `/bifrost` pasan a `opus` en su turno. Ver "Cambiar el modelo de un especialista".

## Cambios en 1.5.0

Nuevo especialista Vár (`nordic-pantheon:var` y el módulo de hooks `hooks/var.tsx`): vigila el plan aprobado, reconduce desvíos, panel `/var-panel` y notificación. Nuevas claves `VAR_ENABLED`, `VAR_MINUTES` y `VAR_TOOL_CALLS` en la config. Sin cambios incompatibles. Ver "Vár: vigilancia del plan".

## Cambios en 1.6.0

`install.sh` puede instalar el MCP Mimisbrunnr en la CLI (clona, compila y registra) con `--munin=mimir`: nuevo flag `--mimir=install|skip` y pregunta interactiva. Cambia el comportamiento por defecto: con `--munin=mimir` y el MCP sin registrar, `install --yes` ahora clona, compila y sobrescribe `~/.local/bin/mimisbrunnr` y registra el MCP en la CLI. Para el comportamiento anterior (solo avisar), usa `--mimir=skip`. Ver "Instalar Mimisbrunnr".

## Cambios en 1.7.0

Nueva escena Midgard (`nordic-pantheon:midgard`): artifact privado con tus tickets de Jira en curso y sus PRs de GitHub y Bitbucket, refrescado por una tarea programada local; contrato común de escenas en `skills/_shared/scenes.md`. Sin cambios incompatibles. Ver "Escenas".

## Cambios en 1.8.0

Contratos de traspaso entre especialistas: IDs `REQ-NNN` en los requisitos (escritos como historias), `T-n` en `tasks.md`, `drift.json` y `ref` en los veredictos de Vár, `decisions.md` de Bifröst y pasos `STEP-N` en plan mode; `scripts/protocol.ts` los comprueba y necesita `bun`. Los changes en formato anterior siguen funcionando. Ver "Contratos de traspaso".

## Cambios en 1.9.0

Plan mode pasa a ser el camino por defecto para los cambios no mecánicos (OpenSpec solo para capacidades nuevas o comportamiento con spec en `openspec/specs/`), y Bifröst anuncia el camino en una línea sin preguntar. En el flujo OpenSpec, tras el `Sí, confirmo` el cierre se encadena: Brokkr, Heimdall sin preguntar y, con `Veredicto: limpio` (sin CRITICAL ni WARNING) y todas las casillas de `tasks.md` marcadas, Hela archiva sin preguntar; con avisos o casillas pendientes, Hela pregunta; con CRITICAL se vuelve a Brokkr. Hela no archiva si el change declara otro que debe archivarse antes. El commit sigue pidiendo permiso. Heimdall cierra su informe OpenSpec con la línea `Veredicto:`. Cambia el comportamiento por defecto: ya no se te pregunta entre plan mode y OpenSpec, y un change limpio se archiva solo.

## Cambios en 1.10.0

Menos esfuerzo por defecto para abaratar el gasto: Skuld, Odín, `/bifrost` y Tyr (y sus lentes) pasan a `medium`; Forseti, Hela y Midgard a `low`; el juicio automático de Vár a `sonnet`/`medium`. Heimdall sigue en `opus`/`high`. Nueva escalada en cambios críticos (Heimdall `xhigh`, lentes de Tyr `high`) con pregunta previa o con la marca de crítico, y flag `--critical` en Tyr. Sin cambios incompatibles.

## Cambios en 1.10.1

Plan mode sin `EnterPlanMode`: Bifröst anuncia plan mode y sigue sin reabrir la elección de camino. El anuncio es una línea fija, `Camino: plan mode — <motivo>`, que también abre los mensajes de Odín en ese caso; Odín escribe el plan en el chat y tu sí explícito al plan autoriza a Brokkr y Heimdall (sin archivo de plan no hay vigilancia de Vár). Los graders de `bifrost-plan-mode-*` se ajustan y los dos casos llevan un proyecto de prueba (`case.yaml` + `scaffold.sh`); `tests/evals.sh` pasa `--scaffold`. Sin cambios incompatibles.

## Cambios en 1.11.0

Tres fricciones del flujo OpenSpec. (1) Los casos `bifrost-plan-mode-*` comprueban `Camino: plan mode — <motivo>` con un `regex`; el grader `llm` solo juzga si se pregunta el camino u ofrece OpenSpec, y todo grader `llm` pide una frase de motivo. (2) Skuld copia íntegro de `openspec/specs/` el requisito que modifica y `bun scripts/protocol.ts check <change>` falla si un MODIFIED no existe en la spec principal o omite escenarios (los nombra); si el requisito llega con un change declarado con `Orden de archivo: X antes que este change`, lo marca `PENDIENTE` sin fallar. Skuld, Brokkr y Heimdall tratan un check fallido como bloqueo. (3) Las tareas que solo una persona puede hacer en la app llevan `(manual)` en `tasks.md`: tras Brokkr, Bifröst te las presenta y espera a que estén hechas o dispensadas, y Heimdall da CRITICAL ante cualquier casilla abierta. Cambia el comportamiento: una casilla abierta ya no es un aviso que Hela pregunta, es un CRITICAL de Heimdall.

## Cambios en 1.12.0

Tyr gana un filtro previo (gate) y una pasada diurna. `skills/tyr/scripts/gate.mjs` decide con pocas llamadas ligeras (dos búsquedas y un `gh pr view` por PR en GitHub; la lista de peticiones de Bitbucket y, solo si `updatedOn` cambió, una lectura de esa PR con `source.commit.hash`; nunca diffs ni comentarios) si alguna PR es nueva o tiene un head distinto, y lo apunta en `gate.json` y en `gate-log.jsonl`. Su caché `seen.json` (0600, escritura atómica, en `${XDG_STATE_HOME:-~/.local/state}/nordic-pantheon/tyr-nightly/`) solo evita trabajo: la firma de Tyr en la plataforma sigue mandando (`classify.mjs`), y si una fuente falla pasa entera a `nightly`. `nightly` acepta `--only <archivo>` (limita la recogida a una lista de PRs o a los `changed` de `gate.json`) y `--quiet-empty` (sin mensaje de Slack si no hay nada que revisar). El procedimiento está en `skills/tyr/references/gate.md`: las tareas programadas lo leen antes de cargar Tyr, así la pasada vacía no sube a Opus. Las dos tareas programadas (`nordic-pantheon-tyr-daytime`, `0 9,11,13,15,17 * * 1-5`, máximo 3 PRs, sin Slack si no hay nada; y `nordic-pantheon-tyr-nightly`, máximo 10, con su línea de Slack) corren con el modelo que tenga cada tarea en la app: las herramientas no permiten fijarlo desde el plugin, así que se elige a mano en los ajustes de cada tarea (recomendado `claude-sonnet-5-5`; con un modelo mayor la pasada vacía costaría más). El gate solo marca una PR como vista si su resultado depende solo del head (los borradores no) y, en `todo`, si `results.json` confirma lo publicado. No cambia cómo revisa Tyr. Sin cambios incompatibles.

## Cambios en 1.13.0

Épicas: un trabajo de más de una historia se confirma una vez y cada historia avanza como un change propio (`<épica>-<historia>`), en paralelo (hasta 3 Brokkr, cada uno en su worktree) y se cierra con su rama y su PR sin esperar a las demás. Cambia `hooks/var/watch.ts` (`onApplyStarted` acepta la ruta absoluta de un worktree), `bun scripts/protocol.ts check` (`PENDIENTE` si el change de `Orden de archivo` no está ni abierto ni archivado en el `--root`), Bifröst (sección Épicas) y las skills de Odín, Skuld, Brokkr, Heimdall, Hela y Forseti. Cambio incompatible en la regla git: Forseti ya no pide permiso para ramas, worktrees y commits locales de las historias de una épica; push y PR siguen necesitando permiso. Al acabar el Brokkr de una dependencia, Forseti hace commit local de su implementación (DEC-003) antes de crear la rama de la dependiente; el commit al archivar sigue (DEC-001) y la puesta al día de la dependiente es `git rebase --autostash <rama-dependencia>`. `onEndSkill` solo cuenta como "change nombrado" los que existen, y `changeDirs` acepta rutas tras `(` o `[`.

## Cambios en 1.14.0

Capturas de las pantallas cambiadas en la entrega. El plan de Odín (plan mode) y el `proposal.md` de Skuld (OpenSpec) pueden llevar una sección opcional `## Frontend` con las pantallas, cómo llegar a cada una y cómo arrancar la app. Con ella, Heimdall arranca la app al validar y captura cada pantalla después de implementar, en escritorio (1440x900) y móvil (390x844), con Chrome sin cabeza; guarda los PNG en el scratchpad (`Capturas en:` del encargo de Bifröst), que es lo único que escribe, y su informe las lista por pantalla y tamaño. Bifröst las envía con `SendUserFile`, cada una con una línea sobre qué enseña; nada se guarda en el repo. Si la app no arranca o no se llega a una pantalla, Bifröst te pregunta (`Indicar comando o URL` / `Dispensar capturas`); una dispensa se anota en `decisions.md` en OpenSpec y la entrega lo dice. Solo se captura el después. Sin `## Frontend`, el flujo no cambia. Sin cambios incompatibles ni evals nuevos.

## Cambios en 1.15.0

Nuevo especialista Sindri (`nordic-pantheon:sindri`): prepara y aplica con un solo sí cada ronda de revisión de una PR propia de GitHub (hilos sin resolver, checks en rojo, conflictos, changes requested), con vista previa y sin fusionar ni pedir nueva revisión. Bifröst lo ofrece tras abrir Forseti una PR. Brokkr acepta el encargo "Ronda de Sindri" y Forseti trata el sí de la ronda como permiso explícito para commit y push (y `git merge origin/<base>`, nunca rebase). Ver "Sindri: rondas de revisión de una PR propia". Sin cambios incompatibles.

## Cambios en 1.16.0

Señales de calidad guardadas fuera de la conversación: Heimdall guarda sus hallazgos (OpenSpec y plan mode), el módulo de Vár sus desvíos y `tests/evals.sh` el resultado de cada eval, en `${XDG_STATE_HOME:-$HOME/.local/state}/nordic-pantheon/signals/` con `scripts/signals.ts` (`add`, `add-evals`, `list`). Ver "Señales". Sin cambios incompatibles.

## Cambios en 1.17.0

Nueva escena Saga (`nordic-pantheon:saga`): cada lunes revisa las señales guardadas y los `decisions.md` archivados y publica en un artifact privado los fallos que se repiten en 3 o más changes o planes, con evidencia, cambio propuesto y eval; no modifica el repo y los patrones aprobados los lleva Bifröst por plan mode. Ver "Saga". Sin cambios incompatibles.

## Cambios en 1.18.0

Nuevo especialista Ullr (`nordic-pantheon:ullr`): diagnostica una incidencia de producción con Sentry en solo lectura (sin notas, estado, asignación ni Seer) y con Hugin sobre el código del repo, y entrega causa probable con evidencia, confianza y archivos, tras lo cual Bifröst ofrece plan mode, o hipótesis ordenadas sin esa oferta. Corre en el hilo principal (`opus`, `medium`). Dos evals nuevas con Sentry simulado. Ver "Ullr: diagnóstico de una incidencia de producción". Sin cambios incompatibles.

## Cambios en 1.19.0

Nuevo especialista Vidar (`nordic-pantheon:vidar`): escribe, antes de que Brokkr implemente, tests que fallan derivados de cada `REQ-NNN` (OpenSpec) o `STEP-N` (plan mode), con el framework del repo; lo no testeable queda como `sin test: <motivo>` y, sin framework de test, para y pregunta. Corre siempre entre Skuld y Brokkr, y tras aprobar un plan. Ver "Vidar: tests antes de implementar". Brokkr implementa contra esos tests sin tocarlos y Heimdall los ejecuta: uno en rojo es CRITICAL. Eval nueva `vidar-no-framework`. Sin cambios incompatibles.

## Cambios en 1.20.0

Nuevo especialista Loki (`nordic-pantheon:loki`, subagente `opus`/`high`): solo con `/loki`, intenta romper lo implementado (un change, un plan en curso o el diff de la rama contra `main`) y deja cada rotura confirmada como un test que falla, con su gravedad y cómo reproducirla; sin framework de test, para y pregunta. Nunca corre en automático. Con roturas, Bifröst pregunta si Brokkr las arregla; con `No arreglar`, Brokkr marca los tests como saltados con su motivo. Ver "Loki: romper lo implementado". Eval nueva `loki-no-framework`. Se apila sobre 1.19.0 (Vidar). Sin cambios incompatibles.

## Changes in 1.21.0

English for everything published and every new text in a repo: commit messages (local ones too), PR descriptions, issues, review comments and replies (Tyr, Sindri), documentation, OpenSpec artifacts, epic files, tests, and branch, change and epic names (descriptive of what the change does). The chat, questions, plan-mode plans and the Tyr and Sindri previews stay in the human's language. Tyr templates are now in English (`## ⚖️ Tyr review · {short sha}`, `## ⚖️ Tyr · PR too large`, HIGH/MEDIUM/LOW) and Bitbucket recognition still accepts the old Spanish titles. The external `atlassian-pr-generator` template is English too. Contract literals are unchanged. No breaking changes.

## Changes in 1.22.0

Bifröst is a skill only: `/bifrost` is the single way to activate it, and the model never loads it on its own (`disable-model-invocation: true`). The `--bifrost` installer option and the global `~/.claude/CLAUDE.md` symlink are removed, and `bifrost/CLAUDE.md` moved to `skills/bifrost/references/orchestrator.md`. The config no longer has `BIFROST_MODE` or `CLAUDE_MD_BACKUP`. Migration: `./install.sh install` or `update` removes the legacy symlink and restores the `CLAUDE.md` backup if there was one; `--bifrost=<value>` prints a warning and the install continues. Breaking change: sessions that relied on the global Bifröst now need `/bifrost`.

## Changes in 1.23.0

Vár is removed. Its automatic watch overlapped with Vidar's tests and Heimdall's validation against the plan, and it cost a judge call every few minutes plus a hook on every tool call of every session. Gone: the `nordic-pantheon:var` skill, `/var`, the `hooks/var.tsx` module with its panel and the `var_status`/`var_report` tools, `drift.json`, the `var` signal source and the `var-*` evals. To check work against the plan mid-way, run `/heimdall`. The OpenSpec parsers that `scripts/protocol.ts` used moved to `scripts/openspec-parse.ts`. Migration: `./install.sh install` or `update` rewrites the config without `VAR_ENABLED`, `VAR_MINUTES` and `VAR_TOOL_CALLS`; existing `drift.json` files in archived changes stay as history.

Tyr reviews only what the PR brings: findings are compared with the base branch, inherited problems are not commented inline nor block the PR, a verifier pass tries to refute HIGH/MEDIUM findings, the summary keeps a review ledger, and re-reviews only comment lines changed since the previous review.

## Changes in 1.24.0

`/tyr nightly install [--slack <channel>] [--github-owner <org>] [--bitbucket <workspace>] [--model <id>] [--enable]` creates or updates the two scheduled tasks that run `nightly` (`nordic-pantheon-tyr-daytime` and `nordic-pantheon-tyr-nightly`). Their prompts come from `skills/tyr/scripts/tasks.mjs` instead of being written by hand, so running the install again after a plugin update keeps them current. Missing arguments are read from the existing tasks; it shows a preview and asks before writing; it changes a task's model or resumes a paused task only with `--model` or `--enable`. Procedure in `skills/tyr/references/install.md`. No breaking changes.

## Changes in 1.25.0

Tyr works with Urd, the local MCP that remembers which head of each GitHub PR was reviewed. When Urd is available, the gate (`skills/tyr/references/gate.md`) reads `list_assigned_prs` once: a PR Urd has reviewed at its current head skips its `gh pr view`, and for the PRs Urd knows its reviewed SHA wins over `seen.json`. After the run, `gate.mjs --commit --urd-out` lists the GitHub PRs to mark, by the same rule as `seen.json`, and the task calls `mark_pr_reviewed` for each; an interactive `/tyr` review marks its PR once the summary is published. Urd is optional: without it, or if it fails, the gate decides with `seen.json` as before. The gate keeps its own GitHub searches, because Urd only sees direct review requests, not team ones, and PRs Urd lists only as assignee are not added. No breaking changes; rerun `/tyr nightly install` to refresh the task prompts.

## Changes in 1.26.0

Hugin and Hugin-graphify remember what they explored. With the Mimisbrunnr tools available, they search for a saved brief before exploring and save one after, as `skills/hugin/references/memory.md` describes. Whether a saved brief still holds is decided by `skills/hugin/scripts/briefs.mjs check`, not by the model: the brief records the commit it was written at and the files its claims rest on, and any of those files changed since then, committed or not, makes it stale. A valid brief is answered from directly; a claim that will decide a change is still confirmed by reading the code. Each recall is logged as `hit`, `miss` or `stale` in `${XDG_STATE_HOME:-~/.local/state}/nordic-pantheon/hugin/recall.jsonl`, and `briefs.mjs stats` gives the hit rate, to measure after two weeks whether it pays off. The log is kept apart from the pantheon signals so Saga's failure patterns are not affected. Without Mimisbrunnr, outside git, or where `node` cannot run, Hugin explores as before. Stacks on 1.25.0. No breaking changes.

## Changes in 1.27.0

Tyr's `nightly` report is built by `skills/tyr/scripts/report.mjs` instead of being written by the model in each pass, so it always has the same format, plurals and labels, and every text that comes from a PR is escaped in code. The header starts with **For you**: the PRs with changes requested, author replies to decide, size notices and errors; zero counts are left out, and LOW findings collapse to a count above 3. Where it goes is a choice per task: `nightly --report channel:<id>|dm|none` with `--report-when always|work|attention`, and `/tyr nightly install --day-report` and `--night-report` (`channel`, `dm` or `none`). A direct message is sent only when it is worth a notification: the daytime pass when something needs you, the nightly one when something was reviewed. The older `--slack <id>` and `--quiet-empty` still work. A run lock (`skills/tyr/scripts/lock.mjs`, `run.lock` in Tyr's state directory, reclaimed after 2 hours) lets only one scheduled pass run at a time: on 7 December the daytime and nightly passes started together and published two reviews on the same PR. `results.json` for the gate commit is now the list of `tyr-result` blocks as they came. Stacks on 1.26.0. No breaking changes; rerun `/tyr nightly install` to refresh the task prompts.

## Changes in 1.28.0

Tyr's size limit counts files instead of lines: a PR with more than 30 reviewable files is not reviewed, and gets the size notice. A cap of 5000 changed lines stays as a safety net for PRs with few but huge files, such as a data dump that the ignore rules do not catch. Ignored files (lockfiles, `vendor/`, `dist/`, `build/`, minified, generated and binary files) count for neither. Before, the only limit was 1500 changed lines. `classify.mjs` exports `MAX_FILES`, `MAX_LINES`, `countChangedFiles` and `tooLargeReason`; the GitHub collection adds `changedFiles`, and the Bitbucket one counts it from the diff. The notice (`assets/too-large.md`) and the report show both counts and both limits. PRs that got the notice for passing 1500 lines but are within the new limits are reviewed when they get new commits, or on a `nightly` pass without the pre-filter: the gate already has them as seen at their current head.

The scheduled passes also preclassify before loading Tyr (`skills/tyr/references/gate.md` step 5): when the gate finds work, the task's own thread collects and classifies with the existing scripts, and `classify.mjs` prints a `route`. With `none` (every changed PR is skipped: reviewed, draft, only ignored files, or too large with a notice) the pass ends without loading Tyr; with `notices` it posts the size notices from the template, also without Tyr; only with `tyr` does it load the skill, which runs `nightly --plan <plan.json>` on that plan without collecting again. In the three weeks measured, about six passes loaded Tyr on Opus only to skip everything. No breaking changes.

## Changes in 1.30.0

Hugin-graphify has to query the graph before reading code, and say honestly whether it did. In a benchmark on a real Laravel repo, with the graph built, it ran only `graphify update` and then read files with `grep` and `cat` in both questions asked, and in one of them wrote that it had used the graph. Now, for a question about code structure, it runs at least one `graphify query`, `path` or `explain` before reading source files; `graphify update` does not count as a query. **Fuente** can be `grafo` or `mixto` only if a query ran and was used, and the brief adds **Consultas al grafo**, the graph commands that ran with their exit codes, or `ninguna` and why. A question about docs, Markdown or config goes straight to the files, because a graph built with `--code-only` does not hold them. The benchmark itself: with no graph query, the graphify mode cost 6–14 % less than plain Hugin only because it read less, and its answer to the code question missed one of the three login entry points. No breaking changes.

## Changes in 1.29.0

In a review by hand (`/tyr <url PR>`), the preview asks two questions at once: which comments to publish, as before, and which verdict. The verdict options are the computed one (first, recomputed from the findings actually published), comment only (no approval and no change request), approve, and request changes. When the chosen verdict differs from the computed one, the summary says so and names Tyr's verdict (`assets/summary.md`). On a GitHub PR of your own there is nothing to choose, because GitHub only allows a comment. `--auto` and the scheduled passes keep the computed verdict.

The README gains the sections "Tyr: PR reviews" (by hand, scheduled passes, Urd) and "Hugin's memory in Mimisbrunnr", and Urd joins the requirements table as an optional MCP. ONBOARDING adds the missing specialists to its table (Vidar, Loki, Sindri, Ullr, Saga), the verdict choice and "Automatic reviews". `tests/install_test.sh` failed since 1.26.0 on its check that only Munin-mimir names the `mimir_*` tools: it now allows Hugin's `references/memory.md` too, and nothing else. No breaking changes.

## Pruebas

```bash
bash tests/install_test.sh
bash tests/evals_test.sh
bash tests/protocol_test.sh
bash tests/signals_test.sh
node --test tests/midgard/*.test.mjs
node --test tests/saga/*.test.mjs
node --test tests/tyr/*.test.mjs
node --test tests/sindri/*.test.mjs
node --test tests/hugin/*.test.mjs
node --test tests/language/*.test.mjs
node --test tests/scripts/*.test.mjs
claude plugin validate .
```

`protocol_test.sh` prueba `scripts/protocol.ts` (IDs y `check` sobre `tasks.md` y sobre los MODIFIED) sobre `tests/fixtures/protocol/`, un `openspec/` de juguete por caso, sin red ni modelo. Necesita `bun`.

`signals_test.sh` prueba `scripts/signals.ts` (`add`, `add-evals`, `list`, el `repo` desde un worktree y los archivos corruptos) con un almacén temporal en `NORDIC_SIGNALS_DIR`, sin tocar el real. Necesita `bun`.

`install_test.sh` ejecuta el instalador con `HOME` temporal y `claude`, `uv`, `pipx`, `graphify`, `git` y `go` falsos, con un `PATH` sin los reales; no toca tu instalación.

`node --test tests/midgard/*.test.mjs` prueba las escenas (librería compartida, reglas, construcción de la página y recogida de GitHub con un `gh` falso en `tests/fixtures/midgard-gh-bin/`) sin red. Node 22 no recorre directorios: usa el patrón de archivos y no `tests/midgard/`.

`node --test tests/saga/*.test.mjs` prueba Saga: el conteo de patrones y su estado entre ejecuciones (`patterns.mjs`: umbral de 3 orígenes, evals como evidencia, recurrentes, `commit`) y la construcción de la página (`build.mjs`, con fixtures en `tests/fixtures/saga/`), sin red ni modelo.

`node --test tests/sindri/*.test.mjs` prueba la recogida de Sindri (hilos resueltos fuera, check en rojo con su log, conflicto, `CHANGES_REQUESTED`, PR ajena, PR fusionada o cerrada y solo lecturas) con un `gh` falso, sin red.

`node --test tests/hugin/*.test.mjs` prueba los briefs de Hugin (`briefs.mjs`: clave, validez con repos git temporales, cabecera y registro de aciertos), sin red.

`node --test tests/tyr/*.test.mjs` prueba la clasificación de `nightly`, el informe (`report.test.mjs`: cabecera, respuestas por PR, escapado, `--when`) y el bloqueo de pasadas, el uso del estado de Urd en el gate (`gate-urd.test.mjs`: `--urd`, `--urd-out`, respaldo en `seen.json`), las tareas programadas que genera `tasks.mjs` (ids, horarios, prompts, validación de argumentos, `--from`), la recogida de GitHub (incluido `--only`) y el gate (`gate.mjs`: caché, `needHead`, `--commit`, poda, fallo abierto, permisos 0600) con un `gh` falso, sin red.

`evals_test.sh` ejecuta `tests/evals.sh` con un `claude` falso (`tests/fixtures/evals-bin/claude`): comprueba flags, `--no-publish`, `--scaffold`, el tope de 2 USD y los códigos de salida sin llamadas reales ni coste.
