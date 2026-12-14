#!/usr/bin/env node
// Hugin's exploration briefs in Mimisbrunnr: the deterministic parts (key, validity, hit log). No network, no model.
// Usage:
//   node briefs.mjs key "<question>" [--repo <dir>]
//       -> { project, topicKey, head }   project = repo folder name, topicKey = hugin/<slug>, head = full HEAD SHA
//   node briefs.mjs check --commit <sha> --files <a,b,...> [--repo <dir>]
//       -> { valid, reason, changed }    valid only if none of the files changed between <sha> and the working tree
//   node briefs.mjs parse [--file <f>]   (stdin without --file)
//       -> { commit, files, question }   reads the header of a saved brief
//   node briefs.mjs record --result hit|miss|stale --key <topicKey> [--project <p>] [--log <file>]
//   node briefs.mjs stats [--since <ISO>] [--log <file>]
//       -> { total, hit, miss, stale, hitRate }
// The log lives in ${XDG_STATE_HOME:-~/.local/state}/nordic-pantheon/hugin/recall.jsonl (0600).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const RESULTS = ["hit", "miss", "stale"];
export const MAX_SLUG = 60;
const SHA = /^[0-9a-f]{7,40}$/i;

export const defaultLogPath = (env = process.env) =>
  path.join(env.XDG_STATE_HOME || path.join(os.homedir(), ".local", "state"), "nordic-pantheon", "hugin", "recall.jsonl");

