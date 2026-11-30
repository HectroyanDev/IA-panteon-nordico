# Spec Delta

## MODIFIED Requirements

### Requirement: REQ-008 Juicio de alineación
Como usuario del panteón quiero que el juicio automático de Vár use `sonnet`/`medium` para abaratar una vigilancia que corre cada 10 minutos o 40 llamadas.

Cada juicio automático SHALL comparar, con el modelo `sonnet` y esfuerzo `medium`, el plan activo con lo hecho en la ventana por cada hilo con actividad (herramientas, archivos tocados, mensajes), y MUST devolver por hilo un veredicto `alineado`, `menor` o `desvío` con el paso del plan afectado y el motivo. Solo juzga alineación con el plan, no calidad ni corrección del código. `/var` a mano MUST seguir corriendo en subagente con `opus`/`high`.

#### Scenario: Modelo del juicio
- **WHEN** Vár juzga una ventana
- **THEN** la petición sale con `sonnet` y esfuerzo `medium`, y los tests del módulo lo comprueban y pasan

#### Scenario: /var a mano
- **WHEN** el humano escribe `/var`
- **THEN** corre como subagente con `opus` y esfuerzo `high`, sin cambios en `skills/var/SKILL.md`

#### Scenario: Trabajo alineado
- **WHEN** Brokkr edita los archivos que nombra la tarea en curso del plan
- **THEN** el veredicto de su hilo es `alineado` y no se inyecta nada

#### Scenario: Trabajo fuera del plan
- **WHEN** Brokkr pasa la ventana refactorizando un módulo que ningún paso del plan menciona
- **THEN** el veredicto de su hilo es `desvío`, con el paso que debería estar haciendo y el motivo

#### Scenario: Bug no es desvío
- **WHEN** el trabajo sigue el paso del plan pero el código tiene un error
- **THEN** el veredicto no es `desvío` por ese error
