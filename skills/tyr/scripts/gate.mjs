#!/usr/bin/env node
// Filtro previo (gate) de Tyr `nightly`: decide con pocas llamadas ligeras si hay alguna PR nueva o con head distinto.
// La caché `seen.json` solo evita trabajo: la fuente de verdad sigue siendo la firma de Tyr en la plataforma (classify.mjs).
// Uso:
//   node gate.mjs [--github-owner <org>] [--bb <bb-list.json>] [--urd <urd.json>] [--state <seen.json>] [--out <gate.json>] [--origin day|night] [--final]
//   node gate.mjs --commit --gate <gate.json> --plan <plan.json> [--results <results.json>] [--urd-out <urd-marks.json>] [--state <seen.json>] [--origin day|night] [--dry-run]
// With --urd (the output of Urd's list_assigned_prs), a GitHub PR that Urd already has reviewed at its current head skips its
// `gh pr view`, and Urd's reviewed SHA wins over seen.json. seen.json stays as the fallback when Urd is missing or does not know a PR.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { shaMatches } from "./classify.mjs";
import { assertReadOnly, isOwnPr, readSelfName } from "./nightly-github.mjs";

export const SEEN_VERSION = 1;
const SLUG = /^[A-Za-z0-9_.-]+$/;
const SEARCH_FIELDS = "url,repository,number";
const VIEW_FIELDS = "url,headRefOid,isDraft,state,author,body";

export const defaultStateDir = (env = process.env) =>
  path.join(env.XDG_STATE_HOME || path.join(os.homedir(), ".local", "state"), "nordic-pantheon", "tyr-nightly");

