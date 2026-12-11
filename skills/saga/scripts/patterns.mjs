#!/usr/bin/env node
// Núcleo determinista de Saga (design D2, D3): prepara lo pendiente de clasificar, cuenta patrones y
// compara con lo ya informado. El modelo solo asigna un `kind` a cada elemento nuevo.
//
//   decisions --repo <dir>... --since <ISO|""> --out <archivo> [--now <ISO>]
//        lee los `## DEC-NNN` de openspec/changes/archive/<AAAA-MM-DD>-<change>/decisions.md de cada repo
//        y escribe el sobre de la fuente `decisions`.
//   signals --in <salida de signals.ts list> --out <archivo> [--now <ISO>]
//        envuelve la lista en el sobre de la fuente `signals` (si no es una lista JSON, sobre `ok: false`).
//   prepare --state-dir <d>   suma las fuentes (sources/signals.json, sources/decisions.json) y escribe pending.json
//   report  --state-dir <d> [--now <ISO>]   lee run.json y escribe report.json (no marca nada como informado);
//        `runAt` (futuro `lastRunAt`) es la hora de lectura de la fuente más antigua, no `--now`
//   commit  --state-dir <d>   tras publicar bien: guarda occurrences.json, reported.json y lastRunAt
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readJson, resolveSource, writeJsonAtomic } from "../../_shared/scenes/scene.mjs";

export const THRESHOLD = 3;
export const NO_FAILURE = "no-fallo";
const KIND = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const SUMMARY_MAX = 400;
const DEC_FILE = /^(\d{4}-\d{2}-\d{2})-(.+)$/;

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const clip = (s) => { const t = String(s ?? "").replace(/\s+/g, " ").trim(); return t.length > SUMMARY_MAX ? `${t.slice(0, SUMMARY_MAX - 1)}…` : t; };

/** Id estable de una señal del almacén (la lista no trae el nombre del archivo): hash de sus campos. */
export function signalId(s) {
  const canon = JSON.stringify([s.source, s.at, s.repo, s.origin?.kind, s.origin?.id, s.subject ?? "", s.description]);
  return `sig-${crypto.createHash("sha1").update(canon).digest("hex").slice(0, 16)}`;
}

/** Señal del almacén → elemento por clasificar. */
export function itemFromSignal(s) {
  const originType = s.origin.kind;
  const what = originType === "eval-run" ? `eval ${s.origin.id}` : `${originType} ${s.origin.id}`;
  const ref = [s.repo, what, s.subject].filter((x) => x && String(x).trim()).join(" · ");
  return {
    id: signalId(s), source: s.source, originType, repo: s.repo, originId: s.origin.id, ref,
    at: s.at, severity: s.severity, summary: clip(`${s.subject ? `${s.subject}: ` : ""}${s.description}`),
  };
}

/** Elemento por clasificar desde un `## DEC-NNN` de un decisions.md archivado. */
export function itemFromDecision(d) {
  const folder = `openspec/changes/archive/${d.folder}`;
  return {
    id: `${d.repo}/${d.change}/${d.dec}`, source: "decision", originType: "change", repo: d.repo, originId: d.change,
    ref: `${d.repo} · ${folder} · ${d.dec}`, at: d.archivedAt, severity: "", summary: clip(`${d.title}. ${d.body}`),
  };
}