/** Stable slug of a topic: lowercase, no accents, words joined by '-', at most MAX_SLUG characters. */
export function slug(text) {
  const s = String(text ?? "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (!s) return "";
  if (s.length <= MAX_SLUG) return s;
  const cut = s.slice(0, MAX_SLUG);
  const dash = cut.lastIndexOf("-");
  return (dash > 20 ? cut.slice(0, dash) : cut).replace(/-+$/g, "");
}

function git(args, repo, run = spawnSync) {
  const r = run("git", ["-C", repo, ...args], { encoding: "utf8" });
  if (r.error) return { ok: false, stdout: "", stderr: String(r.error.message) };
  return { ok: r.status === 0, stdout: (r.stdout ?? "").trim(), stderr: (r.stderr ?? "").trim() };
}

/** `{ project, topicKey, head }`. Outside git: project is the folder name and head is empty (briefs cannot be checked there). */
export function key(question, { repo = process.cwd(), run = spawnSync } = {}) {
  const s = slug(question);
  if (!s) throw new Error("the question has no letters or digits to build a key from");
  const top = git(["rev-parse", "--show-toplevel"], repo, run);
  const root = top.ok && top.stdout ? top.stdout : path.resolve(repo);
  const head = top.ok ? git(["rev-parse", "HEAD"], repo, run) : { ok: false };
  return { project: path.basename(root), topicKey: `hugin/${s}`, head: head.ok ? head.stdout : "" };
}

/**
 * Whether a brief written at `commit` about `files` still holds: valid only if git knows the commit and none of the files
 * changed since then, counting uncommitted changes. Reasons: ok, not-git, no-files, bad-commit, unknown-commit,
 * changed (committed since `commit`), uncommitted (edited, deleted or new in the working tree). Pure on git output.
 */
export function check({ commit, files, repo = process.cwd(), run = spawnSync }) {
  const list = (files ?? []).map((f) => String(f).trim()).filter(Boolean);
  const out = (valid, reason, changed = []) => ({ valid, reason, changed });
  if (!git(["rev-parse", "--is-inside-work-tree"], repo, run).ok) return out(false, "not-git");
  if (list.length === 0) return out(false, "no-files");
  if (!SHA.test(commit ?? "")) return out(false, "bad-commit");
  if (!git(["cat-file", "-e", `${commit}^{commit}`], repo, run).ok) return out(false, "unknown-commit");
  const lines = (r) => (r.ok && r.stdout ? r.stdout.split("\n").filter(Boolean) : []);
  const committed = git(["diff", "--name-only", commit, "HEAD", "--", ...list], repo, run);
  if (!committed.ok) return out(false, "unknown-commit");
  if (lines(committed).length) return out(false, "changed", lines(committed));
  const local = [...lines(git(["diff", "--name-only", "HEAD", "--", ...list], repo, run)),
    ...lines(git(["ls-files", "--others", "--exclude-standard", "--", ...list], repo, run))];
  if (local.length) return out(false, "uncommitted", local);
  const missing = list.filter((f) => !git(["cat-file", "-e", `${commit}:${f}`], repo, run).ok && !fs.existsSync(path.join(repo, f)));
  if (missing.length) return out(false, "changed", missing);
  return out(true, "ok");
}

/** Reads the header lines of a saved brief: `Commit:`, `Files:` (comma separated) and `Question:`. */
export function parse(text) {
  const field = (name) => {
    const m = new RegExp(`^\\s*(?:\\*\\*)?${name}:(?:\\*\\*)?\\s*(.+)$`, "im").exec(String(text ?? ""));
    return m ? m[1].trim().replace(/`/g, "") : "";
  };
  const files = field("Files").split(",").map((f) => f.trim()).filter(Boolean);
  return { commit: field("Commit"), files, question: field("Question") };
}

export function record({ result, topicKey, project = "", log = defaultLogPath(), now = new Date() }) {
  if (!RESULTS.includes(result)) throw new Error(`--result must be one of ${RESULTS.join(", ")}`);
  if (!/^hugin\/[a-z0-9-]+$/.test(topicKey ?? "")) throw new Error("--key must look like hugin/<slug>");
  fs.mkdirSync(path.dirname(log), { recursive: true, mode: 0o700 });
  fs.appendFileSync(log, `${JSON.stringify({ at: now.toISOString(), result, key: topicKey, project })}\n`, { mode: 0o600 });
  fs.chmodSync(log, 0o600);
}

export function stats({ log = defaultLogPath(), since } = {}) {
  const from = since ? Date.parse(since) : -Infinity;
  if (Number.isNaN(from)) throw new Error("--since is not an ISO date");
  const counts = { hit: 0, miss: 0, stale: 0 };
  let text = "";
  try { text = fs.readFileSync(log, "utf8"); } catch { /* no log yet */ }
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    let e;
    try { e = JSON.parse(line); } catch { continue; }
    if (!RESULTS.includes(e?.result) || !(Date.parse(e.at) >= from)) continue;
    counts[e.result]++;
  }
  const total = counts.hit + counts.miss + counts.stale;
  return { total, ...counts, hitRate: total ? Math.round((counts.hit / total) * 1000) / 1000 : null };
}

function parseArgs(argv) {
  const pos = [], flags = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) {
      if (argv[i + 1] === undefined) throw new Error(`missing value for ${argv[i]}`);
      flags[argv[i].slice(2)] = argv[++i];
    } else pos.push(argv[i]);
  }
  return { pos, flags };
}

function main(argv) {
  const [cmd, ...rest] = argv;
  const { pos, flags } = parseArgs(rest);
  const repo = flags.repo ? path.resolve(flags.repo) : process.cwd();
  let result;
  if (cmd === "key") result = key(pos.join(" "), { repo });
  else if (cmd === "check") result = check({ commit: flags.commit, files: (flags.files ?? "").split(","), repo });
  else if (cmd === "parse") result = parse(flags.file ? fs.readFileSync(flags.file, "utf8") : fs.readFileSync(0, "utf8"));
  else if (cmd === "record") { record({ result: flags.result, topicKey: flags.key, project: flags.project, log: flags.log ?? defaultLogPath() }); result = { recorded: true }; }
  else if (cmd === "stats") result = stats({ log: flags.log ?? defaultLogPath(), since: flags.since });
  else throw new Error("usage: briefs.mjs key|check|parse|record|stats (see the header of this file)");
  process.stdout.write(`${JSON.stringify(result)}\n`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(path.resolve(process.argv[1]))) {
  try { main(process.argv.slice(2)); } catch (err) { process.stderr.write(`${err.message}\n`); process.exit(1); }
}
