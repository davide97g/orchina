// API-equivalent cost of the local Claude Code and Codex transcripts, bucketed by hour.
// Reads only the bytes appended since the last scan, so a refresh every minute stays cheap.
import { createReadStream } from 'node:fs'
import { readdir, readFile, stat } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { costOf, priceFor, type Provider } from './pricing'

export interface Bucket {
  claude: number
  codex: number
  claudeTokens: number
  codexTokens: number
}

interface FileState {
  provider: Provider
  offset: number
  model: string | null
  prev: { input: number; cached: number; write: number; output: number } | null
  session?: string | null // Codex: from the file name
  project?: string | null // Codex: from turn_context.cwd
}

/** One agent session (Claude Code sessionId, Codex thread id). */
export interface SessionStat {
  provider: Provider
  usd: number
  tokens: number
  ctx: number // tokens in the context at the last turn
  ctxWindow: number
  model: string | null
  project: string | null
  last: number // ms of the last turn
  title?: string | null // Claude Code's own session title (ai-title)
}

/** A Claude Code subagent, from <session>/subagents/agent-<id>.meta.json and its transcript. */
export interface SubagentStat {
  id: string
  description: string
  type: string
  finished: boolean
  last: number // mtime of its transcript
}

export interface CostState {
  files: Map<string, FileState>
  hours: Map<string, Bucket>
  seen: Set<string>
  unknownModels: Set<string>
  sessions: Map<string, SessionStat>
  projects: Map<string, Map<string, number>> // project -> local day -> usd
  subagents: Map<string, SubagentStat[]> // parent sessionId -> its subagents
}

export function newState(): CostState {
  return { files: new Map(), hours: new Map(), seen: new Set(), unknownModels: new Set(), sessions: new Map(), projects: new Map(), subagents: new Map() }
}

export const dayKey = (ms: number) => {
  const d = new Date(ms)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function claudeWindow(model: string): number {
  return model.includes('haiku-4') ? 200_000 : 1_000_000
}

function track(state: CostState, ms: number, provider: Provider, usd: number, tokens: number, session: string | null, project: string | null, model: string | null, ctx: number | null, ctxWindow: number | null) {
  if (!Number.isFinite(ms)) return
  if (project) {
    let days = state.projects.get(project)
    if (!days) state.projects.set(project, (days = new Map()))
    const k = dayKey(ms)
    days.set(k, (days.get(k) ?? 0) + usd)
  }
  if (!session) return
  let st = state.sessions.get(session)
  if (!st) state.sessions.set(session, (st = { provider, usd: 0, tokens: 0, ctx: 0, ctxWindow: 0, model: null, project: null, last: 0 }))
  st.usd += usd
  st.tokens += tokens
  if (model) st.model = model
  if (project) st.project = project
  if (ms >= st.last) {
    st.last = ms
    if (ctx != null) st.ctx = ctx
    if (ctxWindow) st.ctxWindow = ctxWindow
  }
}

const projectOf = (cwd: unknown) => (typeof cwd === 'string' && cwd ? path.basename(cwd) : null)

const hourKey = (ms: number) => new Date(ms).toISOString().slice(0, 13)

function add(state: CostState, ms: number, provider: Provider, usd: number, tokens: number) {
  if (!Number.isFinite(ms)) return
  const k = hourKey(ms)
  let b = state.hours.get(k)
  if (!b) state.hours.set(k, (b = { claude: 0, codex: 0, claudeTokens: 0, codexTokens: 0 }))
  if (provider === 'claude') {
    b.claude += usd
    b.claudeTokens += tokens
  } else {
    b.codex += usd
    b.codexTokens += tokens
  }
}

const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)

