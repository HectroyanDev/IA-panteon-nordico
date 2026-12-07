# Decisiones de pruebas-loki

## DEC-001 Dispensar la eval real de loki (T-6)

- Fecha: 2026-12-07
- Tarea: T-6
- Decisión: se dispensa la ejecución real (de pago) de `tests/evals.sh --case loki-no-framework`.
- Porqué: decisión del humano al presentarle las tareas manuales; la eval queda escrita y validada por `tests/evals_test.sh`, sin ejecución real en este change.
