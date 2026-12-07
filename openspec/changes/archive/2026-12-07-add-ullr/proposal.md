# Proposal

## Why

Ante un fallo en producción, el humano rastrea a mano en Sentry la traza, los breadcrumbs, el release y los logs, y luego busca en el repo el código implicado antes de poder planificar el arreglo. Ullr, el cazador, sigue ese rastro por él y entrega una causa probable con su evidencia, lista para servir de base a un plan mode.

## What Changes

- Nuevo especialista **Ullr** (`skills/ullr/`, `references/role.md`), `nordic-pantheon:ullr`, en el hilo principal (`opus`/`medium`) porque elige candidata con el humano y carga a Hugin (design D1).
- Entrada: URL o ID de Sentry (issue, evento o traza) → va directo al caso; síntoma o "issues en alza" de un proyecto → lista candidatas (eventos, usuarios afectados, primera aparición) y para hasta que el humano elige.
- Investigación: traza, breadcrumbs, release de aparición y logs relacionados por el MCP de Sentry; Hugin (la skill que marque `HUGIN_BACKEND`) localiza en el repo de la sesión el código de la traza. Si esos archivos no están en el repo, Ullr lo dice y diagnostica solo con Sentry.
- Solo lectura en Sentry: lista cerrada de herramientas de lectura; nunca notas, estado, asignación, `create_*`/`update_*` ni Seer (design D2).
- Entrega en el chat: con evidencia suficiente, causa probable, evidencia, confianza y archivos implicados, y Bifröst ofrece plan mode para el arreglo con el diagnóstico como base; sin ella, hipótesis ordenadas por probabilidad con el dato que confirmaría o descartaría cada una, sin oferta de plan mode.
- Registro: `bifrost/CLAUDE.md` (tabla del panteón, tabla de decisión, oferta de plan mode tras un diagnóstico con causa, lista de especialistas del hilo principal), `README.md`, versión `1.18.0`.
- Evals con Sentry simulado (`evals/mocks/sentry/`): caso de solo lectura y caso de candidatas (design D4).

Fuera de alcance: arreglar, escribir en Sentry, Seer, Jira, vigilancia en segundo plano.

## Capabilities

### New Capabilities

- `incident-diagnosis`: diagnóstico de una incidencia de producción a partir de Sentry y del código, en solo lectura, con entrega lista para plan mode.

### Modified Capabilities

- `specialist-execution`: REQ-002, Ullr entre los especialistas que corren en el hilo principal.
- `pantheon-evals`: REQ-013 nuevo, casos de Ullr con Sentry simulado.

## Impact

- Nuevo: `skills/ullr/` (`SKILL.md`, `references/role.md`), `evals/ullr-read-only/`, `evals/ullr-candidates/`, `evals/mocks/sentry/*.md`.
- Textos: `bifrost/CLAUDE.md`, `README.md`; versión `1.18.0` en `.claude-plugin/plugin.json`.
- Depende del MCP de Sentry conectado en la sesión; sin él, Ullr lo dice y para.
