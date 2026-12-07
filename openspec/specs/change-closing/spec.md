# change-closing Specification

## Purpose
Cerrar un change OpenSpec sin lanzar cada fase a mano: tras implementar, Bifröst valida con Heimdall y, si el resultado está limpio, Hela archiva sola.

## Requirements

### Requirement: REQ-001 Cierre encadenado
Como humano que aprueba historias quiero que validar y archivar ocurran solos cuando la implementación está limpia, para no lanzar cada fase a mano. Tras Brokkr, Bifröst MUST lanzar a Heimdall sin preguntar; Hela MUST archivar sin preguntar solo si el resultado es limpio: sin CRITICAL ni WARNING y sin tareas pendientes. El commit MUST seguir pidiendo permiso explícito.

#### Scenario: Validación tras implementar
- **WHEN** Brokkr devuelve su resumen de un change OpenSpec sin preguntas pendientes
- **THEN** Bifröst delega en Heimdall en el mismo turno, sin preguntar al humano, salvo la parada de pruebas manuales (REQ-002); el encargo lleva la ruta de `tests.md` de Vidar

#### Scenario: Resultado limpio
- **WHEN** Heimdall no informa de ningún CRITICAL ni WARNING, los tests de Vidar están en verde y todas las casillas de `tasks.md` están marcadas o dispensadas
- **THEN** Bifröst carga a Hela, que archiva sin `AskUserQuestion` e informa de la carpeta archivada y las specs sincronizadas, sin hacer commit

#### Scenario: Avisos o tareas pendientes
- **WHEN** Heimdall informa de algún WARNING; una casilla sin marcar ya llega como CRITICAL de Heimdall (REQ-002)
- **THEN** Hela pregunta con `AskUserQuestion` (`Archivar` / `Mantener abierto`) y solo archiva con `Archivar`

#### Scenario: CRITICAL
- **WHEN** Heimdall informa de algún CRITICAL, incluido un test de Vidar en rojo
- **THEN** Bifröst no carga a Hela, presenta los hallazgos y ofrece volver a delegar en Brokkr

#### Scenario: Otro change debe archivarse antes
- **WHEN** el proposal, el design o el `decisions.md` del change dicen que otro change debe archivarse antes y ese otro sigue en `openspec/changes/`
- **THEN** Hela no archiva y avisa de qué change falta por archivar

### Requirement: REQ-002 Pruebas manuales antes de validar
Como usuario quiero que las pruebas que solo puedo hacer yo en la app se me pidan antes de Heimdall para que ningún change quede bloqueado por casillas que nadie ejecuta. Skuld MUST marcar como manuales esas tareas en `tasks.md`, Bifröst MUST pedirlas al humano tras Brokkr y Heimdall MUST dar CRITICAL ante cualquier casilla abierta.

#### Scenario: Tarea manual marcada
- **WHEN** Skuld planifica una tarea que solo puede hacer una persona en la app
- **THEN** la marca como manual en `tasks.md`

#### Scenario: Parada para manuales
- **WHEN** Brokkr termina y quedan tareas manuales
- **THEN** Bifröst se las presenta al humano con sus pasos, para y espera a que diga que están hechas o que las dispensa (la dispensa va a `decisions.md` y la casilla se marca como dispensada)

#### Scenario: Casilla abierta
- **WHEN** Heimdall encuentra una casilla abierta en `tasks.md`
- **THEN** da CRITICAL, sea manual o no; una tarea dispensada en `decisions.md` no cuenta como abierta

#### Scenario: Sin manuales
- **WHEN** no hay tareas manuales
- **THEN** el flujo sigue de Brokkr a Heimdall sin parada extra
