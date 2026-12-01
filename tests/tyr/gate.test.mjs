import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { evaluate, applyCommit, collectGithubLight, readSeen, writeSeen, readBbList, runGate, runCommit, prune } from "../../skills/tyr/scripts/gate.mjs";

const sha = (c) => c.repeat(40);
const ghUrl = (n) => `https://github.com/Casfid/r/pull/${n}`;
const bbUrl = (n) => `https://bitbucket.org/casfidIdasfest/r/pull-requests/${n}`;
const ghOk = (prs, errors = []) => ({ source: "github", ok: true, prs, errors });
const bbOk = (prs) => ({ source: "bitbucket", ok: true, prs, errors: [] });
const gE = (n, c, over = {}) => ({ url: ghUrl(n), platform: "github", headSha: sha(c), draft: false, ...over });
const bE = (n, updatedOn, over = {}) => ({ url: bbUrl(n), platform: "bitbucket", updatedOn, draft: false, ...over });
const seenOf = (prs) => ({ version: 1, prs });
const tmpdir = () => fs.mkdtempSync(path.join(os.tmpdir(), "tyr-gate-"));

test("evaluate: caché vacía, todo es nuevo", () => {
  const g = evaluate({ seen: seenOf({}), github: ghOk([gE(1, "a"), gE(2, "b")]) });
  assert.deepEqual([g.work, g.changed, g.reasons[ghUrl(1)]], [true, [ghUrl(1), ghUrl(2)], "new"]);
});

test("evaluate: sin cambios no hay trabajo", () => {
  const g = evaluate({ seen: seenOf({ [ghUrl(1)]: { headSha: sha("a") } }), github: ghOk([gE(1, "a")]) });
  assert.deepEqual([g.work, g.changed, g.needHead], [false, [], []]);
});

test("evaluate: SHA nuevo, PR nueva, el SHA corto de la caché coincide por prefijo", () => {
  const seen = seenOf({ [ghUrl(1)]: { headSha: sha("a") }, [ghUrl(2)]: { headSha: sha("b").slice(0, 8) } });
  const g = evaluate({ seen, github: ghOk([gE(1, "c"), gE(2, "b"), gE(3, "d")]) });
  assert.deepEqual(g.changed, [ghUrl(1), ghUrl(3)]);
  assert.deepEqual([g.reasons[ghUrl(1)], g.reasons[ghUrl(3)]], ["head-changed", "new"]);
});

test("evaluate: borrador no cuenta; cerrada y propia no llegan a la lista", () => {
  const g = evaluate({ seen: seenOf({}), github: ghOk([gE(1, "a", { draft: true })]) });
  assert.deepEqual([g.work, g.present], [false, [ghUrl(1)]]);
  // cerrada y propia: las filtra collectGithubLight (ver test siguiente)
});

function fakeGh({ views, search = [1, 2, 3, 4] }) {
  const calls = [];
  const run = (cmd, args) => {
    calls.push(args.join(" "));
    assert.equal(cmd, "gh");
    const j = args.join(" ");
    if (j.startsWith("auth status")) return { status: 0, stdout: "ok" };
    if (j.startsWith("api user")) return { status: 0, stdout: "hector\n" };
    if (j.startsWith("search prs")) return { status: 0, stdout: JSON.stringify(search.map((n) => ({ url: ghUrl(n), number: n, repository: { nameWithOwner: "Casfid/r" } }))) };
    if (args[0] === "pr" && args[1] === "view") {
      const n = Number(/pull\/(\d+)/.exec(args[2])[1]);
      const v = views[n];
      return v ? { status: 0, stdout: JSON.stringify(v) } : { status: 1, stdout: "", stderr: "boom" };
    }
    throw new Error(`llamada inesperada ${j}`);
  };
  return { run, calls };
}
const v = (n, over = {}) => ({ url: ghUrl(n), headRefOid: sha(String(n)), isDraft: false, state: "OPEN", author: { login: "ana" }, body: "", ...over });
const git = () => ({ status: 0, stdout: "Héctor G\n" });

test("collectGithubLight: excluye propias, recreadas propias y cerradas; no pide files, reviews ni comments", () => {
  const recreated = "> **Recreated from Bitbucket** [x](y), opened by **Héctor G** on 2026\n\ncuerpo";
  const { run, calls } = fakeGh({ views: { 1: v(1), 2: v(2, { author: { login: "hector" } }), 3: v(3, { state: "CLOSED" }), 4: v(4, { body: recreated }) } });
  const env = collectGithubLight({ owner: "Casfid", run, runGit: git });
  assert.equal(env.ok, true);
  assert.deepEqual(env.prs.map((p) => p.url), [ghUrl(1)]);
  assert.ok(!calls.some((c) => /pulls\/|issues\/|--paginate/.test(c)), calls.join("\n"));
  assert.ok(calls.every((c) => /^(auth status|api user|search prs|pr view)/.test(c)));
});

