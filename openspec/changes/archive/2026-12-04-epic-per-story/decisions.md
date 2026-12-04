# Decisiones

## DEC-001 Commit local sin preguntar en las ramas de historia

- Fecha: 2026-12-04
- Decisión: Forseti hace commit local en la rama de cada historia al archivarla con Hela, sin preguntar y sin subir nada. El permiso de la épica cubre solo push y PR; los commits locales de las ramas de historia quedan fuera de él.
- Porqué: git solo traslada commits; sin ellos las ramas apiladas salen vacías y la dependiente no puede ponerse al día con el archivo de su dependencia.
- Afecta: `epic-workflow/REQ-003` (escenarios "Commits locales sin preguntar", antes "Commit local al archivar", y "Push y PR con un permiso"), `epic-workflow/REQ-002` ("Puesta al día"), T-3, T-8.

## DEC-002 Dispensa de la prueba manual T-10

- Fecha: 2026-12-04
- Decisión: el humano dispensa T-10 (probar una épica real con historias en paralelo en la app). El change se cierra sin esa prueba.
- Porqué: la primera épica real hará de prueba. Si algo falla en worktrees, Brokkr en paralelo o la puesta al día, se arreglará en otro change. Los mecanismos con lógica propia están cubiertos por tests: `check` con `PENDIENTE` por dependencia ausente (T-5) y Vár con la ruta del worktree (T-4).
- Afecta: T-10, epic-workflow/REQ-002.

## DEC-003 Commit local al acabar Brokkr en la rama de una dependencia

- Fecha: 2026-12-04
- Decisión: cuando Brokkr termina una historia de la que depende otra, Forseti hace un commit local en la rama de esa dependencia, sin preguntar y sin subir nada, antes de crear la rama y el worktree de la dependiente. Amplía DEC-001: el commit al archivar sigue igual; el permiso de la épica sigue cubriendo solo push y PR.
- Porqué: git solo traslada commits. Sin commit hasta archivar, la rama de la dependiente sale igual que `main` y su Brokkr no ve el código de la dependencia. Resuelve W-2.
- Afecta: `epic-workflow/REQ-002` ("Dependencia"), `epic-workflow/REQ-003` ("Commits locales sin preguntar"), design D2 y D5, T-18.
