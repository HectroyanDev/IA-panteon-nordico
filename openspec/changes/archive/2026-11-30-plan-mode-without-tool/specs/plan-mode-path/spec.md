# Spec Delta

## ADDED Requirements

### Requirement: REQ-008 Plan mode sin la herramienta
Como usuario del panteón quiero que Bifröst siga el camino plan mode aunque la sesión no tenga `EnterPlanMode` para no tener que elegir de nuevo un camino ya decidido. Si un cambio va por plan mode y `EnterPlanMode` no está disponible, Bifröst SHALL seguir en plan mode y Odín SHALL escribir el plan en el chat; Bifröst MUST NOT ofrecer OpenSpec ni Skuld como alternativa.

#### Scenario: Falta la herramienta
- **WHEN** un cambio va por plan mode y `EnterPlanMode` no está disponible
- **THEN** Bifröst anuncia plan mode en una línea, explica que falta la herramienta y sigue, sin ofrecer opciones de camino

#### Scenario: Sin OpenSpec como alternativa
- **WHEN** falta la herramienta
- **THEN** Bifröst nunca ofrece OpenSpec ni Skuld como alternativa; OpenSpec solo se ofrece si el humano rechaza plan mode

#### Scenario: Plan en el chat
- **WHEN** falta la herramienta
- **THEN** Odín escribe el plan en el chat con Requisitos, Enfoque, Pasos `STEP-N` con su comprobación y Verificación, y para

#### Scenario: Datos que faltan
- **WHEN** faltan datos para el plan
- **THEN** Odín los pregunta con `AskUserQuestion` si existe, en texto si no, y no pregunta por el camino

### Requirement: REQ-009 Aprobación y ejecución desde el chat
Como usuario quiero que mi sí explícito al plan escrito en el chat cuente como la aprobación de `ExitPlanMode` para mantener la misma garantía. Sin `ExitPlanMode`, solo un sí explícito al plan del chat SHALL autorizar a Bifröst a delegar en Brokkr y Heimdall.

#### Scenario: Sí explícito
- **WHEN** el humano responde con un sí explícito al plan del chat
- **THEN** Bifröst delega en Brokkr con el plan íntegro en el encargo y luego en Heimdall, igual que en plan mode

#### Scenario: Cambios o sin sí explícito
- **WHEN** el humano pide cambios o no da un sí explícito ("ok" o "como veas" no cuentan)
- **THEN** Odín ajusta el plan y no se delega en Brokkr

#### Scenario: Sin vigilancia de Vár
- **WHEN** el plan solo está en el chat
- **THEN** no hay vigilancia automática de Vár y Bifröst lo dice en la entrega

#### Scenario: Evals de plan mode
- **WHEN** se ejecuta `tests/evals.sh --case 'bifrost-plan-mode-*'`
- **THEN** pasan los dos casos
