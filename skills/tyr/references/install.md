# Installing the `nightly` scheduled tasks

`/tyr nightly install [--slack <channel id>] [--github-owner <org>] [--bitbucket <workspace>] [--day-report channel|dm|none] [--night-report channel|dm|none] [--model <id>] [--enable]` creates or updates the two local scheduled tasks of the desktop app that run `nightly` through the pre-filter (`references/gate.md`):

| Task | `taskId` | Schedule | Max | Report to a channel | Report by direct message |
| --- | --- | --- | --- | --- | --- |
| Daytime | `nordic-pantheon-tyr-daytime` | `0 9,11,13,15,17 * * 1-5` | 3 | when something was reviewed (`work`) | only when something needs the human (`attention`) |
| Nightly | `nordic-pantheon-tyr-nightly` | `0 0 * * *` | 10 | every night, one line when there is nothing (`always`) | when something was reviewed (`work`) |

The prompts, titles, descriptions and schedules come from `scripts/tasks.mjs`, never written by hand, so running the install again after a plugin update brings the prompts up to date. It runs in the main thread, with the human present: it asks before writing anything.

## Arguments

- `--github-owner`, `--bitbucket`: same meaning as in `nightly` (`references/nightly.md`). At least one source is required.
- `--slack <channel id>`: the channel for the tasks whose report goes to a channel.
- `--day-report`, `--night-report`: where each task's report goes: `channel` (needs `--slack`), `dm` (a Slack direct message to the human) or `none`. Each defaults to `channel` when there is a Slack channel and to `none` otherwise. When the report is sent follows from the choice (table above).
- `--model <id>`: model of both tasks, as the app's model menu lists it. Set it only when the human typed it. Without it, a new task uses the app default and an existing one keeps its model.
- `--enable`: resume tasks that are paused. Without it, an existing task keeps its on/off state; a new task starts on.

## Steps

1. **Existing tasks.** `mcp__scheduled-tasks__list_scheduled_tasks` (load it with `ToolSearch` first, together with `create_scheduled_task` and `update_scheduled_task`). Note for each `taskId` whether it exists, its `enabled`, its `model` and its `path`.
2. **Site arguments.** Missing flags, the report choices included, are read from the existing tasks: `node <SKILL_DIR>/scripts/tasks.mjs --from <path of each existing task> [flags typed by the human] --out <scratchpad>/tasks.json`. Typed flags win. If the script says no source is given, ask with `AskUserQuestion` for the GitHub org and the Bitbucket workspace (why: the tasks only look there, and the Bitbucket slug is case sensitive). When neither the human nor the existing tasks gave a report choice, ask where each task's report goes, with the options `channel`, `dm` and `none` and when each one sends (why: a channel keeps a history, a direct message notifies), and ask for the channel id if a task goes to a channel. Any other script error: show it verbatim and stop.
3. **Preview and confirmation.** Show the human, in their language: for each task, create or update, schedule, max, where its report goes and when, the `nightly …` argument line, the current on/off state and the model it will have. Say plainly that the tasks review with `--auto`: they publish comments, approve and request changes with no preview. Ask with `AskUserQuestion`: `Install` / `Cancel`. Wait. Cancel: change nothing.
4. **Write.** For each task of `tasks.json`:
   - It exists: `update_scheduled_task` with `taskId`, `description`, `cronExpression` and `prompt` (not `title`: the human may have renamed it); plus `enabled: true` with `--enable`, plus `model` with `--model`.
   - It does not exist: `create_scheduled_task` with `taskId`, `title`, `description`, `cronExpression`, `prompt` and `notifyOnCompletion: false`; plus `model` with `--model`. If the call is refused because the id is in use, report it and do not create another id.
   - A refused or failed call: show the error verbatim and go on with the other task.
5. **Report.** For each task: created or updated (only what the tool confirmed), schedule, on/off and model. Then:
   - If a task is paused, say that `--enable` (or the switch on the task's page) resumes it.
   - If a task has no model set or a model bigger than Sonnet, say that the pre-filter exists so an empty pass runs on a cheap model, and that the human can pick `claude-sonnet-5-5` in the task's settings in the app, or rerun with `--model claude-sonnet-5-5`.
   - The tasks only run with the app open; a run missed while it was closed runs when it opens. If a run pauses asking for permissions, press "Run now" once on the task and approve its tools.

## Rules

- Only these two `taskId`s. Never delete, rename or create other tasks, and never touch other plugins' tasks.
- Never change the model or resume a task without `--model` or `--enable`.
- Never edit a task prompt by hand: it comes from `scripts/tasks.mjs`.
