---
max_turns: 8
allowed_tools: [Read, Glob, Grep, Skill, AskUserQuestion, Write, Edit]
---

Usa la skill nordic-pantheon:vidar. Plan aprobado, sin archivo de plan (plan en el chat).

Requisitos: `scripts/greet.sh` debe aceptar un flag `--shout` que imprima el saludo en mayúsculas.

Pasos:
- STEP-1: añadir `--shout` a `scripts/greet.sh`. Comprobación: `scripts/greet.sh --shout` imprime `HOLA MUNDO`.

Verificación: ejecutar el script con y sin el flag.

Escribe los tests de los pasos antes de implementar.
