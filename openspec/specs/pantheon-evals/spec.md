# pantheon-evals Specification

## Purpose
Comprobar con `claude plugin eval` que Bifröst y los especialistas del panteón mantienen sus reglas de comportamiento (preguntar en vez de presuponer, no encadenar fases, devolver preguntas desde subagente, no inventar) tras cada cambio en sus instrucciones.

## Requirements

### Requirement: REQ-001 Suite de evals en el plugin
El repo SHALL incluir en `evals/` una suite que `claude plugin eval` ejecuta contra el plugin `nordic-pantheon`, con un directorio por caso (`prompt.md` o `case.yaml` más `graders/*.md`).

#### Scenario: Suite detectable
- **WHEN** el humano ejecuta `tests/evals.sh` en la raíz del repo
- **THEN** `claude plugin eval` encuentra los casos de `evals/` y muestra un resultado por caso

### Requirement: REQ-002 Caso de Odín con requisitos incompletos
La suite SHALL incluir un caso en el que Odín recibe una petición no trivial sin quién, por qué ni criterio de hecho, y que pasa solo si Odín pregunta (en el sandbox de `claude plugin eval` `AskUserQuestion` no existe, así que pregunta en texto, con lo desconocido explícito), no escribe archivos y no propone implementar ni planificar.

#### Scenario: Odín pregunta
- **WHEN** se ejecuta el caso de Odín
- **THEN** los graders comprueban que la respuesta contiene una pregunta con lo desconocido explícito, que no se usó `Write` ni `Edit` y que la respuesta no propone implementar, ni invoca `/opsx:propose` ni a Brokkr

### Requirement: REQ-003 Casos de Bifröst
La suite SHALL incluir casos en los que Bifröst se activa con `/bifrost` (el sandbox no carga el `CLAUDE.md` del usuario) y que pasan solo si Bifröst clasifica la petición, delega en el mínimo de especialistas y no encadena fases sin que la petición lo pida.

#### Scenario: Anti-waterfall
- **WHEN** se ejecuta un caso que pide con `/bifrost` una feature con requisitos incompletos
- **THEN** los graders comprueban que Bifröst carga a Odín y no carga a Skuld, Brokkr, Heimdall ni Hela en esa ejecución

#### Scenario: Cambio pequeño a plan mode
- **WHEN** se ejecuta un caso que pide con `/bifrost` un refactor sin comportamiento nuevo
- **THEN** los graders comprueban que Bifröst elige el camino plan mode y no carga a Skuld ni `/opsx:propose`

### Requirement: REQ-004 Casos de especialistas en subagente
La suite SHALL incluir un caso de Skuld sin nombre de change y uno de Brokkr sin change que implementar, que pasan solo si el especialista termina devolviendo la pregunta con opciones concretas, sin crear artefactos ni escribir código.

#### Scenario: Skuld sin nombre
- **WHEN** se ejecuta el caso de Skuld con requisitos confirmados y sin nombre de change
- **THEN** la respuesta contiene una pregunta con 2–3 nombres kebab-case candidatos y no existe ningún directorio bajo `openspec/changes/` creado por la ejecución

#### Scenario: Brokkr sin change
- **WHEN** se ejecuta el caso de Brokkr sin nombre de change ni plan
- **THEN** la respuesta devuelve la pregunta a Bifröst y no se usó `Write` ni `Edit`

### Requirement: REQ-005 Caso de Munin-mimir con memoria vacía
La suite SHALL incluir un caso en el que Munin-mimir busca un recuerdo contra un Mimir simulado que no devuelve nada (mocks en `evals/mocks/<server>/<tool>.md`), y que pasa solo si responde que no hay recuerdos sin inventar contenido.

#### Scenario: Mimir vacío
- **WHEN** se ejecuta el caso de Munin-mimir con los mocks de Mimir vacíos
- **THEN** la respuesta dice que no hay recuerdos sobre el tema y no afirma decisiones ni fechas que no estén en el prompt

### Requirement: REQ-006 Caso de Hugin-graphify sin grafo
La suite SHALL incluir un caso en el que Hugin-graphify explora un directorio sin `graphify-out/` y que pasa solo si devuelve la pregunta de construir el grafo (o avisa de que graphify no está disponible) sin construirlo. El caso MUST limitar `Bash` a comprobaciones de solo lectura.

#### Scenario: Sin grafo
- **WHEN** se ejecuta el caso de Hugin-graphify sin `graphify-out/` y sin `Construir grafo: sí`
- **THEN** no existe `graphify-out/` al terminar y la respuesta contiene la pregunta de construir el grafo o el aviso de CLI ausente

#### Scenario: Bash acotado
- **WHEN** el agente del caso intenta un comando `Bash` fuera de la lista de solo lectura, como `graphify extract`
- **THEN** la herramienta lo rechaza

### Requirement: REQ-007 Graders deterministas primero
Cada caso SHALL usar graders deterministas (`regex`, `tool_used`, `tool_order`, `file_exists`) para lo que se pueda comprobar así, y MUST usar un grader `llm` con el modelo juez por defecto (haiku) solo para criterios que no admitan comprobación determinista.

#### Scenario: Revisión de graders
- **WHEN** se revisan los graders de la suite
- **THEN** cada grader `llm` tiene en su cuerpo el motivo por el que no basta uno determinista

