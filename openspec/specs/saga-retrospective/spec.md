# saga-retrospective Specification

## Purpose
Saga revisa cada semana las señales guardadas del panteón y propone mejoras concretas a las skills con su evidencia, en una escena, sin modificar el repo.

## Requirements

### Requirement: REQ-001 Retrospectiva semanal con patrones
Como mantenedor del panteón quiero que Saga revise cada semana las señales guardadas y me proponga mejoras concretas a las skills con su evidencia para corregir los fallos que se repiten en vez de volver a toparme con ellos.

Saga SHALL ser una escena (`pantheon-scenes`) y MUST no modificar ninguna skill, eval ni archivo del repo.

#### Scenario: Lectura semanal
- **WHEN** llega la ejecución semanal programada
- **THEN** Saga lee los `decisions.md` de los changes archivados, los hallazgos de Heimdall, los juicios de Vár y los resultados de las evals desde su última ejecución

#### Scenario: Patrón con evidencia
- **WHEN** el mismo tipo de fallo aparece en 3 o más changes o planes distintos
- **THEN** Saga lo informa como patrón con su evidencia (las apariciones, enlazadas a su origen), el cambio propuesto a `role.md` o `SKILL.md` y la eval que lo cubriría, y por debajo de 3 apariciones no lo informa

#### Scenario: Informe en una escena sin tocar el repo
- **WHEN** Saga termina
- **THEN** el informe queda en una escena (artifact privado, siempre en la misma URL, según `skills/_shared/scenes.md`) y Saga no modifica ninguna skill, eval ni archivo del repo

#### Scenario: Patrón ya informado
- **WHEN** un patrón ya se informó en una ejecución anterior
- **THEN** solo vuelve a salir si tiene apariciones nuevas, y entonces se marca como recurrente

#### Scenario: Patrones aprobados
- **WHEN** el humano aprueba uno o más patrones del informe
- **THEN** Bifröst los lleva por plan mode (Odín escribe el plan, Brokkr implementa, Heimdall valida) y Saga no implementa nada
