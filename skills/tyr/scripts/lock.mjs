#!/usr/bin/env node
// One Tyr `nightly` pass at a time. The daytime and nightly tasks can start together (for example when the app opens
// after missing both): without a lock both review the same PR and publish two reviews.
// Usage:
//   node lock.mjs acquire --origin day|night [--ttl-min 120] [--state-dir <d>]
//       -> { acquired: true, token } | { acquired: false, by: { origin, at }, ageMin }
//   node lock.mjs release --token <token> [--state-dir <d>]  -> { released: true|false, reason? }
// The lock is the file run.lock in ${XDG_STATE_HOME:-~/.local/state}/nordic-pantheon/tyr-nightly/, created exclusively
// (O_EXCL), so two passes that start in the same second cannot both get it. A lock older than its TTL is taken as left
// behind by a pass that died, and is reclaimed.
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { defaultStateDir } from "./gate.mjs";

export const DEFAULT_TTL_MIN = 120;
const lockPath = (stateDir) => path.join(stateDir, "run.lock");

function readLock(file) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return null; }
}

function tryCreate(file, body) {
  try {
    const fd = fs.openSync(file, "wx", 0o600);
    fs.writeSync(fd, `${JSON.stringify(body)}\n`);
    fs.closeSync(fd);
    return true;
  } catch (e) {
    if (e.code === "EEXIST") return false;
    throw e;
  }
}

export function acquire({ stateDir = defaultStateDir(), origin = "manual", ttlMin = DEFAULT_TTL_MIN, now = new Date() } = {}) {
  fs.mkdirSync(stateDir, { recursive: true, mode: 0o700 });
  const file = lockPath(stateDir);
  const body = { token: randomBytes(8).toString("hex"), origin, at: now.toISOString(), pid: process.pid };
  for (let attempt = 0; attempt < 2; attempt++) {
    if (tryCreate(file, body)) return { acquired: true, token: body.token };
    const held = readLock(file);
    const at = Date.parse(held?.at ?? "");
    const ageMin = Number.isFinite(at) ? (now.getTime() - at) / 60000 : Infinity;
    if (ageMin < ttlMin) return { acquired: false, by: { origin: held?.origin ?? "unknown", at: held?.at ?? null }, ageMin: Math.round(ageMin) };
    // Left behind by a pass that died (or unreadable): reclaim it, once. Rename first so two reclaimers cannot both win.
    const stale = `${file}.stale.${process.pid}.${attempt}`;
    try { fs.renameSync(file, stale); fs.rmSync(stale, { force: true }); } catch { /* another pass reclaimed it first */ }
  }
  const held = readLock(file);
  return { acquired: false, by: { origin: held?.origin ?? "unknown", at: held?.at ?? null }, ageMin: 0 };
}

export function release({ stateDir = defaultStateDir(), token }) {
  const file = lockPath(stateDir);
  const held = readLock(file);
  if (!held) return { released: false, reason: "no-lock" };
  if (held.token !== token) return { released: false, reason: "not-owner" };
  fs.rmSync(file, { force: true });
  return { released: true };
}

function main(argv) {
  const [cmd, ...rest] = argv;
  const args = {};
  for (let i = 0; i < rest.length; i += 2) {
    if (!rest[i].startsWith("--") || rest[i + 1] === undefined) throw new Error(`invalid argument: ${rest[i]}`);
    args[rest[i].slice(2)] = rest[i + 1];
  }
  const stateDir = args["state-dir"] ? path.resolve(args["state-dir"]) : defaultStateDir();
  let out;
  if (cmd === "acquire") {
    const ttlMin = args["ttl-min"] ? Number(args["ttl-min"]) : DEFAULT_TTL_MIN;
    if (!(ttlMin > 0)) throw new Error("--ttl-min must be a positive number");
    out = acquire({ stateDir, origin: args.origin ?? "manual", ttlMin });
  } else if (cmd === "release") {
    if (!args.token) throw new Error("release needs --token");
    out = release({ stateDir, token: args.token });
  } else throw new Error("usage: lock.mjs acquire --origin day|night | release --token <t>");
  process.stdout.write(`${JSON.stringify(out)}\n`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(path.resolve(process.argv[1]))) {
  try { main(process.argv.slice(2)); } catch (err) { process.stderr.write(`${err.message}\n`); process.exit(1); }
}
