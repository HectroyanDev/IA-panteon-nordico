# Spec Delta

## MODIFIED Requirements

### Requirement: REQ-001 Especialistas en subagente con modelo propio
Como usuario del panteón quiero que cada especialista en subagente use el modelo y el esfuerzo justos para no pagar tokens que no mejoran el resultado.

Hugin, Hugin-graphify, Munin-mimir, Munin-memory, Skuld, Brokkr, Heimdall y Bragi SHALL ejecutarse en un subagente con el modelo y el esfuerzo del frontmatter de su `SKILL.md`, sin cambiar los de la sesión principal. La tabla del panteón de `bifrost/CLAUDE.md`, el `README.md` y esta spec MUST mostrar esos mismos valores.

#### Scenario: Delegación de Bifröst
- **WHEN** Bifröst delega una exploración en Hugin en una sesión con otro modelo
- **THEN** Hugin se ejecuta en un subagente con `sonnet` y esfuerzo `medium`, y la sesión principal sigue con su modelo y su esfuerzo al terminar

#### Scenario: Invocación directa
- **WHEN** el humano escribe `/heimdall`
- **THEN** Heimdall se ejecuta en un subagente con `opus` y esfuerzo `high`

#### Scenario: Skuld planifica
- **WHEN** Bifröst carga a Skuld
- **THEN** Skuld se ejecuta en un subagente con `opus` y esfuerzo `medium`, y la sesión principal sigue con su modelo y su esfuerzo al terminar

#### Scenario: Heimdall en un cambio no crítico
- **WHEN** Bifröst carga a Heimdall en un cambio no crítico, o el humano escribe `/heimdall`
- **THEN** Heimdall se ejecuta en un subagente con `opus` y esfuerzo `high`

#### Scenario: Especialistas sin cambio
- **WHEN** se cargan Brokkr, Hugin, Bragi, Hugin-graphify o Munin
- **THEN** conservan `sonnet`/`medium`, `sonnet`/`medium`, `sonnet`/`medium`, `sonnet`/`low` y `haiku`/`low` respectivamente

#### Scenario: Hugin-graphify en subagente
- **WHEN** el humano escribe `/hugin-graphify` o Bifröst delega en `nordic-pantheon:hugin-graphify`
- **THEN** se ejecuta en un subagente con `sonnet` y esfuerzo `low`, sin `AskUserQuestion`, y la sesión principal sigue con su modelo al terminar

#### Scenario: Valores coherentes
- **WHEN** se lee esta spec o la tabla del panteón de `bifrost/CLAUDE.md`
- **THEN** muestran el mismo modelo y esfuerzo que el frontmatter de cada `SKILL.md`

### Requirement: REQ-002 Especialistas interactivos en el hilo principal
Como usuario del panteón quiero que los especialistas que me preguntan corran en el hilo principal con el modelo y el esfuerzo justos para responderles sin pagar más razonamiento del que su trabajo necesita.

Odín, Tyr, Forseti, Hela y Midgard SHALL correr en el hilo principal con el modelo y el esfuerzo de su skill y MUST poder usar `AskUserQuestion`. Ese modelo MUST regir hasta el final del turno; el siguiente mensaje del humano vuelve al de la sesión, sin tocar la configuración.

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
