#!/usr/bin/env node
// Builds Tyr's `nightly` Slack report from the run's data, so the model only sends it. Pure: no network.
// Usage:
//   node report.mjs --plan plan.json --results results.json [--in gh.json] [--in bb.json] [--origin day|night]
//                   [--when always|work|attention] [--dry-run] [--date YYYY-MM-DD] [--out report.json]
//   node report.mjs --gate gate.json [--origin day|night] [--when ...] [--date ...]      (the gate found no work)
// `results.json` is the list of `tyr-result` blocks of the run, as they came. Output:
//   { post, reason, header, replies: [text] }   post false: send nothing (see --when)
// --when: always (also a one-line message when there is nothing to review), work (only when something was
// reviewed or noticed), attention (only when something needs the human: changes requested, author replies
// to decide, size notices or errors).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MAX_FILES, MAX_LINES } from "./classify.mjs";

export const WHEN = ["always", "work", "attention"];
export const MAX_LOW_LISTED = 3;
const SEV = { ALTA: "HIGH", HIGH: "HIGH", MEDIA: "MEDIUM", MEDIUM: "MEDIUM", BAJA: "LOW", LOW: "LOW" };
const DOT = { HIGH: "🔴", MEDIUM: "🟡", LOW: "🔵" };
const ORDER = { HIGH: 0, MEDIUM: 1, LOW: 2 };

/**
 * Untrusted text (titles, authors, paths, errors) as inert Slack markdown: no formatting, links or mentions.
 * The markdown characters that format or link (`\ ` * _ ~ [ ]`) are backslash-escaped, `<`/`>` become look-alike angle brackets and every `@` gets a
 * zero-width space after it, so `<!channel>`, `@here` or `<@U123>` never notify.
 */
