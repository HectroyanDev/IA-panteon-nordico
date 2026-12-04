#!/usr/bin/env bun
// Contratos de traspaso del panteón (change add-bifrost-protocol, D2).
//
//   bun scripts/protocol.ts ids [--next <capability>] comprueba los IDs REQ-NNN, o da el siguiente libre
//   bun scripts/protocol.ts check <change>            comprueba los T-n, los requisitos que cubre tasks.md y los MODIFIED (existen en la spec y traen todos sus escenarios)
//
// Opción común: `--root <dir>` (carpeta que contiene `openspec/`; por defecto, el directorio actual).
// Sale con 0 si todo está bien, 1 si hay fallos y 2 si el uso es incorrecto.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { changeRequirements, formatReqId, maxReqNumber, parseDelta, parseScenarios, parseSpecTitles, parseTasks, splitReqTitle } from '../hooks/var/plan'
import type { ChangeReq, Delta } from '../hooks/var/plan'

type Deltas = Record<string, Delta>
/** Escenarios del bloque MODIFIED de cada capability (clave: título). */
type ModifiedScenarios = Record<string, Record<string, string[]>>

function fail(code: number, message: string): never {
  process.stderr.write(message.endsWith('\n') ? message : message + '\n')
  process.exit(code)
}

function readText(path: string): string | null {
  try {
    return readFileSync(path, 'utf8')
  } catch {
    return null
  }
}

function dirs(path: string): string[] {
  try {
    return readdirSync(path)
      .filter(n => statSync(join(path, n)).isDirectory())
      .sort()
  } catch {
    return []
  }
}

// ---------------------------------------------------------------- carga de openspec/

type Repo = {
  root: string
  /** `openspec/specs/<capability>/spec.md`: títulos en orden. */
  specs: Record<string, string[]>
  /** `openspec/specs/<capability>/spec.md`: escenarios de cada requisito (clave: título). */
  specScenarios: Record<string, Record<string, string[]>>
  /** Deltas de los changes abiertos. */
  open: Record<string, Deltas>
  /** Deltas de los changes archivados. */
  archived: Record<string, Deltas>
}

function readDeltas(changeDir: string): Deltas {
  const out: Deltas = {}
  for (const cap of dirs(join(changeDir, 'specs'))) {
    const text = readText(join(changeDir, 'specs', cap, 'spec.md'))
    if (text !== null) out[cap] = parseDelta(text)
  }
  return out
}

function loadRepo(root: string): Repo {
  const base = join(root, 'openspec')
  const specs: Repo['specs'] = {}
  const specScenarios: Repo['specScenarios'] = {}
  for (const cap of dirs(join(base, 'specs'))) {
    const text = readText(join(base, 'specs', cap, 'spec.md'))
    if (text === null) continue
    specs[cap] = parseSpecTitles(text)
    specScenarios[cap] = parseScenarios(text)
  }
  const open: Repo['open'] = {}
  const archived: Repo['archived'] = {}
  for (const name of dirs(join(base, 'changes'))) {
    if (name === 'archive') continue
    open[name] = readDeltas(join(base, 'changes', name))
  }
  for (const name of dirs(join(base, 'changes', 'archive'))) archived[name] = readDeltas(join(base, 'changes', 'archive', name))
  return { root, specs, specScenarios, open, archived }
}

/** Títulos de cada capability tras aplicar los RENAMED de los changes abiertos. */
function projectSpecs(repo: Repo, errors: string[]): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  for (const [cap, titles] of Object.entries(repo.specs)) out[cap] = [...titles]
  for (const [change, deltas] of Object.entries(repo.open)) {
    for (const [cap, d] of Object.entries(deltas)) {
      for (const r of d.renamed) {
        const a = splitReqTitle(r.from).id
        const b = splitReqTitle(r.to).id
        if (a !== null && b !== null && a !== b) errors.push(`${cap}: ${change} renombra "${r.from}" a "${r.to}" y cambia el número (${a} → ${b})`)
        const list = out[cap]
        const i = list ? list.indexOf(r.from) : -1
        if (!list || i < 0) errors.push(`${cap}: ${change} renombra "${r.from}", que no está en openspec/specs/${cap}/spec.md`)
        else list[i] = r.to
      }
    }
  }
  return out
}

// ---------------------------------------------------------------- ids

