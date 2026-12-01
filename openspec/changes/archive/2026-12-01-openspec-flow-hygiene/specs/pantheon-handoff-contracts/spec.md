# Spec Delta

## ADDED Requirements

### Requirement: REQ-004 Deltas que no se rompen al archivar
Como mantenedor quiero que un delta que el archivo rechazaría se detecte al planificar y al verificar para no descubrirlo al cerrar. Skuld MUST escribir cada MODIFIED sobre una copia íntegra del requisito y `bun scripts/protocol.ts check <change>` MUST fallar ante un delta que `openspec archive` rechazaría, salvo que el rechazo se deba al orden de archivo declarado.

#### Scenario: MODIFIED copiado íntegro
- **WHEN** Skuld escribe un MODIFIED
- **THEN** copia de `openspec/specs/` el requisito íntegro, con todos sus escenarios, y modifica sobre esa copia

#### Scenario: Delta rechazado
- **WHEN** `openspec validate <change>` muestra "Archive would refuse this delta"
- **THEN** `scripts/protocol.ts check <change>` falla y dice qué requisito y qué escenarios faltan

#### Scenario: Pendiente de orden
- **WHEN** el rechazo se debe a que otro change debe archivarse antes (orden de archivo declarado)
- **THEN** check lo marca como pendiente de orden, no como fallo del delta

#### Scenario: Check fallido es bloqueo
- **WHEN** Skuld, Brokkr o Heimdall ejecutan check y falla
- **THEN** lo tratan como bloqueo (Skuld corrige el delta; Heimdall lo marca CRITICAL)
