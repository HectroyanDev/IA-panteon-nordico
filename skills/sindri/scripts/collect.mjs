#!/usr/bin/env node
// Recoge con `gh` (solo lectura) lo que una ronda de revisión de Sindri necesita de una PR propia de GitHub y lo escribe como JSON.
// Uso: node collect.mjs <url PR | número> [--repo <owner/repo>]
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PR_FIELDS = "number,title,body,headRefName,baseRefName,headRefOid,author,url,state,isDraft,mergeable,mergeStateStatus,reviewDecision,statusCheckRollup,reviews,commits";
const RED_CONCLUSIONS = new Set(["FAILURE", "TIMED_OUT", "STARTUP_FAILURE", "ACTION_REQUIRED"]);
const RED_STATES = new Set(["FAILURE", "ERROR"]);
const LOG_LINES = 40;
const THREADS_QUERY = "query($owner:String!,$repo:String!,$n:Int!,$after:String){repository(owner:$owner,name:$repo){pullRequest(number:$n){reviewThreads(first:100,after:$after){pageInfo{hasNextPage endCursor} nodes{id isResolved isOutdated path line originalLine comments(first:50){nodes{id databaseId url body createdAt author{login}}}}}}}}";

/** Solo lectura: cualquier otra forma lanza antes de ejecutar nada. */
export function assertReadOnly(args) {
  const [a, b] = args;
  const flat = args.join(" ");
  if (args.some((x) => /^(-H|--header|-X|--method|--input)/.test(x))) throw new Error(`gh con cabecera, método o entrada no permitido: ${flat}`);
  if (a === "pr" && b === "view") return;
  if (a === "run" && b === "view") return;
  if (a === "api") {
    if (b === "graphql") {
      const q = args.find((x) => x.startsWith("query="));
      if (!q || /mutation/i.test(q)) throw new Error(`gh api graphql solo admite consultas: ${flat}`);
      return;
    }
    if (args.some((x) => /^(-f|-F|--field|--raw-field)/.test(x))) throw new Error(`gh api con campos no permitido: ${flat}`);
    return;
  }
  throw new Error(`subcomando de gh no permitido: ${flat}`);
}