test("collectGithubLight: un pr view que falla entra como unverified (se revisa de más)", () => {
  const { run } = fakeGh({ views: { 1: v(1) }, search: [1, 2] });
  const env = collectGithubLight({ owner: "Casfid", run, runGit: git });
  assert.equal(env.prs.find((p) => p.url === ghUrl(2)).unverified, true);
  const g = evaluate({ seen: seenOf({ [ghUrl(2)]: { headSha: sha("2") } }), github: env });
  assert.equal(g.reasons[ghUrl(2)], "unverified");
});

test("evaluate Bitbucket: updatedOn igual, distinto va a needHead, headSha igual tras needHead", () => {
  const seen = seenOf({ [bbUrl(1)]: { headSha: sha("a"), updatedOn: "T1" }, [bbUrl(2)]: { headSha: sha("b"), updatedOn: "T1" } });
  let g = evaluate({ seen, bitbucket: bbOk([bE(1, "T1"), bE(2, "T2")]) });
  assert.deepEqual([g.work, g.changed, g.needHead], [false, [], [bbUrl(2)]]);
  // ronda needHead: el modelo rellena headSha; igual al visto, solo refresca updatedOn
  g = evaluate({ seen, bitbucket: bbOk([bE(1, "T1"), bE(2, "T2", { headSha: sha("b") })]) });
  assert.deepEqual([g.work, g.changed, g.needHead, g.refresh[bbUrl(2)]], [false, [], [], { updatedOn: "T2" }]);
  // headSha distinto: head-changed
  g = evaluate({ seen, bitbucket: bbOk([bE(2, "T2", { headSha: sha("c") })]) });
  assert.deepEqual([g.changed, g.reasons[bbUrl(2)]], [[bbUrl(2)], "head-changed"]);
  // PR nueva en Bitbucket: changed sin pedir head
  g = evaluate({ seen, bitbucket: bbOk([bE(9, "T1")]) });
  assert.deepEqual([g.changed, g.needHead], [[bbUrl(9)], []]);
  // --final: lo que seguiría en needHead se revisa de más
  g = evaluate({ seen, bitbucket: bbOk([bE(2, "T2")]), final: true });
  assert.deepEqual([g.changed, g.reasons[bbUrl(2)], g.needHead], [[bbUrl(2)], "updated", []]);
});

test("evaluate: fuente con error es fallo abierto (pasa entera), la otra sigue", () => {
  const g = evaluate({ seen: seenOf({ [ghUrl(1)]: { headSha: sha("a") } }), github: ghOk([gE(1, "a")]), bitbucket: { source: "bitbucket", ok: false, error: "MCP caído", prs: [] } });
  assert.deepEqual([g.work, g.fullSources, g.failedSources, g.sourcesOk], [true, ["bitbucket"], ["bitbucket"], ["github"]]);
  assert.ok(g.errors.some((e) => e.includes("MCP caído")));
});

test("readBbList: formatos, ausente y mal formado son fuente con error", () => {
  const d = tmpdir();
  const f = path.join(d, "bb.json");
  fs.writeFileSync(f, JSON.stringify([{ url: bbUrl(1), updated_on: "T", draft: true }]));
  const ok = readBbList(f);
  assert.deepEqual([ok.ok, ok.prs[0].updatedOn, ok.prs[0].draft], [true, "T", true]);
  assert.equal(readBbList(path.join(d, "no.json")).ok, false);
  fs.writeFileSync(f, JSON.stringify({ ok: false, error: "reauth" }));
  assert.deepEqual([readBbList(f).ok, readBbList(f).error], [false, "reauth"]);
  fs.writeFileSync(f, "{{");
  assert.equal(readBbList(f).ok, false);
});

const gateOf = (extra = {}) => ({ meta: {}, refresh: {}, present: [], sourcesOk: ["github", "bitbucket"], ...extra });
const NOW = new Date("2026-12-01T09:00:00Z");

test("applyCommit: marca saltadas y todo sin error; no marca aplazadas ni con error", () => {
  const plan = {
    todo: [{ url: ghUrl(1), headSha: sha("a") }, { url: ghUrl(2), headSha: sha("b") }],
    deferred: [{ url: ghUrl(3), headSha: sha("c") }],
    skipped: [{ url: ghUrl(4), headSha: sha("d") }, { url: bbUrl(5), headSha: sha("e") }],
  };
  const gate = gateOf({ present: [1, 2, 3, 4].map(ghUrl).concat(bbUrl(5)), meta: { [bbUrl(5)]: { updatedOn: "T5" } } });
  const out = applyCommit({ seen: seenOf({}), gate, plan, results: [{ url: ghUrl(1), published: ["c1"] }, { url: ghUrl(2), error: "falló" }], now: NOW });
  assert.deepEqual(Object.keys(out.seen.prs).sort(), [ghUrl(1), ghUrl(4), bbUrl(5)].sort());
  assert.equal(out.seen.prs[bbUrl(5)].updatedOn, "T5");
  assert.equal(out.seen.prs[ghUrl(1)].seenAt, NOW.toISOString());
  assert.deepEqual(out.kept.sort(), [ghUrl(2), ghUrl(3)].sort());
});

