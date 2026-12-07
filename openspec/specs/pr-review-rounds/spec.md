# pr-review-rounds Specification

## Purpose
Sindri prepara cada ronda de revisión de una PR propia de GitHub (comentarios, CI, conflictos) y la aplica con un solo sí del humano, sin fusionar ni salirse del alcance del change o del plan.

## Requirements

### Requirement: REQ-001 Ronda de revisión con un solo sí
Como autor de una PR en GitHub abierta por Forseti quiero que Sindri prepare y aplique cada ronda de revisión con un solo sí para dejar la PR pulida sin perseguir a mano comentarios, CI y conflictos.

Sindri SHALL arrancar solo a petición del humano, una ronda cada vez, sin vigilar la PR. Nada se modifica ni se publica sin un sí a la vista previa de la ronda. Sindri MUST NOT fusionar la PR, volver a pedir revisión ni implementar lo que queda fuera del alcance del change o del plan.

#### Scenario: Oferta tras abrir la PR
- **WHEN** Forseti abre una PR en GitHub
- **THEN** Bifröst ofrece lanzar a Sindri sobre ella, y Sindri no arranca hasta que el humano lo pide (`/sindri <PR>` o vía Bifröst)

#### Scenario: Recogida y clasificación
- **WHEN** Sindri se lanza sobre una PR propia
- **THEN** reúne los comentarios sin resolver (inline y generales), los checks en rojo con su log, los conflictos con la base y el veredicto "changes requested", y clasifica cada punto como arreglo, respuesta o discusión

#### Scenario: Vista previa de la ronda
- **WHEN** termina la clasificación
- **THEN** presenta una vista previa de la ronda: los arreglos que hará Brokkr, los borradores de respuesta (incluidas las discusiones, con su razonamiento), el commit y push previstos y los comentarios fuera del alcance del change o del plan, marcados, que no se implementan y se devuelven al humano; nada se modifica ni se publica sin un sí

#### Scenario: Ronda aplicada
- **WHEN** el humano da el sí a la ronda
- **THEN** en este orden: `gh pr checkout` si la vista previa lo incluía, Forseti trae la base con `git merge origin/<base>` si hay conflictos, Brokkr aplica los arreglos y resuelve los conflictos, Forseti hace commit y push, y Sindri responde en cada hilo atendido citando el commit y lo marca como resuelto; no hay validación local aparte (valida el CI de GitHub) y en ningún caso fusiona la PR ni vuelve a pedir revisión

#### Scenario: Parada previa por PR ajena, fusionada o cerrada
- **WHEN** la PR no es del humano, o su estado es `MERGED` o `CLOSED`
- **THEN** Sindri se detiene antes de la vista previa sin modificar ni publicar nada: si es ajena, lo dice y sugiere Tyr; si está fusionada o cerrada, lo dice
