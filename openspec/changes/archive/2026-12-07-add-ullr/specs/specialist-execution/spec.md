# Spec Delta

## MODIFIED Requirements

### Requirement: REQ-002 Especialistas interactivos en el hilo principal
Como usuario del panteón quiero que los especialistas que me preguntan corran en el hilo principal con el modelo y el esfuerzo justos para responderles sin pagar más razonamiento del que su trabajo necesita.

Odín, Tyr, Sindri, Ullr, Forseti, Hela y Midgard SHALL correr en el hilo principal con el modelo y el esfuerzo de su skill y MUST poder usar `AskUserQuestion`. Ese modelo MUST regir hasta el final del turno; el siguiente mensaje del humano vuelve al de la sesión, sin tocar la configuración.

#### Scenario: Odín pregunta
- **WHEN** Bifröst carga a Odín con requisitos incompletos en una sesión con `sonnet`
- **THEN** Odín se ejecuta con `opus` y esfuerzo `medium` en la sesión principal y pregunta al humano con `AskUserQuestion`

#### Scenario: Forseti, Hela o Midgard
- **WHEN** Bifröst carga a Forseti, Hela o Midgard
- **THEN** corren en el hilo principal con `sonnet` y esfuerzo `low`

#### Scenario: Vuelta al modelo de la sesión
- **WHEN** el humano responde a la pregunta de Odín con un mensaje nuevo
- **THEN** ese turno empieza con el modelo de la sesión, no con `opus`

#### Scenario: Arrastre tras Hela o Forseti
- **WHEN** Bifröst carga a Hela o a Forseti y sigue trabajando en el mismo turno
- **THEN** el resto del turno usa `sonnet`, nunca un modelo inferior

#### Scenario: Tyr en el hilo principal
- **WHEN** Bifröst carga a Tyr para revisar una PR que no toca la lista crítica de REQ-006
- **THEN** Tyr corre en el hilo principal con `opus` y esfuerzo `medium` y puede preguntar con `AskUserQuestion`

#### Scenario: Sindri en el hilo principal
- **WHEN** el humano escribe `/sindri <PR>` o Bifröst carga a Sindri
- **THEN** Sindri corre en el hilo principal con `sonnet` y esfuerzo `medium` y pregunta el sí a la ronda con `AskUserQuestion`

#### Scenario: Ullr en el hilo principal
- **WHEN** el humano escribe `/ullr` o Bifröst carga a Ullr
- **THEN** Ullr corre en el hilo principal con `opus` y esfuerzo `medium`, pregunta la candidata con `AskUserQuestion` y carga a Hugin como especialista
