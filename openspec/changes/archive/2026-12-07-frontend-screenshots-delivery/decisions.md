# Decisiones

## DEC-001 Dispensar la prueba manual T-6

- Fecha: 2026-12-07
- Afecta: T-6, frontend-screenshots/REQ-001
- Decisión: el humano dispensa la prueba manual en la app de las capturas de frontend.
- Porqué: el cambio solo toca instrucciones de skills y del CLAUDE.md de Bifröst; la prueba real se hará con el próximo cambio que toque frontend.

## DEC-002 Dispensar T-7 por fallos previos de openspec validate

- Fecha: 2026-12-07
- Afecta: T-7
- Decisión: el humano dispensa T-7. Todo su listado está en verde salvo `openspec validate --all --strict`.
- Porqué: fallan `epic-workflow`, `plan-drift-watch` y `specialist-execution` por requisitos de más de 500 caracteres, igual sin este change. Arreglarlas es otro change; `frontend-screenshots-delivery` valida en estricto.