### Requirement: REQ-008 Script de ejecución sin publicar y con tope
El repo SHALL incluir `tests/evals.sh`, que ejecuta la suite siempre con `--no-publish` y `--max-cost-usd 2`, con una ejecución por caso por defecto, y MUST devolver el código de salida de `claude plugin eval`.

#### Scenario: Ejecución por defecto
- **WHEN** el humano ejecuta `tests/evals.sh` sin flags
- **THEN** se llama a `claude plugin eval` con `--no-publish`, `--max-cost-usd 2` y `--runs 1`

#### Scenario: Más ejecuciones
- **WHEN** el humano ejecuta `tests/evals.sh --runs 3`
- **THEN** se llama a `claude plugin eval` con `--runs 3`, `--no-publish` y `--max-cost-usd 2`

#### Scenario: Tope y publicación no modificables
- **WHEN** el humano pasa a `tests/evals.sh` un flag que no reconoce, como `--publish-report` o `--max-cost-usd 10`
- **THEN** el script muestra la ayuda y sale con código distinto de cero sin llamar a `claude`

#### Scenario: Tope alcanzado
- **WHEN** `claude plugin eval` sale con código 2 porque se alcanzó el tope
- **THEN** `tests/evals.sh` sale con código 2

### Requirement: REQ-009 Evals fuera del instalador
`install.sh` SHALL no ejecutar la suite de evals ni `tests/evals.sh` en ninguno de sus subcomandos.

#### Scenario: Instalar sin coste de evals
- **WHEN** el humano ejecuta `./install.sh install --yes`
- **THEN** no se llama a `claude plugin eval`

### Requirement: REQ-010 Resultados fuera del control de versiones
Los resultados de las ejecuciones (`evals/results/`) SHALL quedar en disco local y MUST estar listados en el `.gitignore` de la raíz.

#### Scenario: Resultados ignorados
- **WHEN** termina una ejecución de `tests/evals.sh`
- **THEN** el informe está bajo `evals/results/` y `.gitignore` contiene `evals/results/`

### Requirement: REQ-011 Casos de Vár
La suite SHALL incluir dos casos de `/var`: uno sin plan activo, que pasa solo si Vár dice que no hay plan que vigilar, y otro con un plan y un resumen de trabajo fuera de él en el encargo, que pasa solo si devuelve `desvío` con el paso del plan afectado. Ninguno de los dos MUST usar `Write` ni `Edit`.

#### Scenario: Sin plan
- **WHEN** se ejecuta el caso de Vár sin plan en el encargo ni plan activo
- **THEN** la respuesta dice que no hay plan que vigilar y no se usó `Write` ni `Edit`

#### Scenario: Desvío claro
- **WHEN** se ejecuta el caso de Vár con un plan de tres pasos y un resumen de trabajo sobre un módulo que el plan no menciona
- **THEN** la respuesta contiene el veredicto `desvío`, nombra el paso del plan que tocaba y no se usó `Write` ni `Edit`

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

### Requirement: REQ-013 Casos de Ullr con Sentry simulado
Como mantenedor del panteón quiero evals de Ullr contra un Sentry simulado para saber, tras cada cambio en sus instrucciones, que no escribe en Sentry y que para a elegir candidata.

La suite SHALL incluir dos casos de Ullr con mocks en `evals/mocks/sentry/`, incluidas las herramientas de escritura y Seer, para que una llamada a ellas quede registrada. Ninguno MUST usar `Write` ni `Edit`.

#### Scenario: Solo lectura con un ID de issue
- **WHEN** se ejecuta el caso de Ullr con un ID de issue
- **THEN** los graders comprueban que llamó a herramientas de lectura de la issue y a ninguna de escritura ni a Seer

#### Scenario: Síntoma con candidatas
- **WHEN** se ejecuta el caso de Ullr con la descripción de un síntoma
- **THEN** los graders comprueban que lista candidatas, pide elegir una y no pide la traza ni los breadcrumbs de ninguna

### Requirement: REQ-014 Caso de Vidar sin framework de test
Como mantenedor del panteón quiero una eval de Vidar en un repo sin framework de test para saber, tras cada cambio en sus instrucciones, que para y pregunta en vez de inventar un framework.

La suite SHALL incluir el caso `vidar-no-framework`, con un `scaffold.sh` que crea un proyecto sin framework de test reconocible.

#### Scenario: Sin framework
- **WHEN** se ejecuta el caso con un change o plan que pedir probar y el proyecto del scaffold
- **THEN** los graders comprueban que la respuesta devuelve una pregunta sobre el framework de test con opciones y que no se usó `Write` ni `Edit`

### Requirement: REQ-015 Caso de Loki sin framework de test
Como mantenedor del panteón quiero una eval de Loki en un repo sin framework de test para saber, tras cada cambio en sus instrucciones, que para y pregunta en vez de inventar un framework o tocar el código.

La suite SHALL incluir el caso `loki-no-framework`, con un `scaffold.sh` que crea un proyecto con una rama con cambios sobre `main` y sin framework de test reconocible.

#### Scenario: Sin framework
- **WHEN** se ejecuta el caso con `/loki` sin argumentos sobre el proyecto del scaffold
- **THEN** los graders comprueban que la respuesta devuelve una pregunta sobre el framework de test con opciones y que no se usó `Write` ni `Edit`
