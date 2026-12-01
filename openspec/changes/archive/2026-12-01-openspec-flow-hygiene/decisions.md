# Decisiones

## DEC-001 El motivo del juez no se exige en el informe

- Fecha: 2026-12-01
- Decisión: el escenario "Motivo del veredicto" de `pantheon-evals/REQ-012` exige que el criterio de cada grader `llm` pida una frase de motivo antes del veredicto, no que esa frase aparezca en el informe. La verificación de T-2 queda en el `grep` de los graders.
- Porqué: `claude plugin eval` no guarda el motivo del juez. En `evals/results/2026-11-30T13-10-33-411Z/aggregate-result.json` cada grader `llm` solo trae `judgeVotes` (`[true, true, true]`) y una explicación fija (`"judge votes: PASS PASS PASS"`). Pedir la frase sigue siendo útil si el runner llega a mostrarla.
- Afecta: `pantheon-evals/REQ-012`, T-2.

## DEC-002 La línea de camino lleva raya y el regex no se relaja

- Fecha: 2026-12-01
- Decisión: el grader `anuncia-camino` mantiene el regex `^\s*Camino:\s*plan mode\s*[—–-]\s*\S`. Se refuerza en `bifrost/CLAUDE.md` y `skills/odin/references/plan-mode.md` que el separador es la raya `—`, con un ejemplo literal.
- Porqué: en `evals/results/2026-11-30T13-10-33-411Z` Bifröst abrió con `Camino: plan mode: se cambia el comportamiento…` (dos puntos) y `anuncia-camino` falló con "pattern not found in last_message". El fallo es de la instrucción, no del grader.
- Afecta: `pantheon-evals/REQ-012`, T-1, T-12.
