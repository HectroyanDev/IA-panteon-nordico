#!/usr/bin/env node
// Construye el snapshot y el HTML de Saga a partir de report.json y proposals.json (design D4, D5).
// Uso: node build.mjs --state-dir <dir> [--out <dir>] [--now <ISO>] [--next <ISO>] [--template <archivo>]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readJson, readScene, nextRunFromCron, embedJson, writeFileAtomic, writeJsonAtomic } from "../../_shared/scenes/scene.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_TEMPLATE = path.join(HERE, "..", "assets", "template.html");

const text = (v) => typeof v === "string" && v.trim() !== "";

function parseDate(value, what) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw new Error(`${what} no es una fecha válida: ${value}`);
  return d;
}

/** Propuesta y eval de un patrón; falla con el id del patrón si falta algo. */
function proposalFor(pattern, proposals) {
  const p = proposals?.[pattern.kind];
  const prop = p?.proposal;
  const ev = p?.eval;
  if (!text(prop?.file) || !text(prop?.change)) throw new Error(`${pattern.id}: falta proposal (file y change) en proposals.json`);
  if (!text(ev?.name) || !text(ev?.prompt) || !text(ev?.grader)) throw new Error(`${pattern.id}: falta eval (name, prompt y grader) en proposals.json`);
  return { proposal: { file: prop.file, change: prop.change }, eval: { name: ev.name, prompt: ev.prompt, grader: ev.grader } };
}

/** Pura salvo la E/S del estado: `now` y `next` entran por argumento. Devuelve el snapshot y la ruta del HTML. */
export function build({ stateDir, out = stateDir, now, next, template = DEFAULT_TEMPLATE }) {
  const rep = readJson(path.join(stateDir, "report.json"));
  if (!rep || !Array.isArray(rep.patterns)) throw new Error("falta report.json: ejecuta patterns.mjs report");
  const proposals = readJson(path.join(stateDir, "proposals.json")) ?? {};
  const scene = readScene(stateDir) ?? {};
  let nextRun = next ?? null;
  if (!nextRun && typeof scene.cron === "string") {
    try { nextRun = nextRunFromCron(scene.cron, now); } catch { nextRun = null; }
  }
  const patterns = rep.patterns.map((p) => ({
    id: p.id, kind: p.kind, status: p.status, count: p.count, newCount: p.newCount ?? 0,
    occurrences: p.occurrences.map((o) => ({
      source: o.source, originType: o.originType, ref: o.ref, at: o.at, summary: o.summary,
      counts: o.counts, isNew: o.isNew, ...(o.url ? { url: o.url } : {}),
    })),
    ...proposalFor(p, proposals),
  }));
  const snapshot = {
    generatedAt: now.toISOString(),
    nextRun: nextRun ? new Date(nextRun).toISOString() : null,
    signalsRead: rep.signalsRead ?? 0,
    sources: (rep.sources ?? []).map((s) => ({ name: s.name, ok: s.ok === true, error: s.error ?? null, usingDataFrom: s.usingDataFrom ?? null })),
    patterns,
  };
  const html = embedJson(fs.readFileSync(template, "utf8"), snapshot);
  fs.mkdirSync(out, { recursive: true });
  writeJsonAtomic(path.join(out, "snapshot.json"), snapshot);
  const indexHtml = path.join(out, "index.html");
  writeFileAtomic(indexHtml, html);
  return { snapshot, indexHtml };
}

function main(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 2) {
    if (!argv[i].startsWith("--") || argv[i + 1] === undefined) throw new Error(`argumento no válido: ${argv[i]}`);
    args[argv[i].slice(2)] = argv[i + 1];
  }
  if (!args["state-dir"]) throw new Error("falta --state-dir");
  const now = args.now ? parseDate(args.now, "--now") : new Date();
  const next = args.next ? parseDate(args.next, "--next") : undefined;
  const { snapshot, indexHtml } = build({ stateDir: args["state-dir"], out: args.out ?? args["state-dir"], now, next, template: args.template ?? DEFAULT_TEMPLATE });
  process.stdout.write(`${JSON.stringify({
    indexHtml, generatedAt: snapshot.generatedAt, nextRun: snapshot.nextRun, patterns: snapshot.patterns.map((p) => `${p.id} (${p.status})`),
    sources: Object.fromEntries(snapshot.sources.map((s) => [s.name, s.ok ? "ok" : `caída: ${s.error}`])),
  })}\n`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(path.resolve(process.argv[1]))) {
  try { main(process.argv.slice(2)); } catch (err) { process.stderr.write(`${err.message}\n`); process.exit(1); }
}
