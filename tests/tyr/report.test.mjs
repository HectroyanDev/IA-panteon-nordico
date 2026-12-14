// Tyr's `nightly` report (report.mjs) and run lock (lock.mjs). No network; temporary state dirs.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { esc, prLabel, attentionOf, replyFor, buildReport, buildGateEmpty, MAX_LOW_LISTED } from "../../skills/tyr/scripts/report.mjs";
import { acquire, release, DEFAULT_TTL_MIN } from "../../skills/tyr/scripts/lock.mjs";

const SCRIPTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../skills/tyr/scripts");
const tmpdir = () => fs.mkdtempSync(path.join(os.tmpdir(), "tyr-report-"));
const gh = (repo, n) => `https://github.com/Casfid/${repo}/pull/${n}`;
const bb = (repo, n) => `https://bitbucket.org/casfidIdasfest/${repo}/pull-requests/${n}`;
const entry = (url, over = {}) => ({ url, title: "fix: something", author: "ana", category: "review", headSha: "a".repeat(40), ...over });
const result = (url, over = {}) => ({
  url, platform: "github", headSha: "a".repeat(40), kind: "review", verdict: "approved",
  counts: { new: { alta: 0, media: 0, baja: 0 }, pending: { alta: 0, media: 0, baja: 0 }, fixed: 0, outdated: 0 },
  findings: [], pendingJustified: [], dismissed: [], published: ["1"], errors: [], ...over,
});
const DATE = "2026-12-14";

