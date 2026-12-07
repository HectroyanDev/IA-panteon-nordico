import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { prepare, report, commit, parseDecisions, collectDecisions, signalId } from "../../skills/saga/scripts/patterns.mjs";
import { writeJsonAtomic, readJson } from "../../skills/_shared/scenes/scene.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.join(here, "..", "..", "skills", "saga", "scripts", "patterns.mjs");
const NOW = new Date("2026-12-14T09:00:00Z");

const sig = (n, over = {}) => ({
  schema_version: 1, source: "heimdall", at: `2026-12-0${n}T10:00:00.000Z`, repo: "/r/pantheon",
  origin: { kind: "change", id: `change-${n}` }, severity: "WARNING", subject: "T-1", description: `hallazgo ${n}`, ...over,
});

function state(signals, extra = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "saga-patterns-"));
  writeJsonAtomic(path.join(dir, "scene.json"), { version: 1, url: "https://claude.ai/artifact/x", taskId: "t", cron: "0 9 * * 1", createdAt: "2026-12-01T00:00:00Z", ...extra });
  setSignals(dir, signals);
  writeJsonAtomic(path.join(dir, "sources", "decisions.json"), { source: "decisions", ok: true, fetchedAt: "2026-12-14T08:59:00Z", data: { decisions: [] } });
  return dir;
}
function setSignals(dir, signals) {
  writeJsonAtomic(path.join(dir, "sources", "signals.json"), { source: "signals", ok: true, fetchedAt: "2026-12-14T08:59:00Z", data: { signals } });
}
/** prepare → clasificar todo lo pendiente con `kindOf(item)` → report. */
function cycle(dir, kindOf = () => "sin-tests") {
  const p = prepare(dir);
  writeJsonAtomic(path.join(dir, "run.json"), { classified: p.items.map((i) => ({ id: i.id, kind: kindOf(i) })) });
  return report(dir, NOW);
}

test("3 orígenes distintos del mismo tipo → patrón nuevo con su evidencia", () => {
  const dir = state([sig(1), sig(2), sig(3)]);
  const r = cycle(dir);
  assert.equal(r.patterns.length, 1);
  const p = r.patterns[0];
  assert.equal(p.id, "SAGA-sin-tests"); assert.equal(p.status, "nuevo"); assert.equal(p.count, 3);
  assert.equal(p.occurrences.length, 3);
  assert.ok(p.occurrences[0].ref.includes("/r/pantheon") && p.occurrences[0].ref.includes("change change-1"));
});

test("2 orígenes → nada", () => {
  assert.deepEqual(cycle(state([sig(1), sig(2)])).patterns, []);
});

test("3 apariciones del mismo change → nada", () => {
  const dir = state([sig(1, { description: "a" }), sig(2, { origin: { kind: "change", id: "change-1" }, description: "b" }), sig(3, { origin: { kind: "change", id: "change-1" }, description: "c" })]);
  assert.deepEqual(cycle(dir).patterns, []);
});

test("el mismo id de change en repos distintos son orígenes distintos; planes cuentan", () => {
  const dir = state([sig(1), sig(2, { repo: "/r/otro", origin: { kind: "change", id: "change-1" } }), sig(3, { source: "var", severity: "desvío", origin: { kind: "plan", id: "plan-9" } })]);
  assert.equal(cycle(dir).patterns[0].count, 3);
});

test("las evals se muestran como evidencia pero no cuentan para el umbral", () => {
  const ev = (n) => sig(n, { source: "eval", severity: "fail", origin: { kind: "eval-run", id: `run-${n}` } });
  assert.deepEqual(cycle(state([sig(1), sig(2), ev(3), ev(4)])).patterns, []);
  const r = cycle(state([sig(1), sig(2), sig(3), ev(4)]));
  assert.equal(r.patterns[0].count, 3);
  assert.equal(r.patterns[0].occurrences.length, 4);
  assert.equal(r.patterns[0].occurrences.filter((o) => !o.counts).length, 1);
});

test("`no-fallo` nunca forma patrón", () => {
  assert.deepEqual(cycle(state([sig(1), sig(2), sig(3)]), () => "no-fallo").patterns, []);
});

test("sin commit nada queda informado: la siguiente ejecución vuelve a darlo como nuevo", () => {
  const dir = state([sig(1), sig(2), sig(3)]);
  assert.equal(cycle(dir).patterns[0].status, "nuevo");
  assert.equal(fs.existsSync(path.join(dir, "reported.json")), false);
  assert.equal(fs.existsSync(path.join(dir, "occurrences.json")), false);
  assert.equal(cycle(dir).patterns[0].status, "nuevo");
  assert.equal(readJson(path.join(dir, "scene.json")).lastRunAt, undefined);
});

