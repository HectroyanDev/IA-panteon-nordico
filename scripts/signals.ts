#!/usr/bin/env bun
// Almacén de señales de calidad del panteón (change saga-senales, D1–D3).
//
//   <json> | bun scripts/signals.ts add          guarda una señal o un array de señales (stdin)
//   bun scripts/signals.ts add-evals <archivo>   guarda una señal por caso y ejecución de un aggregate-result.json
//   bun scripts/signals.ts list [--since <ISO>] [--source <fuente>]   imprime un array JSON ordenado por `at`
//
// Almacén: ${XDG_STATE_HOME:-$HOME/.local/state}/nordic-pantheon/signals/<fuente>/<at>-<id>.json
// (`NORDIC_SIGNALS_DIR` lo sustituye, para las pruebas). Un archivo por señal, escrito
// de forma atómica. Sale con 0 si todo va bien, 1 si alguna señal no valida o no se
// puede leer/escribir y 2 si el uso es incorrecto.
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'

export const SCHEMA_VERSION = 1
const SOURCES = ['heimdall', 'var', 'eval']
const KINDS = ['change', 'plan', 'eval-run']
const SEVERITIES = ['CRITICAL', 'WARNING', 'SUGGESTION', 'desvío', 'pass', 'fail']

type Signal = {
  schema_version: number
  source: string
  at: string
  repo: string
  origin: { kind: string; id: string }
  severity: string
  subject: string
  description: string
  extra?: Record<string, unknown>
}

function fail(code: number, message: string): never {
  process.stderr.write(message.endsWith('\n') ? message : message + '\n')
  process.exit(code)
}

export function storeDir(): string {
  const override = process.env.NORDIC_SIGNALS_DIR
  if (override && override.trim()) return override.trim()
  const xdg = process.env.XDG_STATE_HOME
  const base = xdg && xdg.trim() ? xdg.trim() : join(process.env.HOME ?? '', '.local', 'state')
  return join(base, 'nordic-pantheon', 'signals')
}

/** Checkout principal (también desde un worktree de épica); el directorio actual si no hay git. */
function mainRepo(): string {
  try {
    const common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
    if (common) return dirname(resolve(common))
  } catch {
    // sin git
  }
  return process.cwd()
}

const nonEmpty = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''

/** Completa `schema_version`, `at` y `repo` si faltan y valida. Devuelve la señal o el motivo del rechazo. */
export function normalize(raw: unknown, repo: string): Signal | string {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return 'la señal no es un objeto'
  const r = raw as Record<string, unknown>
  if (!nonEmpty(r.source) || !SOURCES.includes(r.source)) return `source inválida (una de ${SOURCES.join(', ')})`
  const o = r.origin as Record<string, unknown> | undefined
  if (typeof o !== 'object' || o === null || !nonEmpty(o.kind) || !KINDS.includes(o.kind) || !nonEmpty(o.id)) {
    return `origin inválido (kind una de ${KINDS.join(', ')} e id no vacío)`
  }
  if (!nonEmpty(r.severity) || !SEVERITIES.includes(r.severity)) return `severity inválida (una de ${SEVERITIES.join(', ')})`
  if (!nonEmpty(r.description)) return 'description obligatoria'
  const at = r.at === undefined ? new Date().toISOString() : r.at
  if (!nonEmpty(at) || Number.isNaN(Date.parse(at))) return 'at no es una fecha ISO'
  const sig: Signal = {
    schema_version: typeof r.schema_version === 'number' ? r.schema_version : SCHEMA_VERSION,
    source: r.source,
    at: new Date(at).toISOString(),
    repo: nonEmpty(r.repo) ? r.repo : repo,
    origin: { kind: o.kind, id: o.id },
    severity: r.severity,
    subject: typeof r.subject === 'string' ? r.subject : '',
    description: r.description,
  }
  if (typeof r.extra === 'object' && r.extra !== null) sig.extra = r.extra as Record<string, unknown>
  return sig
}

/** Escritura atómica: temporal en la misma carpeta y `rename`. */
function save(sig: Signal): void {
  const dir = join(storeDir(), sig.source)
  mkdirSync(dir, { recursive: true })
  const name = `${sig.at.replace(/:/g, '-')}-${randomBytes(3).toString('hex')}.json`
  const tmp = join(dir, `.${name}.tmp`)
  writeFileSync(tmp, JSON.stringify(sig, null, 2) + '\n')
  renameSync(tmp, join(dir, name))
}

