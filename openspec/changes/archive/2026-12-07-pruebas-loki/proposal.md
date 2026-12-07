# Proposal

Épica: openspec/epics/pruebas.md
Orden de archivo: pruebas-vidar antes que este change

## Why

Heimdall y los tests de Vidar dicen si el cambio cumple la spec, no si aguanta lo que la spec no previó. Loki, el embaucador, ataca lo implementado (casos límite, entradas hostiles, condiciones de carrera) y deja cada rotura confirmada como un test que falla, para que el humano decida si se arregla.

## What Changes

- Nuevo especialista **Loki** (`skills/loki/`, `references/role.md`), `nordic-pantheon:loki`, en subagente (`opus`/`high`, design D1), solo a mano con `/loki`: nunca lo lanza Bifröst por su cuenta, tampoco en la lista crítica.
- Objetivo (D2): `/loki <change>` → lo implementado en ese change OpenSpec; `/loki` con un plan aprobado en curso → lo implementado para ese plan; `/loki` sin ninguno → el diff de la rama actual contra `main`.
- Por cada rotura confirmada, un test que falla con el framework y las convenciones del repo; sin framework reconocible, para y devuelve la pregunta a Bifröst. No toca código de producción ni nada bajo `openspec/`, y no publica en PRs (D3).
- Informe: ataque, cómo reproducir, gravedad y test de cada rotura, y sospechas sin confirmar aparte (D4).
- Con roturas, Bifröst pregunta si Brokkr las arregla; con sí, Brokkr arregla y los tests de Loki y los demás quedan en verde, y Heimdall lo comprueba (D5).
- Registro en el panteón: `bifrost/CLAUDE.md`, `README.md`, versión `1.20.0`. Eval `loki-no-framework` (D6).

Fuera de alcance: lanzarlo en automático, comentar en PRs, fuzzing o tests de carga con herramientas externas, arreglar sin un sí.

## Capabilities

### New Capabilities

- `adversarial-testing`: ataque bajo demanda a lo implementado, con roturas reproducibles como tests que fallan.

### Modified Capabilities

- `specialist-execution`: REQ-001, Loki entre los especialistas en subagente (sobre la versión de `pruebas-vidar`).
- `pantheon-evals`: REQ-015 nuevo, caso de Loki sin framework de test.

## Impact

- Nuevo: `skills/loki/` (`SKILL.md`, `references/role.md`), `evals/loki-no-framework/`.
- Textos: `bifrost/CLAUDE.md` (y `skills/bifrost/SKILL.md` si repite la regla), `skills/brokkr/references/role.md` (arreglo de roturas de Loki), `README.md`; versión `1.20.0` en `.claude-plugin/plugin.json`.
- Depende de `pruebas-vidar` (misma REQ-001 de `specialist-execution` y la tabla de tests que Heimdall ejecuta).
