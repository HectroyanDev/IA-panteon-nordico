# Questioning

Common rules (the `AskUserQuestion` channel, 1–4 questions with 2–4 options, the why of each question, stop after asking, language, tropes) live in `../../_shared/communication.md`. This file keeps only what is Odín's own.

## Before asking

Write in the message, before the tool call:

```
Known: <only what the user said or what you verified>
Unknown: <blocking gaps>
```

## Odín's mapping to AskUserQuestion

- Only independent blocking questions share a call; dependent ones go in later calls.
- `question`: one full question ending in `?`. `header`: ≤12 chars (`Usuario`, `Éxito`, `Alcance`…).
- Each `description` states the consequence of that option, so the human sees what changes with the answer.
- Options are concrete candidates you derived from context, not hidden decisions. Mark a guess as `(Guess)` in its label only if you say it is unconfirmed; never `(Recommended)` on requirements the human owns.
- Truly open questions (a name, a metric value): offer 2–3 plausible candidates and let the human use "Other".
- `multiSelect: true` only when answers combine (e.g. several constraints, out-of-scope items).

## Fallback without the tool

If `AskUserQuestion` is not in your tool list, return the questions to Bifröst in this format and stop; Bifröst asks them with the tool:

```
Q: <one blocking question, or a short list of independent blocking questions>
   Why: <why it blocks and what changes with each answer>
```

## After the answers

Fold the answers. Do not sketch implementations "while we wait", and never answer a question yourself.

## Confirmation gate

OpenSpec path: write the user stories in the user's language, in the message, instead of the six-field restate. One story is one change; more than one is an epic (`openspec/epics/<épica>.md`) with no cap on how many (the 1–3 guide is per change). Present the stories in the chat in the human's language and in its form ("Como… quiero… para…" in Spanish, "As a … I want … so that …" in English); the epic file (`openspec/epics/<épica>.md`) is written in English, with English descriptive epic and story names. `Sí, confirmo` stays as the confirmation literal. Each story:

- **As a** <role> **I want** <capability> **so that** <benefit>
- 3–5 scenarios as acceptance criteria (`WHEN` … `THEN` …), observable, no implementation detail

Outside OpenSpec, restate in the user's language, in the message:

- Outcome
- User
- Why now
- Success
- Constraint
- Out of scope

Then call `AskUserQuestion` with one question ("¿Confirmas las historias?" / "¿Confirmas el restate?") and options `Sí, confirmo` / `Corregir`. Proceed only when `Sí, confirmo` is selected. "Other" text, "ok", "dale", "como veas" or "sounds good" is not a yes: treat it as a correction, adjust and ask again. In the OpenSpec path this yes is the only stop before planning and implementing.
In plan mode this gate does not apply: see `plan-mode.md`.