/** `## DEC-NNN título` y su cuerpo, de un decisions.md. */
export function parseDecisions(text) {
  const out = [];
  let cur = null;
  for (const line of String(text).split(/\r?\n/)) {
    const m = /^##\s+(DEC-\d+)\b[:\s-]*(.*)$/.exec(line);
    if (m) { cur = { dec: m[1], title: m[2].trim(), body: [] }; out.push(cur); continue; }
    if (/^##\s/.test(line)) { cur = null; continue; }
    if (cur) cur.body.push(line);
  }
  return out.map((d) => ({ dec: d.dec, title: d.title, body: d.body.join(" ").replace(/\s+/g, " ").trim() }));
}

/** Decisiones de los changes archivados de un repo cuya carpeta es de la fecha `since` o posterior (todas si `since` es null). */
export function collectDecisions(repo, since) {
  const dir = path.join(repo, "openspec", "changes", "archive");
  let names = [];
  try { names = fs.readdirSync(dir); } catch { return []; }
  const sinceDay = since ? new Date(since).toISOString().slice(0, 10) : null;
  const out = [];
  for (const folder of names.sort()) {
    const m = DEC_FILE.exec(folder);
    if (!m || (sinceDay && m[1] < sinceDay)) continue;
    let text;
    try { text = fs.readFileSync(path.join(dir, folder, "decisions.md"), "utf8"); } catch { continue; }
    for (const d of parseDecisions(text)) out.push({ repo, folder, change: m[2], archivedAt: `${m[1]}T00:00:00.000Z`, ...d });
  }
  return out;
}

export const DATA_VALIDATORS = {
  signals: (d) => (Array.isArray(d.signals) ? null : "signals debe ser una lista"),
  decisions: (d) => (Array.isArray(d.decisions) ? null : "decisions debe ser una lista"),
};

function readOcc(dir) {
  const o = readJson(path.join(dir, "occurrences.json"));
  return Array.isArray(o?.occurrences) ? o.occurrences : [];
}
function readReported(dir) {
  const r = readJson(path.join(dir, "reported.json"));
  return isObject(r?.kinds) ? r.kinds : {};
}

/** Lee las fuentes y devuelve lo que aún no está en las apariciones acumuladas. */
export function prepare(dir) {
  const known = readOcc(dir);
  const knownIds = new Set(known.map((o) => o.id));
  const statuses = [];
  const items = [];
  const seen = new Set();
  let signalsRead = 0;
  for (const name of ["signals", "decisions"]) {
    const { data, status } = resolveSource(dir, name, { validateData: DATA_VALIDATORS[name] });
    statuses.push({ name, ...status });
    if (!data) continue;
    const list = name === "signals" ? data.signals : data.decisions;
    if (name === "signals") signalsRead = list.length;
    for (const raw of list) {
      let item;
      try { item = name === "signals" ? itemFromSignal(raw) : itemFromDecision(raw); } catch { continue; }
      if (knownIds.has(item.id) || seen.has(item.id)) continue;
      seen.add(item.id);
      items.push(item);
    }
  }
  const knownKinds = [];
  for (const o of known) if (o.kind !== NO_FAILURE && !knownKinds.some((k) => k.kind === o.kind)) knownKinds.push({ kind: o.kind, example: o.summary });
  const pending = { sources: statuses, signalsRead, items, knownKinds };
  writeJsonAtomic(path.join(dir, "pending.json"), pending);
  return pending;
}

const counts = (o) => o.originType === "change" || o.originType === "plan";

/** Suma `run.json` a las apariciones, agrupa por `kind` y compara con lo informado. No escribe nada que marque informado. */
export function report(dir, now = new Date()) {
  const pending = readJson(path.join(dir, "pending.json"));
  if (!pending) throw new Error("falta pending.json: ejecuta prepare");
  const run = readJson(path.join(dir, "run.json"));
  if (!Array.isArray(run?.classified)) throw new Error("falta run.json con `classified`: [{ id, kind }]");
  const kinds = new Map();
  for (const c of run.classified) {
    if (!isObject(c) || typeof c.id !== "string") throw new Error("run.json: cada entrada necesita id");
    if (typeof c.kind !== "string" || !KIND.test(c.kind)) throw new Error(`run.json: kind no válido para ${c.id}: ${c.kind}`);
    kinds.set(c.id, c.kind);
  }
  const missing = pending.items.filter((i) => !kinds.has(i.id)).map((i) => i.id);
  if (missing.length) throw new Error(`sin clasificar: ${missing.join(", ")}`);

  const occurrences = readOcc(dir);
  const ids = new Set(occurrences.map((o) => o.id));
  for (const item of pending.items) {
    if (ids.has(item.id)) continue;
    ids.add(item.id);
    occurrences.push({ ...item, kind: kinds.get(item.id) });
  }

  const reported = readReported(dir);
  const byKind = new Map();
  for (const o of occurrences) {
    if (o.kind === NO_FAILURE) continue;
    if (!byKind.has(o.kind)) byKind.set(o.kind, []);
    byKind.get(o.kind).push(o);
  }
  const patterns = [];
  const reportedNext = { ...reported };
  for (const [kind, list] of byKind) {
    const origins = new Set(list.filter(counts).map((o) => `${o.repo}\u0000${o.originId}`));
    if (origins.size < THRESHOLD) continue;
    const prev = new Set(reported[kind]?.ids ?? []);
    const isNew = (o) => !prev.has(o.id);
    const status = prev.size === 0 ? "nuevo" : (list.some((o) => counts(o) && isNew(o)) ? "recurrente" : null);
    if (!status) continue;
    patterns.push({
      id: `SAGA-${kind}`, kind, status, count: origins.size, newCount: list.filter((o) => counts(o) && isNew(o)).length,
      occurrences: list.map((o) => ({
        id: o.id, source: o.source, originType: o.originType, repo: o.repo, originId: o.originId, ref: o.ref,
        at: o.at, summary: o.summary, counts: counts(o), isNew: isNew(o), ...(o.url ? { url: o.url } : {}),
      })),
    });
    reportedNext[kind] = { ids: list.map((o) => o.id), reportedAt: now.toISOString() };
  }
  patterns.sort((a, b) => b.count - a.count || a.kind.localeCompare(b.kind));
  const sourcesDown = pending.sources.some((s) => !s.ok);
  // La ventana se cierra con la hora en que se leyó la fuente más antigua (antes del `list`), no con la del informe:
  // una señal guardada entre la lectura y el informe queda dentro de la siguiente ventana (los ids evitan duplicados).
  const fetched = pending.sources.map((s) => Date.parse(s.fetchedAt)).filter((t) => Number.isFinite(t) && t <= now.getTime());
  const windowEnd = fetched.length ? new Date(Math.min(...fetched)) : now;
  const out = {
    runAt: windowEnd.toISOString(), signalsRead: pending.signalsRead, sources: pending.sources, advanceLastRun: !sourcesDown,
    patterns, occurrences, reportedNext: Object.fromEntries(patterns.map((p) => [p.kind, reportedNext[p.kind]])),
    reportedKeep: reported,
  };
  writeJsonAtomic(path.join(dir, "report.json"), out);
  return out;
}

/** Solo tras publicar bien: guarda lo acumulado, lo informado y `lastRunAt` (si ninguna fuente cayó). */
export function commit(dir) {
  const rep = readJson(path.join(dir, "report.json"));
  if (!rep || !Array.isArray(rep.occurrences)) throw new Error("falta report.json: ejecuta report");
  writeJsonAtomic(path.join(dir, "occurrences.json"), { occurrences: rep.occurrences });
  writeJsonAtomic(path.join(dir, "reported.json"), { kinds: { ...(rep.reportedKeep ?? {}), ...(rep.reportedNext ?? {}) } });
  if (rep.advanceLastRun) {
    const scene = readJson(path.join(dir, "scene.json"));
    if (!isObject(scene)) throw new Error("falta scene.json: publica antes de commit");
    writeJsonAtomic(path.join(dir, "scene.json"), { ...scene, lastRunAt: rep.runAt });
  }
  return { advanced: rep.advanceLastRun === true, reported: Object.keys(rep.reportedNext ?? {}) };
}

function parseArgs(argv) {
  const args = { repo: [] };
  for (let i = 0; i < argv.length; i += 2) {
    if (!argv[i].startsWith("--") || argv[i + 1] === undefined) throw new Error(`argumento no válido: ${argv[i]}`);
    const k = argv[i].slice(2);
    if (k === "repo") args.repo.push(argv[i + 1]); else args[k] = argv[i + 1];
  }
  return args;
}

function main(argv) {
  const [cmd, ...rest] = argv;
  const args = parseArgs(rest);
  const now = args.now ? new Date(args.now) : new Date();
  if (Number.isNaN(now.getTime())) throw new Error(`--now no es una fecha válida: ${args.now}`);
  let result;
  if (cmd === "decisions") {
    if (!args.out || !args.repo.length) throw new Error("falta --repo o --out");
    const since = args.since ? args.since : null;
    const decisions = [...new Set(args.repo)].flatMap((r) => collectDecisions(path.resolve(r), since));
    writeJsonAtomic(args.out, { source: "decisions", ok: true, fetchedAt: now.toISOString(), data: { decisions } });
    result = { decisions: decisions.length };
  } else if (cmd === "signals") {
    if (!args.in || !args.out) throw new Error("falta --in o --out");
    let env;
    try {
      const list = JSON.parse(fs.readFileSync(args.in, "utf8"));
      if (!Array.isArray(list)) throw new Error("no es una lista");
      env = { source: "signals", ok: true, fetchedAt: now.toISOString(), data: { signals: list } };
    } catch (err) {
      env = { source: "signals", ok: false, fetchedAt: now.toISOString(), error: `signals.ts list no devolvió una lista JSON (${err.message})` };
    }
    writeJsonAtomic(args.out, env);
    result = { ok: env.ok, signals: env.ok ? env.data.signals.length : 0 };
  } else {
    if (!args["state-dir"]) throw new Error("falta --state-dir");
    if (cmd === "prepare") { const p = prepare(args["state-dir"]); result = { items: p.items.length, signalsRead: p.signalsRead, sources: p.sources }; }
    else if (cmd === "report") { const r = report(args["state-dir"], now); result = { patterns: r.patterns.map((p) => `${p.id} (${p.status}, ${p.count})`), advanceLastRun: r.advanceLastRun }; }
    else if (cmd === "commit") result = commit(args["state-dir"]);
    else throw new Error("uso: patterns.mjs decisions|signals|prepare|report|commit");
  }
  process.stdout.write(`${JSON.stringify(result)}\n`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(path.resolve(process.argv[1]))) {
  try { main(process.argv.slice(2)); } catch (err) { process.stderr.write(`${err.message}\n`); process.exit(1); }
}
