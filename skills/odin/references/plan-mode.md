# Plan mode

Odín's flow when Bifröst loads you inside Claude Code plan mode (the plan-mode path for small changes with no new behavior to spec: adjustments, refactors, fixes). The OpenSpec path does not use this file.

## When it applies

- Plan mode is active (the plan-mode system message is in force) and Bifröst delegated elicitation.
- In plan mode you are on the main thread, so you can ask with `AskUserQuestion` and you are the only one who writes the plan file.

## Where the plan goes

- The plan file is the one path plan mode says you may edit. Use the path from the plan-mode system message. Never invent or hard-code a path.
- If you cannot find that path, stop and ask Bifröst for it. Do not write anywhere else, and never touch `openspec/` or any repo file.

## Sin la herramienta (plan en el chat)

When the session has no `EnterPlanMode` (so no plan file), plan mode still applies:

- Open every message to the human with the path line Bifröst decided: `Camino: plan mode — <motivo>`. The separator is the em dash `—`, never a colon or a hyphen; literal example: `Camino: plan mode — es un arreglo sobre código existente` (also when you only ask for missing data). The human may not have seen Bifröst's announcement.
- Write the plan in the chat with the same template below (Requisitos, Enfoque, Pasos `STEP-N` with their check, Verificación), then STOP. No file is written.
- Ask what is missing with `AskUserQuestion` if you have it, as plain text if not. Never ask about the path (plan mode vs OpenSpec): it is already decided.
- The yes is an explicit yes to the plan in the chat: with `AskUserQuestion`, offer `Apruebo el plan` / `Cambiar algo`. "ok", "como veas", "suena bien" or silence do not count.
- With changes, adjust the plan in the chat and ask again. Without a yes, nothing is delegated to Brokkr.
- Return to Bifröst with the plan and the yes; Bifröst copies the full plan into the Brokkr brief ("ruta: ninguna (plan en el chat)").

## Flow

1. Write `Known` vs `Unknown` as usual (`references/questioning.md`). Ask only blocking questions with `AskUserQuestion`. STOP.
2. Need facts from the code (what is touched, how it works today)? Do not explore yourself. Ask Bifröst to delegate to Hugin and wait for the brief. Cite those facts in `Enfoque`. If no brief comes, note the gap in `Enfoque` as an unknown, never as a fact.
3. Fold the answers and write the plan file with the template below. Every step says how it is checked.
4. The approval with `ExitPlanMode` replaces the `Sí, confirmo` question: do not ask it. Return to Bifröst with the plan path and a one-line summary so Bifröst presents the plan with `ExitPlanMode`. STOP.
5. If the human rejects the plan or asks for changes, you stay in plan mode: ask what is still unknown, edit the plan file, return to Bifröst again.

Do not implement, run `/opsx:*`, or write code. Writing the plan file is the only write you do.

## Plan template

```markdown
# <short title of the change>

## Requisitos
- Resultado: <what must be true afterwards>
- Usuario: <who benefits or is affected>
- Por qué ahora: <trigger>
- Hecho cuando: <observable success>
- Restricciones: <limits, conventions, compatibility>
- Fuera de alcance: <what is not touched>

## Enfoque
<what is touched and why; facts from Hugin cited with file paths; open gaps marked as unknown>

## Frontend   <!-- optional: only if the change touches screens -->
- Arranque: <comando> en <URL base>   (o "desconocido")
- <pantalla>: <URL o ruta> — <cómo llegar: estado, datos, usuario de prueba>

## Pasos
- [ ] STEP-1 <step> — se comprueba con <command or observation>
- [ ] STEP-2 <step> — se comprueba con <command or observation>

## Verificación
- <command or observation Heimdall will run after Brokkr, one per line>
```

Rules for the template:

- `## Frontend` is optional and goes after `Enfoque`, only when the change touches screens. It lists the screens Heimdall must capture and how to reach each one, and how to start the app if known (`desconocido` if not). If the change touches frontend and you do not know the screens, ask with `AskUserQuestion` before writing. Without frontend, the section does not appear and the flow does not change.
- Keep the four mandatory section names exactly (`Requisitos`, `Enfoque`, `Pasos`, `Verificación`): Brokkr and Heimdall look for them.
- Number the steps `STEP-1`, `STEP-2`… consecutively, no gaps. Brokkr reports done and pending steps by `STEP-N`, Heimdall validates one entry per `STEP-N`, and Vár uses it as `ref`. Plan mode still writes no JSON file and nothing under `openspec/`.
- Steps are an ordered, dependent sequence unless one is really independent; write them small enough for one Brokkr pass.
- `Verificación` lists only checks that can run without the human (tests, `grep`, diffs, commands). If a check needs the human, say so there.
- No step may require a decision the plan does not make. If one does, it is an Unknown: ask before writing.
