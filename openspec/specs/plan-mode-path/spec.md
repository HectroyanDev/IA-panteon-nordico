# plan-mode-path Specification

## Purpose
Dar al panteón un camino ligero para cambios que no añaden ni modifican comportamiento que merezca spec (ajustes, refactors, arreglos), con plan escrito, aprobación explícita del humano, implementación y validación, sin el coste de los artefactos OpenSpec.

## Requirements

### Requirement: REQ-001 Elección entre plan mode y OpenSpec
Como humano quiero que Bifröst elija el camino ligero salvo que el cambio cree una capacidad nueva, para que el trabajo pequeño no pague el coste de OpenSpec. Ante un cambio no mecánico, Bifröst SHALL elegir plan mode salvo que el cambio cree una capacidad que no existe o modifique comportamiento descrito por una spec de `openspec/specs/`; en esos casos, OpenSpec. Las tareas mecánicas MUST seguir resolviéndose inline.

#### Scenario: Ajuste sobre algo existente
- **WHEN** el humano pide un ajuste, un refactor, un arreglo o un cambio de comportamiento sobre algo existente que ninguna spec de `openspec/specs/` describe
- **THEN** Bifröst elige plan mode y no invoca a Skuld

#### Scenario: Capacidad nueva
- **WHEN** el cambio crea una capacidad que hoy no existe
- **THEN** Bifröst sigue el camino OpenSpec

#### Scenario: Comportamiento con spec
- **WHEN** un cambio menor modifica comportamiento que describe una spec de `openspec/specs/`
- **THEN** Bifröst sigue el camino OpenSpec, para que la spec no quede desfasada

#### Scenario: Camino anunciado
- **WHEN** Bifröst elige un camino
- **THEN** dice en una línea cuál y por qué, sin preguntar al humano

#### Scenario: Duda real
- **WHEN** Bifröst no puede decidir si el cambio crea una capacidad o toca comportamiento con spec
- **THEN** pregunta qué camino seguir con `AskUserQuestion` antes de entrar en plan mode o delegar en Skuld

#### Scenario: Refactor
- **WHEN** el humano pide a Bifröst extraer una función repetida sin cambiar su comportamiento
- **THEN** Bifröst elige el camino plan mode y no invoca a Skuld

#### Scenario: Feature nueva
- **WHEN** el humano pide a Bifröst un flag nuevo del instalador
- **THEN** Bifröst sigue el camino OpenSpec como hasta ahora

#### Scenario: Duda
- **WHEN** Bifröst no puede decidir si el cambio altera comportamiento especificado
- **THEN** pregunta al humano qué camino seguir con `AskUserQuestion` antes de entrar en plan mode o delegar en Skuld

### Requirement: REQ-002 Entrada en plan mode con permiso
En el camino plan mode, Bifröst SHALL entrar en plan mode con `EnterPlanMode`, que pide permiso al humano. Si el humano lo rechaza, Bifröst MUST parar y no editar archivos.

#### Scenario: Humano acepta
- **WHEN** Bifröst llama a `EnterPlanMode` y el humano lo acepta
- **THEN** la sesión queda en plan mode y Bifröst carga a Odín

#### Scenario: Humano rechaza
- **WHEN** el humano rechaza entrar en plan mode
- **THEN** Bifröst para, no edita archivos y ofrece el camino OpenSpec o dejarlo

### Requirement: REQ-003 Plan escrito por Odín
Dentro de plan mode, Odín SHALL preguntar con `AskUserQuestion` solo lo que falte y escribir el plan en el archivo de plan que indica plan mode, con las secciones Requisitos, Enfoque, Pasos y Verificación.

#### Scenario: Plan completo
- **WHEN** Odín termina de elicitar en plan mode
- **THEN** el archivo de plan contiene las secciones Requisitos, Enfoque, Pasos y Verificación, y cada paso dice cómo se comprueba

#### Scenario: Datos del código
- **WHEN** Odín necesita hechos del código para el enfoque
- **THEN** pide a Bifröst que delegue en Hugin y no explora por su cuenta

### Requirement: REQ-004 Aprobación con ExitPlanMode
Bifröst SHALL presentar el plan con `ExitPlanMode`. Su aprobación MUST contar como el sí explícito del humano y sustituye la confirmación `Sí, confirmo` de Odín; sin aprobación no se implementa.

#### Scenario: Plan aprobado
- **WHEN** el humano aprueba el plan en `ExitPlanMode`
- **THEN** Bifröst delega en Vidar y, con sus tests, en Brokkr, sin pedir otra confirmación de requisitos

#### Scenario: Plan rechazado o con cambios
- **WHEN** el humano rechaza el plan o pide cambios
- **THEN** la sesión sigue en plan mode, Odín ajusta el plan y no se delega en Vidar ni en Brokkr

### Requirement: REQ-005 Implementación desde el plan
En el camino plan mode, Brokkr SHALL implementar los pasos del plan aprobado a partir de la ruta y el contenido recibidos en el encargo, sin `tasks.md` ni `/opsx:apply`, y MUST no modificar el archivo de plan.

#### Scenario: Encargo con plan
- **WHEN** Bifröst delega en Brokkr con la ruta y el contenido de un plan aprobado
- **THEN** Brokkr implementa sus pasos y devuelve qué pasos hizo, qué archivos cambió y los bloqueos

#### Scenario: Plan ambiguo
- **WHEN** un paso del plan no se puede implementar sin decidir algo que el plan no dice
- **THEN** Brokkr para y devuelve a Bifröst la pregunta con opciones concretas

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

### Requirement: REQ-007 Sin artefactos OpenSpec en plan mode
El camino plan mode SHALL no crear ni modificar nada bajo `openspec/` ni invocar a Skuld ni a Hela.

#### Scenario: Cambio recorrido entero
- **WHEN** un cambio recorre plan, aprobación, Brokkr y Heimdall
- **THEN** `openspec/` queda igual que antes de empezar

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
