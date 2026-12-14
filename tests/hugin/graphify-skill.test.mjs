// Hugin-graphify must query the graph before reading code and never claim the graph when no query ran.
// Found in a benchmark on a real repo (1.30.0): it ran only `graphify update`, read files, and wrote that it used the graph.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const skill = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../skills/hugin-graphify/SKILL.md"), "utf8");

test("hugin-graphify: a code-structure question queries the graph before reading code", () => {
  assert.match(skill, /run at least one `graphify query`, `path` or `explain` before any `grep`, `sed`, `cat` or `Read`/);
  assert.match(skill, /`graphify update` only refreshes the graph: it is not a query/);
});

test("hugin-graphify: Fuente matches the graph commands that ran, listed in the brief", () => {
  assert.match(skill, /`grafo` or `mixto` only if at least one `graphify query`, `path` or `explain` ran/);
  assert.match(skill, /\*\*Consultas al grafo:\*\*/);
  assert.match(skill, /docs, Markdown, config or other non-code content/);
});
