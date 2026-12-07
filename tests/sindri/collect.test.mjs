import { test } from "node:test";
import assert from "node:assert/strict";
import { collect, assertReadOnly, parsePrRef, pendingChangesRequested, failingChecks } from "../../skills/sindri/scripts/collect.mjs";

const URL = "https://github.com/Casfid/r/pull/7";
const nd = (arr) => arr.map((x) => JSON.stringify(x)).join("\n");

const view = (over = {}) => ({
  number: 7, title: "feat: x", url: URL, state: "OPEN", isDraft: false, headRefName: "feat-x", baseRefName: "main", headRefOid: "abc123",
  author: { login: "hector" }, mergeable: "MERGEABLE", mergeStateStatus: "CLEAN", reviewDecision: "",
  statusCheckRollup: [], reviews: [],
  commits: [{ committedDate: "2026-11-02T10:00:00Z", authors: [{ login: "hector" }] }],
  ...over,
});

const thread = (id, resolved, over = {}) => ({ id, isResolved: resolved, isOutdated: false, path: "a.js", line: 3, comments: { nodes: [{ id: `c${id}`, databaseId: 100, url: "u", body: "arregla esto", createdAt: "2026-11-03T00:00:00Z", author: { login: "ana" } }] }, ...over });

function fakeGh({ v = view(), threadNodes = [], comments = [], logs = {} } = {}) {
  const calls = [];
  const run = (cmd, args) => {
    calls.push(args);
    assert.equal(cmd, "gh");
    const flat = args.join(" ");
    if (flat.startsWith("api user")) return { status: 0, stdout: "hector\n", stderr: "" };
    if (args[0] === "pr") return { status: 0, stdout: JSON.stringify(v), stderr: "" };
    if (args[1] === "graphql") return { status: 0, stdout: JSON.stringify({ data: { repository: { pullRequest: { reviewThreads: { pageInfo: { hasNextPage: false, endCursor: null }, nodes: threadNodes } } } } }), stderr: "" };
    if (/issues\/7\/comments/.test(flat)) return { status: 0, stdout: nd(comments), stderr: "" };
    if (args[0] === "run") return { status: 0, stdout: logs[args[2]] ?? "", stderr: "" };
    return { status: 1, stdout: "", stderr: `ruta no simulada: ${flat}` };
  };
  return { run, calls };
}

test("hilos resueltos quedan fuera y los abiertos llevan sus ids", () => {
  const { run } = fakeGh({ threadNodes: [thread("T1", true), thread("T2", false)] });
  const env = collect({ ref: URL, run });
  assert.equal(env.ok, true);
  assert.deepEqual(env.threads.map((t) => t.threadId), ["T2"]);
  assert.equal(env.threads[0].comments[0].databaseId, 100);
  assert.equal(env.counts.threads, 1);
});

test("check en rojo con las últimas líneas de su log; los verdes no cuentan", () => {
  const rollup = [
    { __typename: "CheckRun", name: "build", conclusion: "FAILURE", detailsUrl: "https://github.com/Casfid/r/actions/runs/555/job/1", workflowName: "CI" },
    { __typename: "CheckRun", name: "lint", conclusion: "SUCCESS", detailsUrl: "https://github.com/Casfid/r/actions/runs/556/job/2" },
    { __typename: "StatusContext", context: "ci/legacy", state: "ERROR", targetUrl: "http://x" },
  ];
  const log = Array.from({ length: 100 }, (_, i) => `linea ${i}`).join("\n");
  const { run } = fakeGh({ v: view({ statusCheckRollup: rollup }), logs: { 555: log } });
  const env = collect({ ref: URL, run, logLines: 5 });
  assert.deepEqual(env.failingChecks.map((c) => c.name), ["build", "ci/legacy"]);
  assert.equal(env.failingChecks[0].log, ["linea 95", "linea 96", "linea 97", "linea 98", "linea 99"].join("\n"));
  assert.equal(env.failingChecks[1].log, null);
});

test("conflicto con la base detectado por mergeable o por mergeStateStatus", () => {
  for (const over of [{ mergeable: "CONFLICTING" }, { mergeStateStatus: "DIRTY" }]) {
    assert.equal(collect({ ref: URL, run: fakeGh({ v: view(over) }).run }).conflicts.hasConflicts, true);
  }
  assert.equal(collect({ ref: URL, run: fakeGh().run }).conflicts.hasConflicts, false);
});

