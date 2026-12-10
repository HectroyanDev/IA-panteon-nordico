# specialist-execution Specification

## Purpose
Decidir dónde se ejecuta cada especialista del panteón y con qué modelo, sin cambiar el modelo de la sesión y sin perder la posibilidad de preguntar al humano.

## Requirements

### Requirement: REQ-001 Especialistas en subagente con modelo propio
Como usuario del panteón quiero que cada especialista en subagente use el modelo y el esfuerzo justos para no pagar tokens que no mejoran el resultado.

Hugin, Hugin-graphify, Munin-mimir, Munin-memory, Skuld, Vidar, Loki, Brokkr, Heimdall y Bragi SHALL ejecutarse en un subagente con el modelo y el esfuerzo del frontmatter de su `SKILL.md`, sin cambiar los de la sesión principal. La tabla del panteón de `skills/bifrost/references/orchestrator.md`, el `README.md` y esta spec MUST mostrar esos mismos valores. Con dos o más historias de una épica en curso, Vidar y Brokkr MUST correr vía `Agent`.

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
- **WHEN** se lee esta spec o la tabla del panteón de `skills/bifrost/references/orchestrator.md`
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

### Requirement: REQ-003 Preguntas a través de Bifröst
Un especialista en subagente SHALL no preguntar al humano directamente. Si le falta un dato bloqueante, MUST terminar y devolver a Bifröst las preguntas con opciones concretas; Bifröst MUST hacerlas con `AskUserQuestion` y volver a delegar con las respuestas.

#### Scenario: Falta el nombre del change
- **WHEN** Skuld se ejecuta en subagente sin nombre de change
- **THEN** devuelve a Bifröst una pregunta con 2–3 nombres candidatos, Bifröst la lanza al humano y vuelve a delegar en Skuld con el nombre elegido

### Requirement: REQ-004 Encargo completo al delegar
Al delegar en un especialista en subagente, Bifröst SHALL incluir en el encargo todo el contexto que necesita (objetivo, requisitos confirmados, rutas, nombre del change o, en el camino plan mode, ruta y contenido del plan aprobado, y decisiones previas), porque el subagente no ve la conversación.

#### Scenario: Implementación delegada
- **WHEN** Bifröst delega en Brokkr la implementación de un change
- **THEN** el encargo incluye el nombre del change y las decisiones tomadas en la conversación que no estén en los artefactos

#### Scenario: Implementación desde un plan
- **WHEN** Bifröst delega en Brokkr o Heimdall un trabajo del camino plan mode
- **THEN** el encargo incluye la ruta del archivo de plan, su contenido completo y las decisiones de la conversación que no estén en el plan

### Requirement: REQ-005 Modelo y esfuerzo de Bifröst
As a pantheon user I want `/bifrost` to orchestrate with `opus` and effort `medium`, so that it decides the steps well without paying high effort on every turn.

The `/bifrost` skill SHALL set model `opus` and effort `medium`, with the same duration rule as the main-thread specialists. There is no global Bifröst: without `/bifrost`, the session MUST NOT apply Bifröst's instructions.

#### Scenario: Bifröst bajo demanda
- **WHEN** the human types `/bifrost` with a request in a session with `sonnet`
- **THEN** that turn runs with `opus` and effort `medium`, and the human's next message goes back to `sonnet`

#### Scenario: Bifröst global
- **WHEN** the human writes a request without `/bifrost` after installing the plugin
- **THEN** Bifröst is not active, and `~/.claude/CLAUDE.md` was not created or replaced by the installer

#### Scenario: Fila de Bifröst en la tabla
- **WHEN** the Bifröst row of the pantheon table in `skills/bifrost/references/orchestrator.md` is read
- **THEN** it shows `opus`, `medium` for `/bifrost`, the same as `skills/bifrost/SKILL.md`, and does not describe a global session mode

### Requirement: REQ-006 Escalada de esfuerzo en cambios críticos
Como usuario del panteón quiero que Bifröst me proponga más esfuerzo de validación cuando un cambio o una PR toque una zona crítica para gastar más solo donde un fallo cuesta caro.

Si un change, plan o PR toca la lista crítica (autenticación o permisos, pagos o dinero, multi-tenant, migraciones de datos, criptografía), Bifröst SHALL proponer `xhigh` para Heimdall y Tyr `high` para sus lentes, con `AskUserQuestion`; MUST aplicarse solo con un sí o una marca de crítico del humano.

#### Scenario: Cambio crítico antes de Heimdall
- **WHEN** antes de cargar a Heimdall el change toca pagos
- **THEN** Bifröst pregunta con `AskUserQuestion` si subir a `xhigh` y explica que el change toca pagos

#### Scenario: Respuesta del humano
- **WHEN** el humano responde a esa pregunta
- **THEN** Heimdall valida con `opus`/`xhigh` si confirma y con `opus`/`high` si lo rechaza

#### Scenario: Marcado por el humano
- **WHEN** el humano dice que el cambio o la PR es crítica
- **THEN** Heimdall valida con `opus`/`xhigh`, o las lentes de Tyr revisan con `opus`/`high`, sin otra pregunta

#### Scenario: PR crítica en Tyr
- **WHEN** Tyr revisa una PR que toca autenticación
- **THEN** se propone `high` al humano; con su sí, las lentes revisan con `opus`/`high`, y sin él Tyr y sus lentes revisan con `opus`/`medium`

#### Scenario: Cambio no crítico
- **WHEN** el cambio o la PR no toca la lista y el humano no lo marca
- **THEN** no hay pregunta extra y se usan los valores de REQ-001 y REQ-002