function claudeLine(state: CostState, line: string) {
  if (line.includes('"ai-title"')) {
    try {
      const d = JSON.parse(line)
      if (d?.type === 'ai-title' && typeof d.aiTitle === 'string' && typeof d.sessionId === 'string') {
        let st = state.sessions.get(d.sessionId)
        if (!st) state.sessions.set(d.sessionId, (st = { provider: 'claude', usd: 0, tokens: 0, ctx: 0, ctxWindow: 0, model: null, project: null, last: 0 }))
        st.title = d.aiTitle
      }
    } catch {}
    return
  }
  if (!line.includes('"usage"')) return
  let d: any
  try {
    d = JSON.parse(line)
  } catch {
    return
  }
  const m = d?.message
  const u = m?.usage
  if (!u || d.type !== 'assistant' || !m.model || m.model === '<synthetic>') return
  const id = `${m.id ?? ''}:${d.requestId ?? ''}`
  if (state.seen.has(id)) return
  state.seen.add(id)
  const cc = u.cache_creation ?? {}
  const w1h = n(cc.ephemeral_1h_input_tokens)
  const w5m = cc.ephemeral_5m_input_tokens != null ? n(cc.ephemeral_5m_input_tokens) : n(u.cache_creation_input_tokens) - w1h
  const usage = {
    input: n(u.input_tokens),
    output: n(u.output_tokens),
    cacheRead: n(u.cache_read_input_tokens),
    cacheWrite5m: Math.max(0, w5m),
    cacheWrite1h: w1h
  }
  const { price, known } = priceFor(m.model, 'claude')
  if (!known) state.unknownModels.add(m.model)
  const tokens = usage.input + usage.output + usage.cacheRead + usage.cacheWrite5m + usage.cacheWrite1h
  const ms = Date.parse(d.timestamp)
  const usd = costOf(usage, price, u.speed === 'fast')
  add(state, ms, 'claude', usd, tokens)
  // Subagent lines carry the parent's sessionId: their cost counts, their context does not.
  const ctx = d.isSidechain ? null : usage.input + usage.cacheRead + usage.cacheWrite5m + usage.cacheWrite1h
  track(state, ms, 'claude', usd, tokens, typeof d.sessionId === 'string' ? d.sessionId : null, projectOf(d.cwd), m.model, ctx, d.isSidechain ? null : claudeWindow(m.model))
}

function codexLine(state: CostState, f: FileState, line: string) {
  if (line.includes('"turn_context"')) {
    try {
      const d = JSON.parse(line)
      if (typeof d?.payload?.model === 'string') f.model = d.payload.model
      const pj = projectOf(d?.payload?.cwd)
      if (pj) f.project = pj
    } catch {}
    return
  }
  if (!line.includes('"token_count"')) return
  let d: any
  try {
    d = JSON.parse(line)
  } catch {
    return
  }
  const t = d?.payload?.info?.total_token_usage
  if (!t) return
  const cur = { input: n(t.input_tokens), cached: n(t.cached_input_tokens), write: n(t.cache_write_input_tokens), output: n(t.output_tokens) }
  const p = f.prev
  // A total that went down means a new count started (a fork or a compaction): count it whole.
  const reset = !p || cur.input < p.input || cur.output < p.output
  const delta = reset
    ? cur
    : { input: cur.input - p!.input, cached: cur.cached - p!.cached, write: cur.write - p!.write, output: cur.output - p!.output }
  f.prev = cur
  if (delta.input + delta.output <= 0) return
  const usage = {
    // OpenAI counts cached and written tokens inside input_tokens.
    input: Math.max(0, delta.input - delta.cached - delta.write),
    output: delta.output,
    cacheRead: Math.max(0, delta.cached),
    cacheWrite5m: Math.max(0, delta.write),
    cacheWrite1h: 0
  }
  const { price, known } = priceFor(f.model, 'codex')
  if (!known && f.model) state.unknownModels.add(f.model)
  const ms = Date.parse(d.timestamp)
  const usd = costOf(usage, price)
  add(state, ms, 'codex', usd, delta.input + delta.output)
  const info = d.payload.info
  const lastIn = n(info?.last_token_usage?.input_tokens)
  track(state, ms, 'codex', usd, delta.input + delta.output, f.session ?? null, f.project ?? null, f.model, lastIn || null, n(info?.model_context_window) || null)
}

