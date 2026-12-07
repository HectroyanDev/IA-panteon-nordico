# pantheon-signals Specification

## Purpose
Guardar las señales de calidad del panteón (hallazgos de Heimdall, desvíos de Vár, resultados de evals) fuera de la conversación y del repo, para que una retrospectiva pueda leerlas semanas después.

## Requirements

### Requirement: REQ-001 Señales de calidad guardadas
Como mantenedor del panteón quiero que las señales de calidad que hoy se pierden al terminar la conversación queden guardadas para que una retrospectiva pueda leerlas semanas después.

Las señales SHALL guardarse fuera de todo repo, en `${XDG_STATE_HOME:-$HOME/.local/state}/nordic-pantheon/signals/`. Un fallo al guardar MUST no cambiar veredictos, juicios ni códigos de salida.

#### Scenario: Hallazgos de Heimdall
- **WHEN** Heimdall termina una validación, en OpenSpec o en plan mode
- **THEN** sus hallazgos (severidad, especialista o archivo implicado, descripción y el change o plan de origen) quedan guardados y sobreviven a la conversación

#### Scenario: Juicio de desvío de Vár
- **WHEN** Vár emite un juicio de desvío
- **THEN** el juicio queda guardado con su hilo, su `ref` y el plan o change de origen, y sobrevive a la sesión

#### Scenario: Resultados de las evals
- **WHEN** se ejecutan las evals
- **THEN** el resultado de cada eval (pasa o falla, con su motivo) queda guardado con la fecha de ejecución

#### Scenario: Señal en plan mode
- **WHEN** se guarda una señal en plan mode
- **THEN** no se escribe nada bajo `openspec/` ni se modifica el plan aprobado
