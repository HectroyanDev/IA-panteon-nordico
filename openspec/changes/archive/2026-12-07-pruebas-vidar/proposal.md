# Proposal

Épica: openspec/epics/pruebas.md

## Why

Hoy Brokkr implementa y escribe sus propios tests, y Heimdall valida sobre todo leyendo el código. Un test escrito por quien implementa tiende a confirmar lo que ya hizo. Vidar, el dios silencioso que actúa antes del golpe, escribe los tests desde la spec o el plan antes de que exista la implementación: Brokkr implementa contra ellos y Heimdall valida con evidencia ejecutable.

## What Changes

- Nuevo especialista **Vidar** (`skills/vidar/`, `references/role.md`), `nordic-pantheon:vidar`, en subagente (`sonnet`/`medium`, design D1).
- Corre siempre entre Skuld y Brokkr en todo change OpenSpec, y entre la aprobación del plan y Brokkr en plan mode (tests desde cada `STEP-N` y su comprobación). En una épica, uno por historia en su worktree (D2).
- Por cada `REQ-NNN` o `STEP-N` testeable, al menos un test con el framework y las convenciones del repo, que debe fallar antes de implementar; lo no testeable queda como "sin test: <motivo>". Sin framework reconocible, para y devuelve la pregunta a Bifröst (D3).
- Registro de tests: en OpenSpec, `openspec/changes/<change>/tests.md`; en plan mode, solo en su resumen, que Bifröst pasa a Brokkr y Heimdall (D4).
- Brokkr implementa contra esos tests y no los escribe ni los debilita; Heimdall los ejecuta en ambos caminos y un rojo es CRITICAL (D5).
- Registro en el panteón: `bifrost/CLAUDE.md` (tabla del panteón, tabla de decisión, Anti-waterfall, Camino plan mode, Épicas, listas de subagente), roles de Skuld, Brokkr y Heimdall, `README.md`, versión `1.19.0`.
- Eval `vidar-no-framework` con scaffold sin framework de test (D6).

Fuera de alcance: Loki (change `pruebas-loki`), tests de carga o de interfaz, elegir o instalar un framework por el humano.

## Capabilities

### New Capabilities

- `spec-tests`: tests que fallan, derivados de la spec o del plan, escritos antes de implementar y ejecutados al validar.

### Modified Capabilities

- `specialist-execution`: REQ-001, Vidar entre los especialistas en subagente.
- `pantheon-evals`: REQ-014 nuevo, caso de Vidar sin framework de test.
- `plan-mode-path`: REQ-004, REQ-006 y REQ-009, Vidar entre la aprobación y Brokkr y sus tests en la validación.
- `pantheon-handoff-contracts`: REQ-002, Skuld → Vidar → Brokkr sin otra confirmación.
- `change-closing`: REQ-001, el encargo a Heimdall lleva `tests.md` y un test de Vidar en rojo es CRITICAL.

## Impact

- Nuevo: `skills/vidar/` (`SKILL.md`, `references/role.md`), `evals/vidar-no-framework/`.
- Textos: `bifrost/CLAUDE.md` (y `skills/bifrost/SKILL.md` si repite la regla), `skills/skuld`, `skills/brokkr`, `skills/heimdall` (`references/role.md`), `README.md`; versión `1.19.0` en `.claude-plugin/plugin.json`.
- Un paso más por change o plan: más tokens (`sonnet`) a cambio de validación ejecutable.
