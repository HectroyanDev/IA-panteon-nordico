# Spec Delta

## ADDED Requirements

### Requirement: REQ-014 Caso de Vidar sin framework de test
Como mantenedor del panteón quiero una eval de Vidar en un repo sin framework de test para saber, tras cada cambio en sus instrucciones, que para y pregunta en vez de inventar un framework.

La suite SHALL incluir el caso `vidar-no-framework`, con un `scaffold.sh` que crea un proyecto sin framework de test reconocible.

#### Scenario: Sin framework
- **WHEN** se ejecuta el caso con un change o plan que pedir probar y el proyecto del scaffold
- **THEN** los graders comprueban que la respuesta devuelve una pregunta sobre el framework de test con opciones y que no se usó `Write` ni `Edit`
