# Decisiones de add-sindri

## DEC-001 Dispensar T-8 por fallos previos de openspec validate --all

- Fecha: 2026-12-07
- Tarea: T-8
- Decisión: se dispensa T-8. Todas las comprobaciones de la suite pasan salvo `openspec validate --all --strict`, que falla en `spec/epic-workflow`, `spec/plan-drift-watch` y `spec/specialist-execution` por el aviso de requisito demasiado largo.
- Porqué: los tres fallos son anteriores a este change (fallan igual sin sus cambios) y arreglarlos queda fuera del alcance de Sindri. `change/add-sindri` valida bien con `--strict`.

## DEC-002 Versión 1.15.0 en lugar de 1.14.0

- Fecha: 2026-12-07
- Tarea: T-6
- Decisión: Sindri sale en la versión 1.15.0 del plugin, con su propia sección "Cambios en 1.15.0" en el README. El proposal y la verificación de T-6 dicen 1.14.0.
- Porqué: el change `frontend-screenshots-delivery`, de otra sesión y en el mismo checkout, ya ocupa la 1.14.0. El humano eligió que cada change lleve su propia versión en vez de compartirla.
