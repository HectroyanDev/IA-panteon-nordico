# Spec Delta

## MODIFIED Requirements

### Requirement: REQ-001 Especialistas en subagente con modelo propio
Como usuario del panteón quiero que cada especialista en subagente use el modelo y el esfuerzo justos para no pagar tokens que no mejoran el resultado.

Hugin, Hugin-graphify, Munin-mimir, Munin-memory, Skuld, Vidar, Loki, Brokkr, Heimdall y Bragi SHALL ejecutarse en un subagente con el modelo y el esfuerzo del frontmatter de su `SKILL.md`, sin cambiar los de la sesión principal. La tabla del panteón de `bifrost/CLAUDE.md`, el `README.md` y esta spec MUST mostrar esos mismos valores. Con dos o más historias de una épica en curso, Vidar y Brokkr MUST correr vía `Agent`.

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

#### Scenario: Brokkr con varias historias en curso
- **WHEN** Bifröst implementa a la vez dos o más historias de una épica
- **THEN** lanza cada Brokkr con `Agent` (`subagent_type: general-purpose`, `sonnet`, esfuerzo `medium`, sin `isolation`) con la ruta del `SKILL.md` de Brokkr y la del worktree de su historia; con una sola, carga `nordic-pantheon:brokkr` como skill con la ruta del worktree

#### Scenario: Vidar en subagente
- **WHEN** Bifröst carga a Vidar tras Skuld o tras aprobar un plan, o el humano escribe `/vidar`
- **THEN** Vidar se ejecuta en un subagente con `sonnet` y esfuerzo `medium`, sin `AskUserQuestion`, y la sesión principal sigue con su modelo al terminar; con dos o más historias de una épica en curso, cada Vidar va con `Agent` (`general-purpose`, `sonnet`, `medium`) en el worktree de su historia

#### Scenario: Loki en subagente
- **WHEN** el humano escribe `/loki`
- **THEN** Loki se ejecuta en un subagente con `opus` y esfuerzo `high`, sin `AskUserQuestion`, y la sesión principal sigue con su modelo al terminar; Bifröst nunca lo carga por su cuenta