async function readFrom(file: string, start: number, end: number, onLine: (l: string) => void): Promise<number> {
  // Returns the offset after the last complete line, so a half-written line is read next time.
  let consumed = start
  let rest = ''
  await new Promise<void>((resolve, reject) => {
    const s = createReadStream(file, { start, end: end - 1, encoding: 'utf8', highWaterMark: 1 << 20 })
    s.on('data', (chunk) => {
      const text = rest + (chunk as string)
      const lines = text.split('\n')
      rest = lines.pop() ?? ''
      for (const l of lines) {
        consumed += Buffer.byteLength(l, 'utf8') + 1
        if (l) onLine(l)
      }
    })
    s.on('end', () => resolve())
    s.on('error', reject)
  })
  return consumed
}

async function walk(dir: string, out: string[], sinceMs: number, depth = 0): Promise<void> {
  let entries
  try {
    entries = await readdir(dir, { withFileTypes: true })
  } catch {
    return
  }
  for (const e of entries) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) {
      if (depth < 6) await walk(p, out, sinceMs, depth + 1)
    } else if (e.name.endsWith('.jsonl')) {
      out.push(p)
    }
  }
}

// Codex keeps sessions in YYYY/MM/DD folders: list only the days inside the window.
async function codexFiles(root: string, sinceMs: number, out: string[]) {
  for (let t = sinceMs - 86_400_000; t <= Date.now() + 86_400_000; t += 86_400_000) {
    const d = new Date(t)
    const dir = path.join(root, String(d.getFullYear()), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0'))
    await walk(dir, out, sinceMs)
  }
}

export interface ScanOptions {
  sinceMs: number
  claudeRoots?: string[]
  codexRoot?: string
}

export async function scan(state: CostState, opts: ScanOptions): Promise<{ files: number; bytes: number }> {
  const home = os.homedir()
  const claudeRoots = opts.claudeRoots ?? [path.join(process.env.CLAUDE_CONFIG_DIR ?? path.join(home, '.claude'), 'projects')]
  const codexRoot = opts.codexRoot ?? path.join(process.env.CODEX_HOME ?? path.join(home, '.codex'), 'sessions')
  const claude: string[] = []
  for (const r of claudeRoots) await walk(r, claude, opts.sinceMs)
  const codex: string[] = []
  await codexFiles(codexRoot, opts.sinceMs, codex)
  let files = 0
  let bytes = 0
  const jobs: [string, Provider][] = [...claude.map((f) => [f, 'claude'] as [string, Provider]), ...codex.map((f) => [f, 'codex'] as [string, Provider])]
  for (const [file, provider] of jobs) {
    let st
    try {
      st = await stat(file)
    } catch {
      continue
    }
    if (st.mtimeMs < opts.sinceMs) continue
    const sm = /\/([0-9a-f-]{36})\/subagents\/agent-([^/]+)\.jsonl$/.exec(file)
    if (sm) await noteSubagent(state, sm[1], sm[2], file, st.mtimeMs)
    let f = state.files.get(file)
    if (!f) state.files.set(file, (f = { provider, offset: 0, model: null, prev: null, session: provider === 'codex' ? (/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.jsonl$/.exec(file)?.[1] ?? null) : null }))
    if (st.size < f.offset) Object.assign(f, { offset: 0, model: null, prev: null })
    if (st.size === f.offset) continue
    const fs = f
    const from = f.offset
    f.offset = await readFrom(file, from, st.size, (l) => (provider === 'claude' ? claudeLine(state, l) : codexLine(state, fs, l)))
    files++
    bytes += st.size - from
  }
  return { files, bytes }
}

async function noteSubagent(state: CostState, session: string, id: string, file: string, mtime: number) {
  let list = state.subagents.get(session)
  if (!list) state.subagents.set(session, (list = []))
  let sa = list.find((x) => x.id === id)
  if (sa && sa.last === mtime) return
  let meta: any = {}
  try {
    meta = JSON.parse(await readFile(file.replace(/\.jsonl$/, '.meta.json'), 'utf8'))
  } catch {}
  if (!sa) list.push((sa = { id, description: '', type: '', finished: false, last: 0 }))
  sa.description = typeof meta.description === 'string' ? meta.description : sa.description
  sa.type = typeof meta.agentType === 'string' ? meta.agentType : sa.type
  sa.finished = meta.finished === true
  sa.last = mtime
}

/** Subagents of a session still at work: not finished and written in the last two minutes. */
export function liveSubagents(state: CostState, session: string, now = Date.now()): SubagentStat[] {
  return (state.subagents.get(session) ?? []).filter((x) => !x.finished && now - x.last < 120_000)
}

/** API-equivalent cost between two instants, per provider. Hours are counted whole. */
export function sumBetween(state: CostState, fromMs: number, toMs = Date.now()): Bucket {
  const out: Bucket = { claude: 0, codex: 0, claudeTokens: 0, codexTokens: 0 }
  const lo = hourKey(fromMs)
  const hi = hourKey(toMs)
  for (const [k, b] of state.hours) {
    if (k < lo || k > hi) continue
    out.claude += b.claude
    out.codex += b.codex
    out.claudeTokens += b.claudeTokens
    out.codexTokens += b.codexTokens
  }
  return out
}

/** One value per local day, oldest first, for the sparkline. */
export function daily(state: CostState, days: number): { day: string; claude: number; codex: number }[] {
  const out: { day: string; claude: number; codex: number }[] = []
  const byDay = new Map<string, { claude: number; codex: number }>()
  for (const [k, b] of state.hours) {
    const local = new Date(k + ':00:00Z')
    const day = `${local.getFullYear()}-${String(local.getMonth() + 1).padStart(2, '0')}-${String(local.getDate()).padStart(2, '0')}`
    const v = byDay.get(day) ?? { claude: 0, codex: 0 }
    v.claude += b.claude
    v.codex += b.codex
    byDay.set(day, v)
  }
  const now = new Date()
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
    const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    out.push({ day, ...(byDay.get(day) ?? { claude: 0, codex: 0 }) })
  }
  return out
}