test("tras commit: sin apariciones nuevas no sale; con una nueva sale recurrente", () => {
  const dir = state([sig(1), sig(2), sig(3)]);
  cycle(dir);
  const res = commit(dir);
  assert.deepEqual(res.reported, ["sin-tests"]);
  assert.equal(readJson(path.join(dir, "scene.json")).lastRunAt, "2026-12-14T08:59:00.000Z");

  assert.deepEqual(cycle(dir).patterns, []); // mismas señales: ya conocidas
  setSignals(dir, [sig(1), sig(2), sig(3)]);
  assert.deepEqual(cycle(dir).patterns, []);

  setSignals(dir, [sig(1), sig(2), sig(3), sig(4)]);
  const r = cycle(dir);
  assert.equal(r.patterns.length, 1);
  assert.equal(r.patterns[0].status, "recurrente");
  assert.equal(r.patterns[0].newCount, 1);
  assert.equal(r.patterns[0].occurrences.filter((o) => o.isNew).length, 1);
  commit(dir);
  assert.deepEqual(cycle(dir).patterns, []);
});

test("una eval nueva sobre un patrón ya informado no lo hace recurrente", () => {
  const dir = state([sig(1), sig(2), sig(3)]);
  cycle(dir); commit(dir);
  setSignals(dir, [sig(1), sig(2), sig(3), sig(4, { source: "eval", severity: "fail", origin: { kind: "eval-run", id: "r" } })]);
  assert.deepEqual(cycle(dir).patterns, []);
});

test("ids repetidos no duplican apariciones", () => {
  const dir = state([sig(1), sig(1), sig(2), sig(3)]);
  const r = cycle(dir);
  assert.equal(r.patterns[0].occurrences.length, 3);
  commit(dir);
  assert.equal(readJson(path.join(dir, "occurrences.json")).occurrences.length, 3);
  setSignals(dir, [sig(1), sig(1)]);
  assert.equal(prepare(dir).items.length, 0);
});

test("fuente caída: lastRunAt no avanza pero los patrones se informan", () => {
  const dir = state([sig(1), sig(2), sig(3)]);
  writeJsonAtomic(path.join(dir, "sources", "decisions.json"), { source: "decisions", ok: false, fetchedAt: "2026-12-14T08:59:00Z", error: "repo ilegible" });
  const r = cycle(dir);
  assert.equal(r.advanceLastRun, false);
  assert.equal(r.sources.find((s) => s.name === "decisions").ok, false);
  commit(dir);
  assert.equal(readJson(path.join(dir, "scene.json")).lastRunAt, undefined);
  assert.ok(readJson(path.join(dir, "reported.json")).kinds["sin-tests"]);
});

test("report rechaza elementos sin clasificar y kinds no kebab-case", () => {
  const dir = state([sig(1)]);
  prepare(dir);
  writeJsonAtomic(path.join(dir, "run.json"), { classified: [] });
  assert.throws(() => report(dir, NOW), /sin clasificar/);
  const id = signalId(sig(1));
  writeJsonAtomic(path.join(dir, "run.json"), { classified: [{ id, kind: "No Valido" }] });
  assert.throws(() => report(dir, NOW), /kind no válido/);
});

test("prepare pasa los kinds ya conocidos con un ejemplo", () => {
  const dir = state([sig(1), sig(2), sig(3)]);
  cycle(dir); commit(dir);
  const p = prepare(dir);
  assert.equal(p.knownKinds[0].kind, "sin-tests");
  assert.ok(p.knownKinds[0].example.includes("hallazgo"));
});

test("decisiones archivadas: parseo, ventana por fecha de carpeta y orígenes de tipo change", () => {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), "saga-repo-"));
  const mk = (folder, text) => { const d = path.join(repo, "openspec", "changes", "archive", folder); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, "decisions.md"), text); };
  mk("2026-11-20-viejo", "## DEC-001 Antigua\nTexto viejo\n");
  mk("2026-12-05-nuevo", "# Decisiones\n\n## DEC-001 Sin tests\nSe omitieron.\n\n## DEC-002 Otra\nCuerpo\n## Otro título\nignorado\n");
  assert.deepEqual(parseDecisions("## DEC-007 T\nuno\ndos\n"), [{ dec: "DEC-007", title: "T", body: "uno dos" }]);
  assert.equal(collectDecisions(repo, null).length, 3);
  const since = collectDecisions(repo, "2026-12-01T00:00:00Z");
  assert.deepEqual(since.map((d) => `${d.change}/${d.dec}`), ["nuevo/DEC-001", "nuevo/DEC-002"]);

  const dir = state([]);
  const out = path.join(dir, "sources", "decisions.json");
  execFileSync("node", [CLI, "decisions", "--repo", repo, "--repo", repo, "--since", "2026-12-01T00:00:00Z", "--out", out, "--now", NOW.toISOString()]);
  const p = prepare(dir);
  assert.equal(p.items.length, 2);
  assert.equal(p.items[0].originType, "change");
  assert.ok(p.items[0].ref.endsWith("openspec/changes/archive/2026-12-05-nuevo · DEC-001"));
  assert.equal(p.items[0].id, `${repo}/nuevo/DEC-001`);
});