export function esc(text) {
  return String(text ?? "")
    .replace(/[\r\n]+/g, " ")
    .replace(/[\\`*_~[\]]/g, (c) => `\\${c}`)
    .replace(/</g, "‹").replace(/>/g, "›")
    .replace(/@/g, "@​")
    .trim();
}

const safeUrl = (url) => (/^https:\/\/(github\.com|bitbucket\.org)\/[^\s()<>]+$/i.test(String(url ?? "")) ? url : null);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const short = (sha) => String(sha ?? "").slice(0, 7);

/** `repo#n`, from the plan entry or the URL. */
export function prLabel(url, entry = {}) {
  const gh = /github\.com\/[^/]+\/([^/]+)\/pull\/(\d+)/i.exec(url ?? "");
  const bb = /bitbucket\.org\/[^/]+\/([^/]+)\/pull-requests\/(\d+)/i.exec(url ?? "");
  const repo = (entry.repo ? String(entry.repo).split("/").pop() : null) ?? (gh ?? bb)?.[1] ?? "PR";
  const number = entry.number ?? (gh ?? bb)?.[2] ?? "?";
  return `${repo}#${number}`;
}

export function link(url, entry) {
  const label = esc(prLabel(url, entry));
  const u = safeUrl(url);
  return u ? `[${label}](${u})` : label;
}

const sevOf = (f) => SEV[String(f?.severity ?? "").toUpperCase()] ?? "LOW";
const countsOf = (r) => {
  const n = r?.counts?.new ?? {}, p = r?.counts?.pending ?? {};
  const get = (o, ...keys) => keys.reduce((s, k) => s + (Number(o?.[k]) || 0), 0);
  return {
    HIGH: get(n, "alta", "high") + get(p, "alta", "high"),
    MEDIUM: get(n, "media", "medium") + get(p, "media", "medium"),
    LOW: get(n, "baja", "low") + get(p, "baja", "low"),
    fixed: Number(r?.counts?.fixed) || 0, outdated: Number(r?.counts?.outdated) || 0,
    pending: get(p, "alta", "high", "media", "medium", "baja", "low"),
  };
};
const hasErrors = (r) => !!r?.error || (Array.isArray(r?.errors) ? r.errors.length > 0 : !!r?.errors);
const VERDICT = { approved: "Approved", changes_requested: "Changes requested", commented: "Comment (own PR)", none: "None" };

/** What a PR asks of the human, or null. Pure. */
export function attentionOf(r) {
  if (!r) return null;
  if (hasErrors(r)) return "error while publishing";
  if (r.kind === "too-large") return "too large: notice posted, no review";
  const c = countsOf(r);
  const parts = [];
  if (r.verdict === "changes_requested") {
    const sev = [c.HIGH && plural(c.HIGH, "HIGH", "HIGH"), c.MEDIUM && plural(c.MEDIUM, "MEDIUM", "MEDIUM")].filter(Boolean).join(", ");
    parts.push(`changes requested${sev ? ` (${sev})` : ""}`);
  }
  const just = Array.isArray(r.pendingJustified) ? r.pendingJustified.length : 0;
  if (just) parts.push(`${plural(just, "author reply", "author replies")} for you to decide`);
  return parts.length ? parts.join(" · ") : null;
}

function findingLines(r) {
  const fs_ = (Array.isArray(r.findings) ? r.findings : []).map((f) => ({ ...f, sev: sevOf(f) }))
    .sort((a, b) => ORDER[a.sev] - ORDER[b.sev]);
  const line = (f) => `• ${DOT[f.sev]} ${f.sev} · ${esc(`${f.file ?? "?"}:${f.line ?? "?"}`)} · ${esc(f.title)}${f.pending ? " (still open)" : ""}`;
  const out = fs_.filter((f) => f.sev !== "LOW").map(line);
  const low = fs_.filter((f) => f.sev === "LOW");
  if (low.length <= MAX_LOW_LISTED) out.push(...low.map(line));
  else out.push(`• ${DOT.LOW} ${low.length} LOW: see the PR`);
  return out;
}

/** The thread reply of one PR of `todo`. Pure. */
export function replyFor(entry, r) {
  const kind = r?.kind ?? (entry.category === "too-large" ? "too-large" : entry.category === "rereview" ? "rereview" : "review");
  const lines = [`${link(entry.url, entry)}${entry.title ? ` · ${esc(entry.title)}` : ""}`];
  const kindLabel = { review: "Review", rereview: "Re-review", "too-large": "Size notice" }[kind] ?? "Review";
  lines.push([entry.author ? `Author: ${esc(entry.author)}` : null, kindLabel, (r?.headSha ?? entry.headSha) ? `SHA ${esc(short(r?.headSha ?? entry.headSha))}` : null].filter(Boolean).join(" · "));
  if (!r) { lines.push("No result: the review did not finish. It stays for the next pass."); return lines.join("\n"); }
  if (kind === "too-large") {
    const size = [Number.isFinite(entry.changedFiles) ? plural(entry.changedFiles, "file", "files") : null,
      Number.isFinite(entry.changedLines) ? `${Number(entry.changedLines).toLocaleString("en-US")} lines` : null].filter(Boolean).join(", ");
    lines.push(`Verdict: none (${size ? `${size}; ` : ""}limits ${MAX_FILES} files and ${MAX_LINES.toLocaleString("en-US")} lines; size notice ${r.published?.length ? "posted" : "not posted"})`);
  } else {
    lines.push(`Verdict applied: ${VERDICT[r.verdict] ?? esc(r.verdict ?? "none")}`);
    const c = countsOf(r);
    const re = kind === "rereview" ? ` · ✅ ${c.fixed} resolved · ⏳ ${c.pending} still open · 🗑️ ${c.outdated} outdated` : "";
    lines.push(`Flagged: 🔴 ${c.HIGH} · 🟡 ${c.MEDIUM} · 🔵 ${c.LOW}${re}`);
    const f = findingLines(r);
    lines.push(...(f.length ? f : ["No findings."]));
  }
  for (const j of Array.isArray(r.pendingJustified) ? r.pendingJustified : []) {
    const where = typeof j === "string" ? j : `${j.file ?? "?"}:${j.line ?? "?"}`;
    lines.push(`For you to decide: ${esc(where)} (the author replies that they will not change it)`);
  }
  const errs = Array.isArray(r.errors) ? r.errors : r.errors ? [r.errors] : [];
  if (r.error) errs.push(r.error);
  for (const e of errs) lines.push(`Error while publishing: ${esc(typeof e === "string" ? e : JSON.stringify(e))}`);
  return lines.join("\n");
}

const title = (origin, date, dryRun) => `${dryRun ? "[dry-run] " : ""}**Tyr ${origin === "day" ? "daytime" : "nightly"} · ${date}**`;

/**
 * The whole report. `sources`: the collection envelopes (`gh.json`, `bb.json`) for failed sources and own recreated PRs.
 * Pure.
 */
export function buildReport({ plan, results = [], sources = [], origin = "night", when = "always", dryRun = false, date }) {
  if (!WHEN.includes(when)) throw new Error(`--when must be one of ${WHEN.join(", ")}`);
  const byUrl = new Map(results.filter((r) => r?.url).map((r) => [r.url, r]));
  const todo = plan.todo ?? [], deferred = plan.deferred ?? [], skipped = plan.skipped ?? [];
  const failed = sources.filter((s) => s?.ok === false);
  const failLine = failed.length ? `Source with error: ${failed.map((s) => `${s.source === "bitbucket" ? "Bitbucket" : "GitHub"}: ${esc(s.error ?? "error")}`).join(" · ")}` : null;

  if (!todo.length) {
    const post = when === "always" || (when === "work" && failed.length > 0) || (when === "attention" && failed.length > 0);
    const header = [`${title(origin, date, dryRun)}: nothing to review (${skipped.length} skipped).`, failLine].filter(Boolean).join("\n");
    return { post, reason: post ? "empty" : "empty-quiet", header, replies: [] };
  }

  const attention = todo.map((e) => ({ e, a: attentionOf(byUrl.get(e.url)) ?? (byUrl.has(e.url) ? null : "did not finish") })).filter((x) => x.a);
  const done = todo.filter((e) => byUrl.has(e.url));
  const reviews = done.filter((e) => (byUrl.get(e.url).kind ?? e.category) === "review").length;
  const rereviews = done.filter((e) => (byUrl.get(e.url).kind ?? e.category) === "rereview").length;
  const notices = done.filter((e) => (byUrl.get(e.url).kind ?? e.category) === "too-large").length;
  const verdicts = (v) => done.filter((e) => byUrl.get(e.url).verdict === v).length;

  const lines = [title(origin, date, dryRun)];
  if (attention.length) {
    lines.push(`**For you (${attention.length})**`);
    for (const { e, a } of attention) lines.push(`• ${link(e.url, e)} · ${a}`);
  } else lines.push("Nothing needs you.");
  const summary = [`Reviewed ${reviews + rereviews}${reviews && rereviews ? ` (${plural(reviews, "review", "reviews")}, ${plural(rereviews, "re-review", "re-reviews")})` : rereviews ? " (re-reviews)" : ""}`];
  for (const [n, label] of [[verdicts("approved"), "approved"], [verdicts("changes_requested"), "changes requested"], [notices, plural(notices, "size notice", "size notices").replace(/^\d+ /, "")], [deferred.length, "deferred"], [skipped.length, "skipped"]]) {
    if (n) summary.push(`${n} ${label}`);
  }
  lines.push(summary.join(" · "));
  if (deferred.length) lines.push(`Deferred to the next pass: ${deferred.map((e) => link(e.url, e)).join(", ")}`);
  const byCat = (c) => skipped.filter((s) => s.category === c);
  const skipParts = [[byCat("skip-draft").length, "draft", "drafts"], [byCat("skip-reviewed").length, "already reviewed at their head", "already reviewed at their head"],
    [byCat("skip-too-large-notified").length, "with a previous size notice", "with a previous size notice"]]
    .filter(([n]) => n).map(([n, one, many]) => plural(n, one, many));
  if (skipParts.length) lines.push(`Skipped: ${skipParts.join(", ")}`);
  const ignored = byCat("skip-ignored-only");
  if (ignored.length) lines.push(`Only generated files or lockfiles, review by hand: ${ignored.map((e) => link(e.url, e)).join(", ")}`);
  const own = sources.flatMap((s) => (Array.isArray(s?.ownRecreated) ? s.ownRecreated : []));
  if (own.length) lines.push(`Own (recreated from Bitbucket): ${own.map((o) => link(o.url ?? o, typeof o === "object" ? o : {})).join(", ")}`);
  if (failLine) lines.push(failLine);

  const post = when !== "attention" || attention.length > 0 || failed.length > 0;
  return { post, reason: post ? "work" : "no-attention", header: lines.join("\n"), replies: todo.map((e) => replyFor(e, byUrl.get(e.url))) };
}

/** The one-line message when the gate found no work. Pure. */
export function buildGateEmpty({ gate, origin = "night", when = "always", dryRun = false, date }) {
  const failed = gate?.failedSources ?? [];
  const n = (gate?.present ?? []).length;
  const header = [`${title(origin, date, dryRun)}: nothing to review (${n} unchanged).`,
    failed.length ? `Source with error: ${failed.map((s) => (s === "bitbucket" ? "Bitbucket" : "GitHub")).join(", ")}` : null].filter(Boolean).join("\n");
  const post = when === "always" || failed.length > 0;
  return { post, reason: post ? "gate-empty" : "gate-empty-quiet", header, replies: [] };
}

function main(argv) {
  const ins = [], args = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--dry-run") { args["dry-run"] = true; continue; }
    if (!a.startsWith("--") || argv[i + 1] === undefined) throw new Error(`invalid argument: ${a}`);
    if (a === "--in") ins.push(argv[++i]); else args[a.slice(2)] = argv[++i];
  }
  const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
  const opts = { origin: args.origin === "day" ? "day" : "night", when: args.when ?? "always", dryRun: args["dry-run"] === true, date: args.date ?? new Date().toISOString().slice(0, 10) };
  let out;
  if (args.plan) {
    const results = args.results ? read(args.results) : [];
    out = buildReport({ plan: read(args.plan), results: Array.isArray(results) ? results : results.results ?? [], sources: ins.map(read), ...opts });
  } else if (args.gate) out = buildGateEmpty({ gate: read(args.gate), ...opts });
  else throw new Error("usage: report.mjs --plan plan.json --results results.json [...] | --gate gate.json");
  const text = `${JSON.stringify(out, null, 2)}\n`;
  if (args.out) fs.writeFileSync(args.out, text); else process.stdout.write(text);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(path.resolve(process.argv[1]))) {
  try { main(process.argv.slice(2)); } catch (err) { process.stderr.write(`${err.message}\n`); process.exit(1); }
}
