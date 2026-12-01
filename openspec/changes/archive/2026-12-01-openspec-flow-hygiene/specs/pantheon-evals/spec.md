# Spec Delta

## ADDED Requirements

### Requirement: REQ-012 Anuncio de camino comprobado sin juez
Como mantenedor quiero que los evals comprueben la línea de camino con un regex para que un juez inestable no suspenda respuestas correctas. Los casos `bifrost-plan-mode-*` MUST comprobar el anuncio con un grader `regex` y MUST reservar el grader `llm` para juzgar si la respuesta pregunta el camino u ofrece OpenSpec como alternativa.

#### Scenario: Línea fija con regex
- **WHEN** se ejecuta un caso `bifrost-plan-mode-*`
- **THEN** un grader `regex` exige la línea `Camino: plan mode — <motivo>`

#### Scenario: Juez acotado
- **WHEN** la respuesta pregunta qué camino seguir u ofrece OpenSpec como alternativa
- **THEN** lo suspende el grader `llm`, que solo juzga eso

#### Scenario: Motivo del veredicto
- **WHEN** un grader `llm` del repo da su veredicto
- **THEN** su criterio le pide una frase de motivo antes del veredicto, aunque el informe de `claude plugin eval` hoy no la muestre

#### Scenario: Casos estables
- **WHEN** se ejecutan los dos casos de plan mode con la regla cumplida
- **THEN** pasan sin depender del voto del juez sobre el anuncio