function checkIds(repo: Repo): string[] {
  const errors: string[] = []
  const proj = projectSpecs(repo, errors)
  const owners: Record<string, Map<string, string>> = {}
  const claim = (cap: string, id: string, owner: string) => {
    const m = (owners[cap] ??= new Map())
    const prev = m.get(id)
    if (prev !== undefined) errors.push(`${cap}: ${id} repetido (${prev} y ${owner})`)
    else m.set(id, owner)
  }
  for (const [cap, titles] of Object.entries(proj)) {
    for (const t of titles) {
      const { id } = splitReqTitle(t)
      if (id === null) errors.push(`${cap}: "${t}" no empieza por REQ-NNN`)
      else claim(cap, id, 'openspec/specs')
    }
  }
  for (const [change, deltas] of Object.entries(repo.open)) {
    for (const [cap, d] of Object.entries(deltas)) {
      for (const t of d.added) {
        const { id } = splitReqTitle(t)
        if (id === null) errors.push(`${cap}: "${t}" (ADDED de ${change}) no empieza por REQ-NNN`)
        else claim(cap, id, `ADDED de ${change}`)
      }
    }
  }
  return errors
}

function nextId(repo: Repo, capability: string): string {
  const titles: string[] = [...(repo.specs[capability] ?? [])]
  const gather = (all: Record<string, Deltas>) => {
    for (const deltas of Object.values(all)) {
      const d = deltas[capability]
      if (!d) continue
      titles.push(...d.added, ...d.modified, ...d.removed)
      for (const r of d.renamed) titles.push(r.from, r.to)
    }
  }
  gather(repo.open)
  gather(repo.archived)
  return formatReqId(maxReqNumber(titles) + 1)
}

// ---------------------------------------------------------------- requisitos de un change

function changeDir(repo: Repo, change: string): string {
  const dir = join(repo.root, 'openspec', 'changes', change)
  if (!existsSync(dir)) fail(2, `protocol: no existe el change ${change} en openspec/changes/`)
  return dir
}

/** Un MODIFIED con el título antiguo se resuelve por los RENAMED de los changes abiertos. */
function resolver(repo: Repo): (capability: string, title: string) => string | null {
  return (capability, title) => {
    for (const deltas of Object.values(repo.open)) {
      for (const r of deltas[capability]?.renamed ?? []) {
        if (r.from === title) return splitReqTitle(r.to).id
      }
    }
    return null
  }
}

function requirementsOf(repo: Repo, change: string): { reqs: ChangeReq[]; unresolved: string[] } {
  const deltas = repo.open[change] ?? {}
  return changeRequirements(deltas, resolver(repo))
}

// ---------------------------------------------------------------- check

/** Changes que `proposal.md`, `design.md` o `decisions.md` declaran con `Orden de archivo: X antes que este change`. */
function declaredOrder(dir: string): Set<string> {
  const out = new Set<string>()
  for (const f of ['proposal.md', 'design.md', 'decisions.md']) {
    const text = readText(join(dir, f))
    if (text === null) continue
    for (const m of text.matchAll(/Orden de archivo:\s*`?([A-Za-z0-9._-]+)`?\s+antes que este change/g)) if (m[1] !== undefined) out.add(m[1])
  }
  return out
}

/** Un change archivado vive en `changes/archive/<AAAA-MM-DD>-<nombre>`. */
function isArchived(repo: Repo, name: string): boolean {
  return Object.keys(repo.archived).some(a => a === name || a.replace(/^\d{4}-\d{2}-\d{2}-/, '') === name)
}

/** Qué change abierto (distinto de `change`) añade el título a la capability: ADDED o RENAMED TO. */
function addedBy(repo: Repo, change: string, cap: string, title: string): string | null {
  for (const [name, deltas] of Object.entries(repo.open)) {
    if (name === change) continue
    const d = deltas[cap]
    if (d && (d.added.includes(title) || d.renamed.some(r => r.to === title))) return name
  }
  return null
}

/**
 * Lo que `openspec archive` rechazaría de los MODIFIED (design D1): un título que no está en la spec principal o un bloque al que le faltan escenarios de la spec principal.
 * Si el requisito llega con un change que este change declara como previo en el archivo, es `pending`, no fallo.
 * También lo es si el change declarado no está ni abierto ni archivado en este `--root` (la dependencia vive en otro worktree); una vez archivado, un requisito que falte es fallo.
 */
