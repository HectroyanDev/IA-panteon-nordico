# frontend-screenshots Specification

## Purpose
TBD - created by archiving change frontend-screenshots-delivery. Update Purpose after archive.

## Requirements

### Requirement: REQ-001 Capturas de las pantallas cambiadas en la entrega
Como persona que revisa un cambio quiero ver en la entrega final de Bifröst capturas de las pantallas que ha cambiado para entender el resultado sin tener que levantar la app. Cuando el plan o el proposal declaran frontend, Heimdall MUST capturar cada pantalla declarada en escritorio y en móvil, y Bifröst MUST enviarlas en el chat; sin esa declaración el flujo MUST no cambiar.

#### Scenario: Frontend declarado
- **WHEN** un cambio toca frontend, en el camino plan mode u OpenSpec
- **THEN** el plan (Odín) o el `proposal.md` (Skuld) llevan la sección `## Frontend` con las pantallas que hay que enseñar y cómo llegar a cada una; si no la llevan, no se hacen capturas

#### Scenario: Captura al validar
- **WHEN** Heimdall valida un cambio con frontend declarado
- **THEN** arranca la app, captura cada pantalla después de implementar en escritorio y en móvil, y su informe lista las capturas por pantalla y tamaño

#### Scenario: Entrega en el chat
- **WHEN** Bifröst entrega un cambio con capturas
- **THEN** las envía con `SendUserFile`, cada una con una línea sobre qué enseña; se quedan en el scratchpad y no se guardan en el repo

#### Scenario: App que no arranca
- **WHEN** Heimdall no consigue arrancar la app
- **THEN** devuelve la pregunta a Bifröst, que pregunta al humano con `AskUserQuestion` cómo arrancarla (comando o URL) o si se dispensan las capturas; si se dispensan, la entrega lo dice

#### Scenario: Sin frontend declarado
- **WHEN** el cambio no declara frontend
- **THEN** el flujo no cambia: ni capturas ni preguntas extra
