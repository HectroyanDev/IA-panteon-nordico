# Design

## D1. Archivo de la épica

`openspec/epics/<épica>.md` vive en el checkout principal (los worktrees no lo ven hasta que se haga commit): título, una sección `## <historia>` por historia con su "Como… quiero… para…", sus escenarios y `Depende de: <historia>` o `Depende de: —`, y una línea `Changes:` con los `<épica>-<historia>`. Odín la escribe; Skuld anota las dependencias por requisito compartido. Hela, al archivar la última historia, la mueve a `openspec/epics/archive/<AAAA-MM-DD>-<épica>.md`.

Hela no puede decidir sola cuál es la última: trabaja en el worktree de la historia, donde no están los demás changes ni la épica (sin commit, D1). Decisión (W-1): Bifröst lo decide con la línea `Changes:` de la épica y las historias que ya archivó, y pone en el encargo de Hela `Última historia: sí|no` y `Checkout principal: <ruta absoluta>`. Con `sí`, Hela mueve la épica dentro de esa ruta. Se descarta que Hela mire `openspec/changes/` del worktree (nunca ve otras historias) o del checkout principal (las historias ya se movieron a sus worktrees).

## D2. Rama, worktree y carpeta del change

Skuld crea los changes en el checkout principal (ahí `check` ve todos y marca los PENDIENTE). Antes de cada Brokkr, Forseti, sin preguntar: `git worktree add ../<repo>-<épica>-<historia> -b <épica>-<historia> <base>` (base `main` o la rama de la dependencia) y mueve `openspec/changes/<épica>-<historia>/` a ese worktree. Commits locales en la rama de la historia, sin preguntar: al acabar Brokkr si otra historia depende de ella, antes de crear la rama de la dependiente (DEC-003), y al archivarla (DEC-001). Push y PR solo con el permiso de la épica; la PR apilada dice sobre qué PR va y el orden de fusión.

## D3. Brokkr según cuántas historias hay en curso

Con una: `nordic-pantheon:brokkr` como skill, con la ruta absoluta del worktree en el encargo. Con dos o más: `Agent` (`general-purpose`, `sonnet`, `medium`, sin `isolation`, porque el worktree ya existe), con la ruta de `skills/brokkr/SKILL.md` en `## Skills to load before work`. Máximo 3; el resto espera en cola.

## D4. Vár

`onApplyStarted` (`hooks/var/watch.ts`) hoy solo busca `${cwd}/openspec/changes/<c>/tasks.md`. Acepta además una ruta absoluta `<dir>/openspec/changes/<c>` en los argumentos y lee el `tasks.md` de ahí. Con varias historias en curso Brokkr va por `Agent`, que no dispara `onApplyStarted`, así que Vár no se activa; Bifröst lo dice en la entrega.

Ese supuesto no basta (W-3): el hook cuenta las llamadas de subagentes, así que el `/opsx:apply` que invoca un Brokkr lanzado con `Agent` sí activaría Vár, y el `/opsx:verify` o `/opsx:archive` de la historia A cerraría la vigilancia de la historia B. Decisión: se arregla en el hook, no en el texto de Brokkr (que la regla dependa de que un modelo no invoque una skill es frágil). (1) Un `Skill` de arranque con `agentId` (hilo de subagente) no llama a `onApplyStarted`: el arranque vale solo desde el hilo principal, que es donde Bifröst o el humano cargan a Brokkr o `/opsx:apply`. (2) Un `Skill` de cierre no cierra si sus argumentos nombran algún change (`changeCandidates`/`changeDirs`) y ninguno es el vigilado; sin change nombrado, o con el vigilado, cierra como hoy (así el Heimdall `xhigh` por `Agent` de la Escalada sigue cerrando su vigilancia).

`changeDirs` (`hooks/var/pure.ts`) parte hoy en espacios y corta rutas como `…/proyectos personales/…` (C-2). La ruta puede llevar espacios: el comienzo es una `/` precedida de inicio de línea, espacio, comilla o acento grave, y el final es `/openspec/changes/<n>`; la coincidencia más corta que cumpla ambos. Test con una ruta con espacios precedida de texto con otra `/`. Decisión (S-1): `(` y `[` también pueden ir justo antes de la `/` inicial, para rutas entre paréntesis o en un enlace markdown.

