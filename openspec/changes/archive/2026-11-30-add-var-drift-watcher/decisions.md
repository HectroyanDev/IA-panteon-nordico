# Decisiones de add-var-drift-watcher

## DEC-001 Dispensa de las pruebas manuales para archivar

- Fecha: 2026-11-30
- Decisión: el humano dispensa las tareas manuales 1.1–1.5, 5.1, 5.2, 8.1, 8.2 y la parte manual de 8.3, que quedan sin marcar. El change se archiva con ellas pendientes.
- Porqué: hay que archivar este change antes que `add-bifrost-protocol`, `streamline-close-and-path`, `plan-mode-without-tool` y `tune-specialist-cost`. Heimdall (2026-11-30) confirmó que el código y todos los tests automáticos están en verde (`claude plugin test .` 70/70, `install_test.sh` 107/107, `evals_test.sh` 15/15). Lo pendiente son comprobaciones en vivo en la app de escritorio, que no se pueden hacer desde la CLI.
- Evidencia para las tareas marcadas: 2.2 y 2.3 con `tests/evals.sh --case 'var-*'` (`var-drift` 1.00, `var-no-plan` 1.00); 7.2 con `--case 'brokkr-*'` (`brokkr-no-change` 1.00); 7.1 con `--case 'bifrost-*'`, los cinco casos a 1.00 tras `plan-mode-without-tool`.
- Riesgo aceptado: no se ha comprobado en la app real que se carga en modo `link`/`marketplace`, que la corrección llega a un subagente `fork`, ni el panel y la notificación en el escritorio.
- Afecta: tareas 1.1–1.5, 5.1, 5.2, 8.1–8.3.
