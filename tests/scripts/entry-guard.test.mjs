// Skill scripts must run when launched through a symlink: in `link` install mode
// ~/.claude/skills/nordic-pantheon is a symlink to the repo, and a guard that compares
// import.meta.url with the unresolved argv[1] silently skips main().
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const scripts = fs.readdirSync(path.join(ROOT, "skills"))
  .map((s) => path.join("skills", s, "scripts"))
  .filter((d) => fs.existsSync(path.join(ROOT, d)))
  .flatMap((d) => fs.readdirSync(path.join(ROOT, d)).filter((f) => f.endsWith(".mjs")).map((f) => path.join(d, f)));

test("no skill script compares import.meta.url with an unresolved argv[1]", () => {
  const bad = scripts.filter((f) => /fileURLToPath\(import\.meta\.url\) === path\.resolve\(process\.argv\[1\]\)/.test(fs.readFileSync(path.join(ROOT, f), "utf8")));
  assert.deepEqual(bad, []);
});

test("a script launched through a symlinked repo still runs main()", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "entry-guard-"));
  const link = path.join(dir, "pantheon");
  fs.symlinkSync(ROOT, link);
  try {
    const r = spawnSync(process.execPath, [path.join(link, "skills/saga/scripts/patterns.mjs"), "no-such-command", "--state-dir", dir], { encoding: "utf8" });
    assert.equal(r.status, 1, `expected usage error, got status ${r.status} and stderr ${JSON.stringify(r.stderr)}`);
    assert.match(r.stderr, /uso:/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