test("CLI: prepare, report y commit de extremo a extremo", () => {
  const dir = state([sig(1), sig(2), sig(3)]);
  const run = (...a) => JSON.parse(execFileSync("node", [CLI, ...a, "--state-dir", dir, "--now", NOW.toISOString()], { encoding: "utf8" }));
  const p = run("prepare");
  assert.equal(p.items, 3);
  const items = readJson(path.join(dir, "pending.json")).items;
  writeJsonAtomic(path.join(dir, "run.json"), { classified: items.map((i) => ({ id: i.id, kind: "sin-tests" })) });
  assert.deepEqual(run("report").patterns, ["SAGA-sin-tests (nuevo, 3)"]);
  assert.equal(run("commit").advanced, true);
});

test("CLI signals: envuelve la lista y una salida no válida es una fuente caída", () => {
  const dir = state([]);
  const good = path.join(dir, "raw.json"); fs.writeFileSync(good, JSON.stringify([sig(1), sig(2)]));
  const out = path.join(dir, "sources", "signals.json");
  const r = JSON.parse(execFileSync("node", [CLI, "signals", "--in", good, "--out", out, "--now", NOW.toISOString()], { encoding: "utf8" }));
  assert.deepEqual(r, { ok: true, signals: 2 });
  assert.equal(prepare(dir).items.length, 2);
  const bad = path.join(dir, "bad.json"); fs.writeFileSync(bad, "error: bun");
  assert.equal(JSON.parse(execFileSync("node", [CLI, "signals", "--in", bad, "--out", out], { encoding: "utf8" })).ok, false);
  assert.equal(readJson(out).ok, false);
});

test("una señal guardada entre `list` y `report` se lee en la siguiente ejecución, una sola vez", () => {
  const SIGNALS = path.join(here, "..", "..", "scripts", "signals.ts");
  const store = fs.mkdtempSync(path.join(os.tmpdir(), "saga-store-"));
  const env = { ...process.env, NORDIC_SIGNALS_DIR: store };
  const add = (s) => execFileSync("bun", [SIGNALS, "add"], { input: JSON.stringify(s), env, encoding: "utf8" });
  const list = (since) => execFileSync("bun", [SIGNALS, "list", ...(since ? ["--since", since] : [])], { env, encoding: "utf8" });
  const dir = state([]);
  const patterns = (...a) => execFileSync("node", [CLI, ...a], { encoding: "utf8" });
  const refresh = ({ since, listAt, reportAt, between }) => {
    const raw = path.join(dir, "signals.raw.json");
    fs.writeFileSync(raw, list(since));
    patterns("signals", "--in", raw, "--now", listAt, "--out", path.join(dir, "sources", "signals.json"));
    between?.(); // se guarda una señal después del list y antes del report
    const p = prepare(dir);
    writeJsonAtomic(path.join(dir, "run.json"), { classified: p.items.map((i) => ({ id: i.id, kind: "sin-tests" })) });
    report(dir, new Date(reportAt));
    commit(dir);
    return p.items.length;
  };
  const late = sig(4, { at: "2026-12-14T08:59:30.000Z" });
  add([sig(1), sig(2), sig(3)]);
  assert.equal(refresh({ listAt: "2026-12-14T08:59:00Z", reportAt: "2026-12-14T09:00:00Z", between: () => add(late) }), 3);
  const lastRunAt = readJson(path.join(dir, "scene.json")).lastRunAt;
  assert.equal(lastRunAt, "2026-12-14T08:59:00.000Z");
  assert.equal(refresh({ since: lastRunAt, listAt: "2026-12-21T09:00:00Z", reportAt: "2026-12-21T09:01:00Z" }), 1);
  assert.equal(refresh({ since: readJson(path.join(dir, "scene.json")).lastRunAt, listAt: "2026-12-28T09:00:00Z", reportAt: "2026-12-28T09:01:00Z" }), 0);
});
