# pantheon-handoff-contracts Specification

## Purpose
Fija los contratos de traspaso entre Bifröst y los especialistas: las specs se escriben como historias con criterios de aceptación, el humano confirma una sola vez, los requisitos y tareas se identifican con `REQ-NNN` y `T-n` sin depender de un grafo, y los deltas se redactan de modo que no se rompan al archivar el change.

## Requirements

### Requirement: REQ-001 Specs como historias de usuario
Como humano que aprueba changes quiero que Skuld escriba las specs como historias cortas para revisar y aprobar el trabajo de un vistazo. Skuld MUST escribir cada requisito como una historia con sus criterios de aceptación y mantener cada change pequeño; un trabajo de más de 3 historias MUST ir como épica, con un change por historia.

#### Scenario: Historia con criterios
- **WHEN** Skuld escribe un requisito en un delta
- **THEN** el título es `### Requirement: REQ-NNN <nombre>`, el cuerpo empieza por "Como <rol> quiero <capacidad> para <beneficio>" y lleva entre 3 y 5 escenarios, que son sus criterios de aceptación

#### Scenario: Change dentro de la guía
- **WHEN** Skuld planifica historias confirmadas
- **THEN** el change tiene entre 1 y 3 historias y sus artefactos rondan las 150 líneas, como guía y sin comprobación automática

#### Scenario: Trabajo que no cabe
- **WHEN** las historias confirmadas son más de 3, o los artefactos de un solo change irían muy por encima de ~150 líneas
- **THEN** con más de 3 historias Skuld planifica la épica con un change por historia (`epic-workflow/REQ-001`) sin parar a proponer partirla; si es un solo change el que no cabe, devuelve a Bifröst una propuesta para partirlo, sin escribir uno más grande

#### Scenario: design.md solo si hace falta
- **WHEN** el change no es transversal, no añade dependencias, no tiene complejidad de seguridad, rendimiento o migración ni ambigüedad técnica
- **THEN** Skuld no escribe `design.md`; si alguno de esos criterios aplica, lo escribe breve

#### Scenario: Changes en formato anterior
- **WHEN** hay changes abiertos o archivados escritos con el formato anterior
- **THEN** Skuld no los reescribe

### Requirement: REQ-002 Una sola confirmación de las historias
Como humano quiero confirmar una sola vez las historias que redacta Odín para pasar de requisitos a implementación sin paradas repetidas. En el camino OpenSpec, Odín MUST redactar las historias y el `Sí, confirmo` del humano MUST bastar para planificar e implementar; en una épica, MUST bastar para todas sus historias.

#### Scenario: Odín redacta historias
- **WHEN** Odín ha reunido los requisitos de un trabajo que va por OpenSpec
- **THEN** presenta las historias con sus criterios en lugar del restate de seis campos y pide `Sí, confirmo` o `Corregir` con `AskUserQuestion`; con una sola es un change, y con más de una las escribe en una épica (`epic-workflow/REQ-001`), sin el tope de 3 de un change

#### Scenario: Corrección
- **WHEN** el humano responde algo distinto de `Sí, confirmo`
- **THEN** Odín ajusta las historias y vuelve a pedir confirmación

#### Scenario: Skuld sin otra parada
- **WHEN** Bifröst delega en Skuld historias confirmadas
- **THEN** Skuld las convierte en artefactos con el mismo contenido y no pide revisar la propuesta

#### Scenario: Bloqueo de Skuld
- **WHEN** Skuld no puede seguir (falta el nombre del change, un dato del código, hay artefactos en conflicto o el trabajo hay que partirlo)
- **THEN** devuelve la pregunta con opciones a Bifröst, que la lanza al humano

#### Scenario: Encadenado
- **WHEN** Skuld devuelve los artefactos sin bloqueo
- **THEN** Bifröst puede delegar en Vidar y, con sus tests, en Brokkr sin pedir otra confirmación

#### Scenario: Épica confirmada
- **WHEN** el humano da `Sí, confirmo` a una épica
- **THEN** esa confirmación cubre planificar, implementar y cerrar cada una de sus historias, sin otra parada por historia

### Requirement: REQ-003 IDs de traspaso sin grafo
Como mantenedor del panteón quiero conservar solo los IDs que Vár y Heimdall citan para que el protocolo de traspaso tenga menos piezas. Cada requisito MUST llevar `REQ-NNN` y cada tarea `T-n`; el plan de tareas MUST ser un `tasks.md` sin `plan.json` ni dependencias.

#### Scenario: IDs estables
- **WHEN** Skuld añade un requisito a una capability
- **THEN** el título lleva el número que da `bun scripts/protocol.ts ids --next <capability>`, renombrarlo conserva el número y `bun scripts/protocol.ts ids` falla si un requisito no tiene ID o lo repite

#### Scenario: Tareas en tasks.md
- **WHEN** Skuld escribe el plan de tareas
- **THEN** escribe `tasks.md` con un `T-n`, una verificación y los requisitos que cubre por tarea, y `bun scripts/protocol.ts check <change>` falla si un `T-n` se repite, una tarea cita un requisito ajeno al change o un requisito ADDED o MODIFIED queda sin tarea

#### Scenario: Orden libre
- **WHEN** Brokkr implementa un change
- **THEN** sigue el orden de `tasks.md` y Vár no trata como desvío marcar una tarea antes que otra

#### Scenario: Vár cita lo afectado
- **WHEN** Vár emite un veredicto
- **THEN** el veredicto lleva `ref` con el `T-n`, el `<capability>/REQ-NNN` o el `STEP-N` afectado y, en el camino OpenSpec, se añade a `drift.json` del change

#### Scenario: Heimdall por historia
- **WHEN** Heimdall valida un change OpenSpec
- **THEN** informa de cada historia frente a sus criterios con evidencia, sin `validation.json` obligatorio ni CRITICAL por trazabilidad

### Requirement: REQ-004 Deltas que no se rompen al archivar
Como mantenedor quiero que un delta que el archivo rechazaría se detecte al planificar y al verificar para no descubrirlo al cerrar. Skuld MUST escribir cada MODIFIED sobre una copia íntegra del requisito y `bun scripts/protocol.ts check <change>` MUST fallar ante un delta que `openspec archive` rechazaría, salvo que el rechazo se deba al orden de archivo declarado.

#### Scenario: MODIFIED copiado íntegro
- **WHEN** Skuld escribe un MODIFIED
- **THEN** copia de `openspec/specs/` el requisito íntegro, con todos sus escenarios, y modifica sobre esa copia

#### Scenario: Delta rechazado
- **WHEN** `openspec validate <change>` muestra "Archive would refuse this delta"
- **THEN** `scripts/protocol.ts check <change>` falla y dice qué requisito y qué escenarios faltan

#### Scenario: Pendiente de orden
- **WHEN** el rechazo se debe a que otro change debe archivarse antes (orden de archivo declarado)
- **THEN** check lo marca como pendiente de orden, no como fallo del delta

#### Scenario: Check fallido es bloqueo
- **WHEN** Skuld, Brokkr o Heimdall ejecutan check y falla
- **THEN** lo tratan como bloqueo (Skuld corrige el delta; Heimdall lo marca CRITICAL)
