# epic-workflow Specification

## Purpose
TBD - created by archiving change epic-per-story. Update Purpose after archive.

## Requirements

### Requirement: REQ-001 La épica parte el trabajo en historias
Como humano con un trabajo de varias historias quiero confirmarlas una vez en una épica para que cada historia avance como un change propio. Odín MUST escribir la épica en `openspec/epics/<épica>.md` y Skuld MUST crear un change por historia que enlace a ella.

#### Scenario: Épica confirmada una vez
- **WHEN** Odín reúne un trabajo de más de una historia
- **THEN** escribe `openspec/epics/<épica>.md` con las historias, sus escenarios y sus dependencias, y pide un único `Sí, confirmo`

#### Scenario: Un change por historia
- **WHEN** Skuld planifica una épica confirmada
- **THEN** crea un change `<épica>-<historia>` por historia, y cada `proposal.md` enlaza a la épica

#### Scenario: Mismo requisito
- **WHEN** dos historias tocan el mismo requisito
- **THEN** la segunda depende de la primera y la dependencia queda anotada en la épica

#### Scenario: Una sola historia
- **WHEN** el trabajo tiene una sola historia
- **THEN** no hay épica y sigue el flujo de un change de hoy

#### Scenario: Épica cerrada
- **WHEN** Hela archiva la historia que Bifröst le indica como última, según la línea `Changes:` de la épica y las historias ya archivadas
- **THEN** mueve la épica a `openspec/epics/archive/<AAAA-MM-DD>-<épica>.md` en el checkout principal cuya ruta le pasa Bifröst, aunque Hela trabaje en el worktree de la historia

### Requirement: REQ-002 Historias en paralelo, cerradas al acabar
Como humano quiero que las historias independientes se implementen a la vez y cada una se cierre al terminar para no esperar a la más lenta. Bifröst MUST lanzar hasta 3 Brokkr a la vez, cada uno en su worktree, y MUST cerrar cada historia por separado respetando sus dependencias.

#### Scenario: Hasta tres a la vez
- **WHEN** hay más de 3 historias listas para implementar
- **THEN** corren 3 Brokkr, cada uno en el worktree de su historia, y el resto espera a que acabe alguno

#### Scenario: Dependencia
- **WHEN** una historia depende de otra
- **THEN** empieza cuando termina la implementación de la dependencia y Forseti ha hecho su commit local, no antes, y su rama sale de ese commit

#### Scenario: Cierre por historia
- **WHEN** Brokkr termina una historia
- **THEN** pasa por las pruebas manuales, Heimdall y Hela sin esperar a las demás

#### Scenario: Puesta al día
- **WHEN** se archiva la dependencia de una historia ya implementada
- **THEN** la dependiente se pone al día con ese archivo antes de su Heimdall, y `bun scripts/protocol.ts check` no falla por el orden de archivo

#### Scenario: Vár con varias en curso
- **WHEN** hay más de una historia en implementación
- **THEN** Vár no vigila y Bifröst lo dice en su entrega; con una sola, Vár vigila como hoy

### Requirement: REQ-003 Una rama y una PR por historia
Como humano quiero una rama y una PR por historia para revisar y fusionar cada una por separado. Forseti MUST crear la rama y el worktree de cada historia sin preguntar, MUST hacer commit local al acabar Brokkr si otra historia depende de ella y al archivarla, y MUST pedir un único permiso de la épica para push y PR, nunca para merge.

#### Scenario: Rama sin preguntar
- **WHEN** una historia va a implementarse
- **THEN** Forseti crea la rama `<épica>-<historia>` desde `main` si es independiente o desde la rama de su dependencia si no, su worktree con `git worktree add`, y mueve allí la carpeta del change

#### Scenario: Commits locales sin preguntar
- **WHEN** Brokkr termina una historia de la que depende otra, o Hela archiva una historia
- **THEN** Forseti hace commit local en la rama de esa historia sin preguntar y sin subir nada; el commit de la implementación va antes de crear la rama de la dependiente

#### Scenario: Push y PR con un permiso
- **WHEN** el humano autoriza push y PR para la épica
- **THEN** Forseti hace push y abre la PR de cada historia con ese único permiso, y nunca fusiona

#### Scenario: PR apilada
- **WHEN** la rama de una historia sale de la rama de su dependencia
- **THEN** su PR indica sobre qué PR va y el orden de fusión

#### Scenario: Sin permiso
- **WHEN** el humano no autoriza push ni PR
- **THEN** las ramas quedan locales, con su trabajo en commits locales