function gh(args, run) {
  assertReadOnly(args);
  const r = run("gh", args, { encoding: "utf8", maxBuffer: 128 * 1024 * 1024 });
  if (r.error) return { ok: false, stdout: "", stderr: String(r.error.message) };
  return { ok: r.status === 0, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}

const parseJson = (res) => { try { return JSON.parse(res.stdout); } catch { return undefined; } };
const parseLines = (res) => res.stdout.split("\n").filter(Boolean).map((l) => JSON.parse(l));

/** `{owner, repo, n}` desde la URL de una PR, o desde un número y `--repo`. Pura. */
export function parsePrRef(ref, repo) {
  const u = /github\.com\/([^/\s]+)\/([^/\s]+)\/pull\/(\d+)/.exec(String(ref ?? ""));
  if (u) return { owner: u[1], repo: u[2], n: Number(u[3]) };
  const r = /^([^/\s]+)\/([^/\s]+)$/.exec(String(repo ?? ""));
  if (/^\d+$/.test(String(ref ?? "")) && r) return { owner: r[1], repo: r[2], n: Number(ref) };
  return null;
}

/** Última revisión de cada revisor: los CHANGES_REQUESTED que siguen vigentes (sin un APPROVED o DISMISSED posterior del mismo revisor). Pura. */
export function pendingChangesRequested(reviews) {
  const latest = new Map();
  for (const r of reviews ?? []) {
    if (!r?.author?.login || r.state === "COMMENTED" || r.state === "PENDING") continue;
    const prev = latest.get(r.author.login);
    if (!prev || String(r.submittedAt) >= String(prev.submittedAt)) latest.set(r.author.login, r);
  }
  return [...latest.values()].filter((r) => r.state === "CHANGES_REQUESTED").map((r) => ({ id: r.id ?? null, author: r.author.login, body: r.body ?? "", submittedAt: r.submittedAt ?? null }));
}

/** Checks en rojo de `statusCheckRollup` (CheckRun y StatusContext). Pura. */
export function failingChecks(rollup) {
  const out = [];
  for (const c of rollup ?? []) {
    if (c.__typename === "StatusContext" || c.context !== undefined) {
      if (RED_STATES.has(String(c.state ?? "").toUpperCase())) out.push({ kind: "status", name: c.context, url: c.targetUrl ?? null, runId: null });
    } else if (RED_CONCLUSIONS.has(String(c.conclusion ?? "").toUpperCase())) {
      const m = /\/actions\/runs\/(\d+)/.exec(c.detailsUrl ?? "");
      out.push({ kind: "check", name: c.name, workflow: c.workflowName ?? null, url: c.detailsUrl ?? null, runId: m ? m[1] : null });
    }
  }
  return out;
}

/** Fecha del último commit cuyo autor es `login` (o la del último commit si ninguno lo es). Pura. */
export function lastAuthorCommitDate(commits, login) {
  const dates = (commits ?? []).map((c) => ({ d: c.committedDate ?? c.authoredDate, by: (c.authors ?? []).map((a) => a.login) })).filter((c) => c.d);
  const mine = dates.filter((c) => c.by.includes(login));
  const pool = mine.length ? mine : dates;
  return pool.map((c) => c.d).sort().at(-1) ?? null;
}

/** Hilos sin resolver desde la respuesta de GraphQL. Pura. */
export function unresolvedThreads(nodes) {
  return (nodes ?? []).filter((t) => t && !t.isResolved).map((t) => ({
    threadId: t.id,
    isOutdated: Boolean(t.isOutdated),
    path: t.path ?? null,
    line: t.line ?? t.originalLine ?? null,
    comments: (t.comments?.nodes ?? []).map((c) => ({ id: c.id, databaseId: c.databaseId, author: c.author?.login ?? null, body: c.body ?? "", url: c.url ?? null, createdAt: c.createdAt ?? null })),
  }));
}

/** Recoge la PR. `run` es inyectable para probar sin red. */
export function collect({ ref, repo, run = spawnSync, logLines = LOG_LINES }) {
  const target = parsePrRef(ref, repo);
  if (!target) return { ok: false, error: "PR no válida: pasa la URL de GitHub o un número con --repo owner/repo" };
  const { owner, repo: name, n } = target;
  const slug = `${owner}/${name}`;
  const meRes = gh(["api", "user", "-q", ".login"], run);
  if (!meRes.ok) return { ok: false, error: "gh sin sesión" };
  const me = meRes.stdout.trim();
  const viewRes = gh(["pr", "view", String(n), "--repo", slug, "--json", PR_FIELDS], run);
  const v = viewRes.ok ? parseJson(viewRes) : undefined;
  if (!v) return { ok: false, error: `gh pr view falló: ${viewRes.stderr.trim()}` };
  const pr = { number: v.number, url: v.url, title: v.title, state: v.state, isDraft: Boolean(v.isDraft), headRefName: v.headRefName, baseRefName: v.baseRefName, headSha: v.headRefOid, author: v.author?.login ?? null };
  if (pr.author !== me) return { ok: true, own: false, me, pr, reason: "la PR no es del usuario actual: es de Tyr" };
  if (pr.state !== "OPEN") return { ok: true, own: true, open: false, me, pr, reason: `la PR está ${pr.state}: no hay ronda que aplicar` };

  const errors = [];
  let threads = [];
  let after = null;
  for (let page = 0; page < 20; page++) {
    const args = ["api", "graphql", "-f", `query=${THREADS_QUERY}`, "-F", `owner=${owner}`, "-F", `repo=${name}`, "-F", `n=${n}`];
    if (after) args.push("-F", `after=${after}`);
    const res = gh(args, run);
    const body = res.ok ? parseJson(res) : undefined;
    const rt = body?.data?.repository?.pullRequest?.reviewThreads;
    if (!rt) { errors.push(`hilos: ${res.stderr.trim() || "respuesta no válida"}`); break; }
    threads = threads.concat(unresolvedThreads(rt.nodes));
    if (!rt.pageInfo?.hasNextPage) break;
    after = rt.pageInfo.endCursor;
  }

  let generalComments = [];
  const cres = gh(["api", `repos/${slug}/issues/${n}/comments`, "--paginate", "--jq", ".[]"], run);
  if (cres.ok) {
    const since = lastAuthorCommitDate(v.commits, pr.author);
    generalComments = parseLines(cres)
      .filter((c) => c.user?.login !== me && (!since || String(c.created_at) > since))
      .map((c) => ({ id: c.id, nodeId: c.node_id ?? null, author: c.user?.login ?? null, body: c.body ?? "", url: c.html_url ?? null, createdAt: c.created_at ?? null }));
  } else errors.push(`comentarios generales: ${cres.stderr.trim()}`);

  const checks = failingChecks(v.statusCheckRollup).map((c) => {
    if (!c.runId) return { ...c, log: null };
    const lres = gh(["run", "view", c.runId, "--repo", slug, "--log-failed"], run);
    return { ...c, log: lres.ok ? lres.stdout.split("\n").filter((l) => l !== "").slice(-logLines).join("\n") : null };
  });

  const conflicts = { mergeable: v.mergeable ?? null, mergeStateStatus: v.mergeStateStatus ?? null, hasConflicts: v.mergeable === "CONFLICTING" || v.mergeStateStatus === "DIRTY" };
  const changesRequested = pendingChangesRequested(v.reviews);
  return {
    ok: true, own: true, open: true, me, pr, threads, generalComments, changesRequested, failingChecks: checks, conflicts, errors,
    counts: { threads: threads.length, generalComments: generalComments.length, changesRequested: changesRequested.length, failingChecks: checks.length, conflicts: conflicts.hasConflicts ? 1 : 0 },
  };
}

function main(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--repo") { args.repo = argv[++i]; } else args._.push(argv[i]);
  }
  const env = collect({ ref: args._[0], repo: args.repo });
  process.stdout.write(`${JSON.stringify(env, null, 2)}\n`);
  if (!env.ok) process.exit(1);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(path.resolve(process.argv[1]))) {
  try { main(process.argv.slice(2)); } catch (err) { process.stderr.write(`${err.message}\n`); process.exit(1); }
}