test("esc: PR text cannot format, link or mention", () => {
  const out = esc("*bold* _it_ [x](https://evil) <!channel> <@U123> @here `code`\nnext line");
  assert.doesNotMatch(out, /(^|[^\\])[*_`[\]]/);
  assert.doesNotMatch(out, /[<>]/);
  assert.ok(!out.includes("@here") && out.includes("@​here"));
  assert.ok(!out.includes("\n"));
});

test("prLabel: repo#n from the plan entry or the URL, GitHub and Bitbucket", () => {
  assert.equal(prLabel(gh("api", 7)), "api#7");
  assert.equal(prLabel(bb("panel", 9)), "panel#9");
  assert.equal(prLabel(gh("api", 7), { repo: "Casfid/api", number: 7 }), "api#7");
});

test("attentionOf: changes requested, author replies, size notices and errors need the human; a clean approval does not", () => {
  assert.equal(attentionOf(result("u")), null);
  assert.equal(attentionOf(result("u", { verdict: "changes_requested", counts: { new: { alta: 1, media: 2, baja: 4 }, pending: {} } })), "changes requested (1 HIGH, 2 MEDIUM)");
  assert.equal(attentionOf(result("u", { pendingJustified: [{ file: "a", line: 1 }] })), "1 author reply for you to decide");
  assert.equal(attentionOf(result("u", { kind: "too-large", verdict: "none" })), "too large: notice posted, no review");
  assert.equal(attentionOf(result("u", { errors: ["boom"] })), "error while publishing");
});

test("buildReport: the header leads with what needs the human and hides zero counts", () => {
  const plan = {
    todo: [entry(gh("api", 1)), entry(gh("api", 2), { category: "rereview" }), entry(gh("web", 3), { category: "too-large", changedLines: 2687 })],
    deferred: [entry(gh("api", 4))],
    skipped: [{ url: gh("x", 5), category: "skip-too-large-notified" }, { url: gh("x", 6), category: "skip-ignored-only" }],
  };
  const results = [
    result(gh("api", 1), { verdict: "changes_requested", counts: { new: { alta: 0, media: 1, baja: 0 }, pending: {} }, findings: [{ severity: "MEDIA", file: "a.php", line: 3, title: "t" }] }),
    result(gh("api", 2), { kind: "rereview" }),
    result(gh("web", 3), { kind: "too-large", verdict: "none" }),
  ];
  const r = buildReport({ plan, results, origin: "day", date: DATE });
  assert.equal(r.post, true);
  const lines = r.header.split("\n");
  assert.equal(lines[0], "**Tyr daytime · 2026-12-14**");
  assert.equal(lines[1], "**For you (2)**");
  assert.match(lines[2], /^• \[api#1\]\(https:\/\/github\.com\/Casfid\/api\/pull\/1\) · changes requested \(1 MEDIUM\)$/);
  assert.match(lines[3], /web#3.* · too large/);
  assert.equal(lines[4], "Reviewed 2 (1 review, 1 re-review) · 1 approved · 1 changes requested · 1 size notice · 1 deferred · 2 skipped");
  assert.match(r.header, /Deferred to the next pass: \[api#4\]/);
  assert.match(r.header, /Skipped: 1 with a previous size notice$/m);
  assert.match(r.header, /Only generated files or lockfiles, review by hand: \[x#6\]/);
  assert.doesNotMatch(r.header, /\b0 (drafts?|approved|deferred)/);
  assert.equal(r.replies.length, 3);
});

test("buildReport: a clean pass says nothing needs you; --when attention then sends nothing", () => {
  const plan = { todo: [entry(gh("api", 1))], deferred: [], skipped: [] };
  const results = [result(gh("api", 1))];
  assert.match(buildReport({ plan, results, date: DATE }).header, /^Nothing needs you\.$/m);
  const quiet = buildReport({ plan, results, when: "attention", date: DATE });
  assert.deepEqual([quiet.post, quiet.reason], [false, "no-attention"]);
  assert.equal(buildReport({ plan, results, when: "work", date: DATE }).post, true);
});

test("buildReport: nothing to review posts one line only with --when always, unless a source failed", () => {
  const plan = { todo: [], deferred: [], skipped: [{ url: gh("x", 1), category: "skip-reviewed" }] };
  const always = buildReport({ plan, date: DATE });
  assert.deepEqual([always.post, always.header], [true, "**Tyr nightly · 2026-12-14**: nothing to review (1 skipped)."]);
  assert.equal(buildReport({ plan, when: "work", date: DATE }).post, false);
  const failed = buildReport({ plan, when: "attention", sources: [{ source: "bitbucket", ok: false, error: "reauth" }], date: DATE });
  assert.equal(failed.post, true);
  assert.match(failed.header, /Source with error: Bitbucket: reauth/);
});

test("buildReport: dry-run label, own recreated PRs and an unfinished PR", () => {
  const plan = { todo: [entry(gh("api", 1))], deferred: [], skipped: [] };
  const r = buildReport({ plan, results: [], dryRun: true, date: DATE, sources: [{ source: "github", ok: true, ownRecreated: [{ url: gh("own", 2) }] }] });
  assert.match(r.header, /^\[dry-run\] \*\*Tyr nightly/);
  assert.match(r.header, /• \[api#1\].* · did not finish/);
  assert.match(r.header, /Own \(recreated from Bitbucket\): \[own#2\]/);
  assert.match(r.replies[0], /No result: the review did not finish/);
});

test("replyFor: HIGH and MEDIUM always listed, LOW collapsed above the limit, re-review counts, author replies and errors", () => {
  const lows = Array.from({ length: MAX_LOW_LISTED + 1 }, (_, i) => ({ severity: "BAJA", file: "b.js", line: i, title: `low ${i}` }));
  const r = result(gh("api", 1), {
    kind: "rereview", verdict: "changes_requested",
    counts: { new: { alta: 1, media: 0, baja: 4 }, pending: { alta: 0, media: 0, baja: 0 }, fixed: 2, outdated: 1 },
    findings: [...lows, { severity: "ALTA", file: "a.js", line: 9, title: "SQL *injection*" }],
    pendingJustified: [{ file: "c.js", line: 4 }], errors: ["403 on review"],
  });
  const text = replyFor(entry(gh("api", 1), { category: "rereview", title: "fix(<b>): x" }), r);
  const lines = text.split("\n");
  assert.match(lines[0], /^\[api#1\]\(https:\/\/github\.com\/Casfid\/api\/pull\/1\) · fix\(‹b›\): x$/);
  assert.equal(lines[1], `Author: ana · Re-review · SHA ${"a".repeat(7)}`);
  assert.equal(lines[2], "Verdict applied: Changes requested");
  assert.equal(lines[3], "Flagged: 🔴 1 · 🟡 0 · 🔵 4 · ✅ 2 resolved · ⏳ 0 still open · 🗑️ 1 outdated");
  assert.equal(lines[4], "• 🔴 HIGH · a.js:9 · SQL \\*injection\\*");
  assert.equal(lines[5], `• 🔵 ${MAX_LOW_LISTED + 1} LOW: see the PR`);
  assert.match(text, /For you to decide: c\.js:4/);
  assert.match(text, /Error while publishing: 403 on review/);
});

test("replyFor: size notice shows files, lines and both limits", () => {
  const text = replyFor(entry(gh("web", 3), { category: "too-large", changedFiles: 103, changedLines: 2687 }), result(gh("web", 3), { kind: "too-large", verdict: "none" }));
  assert.match(text, /Size notice/);
  assert.match(text, /Verdict: none \(103 files, 2,687 lines; limits 30 files and 5,000 lines; size notice posted\)/);
  const one = replyFor(entry(gh("web", 4), { category: "too-large", changedFiles: 1, changedLines: 8000 }), result(gh("web", 4), { kind: "too-large", verdict: "none", published: [] }));
  assert.match(one, /\(1 file, 8,000 lines; limits 30 files and 5,000 lines; size notice not posted\)/);
});

test("buildGateEmpty: counts the unchanged PRs; quiet unless always or a source failed", () => {
  const gate = { present: ["a", "b", "c"], failedSources: [] };
  assert.deepEqual(buildGateEmpty({ gate, date: DATE }), { post: true, reason: "gate-empty", header: "**Tyr nightly · 2026-12-14**: nothing to review (3 unchanged).", replies: [] });
  assert.equal(buildGateEmpty({ gate, when: "work", origin: "day", date: DATE }).post, false);
  const failed = buildGateEmpty({ gate: { ...gate, failedSources: ["github"] }, when: "work", date: DATE });
  assert.equal(failed.post, true);
  assert.match(failed.header, /Source with error: GitHub/);
});

test("report CLI: writes the report and rejects a bad --when", () => {
  const d = tmpdir();
  fs.writeFileSync(path.join(d, "plan.json"), JSON.stringify({ todo: [entry(gh("api", 1))], deferred: [], skipped: [] }));
  fs.writeFileSync(path.join(d, "results.json"), JSON.stringify([result(gh("api", 1))]));
  const run = (...a) => spawnSync(process.execPath, [path.join(SCRIPTS, "report.mjs"), ...a], { encoding: "utf8" });
  const ok = run("--plan", path.join(d, "plan.json"), "--results", path.join(d, "results.json"), "--origin", "day", "--date", DATE, "--out", path.join(d, "r.json"));
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(JSON.parse(fs.readFileSync(path.join(d, "r.json"), "utf8")).replies.length, 1);
  const bad = run("--plan", path.join(d, "plan.json"), "--when", "sometimes");
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /--when/);
});

test("lock: one holder at a time; release needs the token; a stale lock is reclaimed", () => {
  const stateDir = tmpdir();
  const now = new Date("2026-12-14T08:00:00Z");
  const a = acquire({ stateDir, origin: "day", now });
  assert.equal(a.acquired, true);
  assert.equal((fs.statSync(path.join(stateDir, "run.lock")).mode & 0o777).toString(8), "600");
  const b = acquire({ stateDir, origin: "night", now: new Date(now.getTime() + 60_000) });
  assert.deepEqual(b, { acquired: false, by: { origin: "day", at: now.toISOString() }, ageMin: 1 });
  assert.deepEqual(release({ stateDir, token: "wrong" }), { released: false, reason: "not-owner" });
  assert.deepEqual(release({ stateDir, token: a.token }), { released: true });
  assert.deepEqual(release({ stateDir, token: a.token }), { released: false, reason: "no-lock" });
  const c = acquire({ stateDir, origin: "day", now });
  const late = acquire({ stateDir, origin: "night", now: new Date(now.getTime() + (DEFAULT_TTL_MIN + 1) * 60_000) });
  assert.equal(late.acquired, true);
  assert.notEqual(late.token, c.token);
});

test("lock CLI: two passes started together, only one gets the lock", () => {
  const stateDir = tmpdir();
  const run = (origin) => spawnSync(process.execPath, [path.join(SCRIPTS, "lock.mjs"), "acquire", "--origin", origin, "--state-dir", stateDir], { encoding: "utf8" });
  const results = [run("day"), run("night")].map((r) => JSON.parse(r.stdout));
  assert.deepEqual(results.map((r) => r.acquired), [true, false]);
  assert.equal(results[1].by.origin, "day");
});
