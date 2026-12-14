// Hugin's briefs in Mimisbrunnr: key, validity check, header parsing and the hit log. Temporary git repos, no network.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { slug, key, check, parse, record, stats, MAX_SLUG } from "../../skills/hugin/scripts/briefs.mjs";

const SCRIPT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../skills/hugin/scripts/briefs.mjs");
const tmpdir = (p = "hugin-briefs-") => fs.mkdtempSync(path.join(os.tmpdir(), p));
const sh = (cwd, ...args) => {
  const r = spawnSync("git", args, { cwd, encoding: "utf8", env: { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t" } });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim();
};
function repo() {
  const d = tmpdir("hugin-repo-");
  sh(d, "init", "-q", "-b", "main");
  fs.mkdirSync(path.join(d, "src"));
  fs.writeFileSync(path.join(d, "src/a.js"), "export const a = 1;\n");
  fs.writeFileSync(path.join(d, "src/b.js"), "export const b = 1;\n");
  sh(d, "add", ".");
  sh(d, "commit", "-q", "-m", "one");
  return { dir: d, first: sh(d, "rev-parse", "HEAD") };
}

test("slug: lowercase, no accents, dashes, cut at a word boundary", () => {
  assert.equal(slug("¿Cómo funciona el filtro previo de Tyr?"), "como-funciona-el-filtro-previo-de-tyr");
  assert.equal(slug("  gate.mjs  &  seen.json "), "gate-mjs-seen-json");
  assert.equal(slug("¿?"), "");
  const long = slug("palabra ".repeat(30));
  assert.ok(long.length <= MAX_SLUG && !long.endsWith("-"), long);
});

test("key: project is the repo folder, topicKey is hugin/<slug>, head is the full SHA", () => {
  const { dir, first } = repo();
  const k = key("Where is the auth middleware?", { repo: path.join(dir, "src") });
  assert.deepEqual(k, { project: path.basename(dir), topicKey: "hugin/where-is-the-auth-middleware", head: first });
  assert.throws(() => key("¿?", { repo: dir }), /no letters or digits/);
});

test("check: valid while the cited files do not change, whatever else changes", () => {
  const { dir, first } = repo();
  fs.writeFileSync(path.join(dir, "src/b.js"), "export const b = 2;\n");
  sh(dir, "commit", "-q", "-am", "two");
  assert.deepEqual(check({ commit: first, files: ["src/a.js"], repo: dir }), { valid: true, reason: "ok", changed: [] });
  assert.deepEqual(check({ commit: first, files: ["src/a.js", "src/b.js"], repo: dir }), { valid: false, reason: "changed", changed: ["src/b.js"] });
  sh(dir, "rm", "-q", "src/a.js");
  sh(dir, "commit", "-q", "-m", "three");
  assert.deepEqual(check({ commit: first, files: ["src/a.js"], repo: dir }), { valid: false, reason: "changed", changed: ["src/a.js"] });
});

test("check: edits, deletions and new files in the working tree are uncommitted; a missing file is changed", () => {
  const { dir, first } = repo();
  fs.writeFileSync(path.join(dir, "src/a.js"), "export const a = 9;\n");
  assert.deepEqual(check({ commit: first, files: ["src/a.js"], repo: dir }), { valid: false, reason: "uncommitted", changed: ["src/a.js"] });
  sh(dir, "checkout", "-q", "--", "src/a.js");
  fs.rmSync(path.join(dir, "src/b.js"));
  assert.deepEqual(check({ commit: first, files: ["src/b.js"], repo: dir }), { valid: false, reason: "uncommitted", changed: ["src/b.js"] });
  sh(dir, "checkout", "-q", "--", "src/b.js");
  fs.writeFileSync(path.join(dir, "src/c.js"), "new\n");
  assert.deepEqual(check({ commit: first, files: ["src/c.js"], repo: dir }), { valid: false, reason: "uncommitted", changed: ["src/c.js"] });
  assert.deepEqual(check({ commit: first, files: ["src/nope.js"], repo: dir }), { valid: false, reason: "changed", changed: ["src/nope.js"] });
});

test("check: bad or unknown commit, no files, and outside git are never valid", () => {
  const { dir } = repo();
  assert.equal(check({ commit: "HEAD~1", files: ["src/a.js"], repo: dir }).reason, "bad-commit");
  assert.equal(check({ commit: "f".repeat(40), files: ["src/a.js"], repo: dir }).reason, "unknown-commit");
  assert.equal(check({ commit: "f".repeat(40), files: [], repo: dir }).reason, "no-files");
  assert.equal(check({ commit: "f".repeat(40), files: ["a"], repo: tmpdir() }).reason, "not-git");
});

test("parse: reads the header of a saved brief, with or without bold and backticks", () => {
  const text = "Question: Where is the gate?\nCommit: `abc1234`\n**Files:** skills/tyr/scripts/gate.mjs, skills/tyr/references/gate.md\nSource: mixto\n\n### Estado actual\n...";
  assert.deepEqual(parse(text), { commit: "abc1234", files: ["skills/tyr/scripts/gate.mjs", "skills/tyr/references/gate.md"], question: "Where is the gate?" });
  assert.deepEqual(parse("no header"), { commit: "", files: [], question: "" });
});

test("record and stats: counts per result, hit rate, --since, 0600 log, bad lines ignored", () => {
  const log = path.join(tmpdir(), "state", "recall.jsonl");
  record({ result: "hit", topicKey: "hugin/a", project: "p", log, now: new Date("2026-12-01T10:00:00Z") });
  record({ result: "miss", topicKey: "hugin/b", log, now: new Date("2026-12-10T10:00:00Z") });
  record({ result: "stale", topicKey: "hugin/a", log, now: new Date("2026-12-11T10:00:00Z") });
  record({ result: "hit", topicKey: "hugin/b", log, now: new Date("2026-12-12T10:00:00Z") });
  fs.appendFileSync(log, "not json\n");
  assert.deepEqual(stats({ log }), { total: 4, hit: 2, miss: 1, stale: 1, hitRate: 0.5 });
  assert.deepEqual(stats({ log, since: "2026-12-05" }), { total: 3, hit: 1, miss: 1, stale: 1, hitRate: 0.333 });
  assert.equal((fs.statSync(log).mode & 0o777).toString(8), "600");
  assert.deepEqual(stats({ log: path.join(tmpdir(), "none.jsonl") }), { total: 0, hit: 0, miss: 0, stale: 0, hitRate: null });
  assert.throws(() => record({ result: "maybe", topicKey: "hugin/a", log }), /--result/);
  assert.throws(() => record({ result: "hit", topicKey: "other/a", log }), /--key/);
});

test("CLI: key, parse from stdin and check print JSON; errors exit 1", () => {
  const { dir, first } = repo();
  const run = (args, input) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd: dir, encoding: "utf8", input });
  const k = run(["key", "Where", "is", "a?"]);
  assert.equal(k.status, 0, k.stderr);
  assert.equal(JSON.parse(k.stdout).topicKey, "hugin/where-is-a");
  const p = run(["parse"], `Commit: ${first}\nFiles: src/a.js\n`);
  assert.deepEqual(JSON.parse(p.stdout).files, ["src/a.js"]);
  const c = run(["check", "--commit", first, "--files", "src/a.js,src/b.js"]);
  assert.equal(JSON.parse(c.stdout).valid, true);
  const bad = run(["nope"]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /usage/);
});
