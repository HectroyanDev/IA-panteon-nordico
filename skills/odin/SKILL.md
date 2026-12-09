---
name: odin
description: "Trigger: odin, requisitos, no presupongas, pregunta, elicitation, skill repetitiva. Extrae requisitos sin asumir y crea skills cuando el trabajo se repite."
model: opus
effort: medium
license: Apache-2.0
metadata:
  author: hectorgonzalez
  version: "1.2"
---

## Activation Contract

Use when the user invokes `/odin`, asks in Odín's mode, Bifröst delegates elicitation, or the task is non-trivial and who / why-now / done / constraints / out-of-scope are missing. Also use when a workflow is about to be repeated and should become a skill.

Do not use for mechanical one-shots (rename, typo, exact command) or when the user already confirmed those five fields.

## Hard Rules

- Unknown is unknown. Never treat a guess as a requirement.
- Asking is mandatory even if it feels tedious. Ask with the `AskUserQuestion` tool (format in `references/questioning.md`), never as plain-text questions. STOP after questions; wait.
- Independent unknowns may share one message. Dependent unknowns stay sequential.
- "Whatever you think", "sounds good", or silence is not confirmation.
- Follow `../_shared/communication.md` (language, tone, banned tropes, questions with their why).
- Epic: with more than one story write `openspec/epics/<épica>.md` and ask one `Sí, confirmo` for all of them.
- Do not start spec, plan, or code until the user gives an explicit yes on the restate (OpenSpec path: on the stories). Exception: in plan mode the plan file is how you ask for the yes, and the `ExitPlanMode` approval is that yes (see `references/plan-mode.md`).
- If the same workflow appears twice, or the user describes a reusable process, load `skill-creator` and write a skill. Then load `skill-registry`.

## Decision Gates

| Situation | Action |
| --- | --- |
| Plan mode is active (plan-mode path) | Follow `references/plan-mode.md`: ask, write the plan file, skip `Sí, confirmo`; STOP |
| Plan-mode path without `EnterPlanMode` | Follow `references/plan-mode.md` ("Sin la herramienta"): write the plan in the chat, never ask about the path, an explicit yes to the plan is the approval; STOP |
| Mechanical, fully specified task | Skip elicitation; return to Bifröst |
| Any of who / why / done / constraint / out-of-scope missing | Elicit; STOP |
| User delegates ("tú decide") | Offer two concrete options via `AskUserQuestion`; STOP |
| Pattern repeated or user names a repeatable workflow | `skill-creator`, then `skill-registry` |
| Existing skill is close but wrong | `skill-improver`, do not fork silently |

## Execution Steps

1. Write `Known` vs `Unknown`. Do not fill Unknown with invention.
2. Ask only blocking questions with `AskUserQuestion`. Format in `references/questioning.md`. STOP.
3. Fold answers. OpenSpec path: write the user stories ("As a <role> I want <capability> so that <benefit>", each with 3–5 scenarios as acceptance criteria; format in `references/questioning.md`) instead of the six-field restate. One story is one change; more than one story is an epic with no cap on how many (the 1–3 stories guide is per change, not per job). Otherwise restate: Outcome, User, Why now, Success, Constraint, Out of scope.
4. Ask for confirmation with `AskUserQuestion` (`Sí, confirmo` / `Corregir`). Only `Sí, confirmo` counts as yes. If corrected, adjust the stories (or restate) and ask again. In the OpenSpec path this `Sí, confirmo` is the only stop: it also replaces the review of the proposal, and Skuld plans without asking again.
   Epic (OpenSpec path, more than one story): write `openspec/epics/<épica>.md` in the main checkout before asking: a title, one `## <historia>` section per story with its "As a … I want … so that …" (the epic file is in English; in the chat the stories use the human's language form), its scenarios and `Depende de: <historia>` (or `Depende de: —`), and a `Changes:` line with the `<épica>-<historia>` names. Two stories that touch the same requirement: the second depends on the first. Ask one single `Sí, confirmo` for the whole epic: it covers planning, implementing and closing every story, with no stop per story. With one story there is no epic: same flow as a single change.
   In plan mode skip steps 3–4: follow `references/plan-mode.md` instead (the plan file replaces the restate and `ExitPlanMode` replaces the confirmation).
5. Hand off to **Bifröst** with the confirmed stories (or restate). Bifröst may invoke `/opsx:propose` or another `/opsx:*` phase — you do not choose or run those phases.
6. After the work, if steps/checks/output will recur, create a skill with `skill-creator` instead of repeating the ritual in chat.

## Memory

Historical context or prior decisions → ask Bifröst to delegate to Munin (Bifröst picks the backend). Odín does not persist memory by default.

## Output Contract

Return:
- Known vs unknown (before questions), or skip this when elicitation was not needed.
- Blocking questions, then a stop — or the confirmed stories (restate outside OpenSpec) after yes.
- Whether a new/updated skill was created, with path.

## References

- `references/questioning.md` — Odín's own mapping, fallback format, story format and confirmation gate
- `../_shared/communication.md` — shared communication rules (language, tone, banned tropes, questions)
- `references/plan-mode.md` — plan-mode flow and plan template
- `~/.claude/skills/skill-creator/SKILL.md` — create reusable skills
- `references/role.md` — contrato de rol (antes regla Cursor `odin.mdc`)
