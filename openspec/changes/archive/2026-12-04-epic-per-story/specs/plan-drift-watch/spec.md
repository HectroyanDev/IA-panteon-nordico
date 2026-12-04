# Spec Delta

## MODIFIED Requirements

### Requirement: REQ-004 Plan activo en el camino OpenSpec
Como humano quiero que Vár vigile el change que se implementa, también en un worktree, para notar un desvío sin nombrarle el plan. Al empezar la implementación de un change identificable (Brokkr o `/opsx:apply`), Vár SHALL tomar como plan activo su `tasks.md`, con `proposal.md` y `design.md` como contexto. Si no identifica un único change, o hay más de una historia de una épica en curso, MUST no activarse. Un arranque desde un subagente, o la validación o el archivo de otro change existente que los argumentos nombran, MUST no cambiar la vigilancia en curso.

#### Scenario: Implementación de un change
- **WHEN** Bifröst carga a Brokkr para el change `add-foo`
- **THEN** el plan activo es `openspec/changes/add-foo/tasks.md`

#### Scenario: Change ambiguo
- **WHEN** empieza una implementación sin nombre de change y hay más de un change activo
- **THEN** Vár no activa la vigilancia y lo deja anotado en el panel

#### Scenario: Change en un worktree
- **WHEN** Bifröst carga a Brokkr con la ruta absoluta `<worktree>/openspec/changes/<épica>-<historia>`
- **THEN** el plan activo es el `tasks.md` de esa ruta, aunque el worktree no sea el directorio de la sesión

#### Scenario: Varias historias en curso
- **WHEN** hay más de una historia de una épica en implementación
- **THEN** Bifröst no carga a Brokkr como skill, Vár no vigila ninguna y Bifröst lo dice en su entrega

#### Scenario: Otra historia empieza o se valida
- **WHEN** Vár vigila una historia y un subagente invoca `/opsx:apply`, o empieza la validación o el archivo de otro change existente que los argumentos nombran
- **THEN** Vár ni activa otro plan ni cierra la vigilancia en curso; una validación que no nombra ningún change existente (una palabra con guiones como `re-implementar` no cuenta) o nombra el vigilado la cierra como hoy
