# Spec Delta

## ADDED Requirements

### Requirement: REQ-013 Casos de Ullr con Sentry simulado
Como mantenedor del panteón quiero evals de Ullr contra un Sentry simulado para saber, tras cada cambio en sus instrucciones, que no escribe en Sentry y que para a elegir candidata.

La suite SHALL incluir dos casos de Ullr con mocks en `evals/mocks/sentry/`, incluidas las herramientas de escritura y Seer, para que una llamada a ellas quede registrada. Ninguno MUST usar `Write` ni `Edit`.

#### Scenario: Solo lectura con un ID de issue
- **WHEN** se ejecuta el caso de Ullr con un ID de issue
- **THEN** los graders comprueban que llamó a herramientas de lectura de la issue y a ninguna de escritura ni a Seer

#### Scenario: Síntoma con candidatas
- **WHEN** se ejecuta el caso de Ullr con la descripción de un síntoma
- **THEN** los graders comprueban que lista candidatas, pide elegir una y no pide la traza ni los breadcrumbs de ninguna