export const sourceOf = (url) => (/^https?:\/\/github\.com\//i.test(url) ? "github" : "bitbucket");

// ---------- Urd (review state, read from the file the model writes) ----------

const FULL_SHA = /^[0-9a-f]{40}$/i;
const GH_PR_URL = /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/pull\/(\d+)\/?$/i;
const urlKey = (url) => String(url).replace(/\/+$/, "").toLowerCase();

/** `{ owner, repo, number }` of a GitHub PR URL, or undefined. */
export function parseGithubPrUrl(url) {
  const m = GH_PR_URL.exec(String(url ?? ""));
  return m ? { owner: m[1], repo: m[2], number: Number(m[3]) } : undefined;
}

/**
 * Reads the output of Urd's `list_assigned_prs` (`{ prs: [{ url, head_sha, last_reviewed_sha }], truncated? }`) or
 * `{ ok: false, error }`. Returns `{ ok, error?, truncated, byUrl: Map(urlKey -> { headSha, lastReviewedSha }) }`.
 * Missing, unreadable or malformed: `ok: false`, and the gate works as without Urd. A truncated list still holds valid
 * entries for the PRs it lists: they are used, and the rest falls back to seen.json.
 */
export function readUrd(file) {
  const fail = (error) => ({ ok: false, error, truncated: false, byUrl: new Map() });
  let j;
  try { j = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { return fail(`could not read ${file}: ${e.code ?? e.message}`); }
  if (j?.ok === false) return fail(j.error ?? "source error");
  if (!Array.isArray(j?.prs)) return fail(`${file} does not have the expected format`);
  const byUrl = new Map();
  for (const p of j.prs) {
    if (!p?.url || !FULL_SHA.test(p.head_sha ?? "")) continue;
    const last = typeof p.last_reviewed_sha === "string" && FULL_SHA.test(p.last_reviewed_sha) ? p.last_reviewed_sha : "";
    byUrl.set(urlKey(p.url), { headSha: p.head_sha, lastReviewedSha: last });
  }
  return { ok: true, truncated: j.truncated === true || !!j.truncated_reason, truncatedReason: j.truncated_reason || undefined, byUrl };
}

// ---------- caché ----------

/** Lee la caché. Ausente, corrupta o de otra versión: caché vacía (el gate revisará de más, nunca de menos). */
export function readSeen(file) {
  try {
    const j = JSON.parse(fs.readFileSync(file, "utf8"));
    if (j?.version === SEEN_VERSION && j.prs && typeof j.prs === "object") return j;
  } catch { /* vacía */ }
  return { version: SEEN_VERSION, prs: {} };
}

/** Escritura atómica (archivo temporal + rename) con permisos 0600. */
export function writeSeen(file, seen) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(seen, null, 2)}\n`, { mode: 0o600 });
  fs.chmodSync(tmp, 0o600);
  fs.renameSync(tmp, file);
}

// ---------- GitHub (solo lectura, ligero) ----------

function gh(args, run) {
  assertReadOnly(args);
  const r = run("gh", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.error) return { ok: false, stdout: "", stderr: String(r.error.message) };
  return { ok: r.status === 0, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}
const parseJson = (res) => { try { return JSON.parse(res.stdout); } catch { return undefined; } };

/**
 * Recogida ligera de GitHub: las dos búsquedas y un `pr view` por PR (sin files, reviews ni comments).
 * Devuelve { source, ok, error?, prs: [{ url, platform, headSha, draft, unverified? }], errors }.
 * Una PR cuyo `pr view` falla entra como `unverified` (se revisa de más, no se oculta).
 */
export function collectGithubLight({ owner, run = spawnSync, runGit = spawnSync, urd } = {}) {
  const fail = (error) => ({ source: "github", ok: false, error, prs: [], errors: [] });
  if (!owner || !SLUG.test(owner)) return fail("falta o no es válido --github-owner");
  if (!gh(["auth", "status"], run).ok) return fail("gh sin sesión");
  const meRes = gh(["api", "user", "-q", ".login"], run);
  const me = meRes.stdout.trim();
  if (!meRes.ok || !me) return fail("no se pudo leer el usuario de gh");
  const selfName = readSelfName(runGit);

  const found = new Map();
  for (const flag of ["--review-requested=@me", "--reviewed-by=@me"]) {
    const res = gh(["search", "prs", flag, "--state=open", `--owner=${owner}`, "--limit", "100", "--json", SEARCH_FIELDS], run);
    const list = res.ok ? parseJson(res) : undefined;
    if (!Array.isArray(list)) return fail(`gh search prs falló${res.stderr ? `: ${res.stderr.trim().split("\n")[0]}` : ""}`);
    for (const item of list) if (item?.url) found.set(item.url, item);
  }

  const prs = [];
  const errors = [];
  for (const url of found.keys()) {
    // Urd already reviewed this head: no `gh pr view` (open and not own come from the searches; draft does not matter
    // for a PR that is not going to be reviewed).
    const u = urd?.byUrl?.get(urlKey(url));
    if (u?.lastReviewedSha && shaMatches(u.lastReviewedSha, u.headSha)) {
      prs.push({ url, platform: "github", headSha: u.headSha, draft: false, reviewedIn: "urd" });
      continue;
    }
    const res = gh(["pr", "view", url, "--json", VIEW_FIELDS], run);
    const v = res.ok ? parseJson(res) : undefined;
    if (!v) { errors.push({ url, error: "gh pr view falló" }); prs.push({ url, platform: "github", unverified: true }); continue; }
    if (v.state && v.state !== "OPEN") continue;
    if (isOwnPr(v, me, selfName)) continue;
    const entry = { url: v.url ?? url, platform: "github", headSha: v.headRefOid, draft: v.isDraft === true };
    if (u?.lastReviewedSha) entry.urdLastReviewed = u.lastReviewedSha;
    prs.push(entry);
  }
  return { source: "github", ok: true, me, prs, errors };
}

// ---------- Bitbucket (lista mínima que escribe el modelo) ----------

/** Lee `bb-list.json`: `[{url, updatedOn, draft, headSha?}]` o `{ok, error?, prs}`. Ausente o ilegible: fuente con error. */
export function readBbList(file) {
  let j;
  try { j = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) {
    return { source: "bitbucket", ok: false, error: `no se pudo leer ${file}: ${e.code ?? e.message}`, prs: [] };
  }
  if (!Array.isArray(j) && j?.ok === false) return { source: "bitbucket", ok: false, error: j.error ?? "fuente con error", prs: [] };
  if (!Array.isArray(j) && !Array.isArray(j?.prs)) return { source: "bitbucket", ok: false, error: `${file} no tiene el formato esperado`, prs: [] };
  const list = Array.isArray(j) ? j : j.prs;
  const prs = list.filter((e) => e?.url).map((e) => ({
    url: e.url, platform: "bitbucket", draft: e.draft === true,
    updatedOn: e.updatedOn ?? e.updated_on, headSha: e.headSha || undefined,
  }));
  return { source: "bitbucket", ok: true, prs, errors: [] };
}

// ---------- decisión (pura) ----------

/**
 * Compara las fuentes con la caché. Pura.
 * `final`: las de Bitbucket que seguirían en `needHead` pasan a `changed` con motivo `updated` (se revisa de más).
 */
export function evaluate({ seen, github, bitbucket, final = false }) {
  const prsSeen = seen?.prs ?? {};
  const changed = [], needHead = [], present = [], failedSources = [], sourcesOk = [], fullSources = [], errors = [];
  const reasons = {}, meta = {}, refresh = {};
  const mark = (url, reason) => { if (!(url in reasons)) { changed.push(url); reasons[url] = reason; } };

  for (const [source, env] of [["github", github], ["bitbucket", bitbucket]]) {
    if (!env) continue;
    for (const e of env.errors ?? []) errors.push(`${source}: ${e.url}: ${e.error}`);
    if (env.ok === false) {
      failedSources.push(source); fullSources.push(source); errors.push(`${source}: ${env.error ?? "fallo"}`);
      continue;
    }
    sourcesOk.push(source);
    for (const e of env.prs) {
      present.push(e.url);
      if (e.draft) continue;
      if (e.unverified) { mark(e.url, "unverified"); continue; }
      meta[e.url] = { headSha: e.headSha, updatedOn: e.updatedOn };
      if (source === "github" && e.reviewedIn === "urd") continue;
      // Urd's reviewed SHA wins over seen.json; seen.json decides only for PRs Urd does not know.
      if (source === "github" && e.urdLastReviewed) { if (!shaMatches(e.urdLastReviewed, e.headSha)) mark(e.url, "head-changed"); continue; }
      const s = prsSeen[e.url];
      if (!s) { mark(e.url, "new"); continue; }
      if (source === "github") { if (!shaMatches(s.headSha, e.headSha)) mark(e.url, "head-changed"); continue; }
      if (e.headSha) {
        if (!shaMatches(s.headSha, e.headSha)) mark(e.url, "head-changed");
        else if (e.updatedOn && e.updatedOn !== s.updatedOn) refresh[e.url] = { updatedOn: e.updatedOn };
        continue;
      }
      if (e.updatedOn && s.updatedOn === e.updatedOn) continue;
      if (final) mark(e.url, "updated"); else needHead.push(e.url);
    }
  }
  return {
    version: SEEN_VERSION, work: changed.length > 0 || fullSources.length > 0,
    changed, reasons, needHead, fullSources, failedSources, sourcesOk, present, meta, refresh, errors,
  };
}

/** Quita de la caché lo que ya no aparece en las fuentes que respondieron bien. Pura sobre una copia. */
export function prune(seen, gate) {
  const prs = { ...seen.prs };
  const present = new Set(gate.present ?? []);
  const pruned = [];
  for (const url of Object.keys(prs)) {
    if ((gate.sourcesOk ?? []).includes(sourceOf(url)) && !present.has(url)) { delete prs[url]; pruned.push(url); }
  }
  return { seen: { ...seen, prs }, pruned };
}

const applyRefresh = (seen, refresh = {}) => {
  const prs = { ...seen.prs };
  for (const [url, r] of Object.entries(refresh)) if (prs[url]) prs[url] = { ...prs[url], updatedOn: r.updatedOn };
  return { ...seen, prs };
};

/**
 * Regla general: solo se marca vista una PR cuyo resultado dependa únicamente del head.
 * - `skip-draft` y cualquier borrador NO se marcan: pasar de borrador a lista no cambia el head, así que
 *   una entrada con ese head ocultaría la PR hasta el siguiente push. Tampoco se toca una entrada previa
 *   si la PR pasa a borrador: esa entrada ya decía "revisada en este head", sigue siendo cierta al volver a la lista.
 * - `skip-reviewed` (Tyr ya revisó ese head, o revisión manual: classify la salta sea cual sea el head), `skip-ignored-only`
 *   (líneas revisables = 0 en ese head) y `skip-too-large-notified` dependen solo del head: se marcan.
 * - `todo` solo se marca con una entrada explícita en `results` con éxito confirmado: sin `error`, sin `errors` no vacío ni `ok: false` y, salvo en
 *   `dryRun`, con `published` no vacío (ids que devolvió la plataforma; el aviso too-large también) o `tooLargeNotified: true`.
 *   Ausencia de entrada = no se marca. En `dryRun` no se marca ninguna de `todo`: no se publicó nada y no hay nada que dar por visto.
 * Las aplazadas y las no confirmadas quedan sin marcar. `results`: [{ url, error?, errors?, ok?, published?, tooLargeNotified? }]. Pura.
 */
export function applyCommit({ seen, gate, plan, results = [], now = new Date(), dryRun = false }) {
  const byUrl = new Map();
  for (const r of results) if (r?.url) byUrl.set(r.url, r);
  const hasPublished = (r) => (Array.isArray(r.published) ? r.published.length > 0 : typeof r.published === "string" && r.published !== "") || r.tooLargeNotified === true;
  // Fallo: `error` (texto) o `errors` (lista de `tyr-result`; no vacía = fallo, aunque `published` traiga ids) o `ok: false`.
  const hasError = (r) => !!r.error || r.ok === false || (Array.isArray(r.errors) ? r.errors.length > 0 : !!r.errors);
  const confirmed = (c) => {
    if (dryRun) return false;
    const r = byUrl.get(c.url);
    return !!r && !hasError(r) && hasPublished(r);
  };
  const failed = (plan.todo ?? []).filter((c) => { const r = byUrl.get(c.url); return r && hasError(r); }).map((c) => c.url);
  const skippedOk = (plan.skipped ?? []).filter((c) => c.category !== "skip-draft" && c.draft !== true);
  const todoOk = (plan.todo ?? []).filter((c) => c.draft !== true && confirmed(c));
  const processed = [...skippedOk, ...todoOk];
  let next = applyRefresh(seen, gate.refresh);
  const prs = { ...next.prs };
  const marked = [];
  for (const c of processed) {
    // El head que midió el gate manda: es el mismo origen que usará la comparación de la siguiente pasada.
    const headSha = gate.meta?.[c.url]?.headSha ?? c.headSha;
    if (!c.url || !headSha) continue;
    const entry = { headSha, seenAt: now.toISOString() };
    const updatedOn = gate.meta?.[c.url]?.updatedOn;
    if (updatedOn) entry.updatedOn = updatedOn;
    prs[c.url] = entry;
    marked.push(c.url);
  }
  next = { ...next, version: SEEN_VERSION, prs };
  const { seen: pruned, pruned: removed } = prune(next, gate);
  const todoUnconfirmed = (plan.todo ?? []).filter((c) => !marked.includes(c.url)).map((c) => c.url);
  const kept = [...new Set([...(plan.deferred ?? []).map((c) => c.url), ...failed, ...todoUnconfirmed])];
  return { seen: pruned, marked, kept, pruned: removed, urdMarks: dryRun ? [] : urdMarksFor(marked, prs) };
}

/** The GitHub PRs to mark as reviewed in Urd: same rule as seen.json, only with a full head SHA (Urd validates 40 hex). */
export function urdMarksFor(urls, prs) {
  const out = [];
  for (const url of urls) {
    const id = parseGithubPrUrl(url);
    const headSha = prs[url]?.headSha;
    if (id && FULL_SHA.test(headSha ?? "")) out.push({ url, ...id, head_sha: headSha });
  }
  return out;
}

// ---------- E/S ----------

export function appendLog(file, entry) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  fs.appendFileSync(file, `${JSON.stringify(entry)}\n`, { mode: 0o600 });
}

/** Una pasada del gate: recoge, decide, aplica el refresco (y la poda si no habrá `--commit`), escribe `gate.json` y el log. */
export function runGate({ owner, bbFile, urdFile, statePath, outPath, origin = "manual", final = false, now = new Date(), run = spawnSync, runGit = spawnSync, logPath }) {
  const urd = urdFile ? readUrd(urdFile) : undefined;
  const github = owner ? collectGithubLight({ owner, run, runGit, urd: urd?.ok ? urd : undefined }) : undefined;
  const bitbucket = bbFile ? readBbList(bbFile) : undefined;
  let seen = readSeen(statePath);
  const gate = { ts: now.toISOString(), origin, ...evaluate({ seen, github, bitbucket, final }) };
  if (urd) {
    const reviewedInUrd = (github?.prs ?? []).filter((e) => e.reviewedIn === "urd").length;
    gate.urd = urd.ok
      ? { used: true, known: urd.byUrl.size, reviewedInUrd, ...(urd.truncated ? { truncated: urd.truncatedReason ?? true } : {}) }
      : { used: false, error: urd.error };
    if (!urd.ok) gate.errors.push(`urd: ${urd.error} (seen.json decides)`);
  }
  let next = applyRefresh(seen, gate.refresh);
  if (!gate.work) next = prune(next, gate).seen; // sin trabajo no habrá --commit: se poda aquí
  if (JSON.stringify(next) !== JSON.stringify(seen)) writeSeen(statePath, next);
  if (outPath) {
    fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
    fs.writeFileSync(outPath, `${JSON.stringify(gate, null, 2)}\n`);
  }
  appendLog(logPath ?? path.join(path.dirname(statePath), "gate-log.jsonl"), {
    ts: gate.ts, origin, phase: "gate", final, work: gate.work,
    present: gate.present.length, changed: gate.changed.length, needHead: gate.needHead.length,
    failedSources: gate.failedSources, urls: gate.changed, result: gate.work ? "work" : gate.needHead.length ? "needHead" : "empty",
    ...(gate.urd ? { urd: gate.urd.used ? gate.urd.reviewedInUrd : "unused" } : {}),
  });
  return gate;
}

export function runCommit({ gate, plan, results, statePath, urdOutPath, origin = "manual", now = new Date(), logPath, dryRun = false }) {
  const out = applyCommit({ seen: readSeen(statePath), gate, plan, results, now, dryRun });
  writeSeen(statePath, out.seen);
  if (urdOutPath) {
    fs.mkdirSync(path.dirname(path.resolve(urdOutPath)), { recursive: true });
    fs.writeFileSync(urdOutPath, `${JSON.stringify(out.urdMarks, null, 2)}\n`);
  }
  appendLog(logPath ?? path.join(path.dirname(statePath), "gate-log.jsonl"), {
    ts: now.toISOString(), origin, phase: "commit", dryRun,
    marked: out.marked.length, kept: out.kept.length, pruned: out.pruned.length, urdMarks: out.urdMarks.length, result: "committed",
  });
  return out;
}

const BOOL = new Set(["commit", "final", "dry-run"]);
function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) throw new Error(`argumento no válido: ${a}`);
    const k = a.slice(2);
    if (BOOL.has(k)) { args[k] = true; continue; }
    if (argv[i + 1] === undefined) throw new Error(`falta el valor de ${a}`);
    args[k] = argv[++i];
  }
  return args;
}

function main(argv) {
  const args = parseArgs(argv);
  const statePath = args.state ? path.resolve(args.state) : path.join(defaultStateDir(), "seen.json");
  const origin = args.origin ?? "manual";
  if (args.commit) {
    if (!args.gate || !args.plan) throw new Error("--commit necesita --gate y --plan");
    const gate = JSON.parse(fs.readFileSync(args.gate, "utf8"));
    const plan = JSON.parse(fs.readFileSync(args.plan, "utf8"));
    const results = args.results ? JSON.parse(fs.readFileSync(args.results, "utf8")) : [];
    const out = runCommit({ gate, plan, results: Array.isArray(results) ? results : results.results ?? [], statePath, urdOutPath: args["urd-out"], origin, dryRun: args["dry-run"] === true });
    process.stdout.write(`${JSON.stringify({ marked: out.marked.length, kept: out.kept.length, pruned: out.pruned.length, urdMarks: out.urdMarks.length, state: statePath })}\n`);
    return;
  }
  if (!args["github-owner"] && !args.bb) throw new Error("falta --github-owner o --bb");
  const gate = runGate({ owner: args["github-owner"], bbFile: args.bb, urdFile: args.urd, statePath, outPath: args.out, origin, final: args.final === true });
  if (!args.out) process.stdout.write(`${JSON.stringify(gate, null, 2)}\n`);
  process.stdout.write(`${JSON.stringify({ work: gate.work, changed: gate.changed.length, needHead: gate.needHead, failedSources: gate.failedSources, ...(gate.urd ? { urd: gate.urd } : {}) })}\n`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(path.resolve(process.argv[1]))) {
  try { main(process.argv.slice(2)); } catch (err) { process.stderr.write(`${err.message}\n`); process.exit(1); }
}