test("applyCommit: una PR con error que ya estaba vista conserva su SHA antiguo (sigue pendiente)", () => {
  const plan = { todo: [{ url: ghUrl(1), headSha: sha("b") }], deferred: [], skipped: [] };
  const out = applyCommit({ seen: seenOf({ [ghUrl(1)]: { headSha: sha("a") } }), gate: gateOf({ present: [ghUrl(1)] }), plan, results: [{ url: ghUrl(1), ok: false }], now: NOW });
  assert.equal(out.seen.prs[ghUrl(1)].headSha, sha("a"));
});

test("applyCommit: un borrador visto no oculta la PR cuando pasa a lista con el mismo head", () => {
  const U = ghUrl(1);
  const g1 = evaluate({ seen: seenOf({}), github: { ok: false, error: "gh caído" } });
  const plan = { todo: [], deferred: [], skipped: [{ url: U, headSha: sha("a"), category: "skip-draft", draft: true }, { url: ghUrl(2), headSha: sha("b"), draft: true }] };
  const seen = applyCommit({ seen: seenOf({}), gate: g1, plan, results: [], now: NOW }).seen;
  assert.deepEqual(seen.prs, {});
  const g2 = evaluate({ seen, github: ghOk([gE(1, "a")]) });
  assert.deepEqual([g2.work, g2.changed], [true, [U]]);
});

test("applyCommit: otras categorías dependientes solo del head sí se marcan; la entrada previa de un borrador no se toca", () => {
  const plan = { todo: [], deferred: [], skipped: [
    { url: ghUrl(1), headSha: sha("a"), category: "skip-ignored-only" },
    { url: ghUrl(2), headSha: sha("b"), category: "skip-reviewed" },
    { url: ghUrl(3), headSha: sha("c"), category: "skip-draft", draft: true },
  ] };
  const prev = { headSha: sha("c"), seenAt: "antes" };
  const out = applyCommit({ seen: seenOf({ [ghUrl(3)]: prev }), gate: gateOf({ present: [1, 2, 3].map(ghUrl) }), plan, results: [], now: NOW });
  assert.deepEqual(out.marked.sort(), [ghUrl(1), ghUrl(2)]);
  assert.deepEqual(out.seen.prs[ghUrl(3)], prev);
});

test("applyCommit: todo solo se marca con entrada explícita, sin error y con publicación confirmada", () => {
  const todo = [1, 2, 3, 4, 5].map((n) => ({ url: ghUrl(n), headSha: sha("a") }));
  const plan = { todo, deferred: [], skipped: [] };
  const gate = gateOf({ present: todo.map((c) => c.url) });
  const results = [
    { url: ghUrl(2), error: "falló" },
    { url: ghUrl(3), published: ["c1"] },
    { url: ghUrl(4), tooLargeNotified: true },
    { url: ghUrl(5) },
  ];
  const out = applyCommit({ seen: seenOf({}), gate, plan, results, now: NOW });
  assert.deepEqual(out.marked.sort(), [ghUrl(3), ghUrl(4)]);
  assert.deepEqual(out.kept.sort(), [ghUrl(1), ghUrl(2), ghUrl(5)]);
  const none = applyCommit({ seen: seenOf({}), gate, plan, results: [], now: NOW });
  assert.deepEqual(none.marked, []);
});

test("applyCommit: errors no vacío con published no marca; errors vacío con published sí", () => {
  const todo = [1, 2, 3].map((n) => ({ url: ghUrl(n), headSha: sha("a") }));
  const plan = { todo, deferred: [], skipped: [] };
  const gate = gateOf({ present: todo.map((c) => c.url) });
  const results = [
    { url: ghUrl(1), published: ["c1"], errors: ["fallo parcial"] },
    { url: ghUrl(2), published: ["c2"], errors: [] },
    { url: ghUrl(3), published: ["c3"], error: "texto" },
  ];
  const out = applyCommit({ seen: seenOf({}), gate, plan, results, now: NOW });
  assert.deepEqual(out.marked, [ghUrl(2)]);
  assert.deepEqual(out.kept.sort(), [ghUrl(1), ghUrl(3)]);
});

