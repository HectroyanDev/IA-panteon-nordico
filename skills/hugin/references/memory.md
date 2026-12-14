# Exploration briefs in Mimisbrunnr

Hugin and Hugin-graphify remember what they explored. Before exploring they look for a brief saved in Mimisbrunnr; after exploring they save one. Reusing a valid brief costs two cheap memory calls instead of an exploration. Measured on this machine: about 0.02 $ to recall and about 1 $ to explore.

`<briefs>` is `scripts/briefs.mjs` of the `hugin` skill (`../hugin/scripts/briefs.mjs` from `hugin-graphify`). Run it from the repo root.

## When

- Only when the session has the Mimisbrunnr tools. Load them with `ToolSearch` `select:mcp__mimisbrunnr__mimir_search,mcp__mimisbrunnr__mimir_get,mcp__mimisbrunnr__mimir_save`. If the search finds nothing, skip this whole file: explore as usual and record nothing.
- Only in a git repo. Outside git a brief cannot be checked, so skip recall and save.
- If `<briefs>` cannot run (no `node`, or a sandbox that blocks it), skip recall and save: without its `check` a brief cannot be trusted.
- If any Mimisbrunnr call fails, explore as usual and add `Memoria no disponible: <error>` to "Riesgos / huecos". Memory never blocks an exploration.

## Recall (before exploring)

1. `node <briefs> key "<the exploration question in one sentence>"` → `{ project, topicKey, head }`.
2. `mimir_search` with `project` and a short query made of the question's key terms. Keep only hits whose title starts with `Hugin:`. Open the best one or two with `mimir_get`; never decide from a search snippet.
3. For an opened brief: `node <briefs> parse` with its content on stdin → `{ commit, files, question }`. If its question is not the one being asked, it is not a hit.
4. `node <briefs> check --commit <commit> --files <files joined by commas>`. The script decides, never you:
   - `valid: true` → **hit**. Answer from the brief. Read the code again only for claims that will decide a change (the Hard Rule still holds) or that the question asks beyond the brief. Then `node <briefs> record --result hit --key <the brief's topic_key> --project <project>`.
   - `valid: false` → **stale** (`changed`, `uncommitted`, `unknown-commit`). Record it with `--result stale`, explore as usual, and save over the same `topic_key`.
5. No hit → `record --result miss --key <topicKey from step 1> --project <project>`, explore as usual, and save.

## Save (after exploring)

Save only when the brief answers the question from code read at the current head. Before saving, run `check --commit <head> --files <files>`: with `uncommitted`, do not save, because the brief describes code that is not committed.

`mimir_save` with:

- `title`: `Hugin: <topic in a few words>`
- `type`: `discovery`
- `project`: the `project` from `key`
- `topic_key`: the hit's `topic_key` when updating a stale brief, otherwise the `topicKey` from `key`
- `content`: these header lines, then the brief.

```markdown
Question: <the exploration question in one sentence>
Commit: <full head SHA>
Files: <path>, <path>, ...
Source: <grafo | código | mixto>

<Estado actual, Áreas afectadas and Recomendación of the brief, compact>
```

`Files` lists every file the brief's claims rest on, the ones that would make it wrong if they changed, and nothing else. At most 2,000 characters in all. Never save code blocks, secrets, tokens, customer data or personal data: paths, symbol names and how things connect are enough.

## In the brief

Add a **Memoria** line after the **Fuente** line (Hugin-graphify) or after "Recomendación" (Hugin):

- `Memoria: reutilizado el brief del commit <short sha>` (hit)
- `Memoria: guardado como <topic_key>` (miss or stale, after saving)
- `Memoria: no guardado (<reason>)` when the save was skipped

## Hit rate

`node <briefs> stats [--since <ISO date>]` → `{ total, hit, miss, stale, hitRate }`. It reads only the local log, never Mimisbrunnr.
