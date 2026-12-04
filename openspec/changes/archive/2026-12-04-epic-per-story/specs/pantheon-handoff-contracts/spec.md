# Spec Delta

## MODIFIED Requirements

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
- **THEN** Bifröst puede delegar en Brokkr sin pedir otra confirmación

#### Scenario: Épica confirmada
- **WHEN** el humano da `Sí, confirmo` a una épica
- **THEN** esa confirmación cubre planificar, implementar y cerrar cada una de sus historias, sin otra parada por historia