test("applyCommit: en dry-run no se marca ninguna PR de todo", () => {
  const plan = { todo: [{ url: ghUrl(1), headSha: sha("a") }], deferred: [], skipped: [{ url: ghUrl(2), headSha: sha("b"), category: "skip-reviewed" }] };
  const out = applyCommit({ seen: seenOf({}), gate: gateOf({ present: [ghUrl(1), ghUrl(2)] }), plan, results: [{ url: ghUrl(1), published: ["c1"] }], now: NOW, dryRun: true });
  assert.deepEqual(out.marked, [ghUrl(2)]);
  assert.deepEqual(out.kept, [ghUrl(1)]);
});

test("runGate: con needHead pendiente y sin trabajo el log dice needHead, no empty", () => {
  const d = tmpdir();
  const statePath = path.join(d, "state", "seen.json");
  writeSeen(statePath, seenOf({ [bbUrl(1)]: { headSha: sha("e"), updatedOn: "T0" } }));
  const bb = path.join(d, "bb.json");
  fs.writeFileSync(bb, JSON.stringify([{ url: bbUrl(1), updatedOn: "T1", draft: false }]));
  const g = runGate({ bbFile: bb, statePath, origin: "day", now: NOW });
  assert.deepEqual([g.work, g.needHead], [false, [bbUrl(1)]]);
  const log = fs.readFileSync(path.join(d, "state", "gate-log.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  assert.equal(log[0].result, "needHead");
});

test("prune: borra las que ya no aparecen, salvo las de una fuente que falló o no se consultó", () => {
  const seen = seenOf({ [ghUrl(1)]: { headSha: sha("a") }, [ghUrl(2)]: { headSha: sha("b") }, [bbUrl(1)]: { headSha: sha("c") } });
  const a = prune(seen, { present: [ghUrl(1)], sourcesOk: ["github"] });
  assert.deepEqual(Object.keys(a.seen.prs).sort(), [ghUrl(1), bbUrl(1)].sort());
  assert.deepEqual(a.pruned, [ghUrl(2)]);
  const b = prune(seen, { present: [], sourcesOk: [] });
  assert.equal(Object.keys(b.seen.prs).length, 3);
});

test("runGate + runCommit: dos pasadas, work=true y luego work=false; seen.json 0600, log y solo lecturas", () => {
  const d = tmpdir();
  const statePath = path.join(d, "state", "seen.json");
  const outPath = path.join(d, "gate.json");
  const bb = path.join(d, "bb.json");
  fs.writeFileSync(bb, JSON.stringify([{ url: bbUrl(1), updatedOn: "T1", draft: false, headSha: sha("e") }]));
  const { run, calls } = fakeGh({ views: { 1: v(1), 2: v(2) }, search: [1, 2] });
  const g1 = runGate({ owner: "Casfid", bbFile: bb, statePath, outPath, origin: "day", now: NOW, run, runGit: git });
  assert.equal(g1.work, true);
  assert.equal(g1.changed.length, 3);
  const plan = { todo: g1.changed.map((url) => ({ url, headSha: g1.meta[url].headSha })), deferred: [], skipped: [] };
  const results = plan.todo.map((c) => ({ url: c.url, published: ["id"] }));
  runCommit({ gate: g1, plan, results, statePath, origin: "day", now: NOW });
  const g2 = runGate({ owner: "Casfid", bbFile: bb, statePath, outPath, origin: "day", now: NOW, run, runGit: git });
  assert.deepEqual([g2.work, g2.changed], [false, []]);
  assert.equal((fs.statSync(statePath).mode & 0o777).toString(8), "600");
  assert.ok(!fs.readdirSync(path.dirname(statePath)).some((f) => f.endsWith(".tmp")));
  const log = fs.readFileSync(path.join(d, "state", "gate-log.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  assert.deepEqual(log.map((l) => [l.phase, l.result]), [["gate", "work"], ["commit", "committed"], ["gate", "empty"]]);
  assert.ok(log.every((l) => l.origin === "day"));
  assert.ok(!calls.some((c) => /pulls\/|issues\/|--paginate/.test(c)));
});

test("readSeen: ausente, corrupta o de otra versión es caché vacía", () => {
  const d = tmpdir();
  const f = path.join(d, "seen.json");
  assert.deepEqual(readSeen(f).prs, {});
  fs.writeFileSync(f, "no json");
  assert.deepEqual(readSeen(f).prs, {});
  fs.writeFileSync(f, JSON.stringify({ version: 99, prs: { x: {} } }));
  assert.deepEqual(readSeen(f).prs, {});
  writeSeen(f, seenOf({ a: { headSha: "x" } }));
  assert.deepEqual(Object.keys(readSeen(f).prs), ["a"]);
});