test("CHANGES_REQUESTED vigente; un APPROVED posterior del mismo revisor lo anula", () => {
  const reviews = [
    { id: "r1", author: { login: "ana" }, state: "CHANGES_REQUESTED", body: "no", submittedAt: "2026-11-03T00:00:00Z" },
    { id: "r2", author: { login: "luis" }, state: "CHANGES_REQUESTED", body: "no", submittedAt: "2026-11-03T00:00:00Z" },
    { id: "r3", author: { login: "luis" }, state: "APPROVED", body: "", submittedAt: "2026-11-04T00:00:00Z" },
    { id: "r4", author: { login: "ana" }, state: "COMMENTED", body: "ojo", submittedAt: "2026-11-05T00:00:00Z" },
  ];
  assert.deepEqual(pendingChangesRequested(reviews).map((r) => r.author), ["ana"]);
  const env = collect({ ref: URL, run: fakeGh({ v: view({ reviews }) }).run });
  assert.equal(env.counts.changesRequested, 1);
});

test("comentarios generales: solo los posteriores al último commit del autor y no los propios", () => {
  const comments = [
    { id: 1, user: { login: "ana" }, body: "viejo", created_at: "2026-11-01T00:00:00Z" },
    { id: 2, user: { login: "ana" }, body: "nuevo", created_at: "2026-11-03T00:00:00Z" },
    { id: 3, user: { login: "hector" }, body: "mi respuesta", created_at: "2026-11-04T00:00:00Z" },
  ];
  const env = collect({ ref: URL, run: fakeGh({ comments }).run });
  assert.deepEqual(env.generalComments.map((c) => c.id), [2]);
});

test("PR ajena: se marca y no se recoge nada más", () => {
  const { run, calls } = fakeGh({ v: view({ author: { login: "ana" } }) });
  const env = collect({ ref: URL, run });
  assert.deepEqual([env.ok, env.own, env.pr.author, env.me], [true, false, "ana", "hector"]);
  assert.ok(!calls.some((a) => a[1] === "graphql"));
});

test("PR propia fusionada o cerrada: open false con su state y sin más llamadas", () => {
  for (const state of ["MERGED", "CLOSED"]) {
    const { run, calls } = fakeGh({ v: view({ state }) });
    const env = collect({ ref: URL, run });
    assert.deepEqual([env.ok, env.own, env.open, env.pr.state], [true, true, false, state]);
    assert.ok(env.reason.includes(state));
    assert.equal(env.threads, undefined);
    assert.deepEqual(calls.map((a) => a.slice(0, 2).join(" ")), ["api user", "pr view"]);
  }
});

test("PR propia abierta: open true", () => {
  assert.equal(collect({ ref: URL, run: fakeGh().run }).open, true);
});

test("solo lecturas: nada de métodos, campos de escritura ni mutaciones", () => {
  const { run, calls } = fakeGh({ threadNodes: [thread("T2", false)] });
  collect({ ref: URL, run });
  for (const a of calls) assertReadOnly(a);
  assert.ok(!calls.some((a) => a.includes("-X") || a.includes("POST")));
  for (const a of [["pr", "merge", "1"], ["pr", "review", "1"], ["api", "x", "-X", "POST"], ["api", "x", "-f", "a=b"], ["api", "x", "--input", "f"], ["api", "graphql", "-f", "query=mutation{x}"], ["api", "graphql", "-F", "n=1"], ["run", "rerun"], ["issue", "comment"]]) assert.throws(() => assertReadOnly(a), a.join(" "));
});

test("parsePrRef y errores limpios", () => {
  assert.deepEqual(parsePrRef(URL), { owner: "Casfid", repo: "r", n: 7 });
  assert.deepEqual(parsePrRef("7", "Casfid/r"), { owner: "Casfid", repo: "r", n: 7 });
  assert.equal(parsePrRef("7"), null);
  assert.equal(collect({ ref: "nada" }).ok, false);
  assert.equal(collect({ ref: URL, run: () => ({ status: 1, stdout: "", stderr: "x" }) }).error, "gh sin sesión");
  assert.equal(failingChecks(undefined).length, 0);
});
