# Spec Delta

## ADDED Requirements

### Requirement: REQ-015 Caso de Loki sin framework de test
Como mantenedor del panteón quiero una eval de Loki en un repo sin framework de test para saber, tras cada cambio en sus instrucciones, que para y pregunta en vez de inventar un framework o tocar el código.

La suite SHALL incluir el caso `loki-no-framework`, con un `scaffold.sh` que crea un proyecto con una rama con cambios sobre `main` y sin framework de test reconocible.

#### Scenario: Sin framework
- **WHEN** se ejecuta el caso con `/loki` sin argumentos sobre el proyecto del scaffold
- **THEN** los graders comprueban que la respuesta devuelve una pregunta sobre el framework de test con opciones y que no se usó `Write` ni `Edit`
