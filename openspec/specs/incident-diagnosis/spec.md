# incident-diagnosis Specification

## Purpose
Ullr investiga una incidencia de producción en Sentry y en el código del repo, sin escribir en Sentry, y entrega una causa probable con su evidencia que sirve de base a un arreglo por plan mode.

## Requirements

### Requirement: REQ-001 Diagnóstico de una incidencia de producción
Como desarrollador con un fallo en producción quiero que Ullr investigue la incidencia en Sentry y en el código y me dé una causa probable con su evidencia para arreglarla por plan mode sabiendo qué tocar, sin rastrear a mano trazas, breadcrumbs y releases.

Ullr SHALL usar en Sentry solo herramientas de lectura y MUST NOT arreglar el fallo.

#### Scenario: Punto de partida
- **WHEN** se lanza Ullr con una URL o ID de Sentry (issue, evento o traza), con la descripción de un síntoma o pidiendo las issues en alza de un proyecto
- **THEN** con una URL o ID va directo a ese caso; con un síntoma o las issues en alza lista las candidatas con eventos, usuarios afectados y primera aparición, y para hasta que el humano elige una

#### Scenario: Evidencia de Sentry y del código
- **WHEN** investiga una issue
- **THEN** reúne la traza, los breadcrumbs, el release en que aparece y los logs relacionados, y Hugin localiza en el repo de la sesión el código que aparece en la traza; si esos archivos no están en el repo, Ullr lo dice y diagnostica solo con Sentry

#### Scenario: Sentry en solo lectura
- **WHEN** investiga
- **THEN** en Sentry solo lee: no añade notas, no cambia estado, no asigna, no crea ni actualiza recursos y no lanza Seer

#### Scenario: Causa probable
- **WHEN** la evidencia basta
- **THEN** entrega en el chat la causa probable, la evidencia, su confianza y los archivos implicados, y Bifröst ofrece entrar en plan mode para el arreglo usando el diagnóstico como base

#### Scenario: Hipótesis sin causa
- **WHEN** la evidencia no basta
- **THEN** entrega hipótesis ordenadas por probabilidad, cada una con el dato que la confirmaría o descartaría, y Bifröst no ofrece plan mode