function checkModified(repo: Repo, change: string, dir: string): { errors: string[]; pending: string[] } {
  const errors: string[] = []
  const pending: string[] = []
  const modified: ModifiedScenarios = {}
  for (const cap of dirs(join(dir, 'specs'))) {
    const t = readText(join(dir, 'specs', cap, 'spec.md'))
    if (t === null) continue
    modified[cap] = parseScenarios(t, 'MODIFIED')
  }
  const order = declaredOrder(dir)
  for (const [cap, blocks] of Object.entries(modified)) {
    const own = repo.open[change]?.[cap]
    for (const [title, got] of Object.entries(blocks)) {
      // el propio change puede renombrar y modificar a la vez: el archivo lo aplica antes
      const renamedHere = own?.renamed.find(r => r.to === title)
      const lookup = renamedHere ? renamedHere.from : title
      if (!(repo.specs[cap] ?? []).includes(lookup)) {
        const by = addedBy(repo, change, cap, title)
        const { id } = splitReqTitle(title)
        const ref = `${cap}/${id ?? title}`
        const absent = [...order].find(n => !(n in repo.open) && !isArchived(repo, n))
        if (by !== null && order.has(by)) pending.push(`PENDIENTE ${ref} espera a que se archive ${by}`)
        else if (absent !== undefined) pending.push(`PENDIENTE ${ref} espera a que ${absent} llegue a este checkout (no está abierto ni archivado en ${repo.root})`)
        else errors.push(`MODIFIED ${cap}: "${title}" no está en openspec/specs/${cap}/spec.md`)
        continue
      }
      const want = repo.specScenarios[cap]?.[lookup] ?? []
      const missing = want.filter(s => !got.includes(s))
      if (missing.length > 0) {
        const { id } = splitReqTitle(title)
        errors.push(`MODIFIED ${cap}/${id ?? title} omite escenarios: ${missing.map(s => `"${s}"`).join(', ')}`)
      }
    }
  }
  return { errors, pending }
}

function check(repo: Repo, change: string): { errors: string[]; pending: string[] } {
  const dir = changeDir(repo, change)
  const errors: string[] = []
  const mod = checkModified(repo, change, dir)
  errors.push(...mod.errors)
  const { reqs, unresolved } = requirementsOf(repo, change)
  for (const u of unresolved) errors.push(`requisito sin ID resoluble: ${u}`)
  const text = readText(join(dir, 'tasks.md'))
  if (text === null) return { errors: [...errors, 'tasks.md no existe'], pending: mod.pending }
  const tasks = parseTasks(text)
  if (tasks.length === 0) errors.push('tasks.md no tiene ninguna tarea con T-n')
  const seen = new Set<string>()
  for (const t of tasks) {
    if (seen.has(t.id)) errors.push(`${t.id} repetida en tasks.md`)
    seen.add(t.id)
  }
  const known = new Set(reqs.map(r => r.ref))
  const covered = new Set<string>()
  for (const t of tasks) {
    for (const ref of t.covers) {
      if (!known.has(ref)) errors.push(`${t.id} cubre ${ref}, que no es un requisito del change`)
      covered.add(ref)
    }
  }
  for (const q of reqs) if (q.required && !covered.has(q.ref)) errors.push(`requisito sin tarea: ${q.ref} ${q.name}`)
  return { errors, pending: mod.pending }
}

// ---------------------------------------------------------------- main

function main(argv: string[]): void {
  let root = process.cwd()
  const args: string[] = []
  let next: string | null = null
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] ?? ''
    if (a === '--root') root = resolve(argv[++i] ?? fail(2, 'protocol: --root necesita una carpeta'))
    else if (a === '--next') next = argv[++i] ?? fail(2, 'protocol: --next necesita una capability')
    else args.push(a)
  }
  const [cmd, change] = args
  const usage = 'uso: bun scripts/protocol.ts check <change> | ids [--next <capability>] [--root <dir>]'
  if (!existsSync(join(root, 'openspec'))) fail(2, `protocol: no hay openspec/ en ${root}`)
  const repo = loadRepo(root)
  switch (cmd) {
    case 'ids': {
      if (next !== null) {
        console.log(nextId(repo, next))
        return
      }
      const errors = checkIds(repo)
      for (const e of errors) console.log(`FALLO ${e}`)
      if (errors.length > 0) process.exit(1)
      console.log('ids: todos los requisitos tienen un REQ-NNN único en su capability')
      break
    }
    case 'check': {
      if (!change) fail(2, usage)
      const { errors, pending } = check(repo, change)
      for (const e of errors) console.log(`FALLO ${e}`)
      for (const p of pending) console.log(p)
      if (errors.length > 0) process.exit(1)
      console.log(`check ${change}: sin fallos${pending.length > 0 ? ` (${pending.length} pendiente(s) de orden de archivo)` : ''}`)
      break
    }
    default:
      fail(2, usage)
  }
}

main(process.argv.slice(2))
