# spec-tests Specification

## Purpose
Vidar escribe, antes de que Brokkr implemente, tests que fallan derivados de la spec o del plan, para que la implementación se haga contra ellos y Heimdall valide con evidencia ejecutable.

## Requirements

### Requirement: REQ-001 Tests desde la spec antes de implementar
Como mantenedor del panteón quiero que Vidar escriba, antes de que Brokkr implemente, tests que fallan derivados de cada requisito o paso para que Brokkr implemente contra ellos y Heimdall valide con evidencia ejecutable, no solo leyendo el código.

Vidar SHALL usar el framework y las convenciones de test del repo y MUST NOT escribir código de producción. Ni Skuld ni Brokkr MUST escribir esos tests.

#### Scenario: Change OpenSpec
- **WHEN** Skuld termina de planificar un change OpenSpec
- **THEN** Vidar corre siempre antes de Brokkr, escribe por cada `REQ-NNN` testeable al menos un test con el framework y las convenciones del repo, y comprueba que esos tests fallan antes de la implementación

#### Scenario: Plan aprobado
- **WHEN** se aprueba un plan en plan mode
- **THEN** Vidar corre antes de Brokkr y deriva los tests de los `STEP-N` del plan y de su comprobación, sin escribir nada bajo `openspec/` ni modificar el plan

#### Scenario: Requisito o paso no testeable
- **WHEN** un `REQ-NNN` o `STEP-N` no se puede probar con un test ejecutable
- **THEN** Vidar deja anotado "sin test: <motivo>" para ese requisito o paso y sigue con el resto; si ninguno es testeable, termina sin tests y el flujo continúa

#### Scenario: Repo sin framework de test
- **WHEN** el repo no tiene un framework de test reconocible
- **THEN** Vidar para sin escribir archivos y devuelve la pregunta a Bifröst, que la lanza al humano

#### Scenario: Validación con los tests de Vidar
- **WHEN** Heimdall valida después de Brokkr
- **THEN** ejecuta los tests de Vidar, y cualquiera en rojo es CRITICAL: el change no se archiva hasta que pasen
