# Spec Delta

## MODIFIED Requirements

### Requirement: REQ-004 Aprobación con ExitPlanMode
Bifröst SHALL presentar el plan con `ExitPlanMode`. Su aprobación MUST contar como el sí explícito del humano y sustituye la confirmación `Sí, confirmo` de Odín; sin aprobación no se implementa.

#### Scenario: Plan aprobado
- **WHEN** el humano aprueba el plan en `ExitPlanMode`
- **THEN** Bifröst delega en Vidar y, con sus tests, en Brokkr, sin pedir otra confirmación de requisitos

#### Scenario: Plan rechazado o con cambios
- **WHEN** el humano rechaza el plan o pide cambios
- **THEN** la sesión sigue en plan mode, Odín ajusta el plan y no se delega en Vidar ni en Brokkr

### Requirement: REQ-006 Validación contra el plan
En el camino plan mode, Heimdall SHALL validar la implementación contra los pasos y la sección Verificación del plan, sin `/opsx:verify`, y MUST informar con severidades CRITICAL, WARNING y SUGGESTION. Además MUST ejecutar los tests de la tabla de Vidar que Bifröst le pasa en el encargo.

#### Scenario: Validación aprobada
- **WHEN** todas las comprobaciones de Verificación del plan pasan y los tests de Vidar están en verde
- **THEN** Heimdall informa a Bifröst del resultado y no propone a Hela

#### Scenario: Paso sin cumplir
- **WHEN** un paso del plan no está implementado o una comprobación falla
- **THEN** Heimdall lo informa como CRITICAL y Bifröst puede volver a delegar en Brokkr

#### Scenario: Test de Vidar en rojo
- **WHEN** un test de la tabla de Vidar falla al validar
- **THEN** Heimdall lo informa como CRITICAL

### Requirement: REQ-009 Aprobación y ejecución desde el chat
Como usuario quiero que mi sí explícito al plan escrito en el chat cuente como la aprobación de `ExitPlanMode` para mantener la misma garantía. Sin `ExitPlanMode`, solo un sí explícito al plan del chat SHALL autorizar a Bifröst a delegar en Vidar, Brokkr y Heimdall.

#### Scenario: Sí explícito
- **WHEN** el humano responde con un sí explícito al plan del chat
- **THEN** Bifröst delega en Vidar, luego en Brokkr con el plan íntegro en el encargo y la tabla de Vidar, y luego en Heimdall, igual que en plan mode

#### Scenario: Cambios o sin sí explícito
- **WHEN** el humano pide cambios o no da un sí explícito ("ok" o "como veas" no cuentan)
- **THEN** Odín ajusta el plan y no se delega en Vidar ni en Brokkr

#### Scenario: Sin vigilancia de Vár
- **WHEN** el plan solo está en el chat
- **THEN** no hay vigilancia automática de Vár y Bifröst lo dice en la entrega

#### Scenario: Evals de plan mode
- **WHEN** se ejecuta `tests/evals.sh --case 'bifrost-plan-mode-*'`
- **THEN** pasan los dos casos