function saveAll(items: unknown[]): never {
  const repo = mainRepo()
  let saved = 0
  let bad = 0
  items.forEach((raw, i) => {
    const sig = normalize(raw, repo)
    if (typeof sig === 'string') {
      bad++
      process.stderr.write(`señal ${i + 1} rechazada: ${sig}\n`)
      return
    }
    try {
      save(sig)
      saved++
    } catch (err) {
      bad++
      process.stderr.write(`señal ${i + 1}: no se pudo escribir (${String(err)})\n`)
    }
  })
  process.stdout.write(`${saved} señal(es) guardada(s)\n`)
  process.exit(bad ? 1 : 0)
}

function parseJson(text: string, what: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return fail(1, `${what} no es JSON válido`)
  }
}

function cmdAdd(): never {
  const parsed = parseJson(readFileSync(0, 'utf8'), 'stdin')
  return saveAll(Array.isArray(parsed) ? parsed : [parsed])
}

function cmdAddEvals(file: string): never {
  let text: string
  try {
    text = readFileSync(file, 'utf8')
  } catch {
    return fail(1, `no se puede leer ${file}`)
  }
  const doc = parseJson(text, file) as { cases?: any[] }
  if (!doc || !Array.isArray(doc.cases)) return fail(1, `${file} no trae \`cases\``)
  const runDir = basename(dirname(resolve(file)))
  const items: unknown[] = []
  for (const c of doc.cases) {
    const runs: any[] = Array.isArray(c?.arms?.with) ? c.arms.with : []
    runs.forEach((run, i) => {
      const graders: any[] = Array.isArray(run?.graders) ? run.graders : []
      const failed = graders.filter(g => g && g.passed === false)
      const passed = run?.passed === true
      const error = typeof run?.error === 'string' && run.error ? run.error : null
      let description: string
      if (passed) description = 'Todos los graders pasan'
      else if (error) description = `error: ${error}`
      else if (failed.length) description = failed.map(g => `${g.name}: ${g.explanation ?? 'sin explicación'}`).join(' | ')
      else description = 'La ejecución no pasa'
      items.push({
        source: 'eval',
        at: run?.startedAt ?? doc['startedAt' as keyof typeof doc],
        origin: { kind: 'eval-run', id: runDir },
        severity: passed ? 'pass' : 'fail',
        subject: String(c?.name ?? 'caso sin nombre'),
        description,
        extra: { run: i + 1, score: run?.score ?? null, failedGraders: failed.map(g => g.name) },
      })
    })
  }
  return saveAll(items)
}

function readAll(): Signal[] {
  const out: Signal[] = []
  let dirs: string[] = []
  try {
    dirs = readdirSync(storeDir(), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name)
  } catch {
    return out
  }
  for (const d of dirs) {
    let files: string[] = []
    try {
      files = readdirSync(join(storeDir(), d)).filter(f => f.endsWith('.json') && !f.startsWith('.'))
    } catch {
      continue
    }
    for (const f of files) {
      try {
        const s = JSON.parse(readFileSync(join(storeDir(), d, f), 'utf8'))
        if (typeof s === 'object' && s !== null && typeof s.at === 'string') out.push(s)
      } catch {
        // archivo corrupto: se salta
      }
    }
  }
  return out.sort((a, b) => a.at.localeCompare(b.at))
}

function cmdList(args: string[]): never {
  let since: number | null = null
  let source: string | null = null
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--since' && args[i + 1]) {
      since = Date.parse(args[++i]!)
      if (Number.isNaN(since)) return fail(2, '--since necesita una fecha ISO')
    } else if (args[i] === '--source' && args[i + 1]) source = args[++i]!
    else return fail(2, `argumento no reconocido: ${args[i]}`)
  }
  const list = readAll().filter(s => (since === null || Date.parse(s.at) >= since) && (source === null || s.source === source))
  process.stdout.write(JSON.stringify(list, null, 2) + '\n')
  process.exit(0)
}

const USAGE = 'Uso: signals.ts add (stdin) | add-evals <aggregate-result.json> | list [--since <ISO>] [--source <fuente>]'
const [cmd, ...rest] = process.argv.slice(2)
if (cmd === 'add') cmdAdd()
else if (cmd === 'add-evals' && rest[0]) cmdAddEvals(rest[0])
else if (cmd === 'list') cmdList(rest)
else fail(2, USAGE)