// ---- persistence: the worker restarts on every dev save and on each approval; the cache lets
// it pick up where it stopped instead of re-reading weeks of transcripts.
const CACHE_VERSION = 3

export function serialize(state: CostState, keepSinceMs: number): string {
  const lo = hourKey(keepSinceMs)
  return JSON.stringify({
    v: CACHE_VERSION,
    files: [...state.files],
    hours: [...state.hours].filter(([k]) => k >= lo),
    seen: [...state.seen],
    unknownModels: [...state.unknownModels],
    sessions: [...state.sessions].filter(([, v]) => v.last >= keepSinceMs),
    projects: [...state.projects].map(([k, days]) => [k, [...days].filter(([d]) => d >= dayKey(keepSinceMs))]),
    subagents: [...state.subagents].filter(([, l]) => l.some((x) => x.last >= Date.now() - 86_400_000))
  })
}

export function restore(json: string): CostState | null {
  try {
    const d = JSON.parse(json)
    if (d?.v !== CACHE_VERSION) return null
    return {
      files: new Map(d.files),
      hours: new Map(d.hours),
      seen: new Set(d.seen),
      unknownModels: new Set(d.unknownModels),
      sessions: new Map(d.sessions),
      projects: new Map((d.projects as [string, [string, number][]][]).map(([k, days]) => [k, new Map(days)])),
      subagents: new Map(d.subagents ?? [])
    }
  } catch {
    return null
  }
}

/** Projects by API-equivalent cost over the last `days` local days, most expensive first. */
export function projectRanking(state: CostState, days: number, now = Date.now()): { name: string; usd: number }[] {
  const lo = dayKey(now - (days - 1) * 86_400_000)
  const out: { name: string; usd: number }[] = []
  for (const [name, m] of state.projects) {
    let usd = 0
    for (const [d, v] of m) if (d >= lo) usd += v
    if (usd > 0.005) out.push({ name, usd })
  }
  return out.sort((a, b) => b.usd - a.usd)
}

/** API-equivalent cost by local weekday (0 = Monday) and hour over the last `days` days. */
export function heatmap(state: CostState, days: number, now = Date.now()): number[][] {
  const grid = Array.from({ length: 7 }, () => new Array<number>(24).fill(0))
  const lo = hourKey(now - days * 86_400_000)
  for (const [k, b] of state.hours) {
    if (k < lo) continue
    const d = new Date(k + ':00:00Z')
    grid[(d.getDay() + 6) % 7][d.getHours()] += b.claude + b.codex
  }
  return grid
}
