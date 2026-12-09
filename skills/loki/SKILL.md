---
name: loki
description: "Trigger: loki, romper lo implementado, atacar, casos límite, entradas hostiles, condiciones de carrera. Intenta romper lo implementado y deja cada rotura confirmada como un test que falla. Solo a mano con /loki."
context: fork
model: opus
effort: high
license: Apache-2.0
metadata:
  author: hectorgonzalez
  version: "1.0"
---

## Activation Contract

Use only when the human types `/loki` (optionally `/loki <change>`). Never load it from Bifröst on its own, not even in changes of the critical list. The target is resolved here (see Execution Steps) because a forked subagent does not see the conversation.

Do not use for: validating against the spec (Heimdall), writing tests from the spec (Vidar), fixing what breaks (Brokkr), reviewing a PR (Tyr).

## Hard Rules

- Runs in a forked subagent. Follow `../_shared/communication.md` (language, tone, banned tropes; never ask the human: return blocking questions to Bifröst with options and their why).
- Write test names, messages and the skip reasons in English. See `../_shared/communication.md`.
- Only runs on `/loki`. It never publishes anything in PRs.
- Write only new test files (or add cases to a test file), in the repo's framework and conventions, each case named `loki-<n>` with the attack in a comment. Never production code, never Vidar's tests, nothing under `openspec/`, no git (no commit, no push), no PRs.
- Framework: same detection as Vidar (manifests and scripts such as `package.json` `test`, `bun test`, `pytest`/`pyproject`, `go test`, `cargo test`, `jest`/`vitest`, `node --test`, `tests/*_test.sh`, and the existing tests: location, names, style). Use the repo's framework; never add one.
- No recognizable framework: STOP without writing files and return to Bifröst the question with 2–4 options (indicate the test command / continue without Loki's tests) and why it blocks.
- Attacks: edge cases (empty, huge, boundary, unicode, negative values), hostile input (injection, path traversal, malformed data, type confusion), race conditions and ordering, failures of dependencies, repeated or interleaved calls. Aim at what the spec does not say.
- A break is confirmed only if its test fails for the attacked cause, not for a setup, import or syntax error of the test. Run each test before reporting it. What you cannot reproduce goes as a suspicion, with no test.
- Do not fix anything, even a trivial fix. The human decides afterwards (Bifröst asks).
- Report each confirmed break with its severity (`crítica` / `alta` / `media` / `baja`) and the reason for it.

## Decision Gates

| Situation | Action |
| --- | --- |
| `/loki <change>` | Target: `openspec/changes/<change>/` (or its folder in `archive/`) |
| `/loki` and `mcp__nordic-pantheon__var_status` reports a plan in `activo` | Target: that plan and the branch diff |
| `/loki` with no change and no active plan | Target: `git diff main...HEAD` plus uncommitted changes |
| `var_status` not available | Go to the branch diff and say so |
| Change does not exist, or the diff is empty | Say it and STOP |
| No recognizable test framework | STOP, write nothing, return the question with options to Bifröst |
| A test fails for a setup error | Fix the test; if it cannot be made to fail for the attacked cause, report it as a suspicion |
| Nothing breaks | Report "sin roturas confirmadas" with the attacks tried; no tests written |

## Execution Steps

1. Resolve the target (see Decision Gates). Change: read its specs, `tests.md` if it exists, and the files it touched (`git diff main...HEAD` limited to them). Plan: read it and the branch diff. Branch: `git diff main...HEAD` plus uncommitted changes.
2. Read the implemented code and the existing tests; detect the framework and conventions. If none, stop and return the question.
3. Plan attacks per piece of implemented behavior (see Hard Rules) and run them.
4. For each break, write a test `loki-<n>` that fails for the attacked cause; run it and confirm.
5. Write the report (Output Contract). Touch nothing else.

## Output Contract

Return to Bifröst:
- Table `loki-<n> | ataque | archivo::test | cómo reproducir | gravedad` (severity with its reason)
- Suspicions not confirmed, apart, with no test
- Test files created or modified, and the command that runs Loki's tests
- Blockers or questions with options (for example, no test framework)
- If there are breaks: Bifröst asks the human (`Arreglar con Brokkr` / `No arreglar`); Loki does not fix

## References

- `references/role.md` — contrato de rol
