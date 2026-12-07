# Spec Delta

## MODIFIED Requirements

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
