process.env.TZ = "Europe/Madrid";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { build } from "../../skills/saga/scripts/build.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const FIX = path.join(here, "..", "fixtures", "saga");
const BUILD = path.join(here, "..", "..", "skills", "saga", "scripts", "build.mjs");
const NOW = new Date("2026-12-14T08:00:00Z");
const NEXT = new Date("2026-12-21T08:00:00Z");
const embedded = (html) => JSON.parse(/<script type="application\/json" id="snapshot">([\s\S]*?)<\/script>/.exec(html)[1]);
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "saga-build-"));
function copyState(name) {
  const dir = tmp();
  for (const f of fs.readdirSync(path.join(FIX, name))) fs.copyFileSync(path.join(FIX, name, f), path.join(dir, f));
  return dir;
}
const run = (name, opts = {}) => { const dir = copyState(name); const r = build({ stateDir: dir, out: tmp(), now: NOW, next: NEXT, ...opts }); return { dir, ...r, html: fs.readFileSync(r.indexHtml, "utf8") }; };

test("el mismo snapshot da el mismo HTML", () => {
  const dir = copyState("state");
  const a = build({ stateDir: dir, out: tmp(), now: NOW, next: NEXT });
  const b = build({ stateDir: dir, out: tmp(), now: NOW, next: NEXT });
  assert.equal(fs.readFileSync(a.indexHtml, "utf8"), fs.readFileSync(b.indexHtml, "utf8"));
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(path.dirname(a.indexHtml), "snapshot.json"), "utf8")), a.snapshot);
});

test("texto con marcado sale literal: escapado en el HTML y recuperable como texto", () => {
  const { html } = run("state");
  assert.equal(html.includes("<img src=x onerror=alert(1)>"), false);
  assert.equal(html.includes("</script><script>alert(2)"), false);
  const snap = embedded(html);
  const texts = snap.patterns.flatMap((p) => p.occurrences.map((o) => o.summary));
  assert.ok(texts.some((t) => t.includes("<img src=x onerror=alert(1)>")));
  assert.ok(texts.some((t) => t.includes("</script><script>alert(2)</script>")));
});

test("la plantilla pinta todo texto dinámico con esc y solo enlaza https:", () => {
  const tpl = fs.readFileSync(path.join(here, "..", "..", "skills", "saga", "assets", "template.html"), "utf8");
  assert.ok(tpl.includes("function esc(") && tpl.includes("function safeHref(") && tpl.includes("^https:"));
});

test("patrón nuevo y recurrente con su etiqueta, evidencia, propuesta y eval", () => {
  const { snapshot } = run("state");
  assert.deepEqual(snapshot.patterns.map((p) => [p.id, p.status]), [["SAGA-sin-comprobacion-de-limites", "nuevo"], ["SAGA-pregunta-en-texto", "recurrente"]]);
  const nuevo = snapshot.patterns[0];
  assert.equal(nuevo.occurrences.length, 4);
  assert.equal(nuevo.proposal.file, "skills/brokkr/SKILL.md");
  assert.equal(nuevo.eval.name, "brokkr-valida-limites");
  assert.equal(snapshot.patterns[1].newCount, 1);
  const tpl = fs.readFileSync(path.join(here, "..", "..", "skills", "saga", "assets", "template.html"), "utf8");
  assert.ok(tpl.includes('class="chip \' + esc(p.status)'), "la etiqueta de estado se pinta");
});

test("cabecera: última y próxima actualización y fuente caída con su fecha", () => {
  const { snapshot } = run("state");
  assert.equal(snapshot.generatedAt, NOW.toISOString());
  assert.equal(snapshot.nextRun, NEXT.toISOString());
  assert.equal(snapshot.signalsRead, 14);
  const down = snapshot.sources.find((s) => !s.ok);
  assert.equal(down.name, "decisions"); assert.equal(down.error, "repo ilegible"); assert.equal(down.usingDataFrom, "2026-12-07T09:00:00.000Z");
});

test("sin patrones: estado vacío con el número de señales leídas", () => {
  const { snapshot, html } = run("state-empty");
  assert.deepEqual(snapshot.patterns, []);
  assert.equal(snapshot.signalsRead, 12);
  assert.ok(html.includes("Sin patrones esta semana"));
  assert.ok(snapshot.sources.every((s) => s.ok));
});

test("un patrón sin proposal o sin eval falla con su id", () => {
  const dir = copyState("state");
  const file = path.join(dir, "proposals.json");
  const full = JSON.parse(fs.readFileSync(file, "utf8"));
  const noProposal = structuredClone(full); delete noProposal["pregunta-en-texto"].proposal;
  fs.writeFileSync(file, JSON.stringify(noProposal));
  assert.throws(() => build({ stateDir: dir, out: tmp(), now: NOW }), /SAGA-pregunta-en-texto: falta proposal/);
  const noEval = structuredClone(full); delete noEval["sin-comprobacion-de-limites"].eval.grader;
  fs.writeFileSync(file, JSON.stringify(noEval));
  assert.throws(() => build({ stateDir: dir, out: tmp(), now: NOW }), /SAGA-sin-comprobacion-de-limites: falta eval/);
  fs.writeFileSync(file, "{}");
  assert.throws(() => build({ stateDir: dir, out: tmp(), now: NOW }), /falta proposal/);
});

test("CLI: --out y --next, y sin report.json falla", () => {
  const out = tmp();
  const o = JSON.parse(execFileSync("node", [BUILD, "--state-dir", path.join(FIX, "state"), "--out", out, "--now", "2026-12-14T09:00:00Z", "--next", "2026-12-21T09:00:00Z"], { encoding: "utf8" }));
  assert.equal(o.indexHtml, path.join(out, "index.html"));
  assert.equal(o.nextRun, "2026-12-21T09:00:00.000Z");
  assert.ok(fs.existsSync(path.join(out, "index.html")));
  assert.throws(() => execFileSync("node", [BUILD, "--state-dir", tmp()], { stdio: "pipe" }));
});

test("allowed-tools de SKILL.md permite el comando de señales literal, con ruta con espacio entre comillas", () => {
  const skill = fs.readFileSync(path.join(here, "..", "..", "skills", "saga", "SKILL.md"), "utf8");
  const tools = /^allowed-tools:\s*(.+)$/m.exec(skill)[1];
  const pattern = /Bash\((bun [^)]*)\)/.exec(tools)[1];
  const cmd = /`(bun "<REPO_DIR>\/scripts\/signals\.ts" list[^`]*)`/.exec(skill)[1].replace("<REPO_DIR>", "/home/u/proyectos personales/nordic-pantheon");
  const re = new RegExp("^" + pattern.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*") + "$");
  assert.ok(re.test(cmd), `${pattern} no cubre ${cmd}`);
});
