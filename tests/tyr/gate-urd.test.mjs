// The Tyr gate with Urd's review state (`--urd`, `--urd-out`). Fake `gh`, temporary files, no network.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { evaluate, collectGithubLight, readUrd, runGate, runCommit, urdMarksFor, parseGithubPrUrl, writeSeen } from "../../skills/tyr/scripts/gate.mjs";

const sha = (c) => c.repeat(40);
const ghUrl = (n) => `https://github.com/Casfid/r/pull/${n}`;
const bbUrl = (n) => `https://bitbucket.org/casfidIdasfest/r/pull-requests/${n}`;
const NOW = new Date("2026-12-14T10:00:00Z");
const tmpdir = () => fs.mkdtempSync(path.join(os.tmpdir(), "tyr-gate-urd-"));
const seenOf = (prs) => ({ version: 1, prs });

function fakeGh({ views, search }) {
  const calls = [];
  const run = (cmd, args) => {
    calls.push(args.join(" "));
    const j = args.join(" ");
    if (j.startsWith("auth status")) return { status: 0, stdout: "ok" };
    if (j.startsWith("api user")) return { status: 0, stdout: "hector\n" };
    if (j.startsWith("search prs")) return { status: 0, stdout: JSON.stringify(search.map((n) => ({ url: ghUrl(n), number: n, repository: { nameWithOwner: "Casfid/r" } }))) };
    if (args[0] === "pr" && args[1] === "view") {
      const n = Number(/pull\/(\d+)/.exec(args[2])[1]);
      return views[n] ? { status: 0, stdout: JSON.stringify(views[n]) } : { status: 1, stdout: "", stderr: "boom" };
    }
    throw new Error(`unexpected call ${j}`);
  };
  const viewed = () => calls.filter((c) => c.startsWith("pr view")).map((c) => Number(/pull\/(\d+)/.exec(c)[1]));
  return { run, calls, viewed };
}
const v = (n, head, over = {}) => ({ url: ghUrl(n), headRefOid: head, isDraft: false, state: "OPEN", author: { login: "ana" }, body: "", ...over });
const git = () => ({ status: 0, stdout: "Héctor G\n" });
const urdPr = (n, head, last = "") => ({ owner: "Casfid", repo: "r", number: n, url: ghUrl(n), head_sha: head, last_reviewed_sha: last, reasons: ["review_requested"] });
const writeJson = (dir, name, value) => { const f = path.join(dir, name); fs.writeFileSync(f, JSON.stringify(value)); return f; };
const urdOf = (prs, extra = {}) => { const d = tmpdir(); return readUrd(writeJson(d, "urd.json", { prs, total: prs.length, truncated: false, truncated_reason: "", ...extra })); };

test("parseGithubPrUrl: owner, repo and number of a GitHub PR URL; anything else is undefined", () => {
  assert.deepEqual(parseGithubPrUrl(ghUrl(7)), { owner: "Casfid", repo: "r", number: 7 });
  assert.deepEqual(parseGithubPrUrl(`${ghUrl(7)}/`), { owner: "Casfid", repo: "r", number: 7 });
  assert.equal(parseGithubPrUrl(bbUrl(7)), undefined);
  assert.equal(parseGithubPrUrl("https://github.com/Casfid/r/issues/7"), undefined);
});

test("readUrd: reads list_assigned_prs, keeps only entries with a full head SHA, and reports errors", () => {
  const u = urdOf([urdPr(1, sha("a"), sha("a")), urdPr(2, sha("b")), { ...urdPr(3, "abc1234"), last_reviewed_sha: "abc1234" }]);
  assert.equal(u.ok, true);
  assert.deepEqual([...u.byUrl.keys()], [ghUrl(1).toLowerCase(), ghUrl(2).toLowerCase()]);
  assert.deepEqual(u.byUrl.get(ghUrl(2).toLowerCase()), { headSha: sha("b"), lastReviewedSha: "" });
  const d = tmpdir();
  assert.equal(readUrd(writeJson(d, "fail.json", { ok: false, error: "MCP not connected" })).error, "MCP not connected");
  assert.match(readUrd(writeJson(d, "bad.json", [1, 2])).error, /expected format/);
  assert.match(readUrd(path.join(d, "missing.json")).error, /could not read/);
});

test("readUrd: a truncated list is still used for the PRs it lists", () => {
  const u = urdOf([urdPr(1, sha("a"), sha("a"))], { truncated: true, truncated_reason: "search_limit" });
  assert.deepEqual([u.ok, u.truncated, u.truncatedReason, u.byUrl.size], [true, true, "search_limit", 1]);
});

test("collectGithubLight with Urd: a PR reviewed at its head skips gh pr view; the others are viewed as before", () => {
  const urd = urdOf([urdPr(1, sha("a"), sha("a")), urdPr(2, sha("c"), sha("b"))]);
  const { run, viewed } = fakeGh({ search: [1, 2, 3], views: { 2: v(2, sha("c")), 3: v(3, sha("d")) } });
  const env = collectGithubLight({ owner: "Casfid", run, runGit: git, urd });
  assert.deepEqual(viewed(), [2, 3]);
  const byUrl = Object.fromEntries(env.prs.map((p) => [p.url, p]));
  assert.deepEqual(byUrl[ghUrl(1)], { url: ghUrl(1), platform: "github", headSha: sha("a"), draft: false, reviewedIn: "urd" });
  assert.equal(byUrl[ghUrl(2)].urdLastReviewed, sha("b"));
  assert.equal(byUrl[ghUrl(3)].urdLastReviewed, undefined);
});