## D5. Dependencias y orden de archivo

La dependiente arranca cuando termina la implementación de su dependencia. Decisión (W-2, DEC-003): en cuanto acaba ese Brokkr, Forseti hace commit local de la implementación en la rama de la dependencia y solo después crea la rama de la dependiente desde ella; sin ese commit la rama saldría igual que `main` y la dependiente no vería el código de su dependencia. La rama de la dependiente aún no tiene el commit de archivo. Su `proposal.md` declara `Orden de archivo: <épica>-<dependencia> antes que este change`. Cuando Hela archiva la dependencia y Forseti hace su commit, la dependiente se pone al día (`git rebase --autostash <rama-dependencia>` en su worktree, ver D9) y solo entonces van su Heimdall y su Hela. Un conflicto en la puesta al día es un bloqueo que Bifröst lleva al humano.

En el worktree de la dependiente, el change de la dependencia no está abierto, así que hoy `check` daría `FALLO MODIFIED … no está en` antes de la puesta al día. `check` pasa a dar `PENDIENTE` cuando el change declarado en `Orden de archivo` no está ni abierto ni archivado en ese `--root`; tras la puesta al día está archivado y un requisito que falte vuelve a ser FALLO.

## D6. Tareas dispensadas en `check` (C-1)

`parseTasks` (`hooks/var/plan.ts`) toma el sufijo `(dispensada: DEC-NNN)` que deja Bifröst al final de la línea como parte de `Cubre:`, y `check` falla por un requisito inexistente. Se quita `\s*\(dispensada: DEC-\d+\)` al final del texto de `Cubre:` antes de partir por comas.

## D7. Odín y el límite de historias (W-4)

El tope de 1–3 historias es por change, no por trabajo. Odín presenta una historia (un change) o, con más de una, la épica sin tope; Skuld planifica una épica de más de 3 historias sin parar. `pantheon-handoff-contracts/REQ-001` ("Trabajo que no cabe") y el escenario "Odín redacta historias" de REQ-002 pasan a decir lo mismo; partir solo se propone cuando un change de una historia no cabe.

## D8. Cierre de Vár solo por changes que existen (W-A)

`onEndSkill` toma como "change nombrado" cualquier palabra kebab-case de los argumentos (`changeCandidates`), así que un `/opsx:verify` del vigilado con texto como "sin re-implementar" ve `re-implementar`, decide que nombra otro change y no cierra. Decisión: antes de comparar, `onEndSkill` filtra los nombres a changes que existen con la misma regla que `onApplyStarted`: un nombre cuenta si su `tasks.md` se lee en la ruta absoluta de `changeDirs` o, sin ella, en `${cwd}/openspec/changes/<n>/tasks.md`. El vigilado cuenta siempre que aparezca entre los nombres, exista o no en el cwd (vive en su worktree). Con la lista filtrada vacía cierra como hoy. Se descarta `openspec list` (un proceso por cada cierre y no ve los worktrees). El caso de otra historia sigue cubierto: el encargo de su Heimdall o Hela lleva la ruta absoluta de su worktree, que `changeDirs` resuelve.

## D9. Puesta al día con autostash (W-B)

La dependiente se pone al día antes de su Heimdall, cuando su implementación aún no tiene commit (el commit de su historia llega al archivar, DEC-001), y `git rebase` se niega con cambios sin commit. Decisión: `git rebase --autostash <rama-dependencia>` en su worktree; guarda los cambios rastreados, rebasa y los vuelve a aplicar. Los archivos nuevos sin rastrear se quedan en su sitio. Se descarta un commit previo de la dependiente (adelantaría DEC-001 sin decisión del humano) y el stash y pop a mano (dos pasos que pueden quedar a medias). Un conflicto en el rebase o al reaplicar el autostash (git lo deja en `git stash list`) es un bloqueo que Bifröst lleva al humano; no se resuelve ni se descarta el stash sin él.
