# Decisiones de add-ullr

## DEC-001 Dispensar T-5 hasta fusionar la rama

- Fecha: 2026-12-07
- Tarea: T-5
- Decisión: se dispensa la prueba manual de `/ullr` con una incidencia real.
- Porqué: el plugin se instala en modo `link` desde el checkout principal, y la rama `add-ullr` va apilada sobre las PRs de Sindri y Saga, que siguen sin fusionar. `/ullr` no existe en la app hasta entonces. Se probará con la primera incidencia real tras fusionar.