test("collectGithubLight with Urd: a PR only Urd knows (assignee, team-free search) is not added", () => {
  const urd = urdOf([urdPr(9, sha("9"))]);
  const { run } = fakeGh({ search: [1], views: { 1: v(1, sha("1")) } });
  const env = collectGithubLight({ owner: "Casfid", run, runGit: git, urd });
  assert.deepEqual(env.prs.map((p) => p.url), [ghUrl(1)]);
});

test("evaluate: Urd's reviewed SHA wins over seen.json; seen.json decides for PRs Urd does not know", () => {
  const github = {
    source: "github", ok: true, errors: [], prs: [
      { url: ghUrl(1), platform: "github", headSha: sha("a"), draft: false, reviewedIn: "urd" },
      { url: ghUrl(2), platform: "github", headSha: sha("c"), draft: false, urdLastReviewed: sha("b") },
      { url: ghUrl(3), platform: "github", headSha: sha("d"), draft: false, urdLastReviewed: sha("d") },
      { url: ghUrl(4), platform: "github", headSha: sha("e"), draft: false },
      { url: ghUrl(5), platform: "github", headSha: sha("f"), draft: false },
    ],
  };
  const seen = seenOf({ [ghUrl(2)]: { headSha: sha("c") }, [ghUrl(4)]: { headSha: sha("e") } });
  const g = evaluate({ seen, github });
  assert.deepEqual(g.changed, [ghUrl(2), ghUrl(5)]);
  assert.deepEqual([g.reasons[ghUrl(2)], g.reasons[ghUrl(5)]], ["head-changed", "new"]);
  assert.equal(g.present.length, 5);
  assert.equal(g.meta[ghUrl(1)].headSha, sha("a"));
});

test("runGate: when Urd fails the gate notes it and decides with seen.json, as without Urd", () => {
  const d = tmpdir();
  const statePath = path.join(d, "state", "seen.json");
  writeSeen(statePath, seenOf({ [ghUrl(1)]: { headSha: sha("1") } }));
  const urdFile = writeJson(d, "urd.json", { ok: false, error: "MCP not connected" });
  const { run, viewed } = fakeGh({ search: [1, 2], views: { 1: v(1, sha("1")), 2: v(2, sha("2")) } });
  const g = runGate({ owner: "Casfid", urdFile, statePath, origin: "day", now: NOW, run, runGit: git });
  assert.deepEqual(viewed(), [1, 2]);
  assert.deepEqual(g.changed, [ghUrl(2)]);
  assert.deepEqual(g.urd, { used: false, error: "MCP not connected" });
  assert.ok(g.errors.some((e) => e.startsWith("urd: MCP not connected")));
  const log = fs.readFileSync(path.join(d, "state", "gate-log.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  assert.equal(log[0].urd, "unused");
});

test("runGate + runCommit: Urd saves views, and --urd-out lists the GitHub PRs to mark with full SHAs", () => {
  const d = tmpdir();
  const statePath = path.join(d, "state", "seen.json");
  const urdFile = writeJson(d, "urd.json", { prs: [urdPr(1, sha("1"), sha("1")), urdPr(2, sha("2"))], truncated: false });
  const bb = writeJson(d, "bb.json", [{ url: bbUrl(1), updatedOn: "T1", draft: false, headSha: sha("e") }]);
  const { run, viewed } = fakeGh({ search: [1, 2], views: { 2: v(2, sha("2")) } });
  const g = runGate({ owner: "Casfid", bbFile: bb, urdFile, statePath, origin: "night", now: NOW, run, runGit: git });
  assert.deepEqual(viewed(), [2]);
  assert.deepEqual(g.changed, [ghUrl(2), bbUrl(1)]);
  assert.deepEqual(g.urd, { used: true, known: 2, reviewedInUrd: 1 });

  const plan = { todo: g.changed.map((url) => ({ url, headSha: g.meta[url].headSha })), deferred: [], skipped: [] };
  const results = plan.todo.map((c) => ({ url: c.url, published: ["id"] }));
  const urdOut = path.join(d, "urd-marks.json");
  const out = runCommit({ gate: g, plan, results, statePath, urdOutPath: urdOut, origin: "night", now: NOW });
  const marks = JSON.parse(fs.readFileSync(urdOut, "utf8"));
  assert.deepEqual(marks, [{ url: ghUrl(2), owner: "Casfid", repo: "r", number: 2, head_sha: sha("2") }]);
  assert.equal(out.urdMarks.length, 1);
  const log = fs.readFileSync(path.join(d, "state", "gate-log.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  assert.deepEqual([log[0].urd, log[1].urdMarks], [1, 1]);
});

test("runCommit --dry-run: no marks for Urd", () => {
  const d = tmpdir();
  const statePath = path.join(d, "state", "seen.json");
  const gate = { present: [ghUrl(1)], sourcesOk: ["github"], meta: { [ghUrl(1)]: { headSha: sha("1") } } };
  const plan = { todo: [], deferred: [], skipped: [{ url: ghUrl(1), category: "skip-reviewed", headSha: sha("1") }] };
  const urdOut = path.join(d, "urd-marks.json");
  const out = runCommit({ gate, plan, results: [], statePath, urdOutPath: urdOut, now: NOW, dryRun: true });
  assert.deepEqual(out.marked, [ghUrl(1)]);
  assert.deepEqual(JSON.parse(fs.readFileSync(urdOut, "utf8")), []);
});

test("urdMarksFor: only GitHub PRs with a full head SHA", () => {
  const prs = { [ghUrl(1)]: { headSha: sha("1") }, [ghUrl(2)]: { headSha: "abc1234" }, [bbUrl(1)]: { headSha: sha("e") } };
  assert.deepEqual(urdMarksFor([ghUrl(1), ghUrl(2), bbUrl(1), ghUrl(3)], prs).map((m) => m.number), [1]);
});
